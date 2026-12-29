import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { requireAuth, revokeJti, signToken } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import crypto from 'crypto';
import { env } from '../config/env';
import jwt from 'jsonwebtoken';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres.'),
  email: z.string().email('E-mail inválido.').transform((v) => v.trim().toLowerCase()),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
  cpf: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const digits = val.replace(/\D/g, '');
        return digits.length === 11;
      },
      { message: 'CPF deve conter 11 dígitos numéricos.' }
    ),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true; // opcional: vazio é permitido
        const digits = val.replace(/\D/g, '');
        return digits.length === 10 || digits.length === 11;
      },
      { message: 'Telefone deve conter 10 ou 11 dígitos numéricos.' }
    ),
});

const loginSchema = z.object({
  email: z.string().email('E-mail inválido.').transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1, 'Informe sua senha.'),
});

const addressSchema = z.object({
  cep: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().length(8, 'CEP deve conter exatamente 8 dígitos numéricos.')),
  street: z.string().min(2, 'Informe a rua.'),
  number: z.string().min(1, 'Informe o número.'),
  complement: z.string().optional(),
  neighborhood: z.string().min(2, 'Informe o bairro.'),
  city: z.string().min(2, 'Informe a cidade.'),
  state: z.string().length(2, 'UF deve ter 2 letras.').refine(
    (val) => /^[A-Z]{2}$/.test(val),
    { message: 'UF deve conter 2 letras.' }
  ),
});

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  cpf: true,
  phone: true,
  createdAt: true,
};

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError('Já existe uma conta cadastrada com este e-mail.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email,
        passwordHash,
        role: Role.CUSTOMER,
        cpf: data.cpf?.trim() || null,
        phone: data.phone?.trim() || null,
      },
      select: publicUserSelect,
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new AppError('E-mail ou senha inválidos.', 401);
    }

    const passwordMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!passwordMatch) {
      throw new AppError('E-mail ou senha inválidos.', 401);
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        cpf: user.cpf,
        phone: user.phone,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

const adminResetPasswordSchema = z.object({
  email: z.string().email('E-mail inválido.'),
  recoveryCode: z.string().min(1, 'Código de segurança é obrigatório.'),
  newPassword: z.string().min(6, 'A nova senha deve ter pelo menos 6 caracteres.'),
});

/**
 * Redefinição de senha do Admin via código secreto de recuperação.
 * Protegida por authLimiter no servidor. Não expõe dados sensíveis.
 */
router.post('/admin/reset-password', async (req, res, next) => {
  try {
    const data = adminResetPasswordSchema.parse(req.body);

    const recoveryCode = env.adminRecoveryCode;
    if (!recoveryCode) {
      throw new AppError('Recuperação de senha do Admin não configurada.', 500);
    }

    // Comparação em tempo constante para evitar timing attack.
    // Tamanhos diferentes já invalidam o código (sem oráculo de tamanho).
    const expected = Buffer.from(recoveryCode, 'utf8');
    const actual = Buffer.from(data.recoveryCode, 'utf8');
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
      throw new AppError('Código de segurança inválido.', 401);
    }

    const user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase().trim() } });
    if (!user || user.role !== Role.ADMIN) {
      throw new AppError('Administrador não encontrado.', 404);
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ message: 'Senha do administrador redefinida com sucesso.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        ...publicUserSelect,
        addresses: true,
      },
    });

    if (!user) {
      throw new AppError('Usuário não encontrado.', 404);
    }

    res.json(user);
  } catch (err) {
    next(err);
  }
});

/**
 * Invalida o JWT atual adicionando seu JTI ao blocklist persistido.
 * Após o logout, o cliente deve descartar o token; requisições com esse
 * token recebem 401 mesmo antes do vencimento natural.
 */
router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(204).send();
      return;
    }
    const token = authHeader.slice(7).trim();
    const decoded = jwt.decode(token) as { jti?: string; exp?: number } | null;
    if (decoded?.jti) {
      const expiresAt = decoded.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await revokeJti(decoded.jti, expiresAt);
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.get('/addresses', requireAuth, async (req, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.userId },
    });
    res.json(addresses);
  } catch (err) {
    next(err);
  }
});

router.post('/addresses', requireAuth, async (req, res, next) => {
  try {
    const data = addressSchema.parse(req.body);
    const address = await prisma.address.create({
      data: {
        userId: req.user!.userId,
        cep: data.cep.replace(/\D/g, ''),
        street: data.street.trim(),
        number: data.number.trim(),
        complement: data.complement?.trim() || null,
        neighborhood: data.neighborhood.trim(),
        city: data.city.trim(),
        state: data.state.toUpperCase(),
      },
    });
    res.status(201).json(address);
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', requireAuth, async (req, res, next) => {
  try {
    const address = await prisma.address.findFirst({
      where: { id: String(req.params.id), userId: req.user!.userId },
    });
    if (!address) {
      throw new AppError('Endereço não encontrado ou não pertence a esta conta.', 404);
    }

    const linkedOrders = await prisma.order.count({
      where: { addressId: String(req.params.id) },
    });
    if (linkedOrders > 0) {
      throw new AppError(
        'Este endereço não pode ser excluído porque já está vinculado a um pedido.',
        409
      );
    }

    await prisma.address.delete({
      where: { id: String(req.params.id) },
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;

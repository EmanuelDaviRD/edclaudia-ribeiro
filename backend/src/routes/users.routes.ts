import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';

const router = Router();

const publicCustomerSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  createdAt: true,
  _count: {
    select: { orders: true },
  },
};

const updateCustomerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres.').optional(),
  email: z.string().email('E-mail inválido.').optional(),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const digits = val.replace(/\D/g, '');
        return digits.length === 10 || digits.length === 11;
      },
      { message: 'Telefone deve conter 10 ou 11 dígitos numéricos.' }
    ),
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
});

const resetCustomerPasswordSchema = z.object({
  newPassword: z.string().min(6, 'A nova senha deve ter pelo menos 6 caracteres.'),
});

/**
 * Lista todos os clientes (apenas administradores).
 * Nunca expõe passwordHash nem tokens.
 */
router.get('/', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const customers = await prisma.user.findMany({
      where: { role: Role.CUSTOMER },
      select: publicCustomerSelect,
      orderBy: { createdAt: 'desc' },
    });

    const result = customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone ?? null,
      role: c.role,
      createdAt: c.createdAt,
      orderCount: c._count.orders,
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Detalhes de um cliente: dados, endereços e pedidos (apenas administradores).
 */
router.get('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const customer = await prisma.user.findUnique({
      where: { id: String(req.params.id), role: Role.CUSTOMER },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        cpf: true,
        createdAt: true,
        addresses: true,
        orders: {
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: {
                      select: { id: true, name: true, slug: true },
                    },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!customer) {
      throw new AppError('Cliente não encontrado.', 404);
    }

    res.json(customer);
  } catch (err) {
    next(err);
  }
});

/**
 * Edita dados de um cliente (apenas administradores).
 * Nunca expõe nem altera passwordHash.
 */
router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = updateCustomerSchema.parse(req.body);
    const customerId = String(req.params.id);

    const customer = await prisma.user.findUnique({
      where: { id: customerId, role: Role.CUSTOMER },
    });
    if (!customer) {
      throw new AppError('Cliente não encontrado.', 404);
    }

    // Checagem de e-mail duplicado (se estiver sendo alterado)
    if (data.email && data.email !== customer.email) {
      const existing = await prisma.user.findUnique({
        where: { email: data.email.toLowerCase().trim() },
      });
      if (existing) {
        throw new AppError('Já existe uma conta cadastrada com este e-mail.', 409);
      }
    }

    // Checagem de CPF duplicado (se estiver sendo alterado)
    if (data.cpf && data.cpf !== customer.cpf) {
      const existing = await prisma.user.findFirst({
        where: { cpf: data.cpf.trim() },
      });
      if (existing) {
        throw new AppError('Já existe uma conta cadastrada com este CPF.', 409);
      }
    }

    const updated = await prisma.user.update({
      where: { id: customerId },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.email !== undefined ? { email: data.email.toLowerCase().trim() } : {}),
        ...(data.phone !== undefined ? { phone: data.phone?.trim() || null } : {}),
        ...(data.cpf !== undefined ? { cpf: data.cpf?.trim() || null } : {}),
      },
      select: publicCustomerSelect,
    });

    const result = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone ?? null,
      role: updated.role,
      createdAt: updated.createdAt,
      orderCount: updated._count.orders,
    };

    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Redefine a senha de um cliente (apenas administradores).
 */
router.patch('/:id/password', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = resetCustomerPasswordSchema.parse(req.body);
    const customerId = String(req.params.id);

    const customer = await prisma.user.findUnique({
      where: { id: customerId, role: Role.CUSTOMER },
    });
    if (!customer) {
      throw new AppError('Cliente não encontrado.', 404);
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await prisma.user.update({
      where: { id: customerId },
      data: { passwordHash },
    });

    res.json({ message: 'Senha do cliente redefinida com sucesso.' });
  } catch (err) {
    next(err);
  }
});

/**
 * Remove um cliente (apenas administradores).
 * Não permite excluir contas ADMIN.
 * Se houver pedidos vinculados, retorna 409.
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const customerId = String(req.params.id);

    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      include: { _count: { select: { orders: true } } },
    });
    if (!customer) {
      throw new AppError('Cliente não encontrado.', 404);
    }

    if (customer.role === Role.ADMIN) {
      throw new AppError('Não é permitido excluir contas de administrador.', 403);
    }

    if (customer._count.orders > 0) {
      throw new AppError(
        'Este cliente possui pedidos vinculados e não pode ser removido.',
        409
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.address.deleteMany({ where: { userId: customerId } });
      await tx.user.delete({ where: { id: customerId } });
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;

import { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';

export interface AuthPayload {
  userId: string;
  email: string;
  role: Role;
  jti?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

// Blocklist de JTI (identificador único do JWT) revogados, persistido no banco.
// Permite invalidar tokens antes do vencimento (logout, troca de senha, alteração de papel)
// e sobrevive a reinícios do servidor (ex.: Render).
export async function isRevokedJti(jti: string | undefined): Promise<boolean> {
  if (!jti) return false;
  const token = await prisma.revokedToken.findUnique({ where: { jti } });
  if (!token) return false;
  // Limpa tokens expirados automaticamente.
  if (token.expiresAt < new Date()) {
    await prisma.revokedToken.delete({ where: { jti } }).catch(() => {});
    return false;
  }
  return true;
}

export async function revokeJti(jti: string, expiresAt: Date): Promise<void> {
  await prisma.revokedToken.upsert({
    where: { jti },
    update: { expiresAt },
    create: { jti, expiresAt },
  });
}

export function signToken(payload: AuthPayload): string {
  const secret = env.jwtSecret;
  if (!secret) {
    throw new Error('JWT_SECRET não configurado. Defina a variável de ambiente JWT_SECRET.');
  }
  return jwt.sign(
    { ...payload, jti: payload.jti ?? randomUUID() },
    secret,
    {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    }
  );
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token de autenticação não fornecido.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Token de autenticação inválido.' });
    return;
  }

  try {
    const secret = env.jwtSecret;
    if (!secret) {
      throw new Error('JWT_SECRET não configurado. Defina a variável de ambiente JWT_SECRET.');
    }
    const decoded = jwt.verify(token, secret) as AuthPayload;
    if (await isRevokedJti(decoded.jti)) {
      res.status(401).json({ error: 'Token revogado. Faça login novamente.' });
      return;
    }
    req.user = decoded;
    next();
  } catch (err: unknown) {
    console.error(
      '[Auth] Falha na verificação do JWT:',
      err instanceof Error ? err.message : String(err)
    );
    res.status(401).json({ error: 'Sessão expirada ou token inválido.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }
  if (req.user.role !== Role.ADMIN) {
    res.status(403).json({ error: 'Acesso restrito a administradores.' });
    return;
  }
  next();
}

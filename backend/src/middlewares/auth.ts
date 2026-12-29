import { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';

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

// Blocklist de JTI (identificador único do JWT) revogados.
// Permite invalidar tokens antes do vencimento (logout, troca de senha, alteração de papel).
const revokedJti = new Set<string>();

export function isRevokedJti(jti: string | undefined): boolean {
  return Boolean(jti && revokedJti.has(jti));
}

export function revokeJti(jti: string): void {
  revokedJti.add(jti);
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

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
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
    if (isRevokedJti(decoded.jti)) {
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

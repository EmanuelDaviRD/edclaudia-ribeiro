import { Router } from 'express';
import { Role } from '@prisma/client';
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

export default router;

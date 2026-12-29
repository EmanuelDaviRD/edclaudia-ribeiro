import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { slugify } from '../utils/slug';

const router = Router();

const brandSchema = z.object({
  name: z.string().min(2, 'Nome da marca é obrigatório.'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens.').optional(),
});

router.get('/', async (_req, res, next) => {
  try {
    const brands = await prisma.brand.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: { where: { active: true } } },
        },
      },
    });
    res.json(brands);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const brand = await prisma.brand.findUnique({
      where: { id: String(req.params.id) },
      include: {
        _count: {
          select: { products: { where: { active: true } } },
        },
      },
    });
    if (!brand) {
      throw new AppError('Marca não encontrada.', 404);
    }
    res.json(brand);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = brandSchema.parse(req.body);
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const brand = await prisma.brand.create({
      data: {
        name: data.name.trim(),
        slug,
      },
    });
    res.status(201).json(brand);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = brandSchema.partial().parse(req.body);
    const updateData: { name?: string; slug?: string } = {};

    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.slug !== undefined) updateData.slug = slugify(data.slug);
    else if (data.name !== undefined) updateData.slug = slugify(data.name);

    const brand = await prisma.brand.update({
      where: { id: String(req.params.id) },
      data: updateData,
    });
    res.json(brand);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.brand.delete({
      where: { id: String(req.params.id) },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;

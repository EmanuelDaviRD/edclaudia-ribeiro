import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { slugify } from '../utils/slug';

const router = Router();

const categorySchema = z.object({
  name: z.string().min(2, 'Nome da categoria é obrigatório.'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens.').optional(),
  imageUrl: z.string().url('URL de imagem inválida.').optional().nullable(),
});

router.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: { where: { active: true } } },
        },
      },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { slug: String(req.params.slug) },
      include: {
        _count: {
          select: { products: { where: { active: true } } },
        },
      },
    });
    if (!category) {
      throw new AppError('Categoria não encontrada.', 404);
    }
    res.json(category);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const category = await prisma.category.create({
      data: {
        name: data.name.trim(),
        slug,
        imageUrl: data.imageUrl ?? null,
      },
    });
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = categorySchema.partial().parse(req.body);
    const updateData: { name?: string; slug?: string; imageUrl?: string | null } = {};

    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.slug !== undefined) updateData.slug = slugify(data.slug);
    else if (data.name !== undefined) updateData.slug = slugify(data.name);
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;

    const category = await prisma.category.update({
      where: { id: String(req.params.id) },
      data: updateData,
    });
    res.json(category);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.category.delete({
      where: { id: String(req.params.id) },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;

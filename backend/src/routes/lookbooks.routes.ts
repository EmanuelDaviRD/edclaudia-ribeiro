import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';

const router = Router();

const lookbookItemSchema = z.object({
  productId: z.string().min(1, 'Produto é obrigatório.'),
  posX: z.number().min(0).max(100),
  posY: z.number().min(0).max(100),
});

const createLookbookSchema = z.object({
  title: z.string().min(2, 'Título do lookbook é obrigatório.'),
  subtitle: z.string().optional().nullable(),
  imageUrl: z.string().url('URL de imagem inválida.'),
  active: z.boolean().optional().default(true),
  items: z.array(lookbookItemSchema).optional().default([]),
});

const updateLookbookSchema = createLookbookSchema.partial();

const lookbookInclude = {
  items: {
    include: {
      product: {
        include: {
          category: true,
          images: { orderBy: [{ isMain: 'desc' as const }, { sortOrder: 'asc' as const }] },
          variants: { orderBy: [{ label: 'asc' as const }] },
        },
      },
    },
  },
};

router.get('/', async (req, res, next) => {
  try {
    const showAll = req.query.all === 'true';
    const lookbooks = await prisma.lookbook.findMany({
      where: showAll ? undefined : { active: true },
      orderBy: { createdAt: 'desc' },
      include: lookbookInclude,
    });
    res.json(lookbooks);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const lookbook = await prisma.lookbook.findUnique({
      where: { id: String(req.params.id) },
      include: lookbookInclude,
    });
    if (!lookbook) {
      throw new AppError('Lookbook não encontrado.', 404);
    }
    res.json(lookbook);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = createLookbookSchema.parse(req.body);
    const lookbook = await prisma.lookbook.create({
      data: {
        title: data.title.trim(),
        subtitle: data.subtitle?.trim() ?? null,
        imageUrl: data.imageUrl,
        active: data.active,
        items: {
          create: data.items.map((item) => ({
            productId: item.productId,
            posX: item.posX,
            posY: item.posY,
          })),
        },
      },
      include: lookbookInclude,
    });
    res.status(201).json(lookbook);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = updateLookbookSchema.parse(req.body);

    const lookbookId = String(req.params.id);
    const lookbook = await prisma.$transaction(async (tx) => {
      if (data.items) {
        await tx.lookbookItem.deleteMany({ where: { lookbookId } });
        if (data.items.length > 0) {
          await tx.lookbookItem.createMany({
            data: data.items.map((item) => ({
              lookbookId,
              productId: item.productId,
              posX: item.posX,
              posY: item.posY,
            })),
          });
        }
      }

      return tx.lookbook.update({
        where: { id: lookbookId },
        data: {
          ...(data.title !== undefined ? { title: data.title.trim() } : {}),
          ...(data.subtitle !== undefined ? { subtitle: data.subtitle?.trim() ?? null } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
        include: lookbookInclude,
      });
    });

    res.json(lookbook);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.lookbook.delete({ where: { id: String(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;

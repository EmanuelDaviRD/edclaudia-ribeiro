import { Router } from 'express';
import { Prisma, OlfactoryFamily, Intensity } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { AppError } from '../middlewares/errorHandler';
import { slugify } from '../utils/slug';

const router = Router();

const imageSchema = z.object({
  url: z.string().url('URL de imagem inválida.'),
  altText: z.string().optional().nullable(),
  isMain: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).optional().default(0),
});

const variantSchema = z.object({
  label: z.string().min(1, 'Volume é obrigatório.'),
  priceOverride: z
    .number()
    .positive('Preço de substituição deve ser maior que zero.')
    .optional()
    .nullable(),
  sku: z.string().min(2, 'SKU é obrigatório.'),
  stockQuantity: z.number().int().min(0).default(0),
});

const productBaseSchema = z.object({
  name: z.string().min(2, 'Nome do produto é obrigatório.'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens.').optional(),
  description: z.string().min(5, 'Descrição é obrigatória.'),
  details: z.string().optional().nullable(),
  basePrice: z.number().positive('Preço base deve ser maior que zero.'),
  promoPrice: z.number().positive().optional().nullable(),
  brandId: z.string().min(1, 'Marca é obrigatória.'),
  categoryId: z.string().min(1, 'Categoria é obrigatória.'),
  olfactoryFamily: z.nativeEnum(OlfactoryFamily),
  topNotes: z.string().optional().nullable(),
  heartNotes: z.string().optional().nullable(),
  baseNotes: z.string().optional().nullable(),
  intensity: z.nativeEnum(Intensity),
  isFeatured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
  images: z.array(imageSchema).optional().default([]),
  variants: z.array(variantSchema).optional().default([]),
});

const createProductSchema = productBaseSchema.refine(
  (data) => data.promoPrice === null || data.promoPrice === undefined || data.promoPrice < data.basePrice,
  {
    message: 'Preço promocional deve ser menor que o preço base.',
    path: ['promoPrice'],
  }
);

const updateProductSchema = productBaseSchema.partial();

router.get('/', async (req, res, next) => {
  try {
    const {
      category,
      brand,
      minPrice,
      maxPrice,
      search,
      featured,
      sort,
      includeInactive,
      page = '1',
      limit = '24',
    } = req.query;

    const where: Prisma.ProductWhereInput = {};

    if (includeInactive !== 'true') {
      where.active = true;
    }

    if (featured === 'true') {
      where.isFeatured = true;
    }

    if (typeof category === 'string' && category.trim()) {
      where.category = { slug: category.trim() };
    }

    if (typeof brand === 'string' && brand.trim()) {
      where.brand = { slug: brand.trim() };
    }

    if (typeof search === 'string' && search.trim()) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term } },
        { description: { contains: term } },
        { details: { contains: term } },
      ];
    }

    const min = typeof minPrice === 'string' ? Number(minPrice) : NaN;
    const max = typeof maxPrice === 'string' ? Number(maxPrice) : NaN;
    if (!Number.isNaN(min) || !Number.isNaN(max)) {
      where.basePrice = {};
      if (!Number.isNaN(min)) where.basePrice.gte = min;
      if (!Number.isNaN(max)) where.basePrice.lte = max;
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (sort) {
      case 'price_asc':
        orderBy = { basePrice: 'asc' };
        break;
      case 'price_desc':
        orderBy = { basePrice: 'desc' };
        break;
      case 'name_asc':
        orderBy = { name: 'asc' };
        break;
      case 'newest':
      default:
        orderBy = { createdAt: 'desc' };
        break;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          category: true,
          brand: true,
          images: { orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }] },
          variants: { orderBy: [{ label: 'asc' }] },
        },
      }),
    ]);

    res.json({
      items: products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: String(req.params.slug) },
      include: {
        category: true,
        brand: true,
        images: { orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }] },
        variants: { orderBy: [{ label: 'asc' }] },
      },
    });

    if (!product) {
      throw new AppError('Produto não encontrado.', 404);
    }

    res.json(product);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = createProductSchema.parse(req.body);
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const product = await prisma.product.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description.trim(),
        details: data.details?.trim() ?? null,
        basePrice: data.basePrice,
        promoPrice: data.promoPrice ?? null,
        brandId: data.brandId,
        categoryId: data.categoryId,
        olfactoryFamily: data.olfactoryFamily,
        topNotes: data.topNotes?.trim() ?? null,
        heartNotes: data.heartNotes?.trim() ?? null,
        baseNotes: data.baseNotes?.trim() ?? null,
        intensity: data.intensity,
        isFeatured: data.isFeatured,
        active: data.active,
        images: {
          create: data.images.map((img, idx) => ({
            url: img.url,
            altText: img.altText ?? data.name,
            isMain: img.isMain ?? idx === 0,
            sortOrder: img.sortOrder ?? idx,
          })),
        },
        variants: {
          create: data.variants.map((v) => ({
            label: v.label.trim(),
            priceOverride: v.priceOverride ?? null,
            sku: v.sku.trim().toUpperCase(),
            stockQuantity: v.stockQuantity,
          })),
        },
      },
      include: {
        category: true,
        brand: true,
        images: { orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }] },
        variants: true,
      },
    });

    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = updateProductSchema.parse(req.body);

    const productId = String(req.params.id);
    const product = await prisma.$transaction(async (tx) => {
      if (data.images) {
        await tx.productImage.deleteMany({ where: { productId } });
        await tx.productImage.createMany({
          data: data.images.map((img, idx) => ({
            productId,
            url: img.url,
            altText: img.altText ?? data.name ?? null,
            isMain: img.isMain ?? idx === 0,
            sortOrder: img.sortOrder ?? idx,
          })),
        });
      }

      if (data.variants) {
        await tx.productVariant.deleteMany({ where: { productId } });
        await tx.productVariant.createMany({
          data: data.variants.map((v) => ({
            productId,
            label: v.label.trim(),
            priceOverride: v.priceOverride ?? null,
            sku: v.sku.trim().toUpperCase(),
            stockQuantity: v.stockQuantity,
          })),
        });
      }

      return tx.product.update({
        where: { id: productId },
        data: {
          ...(data.name !== undefined ? { name: data.name.trim() } : {}),
          ...(data.slug !== undefined ? { slug: slugify(data.slug) } : {}),
          ...(data.description !== undefined
            ? { description: data.description.trim() }
            : {}),
          ...(data.details !== undefined
            ? { details: data.details?.trim() ?? null }
            : {}),
          ...(data.basePrice !== undefined ? { basePrice: data.basePrice } : {}),
          ...(data.promoPrice !== undefined ? { promoPrice: data.promoPrice } : {}),
          ...(data.brandId !== undefined ? { brandId: data.brandId } : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(
            data.olfactoryFamily !== undefined
              ? { olfactoryFamily: data.olfactoryFamily }
              : {}
          ),
          ...(data.topNotes !== undefined
            ? { topNotes: data.topNotes?.trim() ?? null }
            : {}),
          ...(data.heartNotes !== undefined
            ? { heartNotes: data.heartNotes?.trim() ?? null }
            : {}),
          ...(data.baseNotes !== undefined
            ? { baseNotes: data.baseNotes?.trim() ?? null }
            : {}),
          ...(data.intensity !== undefined ? { intensity: data.intensity } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
        include: {
          category: true,
          brand: true,
          images: { orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }] },
          variants: true,
        },
      });
    });

    res.json(product);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.product.delete({ where: { id: String(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post('/:id/variants', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = variantSchema.parse(req.body);
    const variant = await prisma.productVariant.create({
      data: {
        productId: String(req.params.id),
        label: data.label.trim(),
        priceOverride: data.priceOverride ?? null,
        sku: data.sku.trim().toUpperCase(),
        stockQuantity: data.stockQuantity,
      },
    });
    res.status(201).json(variant);
  } catch (err) {
    next(err);
  }
});

router.patch('/variants/:variantId', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = variantSchema.partial().parse(req.body);
    const variant = await prisma.productVariant.update({
      where: { id: String(req.params.variantId) },
      data: {
        ...(data.label !== undefined ? { label: data.label.trim() } : {}),
        ...(
          data.priceOverride !== undefined
            ? { priceOverride: data.priceOverride ?? null }
            : {}
        ),
        ...(data.sku !== undefined ? { sku: data.sku.trim().toUpperCase() } : {}),
        ...(data.stockQuantity !== undefined ? { stockQuantity: data.stockQuantity } : {}),
      },
    });
    res.json(variant);
  } catch (err) {
    next(err);
  }
});

router.delete('/variants/:variantId', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.productVariant.delete({ where: { id: String(req.params.variantId) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;

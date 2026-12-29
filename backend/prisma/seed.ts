import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import {
  PrismaClient,
  Role,
  OlfactoryFamily,
  Intensity,
} from '@prisma/client';

const prisma = new PrismaClient();

function generateSecurePassword(): string {
  return randomBytes(24).toString('base64url');
}

async function main() {
  console.log('Iniciando seed da Edclaudia Ribeiro...');

  // Bloqueia execução acidental em produção sem senha explícita.
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_ADMIN_PASSWORD) {
    throw new Error(
      'SEED_ADMIN_PASSWORD é obrigatório em produção. Defina a variável antes de rodar o seed.'
    );
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || generateSecurePassword();
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.warn(
      `[SEED] Senha do admin gerada automaticamente: ${adminPassword} ` +
      `(guarde este valor; não será exibido novamente)`
    );
  }

  // 1. Admin padrão
  await prisma.user.upsert({
    where: { email: 'admin@edclaudiaribeiro.com.br' },
    update: {
      name: 'Administrador Edclaudia Ribeiro',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    create: {
      name: 'Administrador Edclaudia Ribeiro',
      email: 'admin@edclaudiaribeiro.com.br',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      phone: '11999990000',
    },
  });

  // 2. Marcas (Natura, O Boticário, Avon, Eudora)
  const brandsData = [
    { name: 'Natura', slug: 'natura' },
    { name: 'O Boticário', slug: 'oboticario' },
    { name: 'Avon', slug: 'avon' },
    { name: 'Eudora', slug: 'eudora' },
  ];

  const brandMap = new Map<string, string>();
  for (const b of brandsData) {
    const record = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { name: b.name },
      create: b,
    });
    brandMap.set(b.slug, record.id);
  }

  // 3. Categorias
  const categoriesData = [
    {
      name: 'Perfumaria Feminina',
      slug: 'perfumaria-feminina',
      imageUrl:
        '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1.jpeg',
    },
    {
      name: 'Perfumaria Masculina',
      slug: 'perfumaria-masculina',
      imageUrl:
        '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (1).jpeg',
    },
    {
      name: 'Corpo & Banho',
      slug: 'corpo-e-banho',
      imageUrl:
        '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (2).jpeg',
    },
    {
      name: 'Maquiagem',
      slug: 'maquiagem',
      imageUrl:
        '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (3).jpeg',
    },
    {
      name: 'Kits & Presentes',
      slug: 'kits-e-presentes',
      imageUrl:
        '/imagens/Gemini_Generated_Image_997531ef09b97d98 (3).jpeg',
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, imageUrl: cat.imageUrl },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 4. 8 produtos de perfumaria e cosméticos
  const productsData = [
    {
      name: 'Perfume Kaiak Advento',
      slug: 'perfume-kaiak-advento',
      description:
        'Fragrância masculina de personalidade marcante, ideal para o homem moderno que busca frescor e sofisticação no dia a dia.',
      details:
        'Pirâmide olfativa amadeirada com notas de bergamota e cardamomo na saída, lavanda e gerânio no corpo, sândalo e âmbar no fundo.',
      basePrice: 219.9,
      promoPrice: 189.9,
      brandSlug: 'natura',
      categorySlug: 'perfumaria-masculina',
      olfactoryFamily: OlfactoryFamily.AMADEIRADO,
      topNotes: 'Bergamota, Cardamomo',
      heartNotes: 'Lavanda, Gerânio',
      baseNotes: 'Sândalo, Âmbar',
      intensity: Intensity.MARCANTE,
      isFeatured: true,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg',
          altText: 'Perfume Kaiak Advento frente',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98 (1).jpeg',
          altText: 'Perfume Kaiak Advento detalhe editorial',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: '50ml', sku: 'NAT-KAI-50', stockQuantity: 12 },
        { label: '100ml', sku: 'NAT-KAI-100', stockQuantity: 8 },
      ],
    },
    {
      name: 'Cuide-se Bem Flor de Cerejeira',
      slug: 'cuide-se-bem-flor-de-cerejeira',
      description:
        'Perfume feminino delicado e feminino, com a leveza da flor de cerejeira para quem gosta de fragrâncias suaves e envolventes.',
      details:
        'Pirâmide olfativa floral com cereja e bergamota no topo, flor de cerejeira e jasmim no corpo, almíscar e baunilha no fundo.',
      basePrice: 149.9,
      promoPrice: 119.9,
      brandSlug: 'oboticario',
      categorySlug: 'perfumaria-feminina',
      olfactoryFamily: OlfactoryFamily.FLORAL,
      topNotes: 'Cereja, Bergamota',
      heartNotes: 'Flor de Cerejeira, Jasmim',
      baseNotes: 'Almíscar, Baunilha',
      intensity: Intensity.SUAVE,
      isFeatured: true,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98 (2).jpeg',
          altText: 'Cuide-se Bem Flor de Cerejeira',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98 (3).jpeg',
          altText: 'Cuide-se Bem Flor de Cerejeira detalhe',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: '100ml', sku: 'OB-CSC-100', stockQuantity: 15 },
        { label: '200ml', sku: 'OB-CSC-200', stockQuantity: 10 },
        { label: 'Refil', sku: 'OB-CSC-REFIL', priceOverride: 89.9, stockQuantity: 20 },
      ],
    },
    {
      name: 'Far Away Gold',
      slug: 'far-away-gold',
      description:
        'Oriental especiado que combina pimenta rosa e frutas vermelhas com tuberosa, jasmim, baunilha e âmbar. Presença marcante para noites especiais.',
      details:
        'Pirâmide olfativa oriental com pimenta rosa e frutas vermelhas na saída, tuberosa e jasmim no corpo, baunilha, âmbar e sândalo no fundo.',
      basePrice: 199.9,
      promoPrice: null,
      brandSlug: 'avon',
      categorySlug: 'perfumaria-feminina',
      olfactoryFamily: OlfactoryFamily.ORIENTAL,
      topNotes: 'Pimenta Rosa, Frutas Vermelhas',
      heartNotes: 'Tuberosa, Jasmim',
      baseNotes: 'Baunilha, Âmbar, Sândalo',
      intensity: Intensity.MARCANTE,
      isFeatured: true,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1.jpeg',
          altText: 'Far Away Gold',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (1).jpeg',
          altText: 'Far Away Gold editorial',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: '50ml', sku: 'AV-FAG-50', stockQuantity: 10 },
        { label: '75ml', sku: 'AV-FAG-75', stockQuantity: 6 },
      ],
    },
    {
      name: 'Eudora 7 Desire',
      slug: 'eudora-7-desire',
      description:
        'Fragrância feminina amadeirada com personalidade moderada, perfeita para compor looks do dia a dia com elegância.',
      details:
        'Pirâmide olfativa com pimenta rosa e frutas vermelhas no topo, rosa e jasmim no corpo, sândalo, baunilha e musgo no fundo.',
      basePrice: 169.9,
      promoPrice: 139.9,
      brandSlug: 'eudora',
      categorySlug: 'perfumaria-feminina',
      olfactoryFamily: OlfactoryFamily.AMADEIRADO,
      topNotes: 'Pimenta Rosa, Frutas Vermelhas',
      heartNotes: 'Rosa, Jasmim',
      baseNotes: 'Sândalo, Baunilha, Musgo',
      intensity: Intensity.MODERADA,
      isFeatured: false,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (2).jpeg',
          altText: 'Eudora 7 Desire',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (3).jpeg',
          altText: 'Eudora 7 Desire vista lateral',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: '100ml', sku: 'EU-7D-100', stockQuantity: 9 },
        { label: 'Refil', sku: 'EU-7D-REFIL', priceOverride: 109.9, stockQuantity: 14 },
      ],
    },
    {
      name: 'Hidratante Corporal Cuide-se Bem',
      slug: 'hidratante-corporal-cuide-se-bem',
      description:
        'Hidratante de toque leve e rápida absorção com a fragrância suave de flor de cerejeira. Cuidado diário para a pele.',
      details:
        'Pirâmide olfativa floral com cereja no topo, flor de cerejeira no corpo e almíscar no fundo. Dermatologicamente testado.',
      basePrice: 59.9,
      promoPrice: 49.9,
      brandSlug: 'oboticario',
      categorySlug: 'corpo-e-banho',
      olfactoryFamily: OlfactoryFamily.FLORAL,
      topNotes: 'Cereja',
      heartNotes: 'Flor de Cerejeira',
      baseNotes: 'Almíscar',
      intensity: Intensity.SUAVE,
      isFeatured: false,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg',
          altText: 'Hidratante Corporal Cuide-se Bem',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98 (1).jpeg',
          altText: 'Hidratante Corporal detalhe',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: '200ml', sku: 'OB-HID-200', stockQuantity: 25 },
        { label: 'Refil', sku: 'OB-HID-REFIL', priceOverride: 39.9, stockQuantity: 30 },
      ],
    },
    {
      name: 'Batom Matte Nude',
      slug: 'batom-matte-nude',
      description:
        'Batom com acabamento matte aveludado e longa duração. Tom nude versátil para qualquer ocasião.',
      details: 'Textura cremosa de fácil aplicação que não resseca os lábios.',
      basePrice: 49.9,
      promoPrice: null,
      brandSlug: 'eudora',
      categorySlug: 'maquiagem',
      olfactoryFamily: OlfactoryFamily.FLORAL,
      topNotes: null,
      heartNotes: null,
      baseNotes: null,
      intensity: Intensity.SUAVE,
      isFeatured: false,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98 (2).jpeg',
          altText: 'Batom Matte Nude',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_997531ef09b97d98 (3).jpeg',
          altText: 'Batom Matte Nude detalhe',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: 'Único', sku: 'EU-BTM-UNI', stockQuantity: 40 },
      ],
    },
    {
      name: 'Kit Presente Erva Doce',
      slug: 'kit-presente-erva-doce',
      description:
        'Kit presenteável com perfume, hidratante e sabonete líquido da linha Erva Doce. Ideal para presentear com sofisticação.',
      details: 'Embalagem presenteável pronta para entregar em datas comemorativas.',
      basePrice: 129.9,
      promoPrice: 99.9,
      brandSlug: 'natura',
      categorySlug: 'kits-e-presentes',
      olfactoryFamily: OlfactoryFamily.FLORAL,
      topNotes: null,
      heartNotes: null,
      baseNotes: null,
      intensity: Intensity.SUAVE,
      isFeatured: true,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1.jpeg',
          altText: 'Kit Presente Erva Doce',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (1).jpeg',
          altText: 'Kit Presente Erva Doce em movimento',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: 'Kit', sku: 'NAT-KIT-UNI', stockQuantity: 18 },
      ],
    },
    {
      name: 'Body Splash Far Away',
      slug: 'body-splash-far-away',
      description:
        'Body Splash refrescante e frutal para perfumar o corpo após o banho. Leveza e frescor para o dia todo.',
      details:
        'Pirâmide olfativa frutal com frutas vermelhas no topo, frutas tropicais no corpo e almíscar no fundo.',
      basePrice: 79.9,
      promoPrice: 64.9,
      brandSlug: 'avon',
      categorySlug: 'corpo-e-banho',
      olfactoryFamily: OlfactoryFamily.FRUTAL,
      topNotes: 'Frutas Vermelhas',
      heartNotes: 'Frutas Tropicais',
      baseNotes: 'Almíscar',
      intensity: Intensity.SUAVE,
      isFeatured: false,
      images: [
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (2).jpeg',
          altText: 'Body Splash Far Away frente',
          isMain: true,
          sortOrder: 0,
        },
        {
          url: '/imagens/Gemini_Generated_Image_f1cd3260eaa5c5b1 (3).jpeg',
          altText: 'Body Splash Far Away detalhe editorial',
          isMain: false,
          sortOrder: 1,
        },
      ],
      variants: [
        { label: '200ml', sku: 'AV-BS-200', stockQuantity: 22 },
      ],
    },
  ];

  const productMap = new Map<string, string>();
  for (const prod of productsData) {
    const brandId = brandMap.get(prod.brandSlug)!;
    const categoryId = categoryMap.get(prod.categorySlug)!;
    const existing = await prisma.product.findUnique({ where: { slug: prod.slug } });

    if (existing) {
      productMap.set(prod.slug, existing.id);
      continue;
    }

    const created = await prisma.product.create({
      data: {
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        details: prod.details,
        basePrice: prod.basePrice,
        promoPrice: prod.promoPrice,
        brandId,
        categoryId,
        olfactoryFamily: prod.olfactoryFamily,
        topNotes: prod.topNotes,
        heartNotes: prod.heartNotes,
        baseNotes: prod.baseNotes,
        intensity: prod.intensity,
        isFeatured: prod.isFeatured,
        active: true,
        images: {
          create: prod.images,
        },
        variants: {
          create: prod.variants,
        },
      },
    });
    productMap.set(prod.slug, created.id);
  }

  // 5. Ritual com 3 hotspots (Perfume + Hidratante + Body Splash)
  const existingLookbook = await prisma.lookbook.findFirst({
    where: { title: 'Ritual Edclaudia Ribeiro' },
  });

  if (!existingLookbook) {
    const perfumeId = productMap.get('cuide-se-bem-flor-de-cerejeira')!;
    const hidratanteId = productMap.get('hidratante-corporal-cuide-se-bem')!;
    const splashId = productMap.get('body-splash-far-away')!;

    await prisma.lookbook.create({
      data: {
        title: 'Ritual Edclaudia Ribeiro',
        subtitle: 'Monte seu Ritual — Perfume + Hidratante + Body Splash. Clique nos pontos para levar o ritual completo.',
        imageUrl:
          '/imagens/Gemini_Generated_Image_997531ef09b97d98 (2).jpeg',
        active: true,
        items: {
          create: [
            { productId: perfumeId, posX: 42, posY: 30 },
            { productId: hidratanteId, posX: 50, posY: 45 },
            { productId: splashId, posX: 47, posY: 68 },
          ],
        },
      },
    });
  }

  // 6. Cupons de exemplo
  await prisma.coupon.upsert({
    where: { code: 'BEMVINDA10' },
    update: {},
    create: {
      code: 'BEMVINDA10',
      discountPercent: 10,
      active: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'EDCLAUDIA15' },
    update: {},
    create: {
      code: 'EDCLAUDIA15',
      discountPercent: 15,
      active: true,
      expiresAt: new Date('2027-12-31T23:59:59.000Z'),
    },
  });

  console.log('Seed concluído com sucesso! Admin: admin@edclaudiaribeiro.com.br / 123456');
}

main()
  .catch((e) => {
    console.error('Erro ao executar seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

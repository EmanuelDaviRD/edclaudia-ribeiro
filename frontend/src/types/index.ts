export type Role = 'CUSTOMER' | 'ADMIN';
export type OlfactoryFamily = 'FLORAL' | 'AMADEIRADO' | 'ORIENTAL' | 'FRUTAL';
export type Intensity = 'SUAVE' | 'MODERADA' | 'MARCANTE';
export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  cpf?: string | null;
  phone?: string | null;
  createdAt?: string;
  addresses?: Address[];
}

export interface Address {
  id: string;
  userId: string;
  cep: string;
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
  state: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  _count?: {
    products: number;
  };
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  altText?: string | null;
  isMain: boolean;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  label: string;
  priceOverride?: number | null;
  sku: string;
  stockQuantity: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  details?: string | null;
  basePrice: string | number;
  promoPrice?: string | number | null;
  brandId: string;
  categoryId: string;
  olfactoryFamily: OlfactoryFamily;
  topNotes?: string | null;
  heartNotes?: string | null;
  baseNotes?: string | null;
  intensity: Intensity;
  isFeatured: boolean;
  active: boolean;
  createdAt: string;
  brand?: Brand;
  category?: Category;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface PaginatedProducts {
  items: Product[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface LookbookItem {
  id: string;
  lookbookId: string;
  productId: string;
  posX: number;
  posY: number;
  product: Product;
}

export interface Lookbook {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  active: boolean;
  items: LookbookItem[];
}

export interface CouponInfo {
  id: string;
  code: string;
  discountPercent: number;
  expiresAt?: string | null;
}

export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl: string;
  variantId: string;
  label: string;
  unitPrice: number;
  basePrice: number;
  quantity: number;
  maxStock: number;
}

export interface OrderItem {
  id: string;
  quantity: number;
  unitPrice: string | number;
  variant: ProductVariant & {
    product: {
      id: string;
      name: string;
      slug: string;
      images: ProductImage[];
    };
  };
}

export interface Order {
  id: string;
  status: OrderStatus;
  subtotal: string | number;
  discountAmount: string | number;
  shippingCost: string | number;
  total: string | number;
  paymentMethod: string;
  externalPaymentId?: string | null;
  trackingCode?: string | null;
  checkoutUrl?: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    cpf?: string | null;
  };
  address: Address;
  coupon?: {
    id: string;
    code: string;
    discountPercent: string | number;
  } | null;
  items: OrderItem[];
}

export interface LowStockVariant extends ProductVariant {
  product: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface AdminSummary {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockVariants: LowStockVariant[];
}

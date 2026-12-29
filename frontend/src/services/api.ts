import {
  Address,
  AdminSummary,
  Brand,
  Category,
  CouponInfo,
  Intensity,
  Lookbook,
  OlfactoryFamily,
  Order,
  OrderStatus,
  PaginatedProducts,
  Product,
  ProductVariant,
  User,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3334/api').replace(/\/$/, '');

const TOKEN_KEY = 'edclaudia_ribeiro_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    // Desabilita cache do navegador para dados dinâmicos, evitando respostas 304 estaleiras.
    cache: options.cache ?? 'no-store',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro na requisição (${res.status})`);
  }
  return data as T;
}

export interface ProductQueryParams {
  category?: string;
  brand?: string;
  olfactoryFamily?: OlfactoryFamily;
  intensity?: Intensity;
  minPrice?: string | number;
  maxPrice?: string | number;
  search?: string;
  featured?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface ProductPayload {
  name: string;
  slug?: string;
  description: string;
  details?: string | null;
  basePrice: number;
  promoPrice?: number | null;
  brandId: string;
  categoryId: string;
  olfactoryFamily: OlfactoryFamily;
  topNotes?: string | null;
  heartNotes?: string | null;
  baseNotes?: string | null;
  intensity: Intensity;
  isFeatured?: boolean;
  active?: boolean;
  images?: Array<{ url: string; altText?: string | null; isMain?: boolean; sortOrder?: number }>;
  variants?: Array<{
    label: string;
    priceOverride?: number | null;
    sku: string;
    stockQuantity: number;
  }>;
}

export interface BrandPayload {
  name: string;
  slug?: string;
  imageUrl?: string | null;
  active?: boolean;
}

export interface LookbookPayload {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  active?: boolean;
  items?: Array<{ productId: string; posX: number; posY: number }>;
}

export const api = {
  // Brands
  getBrands: () => request<Brand[]>('/brands'),
  createBrand: (payload: BrandPayload) =>
    request<Brand>('/brands', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBrand: (id: string, payload: Partial<BrandPayload>) =>
    request<Brand>(`/brands/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteBrand: (id: string) =>
    request<void>(`/brands/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Categories
  getCategories: () => request<Category[]>('/categories'),
  createCategory: (payload: { name: string; slug?: string; imageUrl?: string | null }) =>
    request<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: string, payload: { name?: string; slug?: string; imageUrl?: string | null }) =>
    request<Category>(`/categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: string) =>
    request<void>(`/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Products
  getProducts: (params: ProductQueryParams = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    return request<PaginatedProducts>(`/products${query ? `?${query}` : ''}`);
  },
  getAllProductsAdmin: () =>
    request<PaginatedProducts>('/products?includeInactive=true&limit=100&sort=newest'),
  getProductBySlug: (slug: string) => request<Product>(`/products/${encodeURIComponent(slug)}`),
  createProduct: (payload: ProductPayload) =>
    request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (id: string, payload: Partial<ProductPayload>) =>
    request<Product>(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: string) =>
    request<void>(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  addVariant: (
    productId: string,
    payload: { label: string; priceOverride?: number | null; sku: string; stockQuantity: number }
  ) =>
    request<ProductVariant>(`/products/${encodeURIComponent(productId)}/variants`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateVariant: (
    variantId: string,
    payload: Partial<{ label: string; priceOverride?: number | null; sku: string; stockQuantity: number }>
  ) =>
    request<ProductVariant>(`/products/variants/${encodeURIComponent(variantId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteVariant: (variantId: string) =>
    request<void>(`/products/variants/${encodeURIComponent(variantId)}`, {
      method: 'DELETE',
    }),

  // Lookbooks
  getLookbooks: () => request<Lookbook[]>('/lookbooks'),
  getAllLookbooksAdmin: () => request<Lookbook[]>('/lookbooks?all=true'),
  createLookbook: (payload: LookbookPayload) =>
    request<Lookbook>('/lookbooks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLookbook: (id: string, payload: Partial<LookbookPayload>) =>
    request<Lookbook>(`/lookbooks/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLookbook: (id: string) =>
    request<void>(`/lookbooks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Auth
  register: (payload: { name: string; email: string; password: string; cpf?: string; phone?: string }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request<User>('/auth/me'),
  logout: () =>
    request<void>('/auth/logout', {
      method: 'POST',
    }),
  getAddresses: () => request<Address[]>('/auth/addresses'),
  createAddress: (payload: Omit<Address, 'id' | 'userId'>) =>
    request<Address>('/auth/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAddress: (id: string) =>
    request<void>(`/auth/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Orders & Coupons
  validateCoupon: (code: string) =>
    request<CouponInfo>('/orders/validate-coupon', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  createOrder: (payload: {
    addressId: string;
    paymentMethod: 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD';
    couponCode?: string | null;
    items: Array<{ productVariantId: string; quantity: number }>;
  }) =>
    request<{
      order: Order;
      payment: {
        qrCode?: string;
        qrCodeBase64?: string;
        ticketUrl?: string;
        initPoint?: string;
        sandboxInitPoint?: string;
        preferenceId?: string;
      } | null;
    }>(
      '/orders',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  syncPayment: (id: string, paymentId?: string) =>
    request<{
      orderId: string;
      status: string;
      mpStatus: string;
      message?: string;
      mpPaymentId?: string;
    }>(`/orders/${encodeURIComponent(id)}/sync-payment`, {
      method: 'POST',
      ...(paymentId ? { body: JSON.stringify({ paymentId }) } : {}),
    }),
  getMyOrders: () => request<Order[]>('/orders/my'),
  getAdminSummary: () => request<AdminSummary>('/orders/admin/summary'),
  getAllOrders: (status?: OrderStatus | '') =>
    request<Order[]>(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),

  // Admin: Customers
  getAdminCustomers: () =>
    request<Array<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      role: string;
      createdAt: string;
      orderCount: number;
    }>>('/users'),
  getAdminCustomerById: (id: string) =>
    request(`/users/${encodeURIComponent(id)}`),
  updateAdminCustomer: (id: string, payload: {
    name?: string;
    email?: string;
    phone?: string | null;
    cpf?: string | null;
  }) =>
    request(`/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  resetCustomerPassword: (id: string, newPassword: string) =>
    request<{ message: string }>(`/users/${encodeURIComponent(id)}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    }),
  deleteAdminCustomer: (id: string) =>
    request<void>(`/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  adminResetPassword: (payload: {
    email: string;
    recoveryCode: string;
    newPassword: string;
  }) =>
    request<{ message: string }>('/auth/admin/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (id: string, payload: { status?: OrderStatus; trackingCode?: string | null }) =>
    request<Order>(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteOrder: (id: string) =>
    request<void>(`/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

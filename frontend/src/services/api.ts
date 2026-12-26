import type {
  CartItem,
  KitchenProfile,
  MasterOrder,
  MenuItem,
  OrderStatus,
  PaymentMethod,
  PaymentOption,
  Review,
  SupportedLanguage,
  User,
  UserRole,
  WhatsAppNotificationLog,
} from '../types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5282'

export function getApiBaseUrl(): string {
  return API_BASE_URL
}

export function getActiveToken(): string {
  return localStorage.getItem('auth_token') || ''
}

export function clearSession(): void {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('auth_user')
}

export function getAuthHeaders(): HeadersInit {
  const token = getActiveToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text()
  const data = text ? JSON.parse(text) : {}
  if (!response.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${response.status})`)
  }
  return data as T
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function mapUserFromApi(u: any): User {
  const rawRole = String(u.role || 'customer').toLowerCase()
  const role: UserRole =
    rawRole.includes('admin') ? 'admin' : rawRole.includes('kitchen') ? 'kitchen' : 'customer'
  return {
    id: String(u.id),
    name: u.fullName || u.name || '',
    email: u.email || '',
    phone: u.phoneNumber || u.phone || '',
    whatsAppNumber: u.whatsAppNumber || u.phoneNumber || '',
    deliveryAddress: u.deliveryAddress || '',
    role,
    preferredLanguage: (u.preferredLanguage || 'ar') as SupportedLanguage,
    avatarUrl: u.avatarUrl || undefined,
    kitchenId: u.kitchenId || null,
    kitchenApprovalStatus: u.kitchenApprovalStatus || null,
  }
}

function mapStatusFromApi(raw: string): OrderStatus {
  const norm = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '')
  switch (norm) {
    case 'PENDINGAPPROVAL':
    case 'PENDING':
      return 'PENDING_APPROVAL'
    case 'AWAITINGPAYMENT':
    case 'ACCEPTED':
      return 'AWAITING_PAYMENT'
    case 'CONFIRMED':
      return 'CONFIRMED'
    case 'PREPARING':
      return 'PREPARING'
    case 'READYFORPICKUP':
      return 'READY_FOR_PICKUP'
    case 'OUTFORDELIVERY':
      return 'OUT_FOR_DELIVERY'
    case 'DELIVERED':
      return 'DELIVERED'
    case 'REJECTED':
      return 'REJECTED'
    case 'CANCELLED':
      return 'CANCELLED'
    default:
      return 'PENDING_APPROVAL'
  }
}

function mapStatusToApi(status: OrderStatus): string {
  switch (status) {
    case 'PENDING_APPROVAL': return 'PendingApproval'
    case 'AWAITING_PAYMENT': return 'AwaitingPayment'
    case 'CONFIRMED': return 'Confirmed'
    case 'PREPARING': return 'Preparing'
    case 'READY_FOR_PICKUP': return 'ReadyForPickup'
    case 'OUT_FOR_DELIVERY': return 'OutForDelivery'
    case 'DELIVERED': return 'Delivered'
    case 'REJECTED': return 'Rejected'
    case 'CANCELLED': return 'Cancelled'
  }
}

export function mapKitchenFromApi(k: any): { kitchen: KitchenProfile; items: MenuItem[] } {
  const businessName = safeJsonParse(k.businessNameJson, { ar: k.slug, en: k.slug, tr: k.slug })
  const description = safeJsonParse(k.descriptionJson, { ar: '', en: '', tr: '' })
  const theme = safeJsonParse(k.themeConfigJson, { primaryColor: '#6A2C2E', accentColor: '#D9BF77' })
  const gallery = safeJsonParse<string[]>(k.galleryMediaJson, [])
  const workingHours = safeJsonParse(k.workingHoursJson, {})

  const kitchen: KitchenProfile = {
    id: String(k.id),
    slug: k.slug || '',
    businessName,
    description,
    cuisineType: k.cuisineType || 'Homemade',
    logoUrl: k.logoUrl || '',
    bannerUrl: k.bannerUrl || '',
    galleryMedia: gallery,
    contactPhone: k.contactPhone || '',
    whatsappNumber: k.whatsAppNumber || k.contactPhone || '',
    ibanInfo: {
      bankName: k.ibanBankName || '',
      iban: k.ibanNumber || '',
      accountHolder: k.ibanAccountHolder || '',
    },
    city: k.city || 'İstanbul',
    district: k.district || '',
    addressDetails: k.addressDetails || '',
    deliverySettings: {
      allowsPickup: Boolean(k.allowsPickup ?? true),
      providesOwnDelivery: Boolean(k.providesOwnDelivery ?? true),
      deliveryRadiusKm: Number(k.deliveryRadiusKm ?? 12),
      minimumOrder: Number(k.minimumOrder ?? 200),
      deliveryFee: Number(k.deliveryFee ?? 35),
      estimatedPrepTimeMinutes: Number(k.estimatedPrepTimeMinutes ?? 40),
    },
    depositPercentage: Number(k.depositPercentage ?? 30),
    themeConfig: {
      primaryColor: theme.primaryColor || '#6A2C2E',
      accentColor: theme.accentColor || '#D9BF77',
      heroBannerStyle: 'full_height',
      cardStyle: 'rounded_elevated',
    },
    workingHours,
    rating: Number(k.rating ?? 4.8),
    reviewCount: Number(k.reviewCount ?? 0),
    isVerified: Boolean(k.isVerified),
    approvalStatus: (k.approvalStatus || (k.isVerified ? 'Approved' : 'Pending')) as any,
    isAvailable: k.isAvailable !== undefined ? Boolean(k.isAvailable) : true,
    isActive: k.isActive !== undefined ? Boolean(k.isActive) : true,
    isFrozen: Boolean(k.isFrozen),
    subscriptionStatus: (k.subscriptionStatus || 'Active') as any,
    subscriptionStartDate: k.subscriptionStartDate || null,
    subscriptionEndDate: k.subscriptionEndDate || null,
    subscriptionMonthlyFee: Number(k.subscriptionMonthlyFee ?? 500),
  }

  const items: MenuItem[] = Array.isArray(k.menuItems)
    ? k.menuItems.map((m: any) => ({
        id: String(m.id),
        kitchenId: String(m.kitchenId || k.id),
        categoryId: m.categoryId || 'main',
        name: safeJsonParse(m.nameJson, { ar: '', en: '', tr: '' }),
        description: safeJsonParse(m.descriptionJson, { ar: '', en: '', tr: '' }),
        price: Number(m.price ?? 0),
        discountPrice: m.discountPrice != null ? Number(m.discountPrice) : undefined,
        imageUrl: m.imageUrl || '',
        isAvailable: m.isAvailable !== undefined ? Boolean(m.isAvailable) : true,
        preparationLeadTimeHours: m.preparationLeadTimeHours ?? undefined,
        dietaryTags: safeJsonParse<string[]>(m.dietaryTagsJson, []),
      }))
    : []

  return { kitchen, items }
}

export function mapOrderFromApi(o: any): MasterOrder {
  const paymentStatusRaw = String(o.paymentStatus || 'Pending').toUpperCase()
  const paymentStatus =
    paymentStatusRaw === 'DEPOSITPAID'
      ? 'DEPOSIT_PAID'
      : paymentStatusRaw === 'PAID'
      ? 'PAID'
      : paymentStatusRaw === 'AWAITINGVERIFICATION'
      ? 'AWAITING_VERIFICATION'
      : paymentStatusRaw === 'FAILED'
      ? 'FAILED'
      : 'PENDING'

  return {
    id: String(o.id),
    orderNumber: o.orderNumber || '',
    customerId: String(o.customerId || ''),
    customerName: o.customerName || '',
    customerPhone: o.customerPhone || '',
    customerWhatsApp: o.customerWhatsApp || o.customerPhone || '',
    deliveryAddress: o.deliveryAddress || '',
    deliveryNotes: o.deliveryNotes || '',
    paymentMethod: (String(o.paymentMethod || 'IbanTransfer').toUpperCase().includes('CASH')
      ? 'CASH_ON_DELIVERY'
      : String(o.paymentMethod || '').toUpperCase().includes('CARD')
      ? 'CREDIT_CARD_IYZICO'
      : 'IBAN_TRANSFER') as PaymentMethod,
    paymentOption: (String(o.paymentOption || '').toUpperCase().includes('FULL')
      ? 'FULL_AMOUNT'
      : 'DEPOSIT') as PaymentOption,
    paymentStatus,
    paymentReceiptUrl: o.paymentReceiptUrl || undefined,
    depositAmount: Number(o.depositAmount ?? 0),
    paidAmount: Number(o.paidAmount ?? 0),
    grandTotal: Number(o.grandTotal ?? 0),
    cancellationRequested: Boolean(o.cancellationRequested),
    cancellationReason: o.cancellationReason || undefined,
    cancellationRequestedAt: o.cancellationRequestedAt || undefined,
    createdAt: o.createdAt || new Date().toISOString(),
    subOrders: Array.isArray(o.subOrders)
      ? o.subOrders.map((s: any) => ({
          id: String(s.id),
          kitchenId: String(s.kitchenId),
          kitchenName: s.kitchenName || '',
          orderType: (String(s.orderType || '').toUpperCase().includes('RECURRING')
            ? 'RECURRING_PREORDER'
            : String(s.orderType || '').toUpperCase().includes('SCHEDULED')
            ? 'SCHEDULED_PREORDER'
            : 'IMMEDIATE') as any,
          scheduledDateTime: s.scheduledDateTime || undefined,
          recurringScheduleText: s.recurringScheduleText || undefined,
          status: mapStatusFromApi(s.status),
          subtotal: Number(s.subtotal ?? 0),
          deliveryFee: Number(s.deliveryFee ?? 0),
          total: Number(s.total ?? 0),
          kitchenNotes: s.kitchenNotes || undefined,
          items: Array.isArray(s.items)
            ? s.items.map((it: any) => ({
                id: String(it.id),
                kitchenId: String(s.kitchenId),
                kitchenName: s.kitchenName || '',
                quantity: Number(it.quantity ?? 1),
                specialInstructions: it.specialInstructions || '',
                menuItem: {
                  id: String(it.menuItemId),
                  kitchenId: String(s.kitchenId),
                  categoryId: 'main',
                  name: { ar: it.itemName, en: it.itemName, tr: it.itemName },
                  description: { ar: '', en: '', tr: '' },
                  price: Number(it.unitPrice ?? 0),
                  imageUrl: '',
                  isAvailable: true,
                  dietaryTags: [],
                },
              }))
            : [],
        }))
      : [],
  }
}

// ==================== AUTH & PROFILE ====================

export async function loginUnified(email: string, password: string): Promise<{ token: string; user: User }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  })
  const data = await parseResponse<any>(response)
  const user = mapUserFromApi(data.user)
  localStorage.setItem('auth_token', data.token)
  localStorage.setItem('auth_user', JSON.stringify(user))
  return { token: data.token, user }
}

export async function registerUser(payload: {
  email: string
  password: string
  fullName: string
  phoneNumber: string
  whatsAppNumber?: string
  deliveryAddress?: string
  preferredLanguage?: string
  applyAsKitchen?: boolean
  kitchenBusinessName?: string
  kitchenDescription?: string
  cuisineType?: string
  city?: string
  district?: string
}): Promise<{ token: string; user: User; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await parseResponse<any>(response)
  const user = mapUserFromApi(data.user)
  localStorage.setItem('auth_token', data.token)
  localStorage.setItem('auth_user', JSON.stringify(user))
  return { token: data.token, user, message: data.message || '' }
}

export async function fetchMyProfile(): Promise<User> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: getAuthHeaders(),
  })
  const data = await parseResponse<any>(response)
  const user = mapUserFromApi(data)
  localStorage.setItem('auth_user', JSON.stringify(user))
  return user
}

export async function updateMyProfile(payload: {
  fullName: string
  phoneNumber: string
  whatsAppNumber: string
  deliveryAddress: string
  preferredLanguage: SupportedLanguage
}): Promise<User> {
  const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  const data = await parseResponse<any>(response)
  const user = mapUserFromApi(data.user)
  localStorage.setItem('auth_user', JSON.stringify(user))
  return user
}

export async function changeMyPassword(currentPassword: string, newPassword: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ currentPassword, newPassword }),
  })
  const data = await parseResponse<any>(response)
  return data.message || 'Password updated'
}

// ==================== KITCHENS ====================

export async function fetchKitchensFromDb(): Promise<{ kitchens: KitchenProfile[]; menuItems: MenuItem[] }> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  const kitchens: KitchenProfile[] = []
  const menuItems: MenuItem[] = []
  for (const k of raw) {
    const mapped = mapKitchenFromApi(k)
    kitchens.push(mapped.kitchen)
    menuItems.push(...mapped.items)
  }
  return { kitchens, menuItems }
}

export async function fetchAllKitchensForAdmin(): Promise<{ kitchens: KitchenProfile[]; menuItems: MenuItem[] }> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/all`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  const kitchens: KitchenProfile[] = []
  const menuItems: MenuItem[] = []
  for (const k of raw) {
    const mapped = mapKitchenFromApi(k)
    kitchens.push(mapped.kitchen)
    menuItems.push(...mapped.items)
  }
  return { kitchens, menuItems }
}

export async function setKitchenAvailability(kitchenId: string, isAvailable: boolean): Promise<{ isAvailable: boolean }> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}/availability`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ isAvailable }),
  })
  return await parseResponse(response)
}

export async function approveKitchenByAdmin(kitchenId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}/approve`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  })
  await parseResponse(response)
}

export async function rejectKitchenByAdmin(kitchenId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}/reject`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  })
  await parseResponse(response)
}

export async function fetchMyKitchenFromDb(): Promise<{ kitchen: KitchenProfile; items: MenuItem[] }> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/mine`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any>(response)
  return mapKitchenFromApi(raw)
}

export async function addKitchenByAdmin(payload: {
  businessName: string
  ownerName: string
  ownerEmail: string
  ownerPassword: string
  phoneNumber: string
  city?: string
  district?: string
  cuisineType?: string
  subscriptionMonthlyFee?: number
  subscriptionDays?: number
}): Promise<KitchenProfile> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  const data = await parseResponse<any>(response)
  return mapKitchenFromApi(data.kitchen).kitchen
}

export async function deleteKitchenByAdmin(kitchenId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  await parseResponse(response)
}

export async function freezeKitchenByAdmin(kitchenId: string): Promise<KitchenProfile> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}/freeze`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  })
  const data = await parseResponse<any>(response)
  return mapKitchenFromApi(data.kitchen).kitchen
}

export async function unfreezeKitchenByAdmin(kitchenId: string): Promise<KitchenProfile> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}/unfreeze`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  })
  const data = await parseResponse<any>(response)
  return mapKitchenFromApi(data.kitchen).kitchen
}

export async function payKitchenSubscriptionByCard(
  kitchenId: string,
  card: { cardHolderName: string; cardNumber: string; expiry: string; cvc: string }
): Promise<{ message: string; kitchen: KitchenProfile }> {
  const response = await fetch(`${API_BASE_URL}/api/kitchens/${kitchenId}/subscription/pay-card`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(card),
  })
  const data = await parseResponse<any>(response)
  return { message: data.message, kitchen: mapKitchenFromApi(data.kitchen).kitchen }
}

// ==================== ORDERS & TRACKING ====================

export async function createOrderInDb(payload: {
  kitchenId: string
  kitchenName: string
  customerName: string
  customerPhone: string
  customerWhatsApp?: string
  deliveryAddress: string
  deliveryNotes?: string
  orderType: string
  scheduledDateTime?: string
  recurringScheduleText?: string
  paymentMethod: string
  paymentOption: string
  items: { menuItemId: string; itemName: string; quantity: number; specialInstructions?: string }[]
}): Promise<{ order: MasterOrder; whatsAppNotification?: WhatsAppNotificationLog }> {
  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  const data = await parseResponse<any>(response)
  return {
    order: mapOrderFromApi(data.order),
    whatsAppNotification: data.whatsAppNotification,
  }
}

export async function fetchMyOrdersFromDb(): Promise<MasterOrder[]> {
  const response = await fetch(`${API_BASE_URL}/api/orders/my`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  return raw.map(mapOrderFromApi)
}

export async function fetchKitchenOrdersFromDb(kitchenId: string): Promise<MasterOrder[]> {
  const response = await fetch(`${API_BASE_URL}/api/orders/kitchen/${kitchenId}`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  return raw.map(mapOrderFromApi)
}

export async function fetchAllOrdersForAdmin(): Promise<MasterOrder[]> {
  const response = await fetch(`${API_BASE_URL}/api/orders/all`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  return raw.map(mapOrderFromApi)
}

export async function fetchOrderTrackingDetails(orderId: string): Promise<{
  order: MasterOrder
  notifications: WhatsAppNotificationLog[]
  reviews: Review[]
}> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}`, {
    headers: getAuthHeaders(),
  })
  const data = await parseResponse<any>(response)
  return {
    order: mapOrderFromApi(data.order),
    notifications: data.notifications || [],
    reviews: data.reviews || [],
  }
}

export async function approveOrderByKitchen(
  orderId: string,
  customDepositAmount?: number,
  kitchenNotes?: string
): Promise<{ order: MasterOrder; whatsAppNotification?: WhatsAppNotificationLog }> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/approve`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ customDepositAmount, kitchenNotes }),
  })
  const data = await parseResponse<any>(response)
  return { order: mapOrderFromApi(data.order), whatsAppNotification: data.whatsAppNotification }
}

export async function rejectOrderByKitchen(orderId: string, kitchenNotes?: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/reject`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ kitchenNotes }),
  })
  await parseResponse(response)
}

export async function payOrderInDb(
  orderId: string,
  paymentOption: 'Deposit' | 'FullAmount',
  paymentMethod: 'IbanTransfer' | 'CreditCardIyzico' | 'CashOnDelivery',
  options?: {
    receiptUrl?: string
    cardHolderName?: string
    cardNumber?: string
    cardExpiry?: string
    cardCvc?: string
  }
): Promise<{ order: MasterOrder; whatsAppNotification?: WhatsAppNotificationLog }> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/pay`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      paymentOption,
      paymentMethod,
      receiptUrl: options?.receiptUrl,
      cardHolderName: options?.cardHolderName,
      cardNumber: options?.cardNumber,
      cardExpiry: options?.cardExpiry,
      cardCvc: options?.cardCvc,
    }),
  })
  const data = await parseResponse<any>(response)
  return { order: mapOrderFromApi(data.order), whatsAppNotification: data.whatsAppNotification }
}

export async function cancelOrRequestCancelOrder(
  orderId: string,
  reason?: string
): Promise<{ cancelledDirectly: boolean; message: string; order: MasterOrder }> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/cancel`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ reason }),
  })
  const data = await parseResponse<any>(response)
  return {
    cancelledDirectly: Boolean(data.cancelledDirectly),
    message: data.message,
    order: mapOrderFromApi(data.order),
  }
}

export async function resolveCancellationByKitchen(
  orderId: string,
  approveCancel: boolean
): Promise<{ message: string; order: MasterOrder }> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/resolve-cancel`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ approveCancel }),
  })
  const data = await parseResponse<any>(response)
  return { message: data.message, order: mapOrderFromApi(data.order) }
}

export async function updateSubOrderStatusInDb(
  masterId: string,
  subId: string,
  newStatus: OrderStatus
): Promise<{ status: string; whatsAppNotification?: WhatsAppNotificationLog }> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${masterId}/subs/${subId}/status`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ newStatus: mapStatusToApi(newStatus) }),
  })
  return await parseResponse(response)
}

// ==================== REVIEWS ====================

export async function fetchReviewsFromDb(kitchenId?: string): Promise<Review[]> {
  const url = kitchenId ? `${API_BASE_URL}/api/reviews?kitchenId=${kitchenId}` : `${API_BASE_URL}/api/reviews`
  const response = await fetch(url, { headers: getAuthHeaders() })
  return await parseResponse<Review[]>(response)
}

export async function submitOrderReviewInDb(payload: {
  orderId?: string
  kitchenId: string
  rating: number
  comment: string
}): Promise<Review> {
  const response = await fetch(`${API_BASE_URL}/api/reviews`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  return await parseResponse<Review>(response)
}

export async function uploadImageToBackend(base64Data: string) {
  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ base64Data }),
  })
  return await parseResponse<any>(response)
}

// ==================== PER-ACCOUNT CART ====================

function mapCartFromApi(raw: any[]): CartItem[] {
  return (raw || []).map((c: any) => ({
    id: String(c.id),
    kitchenId: String(c.kitchenId),
    kitchenName: c.kitchenName || '',
    quantity: Number(c.quantity ?? 1),
    specialInstructions: c.specialInstructions || '',
    menuItem: {
      id: String(c.menuItem?.id),
      kitchenId: String(c.menuItem?.kitchenId || c.kitchenId),
      categoryId: c.menuItem?.categoryId || 'main',
      name: safeJsonParse(c.menuItem?.nameJson, { ar: '', en: '', tr: '' }),
      description: safeJsonParse(c.menuItem?.descriptionJson, { ar: '', en: '', tr: '' }),
      price: Number(c.menuItem?.price ?? 0),
      discountPrice: c.menuItem?.discountPrice != null ? Number(c.menuItem.discountPrice) : undefined,
      imageUrl: c.menuItem?.imageUrl || '',
      isAvailable: c.menuItem?.isAvailable !== undefined ? Boolean(c.menuItem.isAvailable) : true,
      preparationLeadTimeHours: c.menuItem?.preparationLeadTimeHours ?? undefined,
      dietaryTags: safeJsonParse<string[]>(c.menuItem?.dietaryTagsJson, []),
    },
  }))
}

export async function fetchMyCartFromDb(): Promise<CartItem[]> {
  const response = await fetch(`${API_BASE_URL}/api/cart`, {
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  return mapCartFromApi(raw)
}

export async function addCartItemToDb(payload: {
  kitchenId: string
  kitchenName: string
  menuItemId: string
  quantity?: number
  replaceKitchen?: boolean
}): Promise<CartItem[]> {
  const response = await fetch(`${API_BASE_URL}/api/cart/items`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  const raw = await parseResponse<any[]>(response)
  return mapCartFromApi(raw)
}

export async function updateCartItemQtyInDb(cartItemId: string, quantity: number): Promise<CartItem[]> {
  const response = await fetch(`${API_BASE_URL}/api/cart/items/${cartItemId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ quantity }),
  })
  const raw = await parseResponse<any[]>(response)
  return mapCartFromApi(raw)
}

export async function removeCartItemInDb(cartItemId: string): Promise<CartItem[]> {
  const response = await fetch(`${API_BASE_URL}/api/cart/items/${cartItemId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  const raw = await parseResponse<any[]>(response)
  return mapCartFromApi(raw)
}

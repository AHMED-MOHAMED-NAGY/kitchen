export type SupportedLanguage = 'ar' | 'en' | 'tr'

export type UserRole = 'customer' | 'kitchen' | 'admin'

export interface LocalizedString {
  ar: string
  en: string
  tr: string
}

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  preferredLanguage: SupportedLanguage
  avatarUrl?: string
}

export interface IbanInfo {
  bankName: string
  iban: string
  accountHolder: string
}

export interface DeliverySettings {
  allowsPickup: boolean
  providesOwnDelivery: boolean
  deliveryRadiusKm: number
  minimumOrder: number
  deliveryFee: number
  estimatedPrepTimeMinutes: number
}

export interface KitchenThemeConfig {
  primaryColor: string
  accentColor: string
  heroBannerStyle: 'full_height' | 'compact' | 'split'
  cardStyle: 'rounded_elevated' | 'glassmorphism' | 'minimal'
}

export interface WorkingDayHours {
  isOpen: boolean
  openTime: string
  closeTime: string
}

export interface KitchenProfile {
  id: string
  slug: string
  businessName: LocalizedString
  description: LocalizedString
  cuisineType: string
  logoUrl: string
  bannerUrl: string
  galleryMedia: string[]
  contactPhone: string
  whatsappNumber: string
  ibanInfo: IbanInfo
  city: string
  district: string
  addressDetails: string
  deliverySettings: DeliverySettings
  themeConfig: KitchenThemeConfig
  workingHours: {
    [key: string]: WorkingDayHours
  }
  rating: number
  reviewCount: number
  isVerified: boolean
  isActive: boolean
}

export interface MenuCategory {
  id: string
  kitchenId: string
  name: LocalizedString
  sortOrder: number
}

export interface MenuItem {
  id: string
  kitchenId: string
  categoryId: string
  name: LocalizedString
  description: LocalizedString
  price: number
  discountPrice?: number
  imageUrl: string
  isAvailable: boolean
  preparationLeadTimeHours?: number // For advance pre-orders
  dietaryTags: string[] // e.g. ['halal', 'vegetarian', 'homemade', 'gluten_free']
}

export interface CartItem {
  id: string
  menuItem: MenuItem
  kitchenId: string
  kitchenName: string
  quantity: number
  specialInstructions?: string
}

export type OrderType = 'IMMEDIATE' | 'SCHEDULED_PREORDER' | 'RECURRING_PREORDER'

export type OrderStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'

export type PaymentMethod = 'CASH_ON_DELIVERY' | 'IBAN_TRANSFER' | 'CREDIT_CARD_IYZICO'

export type PaymentStatus = 'PENDING' | 'AWAITING_VERIFICATION' | 'PAID' | 'FAILED'

export interface SubOrder {
  id: string
  kitchenId: string
  kitchenName: string
  items: CartItem[]
  orderType: OrderType
  scheduledDateTime?: string
  recurringScheduleText?: string
  status: OrderStatus
  subtotal: number
  deliveryFee: number
  total: number
  kitchenNotes?: string
}

export interface MasterOrder {
  id: string
  orderNumber: string
  customerId: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  deliveryNotes?: string
  subOrders: SubOrder[]
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  paymentReceiptUrl?: string
  grandTotal: number
  createdAt: string
}

export interface Review {
  id: string
  kitchenId: string
  customerId: string
  customerName: string
  customerAvatar?: string
  rating: number
  comment: string
  createdAt: string
  kitchenReply?: string
}

export interface NotificationItem {
  id: string
  userId: string
  title: string
  message: string
  type: 'order' | 'system' | 'promotion'
  isRead: boolean
  createdAt: string
  actionUrl?: string
}

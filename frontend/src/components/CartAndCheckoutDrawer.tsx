import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  X,
  Trash2,
  Plus,
  Minus,
  Store,
  Calendar,
  Repeat,
  CheckCircle2,
  MessageCircle,
  AlertTriangle,
  Lock,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import type {
  CartItem,
  KitchenProfile,
  OrderType,
  PaymentMethod,
  MasterOrder,
  SupportedLanguage,
  User,
  WhatsAppNotificationLog,
} from '../types'
import { kitchenAudio } from '../lib/audioAlarm'
import { createOrderInDb } from '../services/api'
import { validatePhone, validateSafeText } from '../lib/security'

interface CartAndCheckoutDrawerProps {
  isOpen: boolean
  onClose: () => void
  cartItems: CartItem[]
  kitchens: KitchenProfile[]
  currentUser: User | null
  onOpenAuthModal: () => void
  onUpdateQuantity: (itemId: string, change: number) => void
  onRemoveItem: (itemId: string) => void
  onOrderPlaced: (newOrder: MasterOrder) => void
  onGoToMyOrders: () => void
}

export const CartAndCheckoutDrawer: React.FC<CartAndCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  kitchens,
  currentUser,
  onOpenAuthModal,
  onUpdateQuantity,
  onRemoveItem,
  onOrderPlaced,
  onGoToMyOrders,
}) => {
  const { i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart')
  const [orderType, setOrderType] = useState<OrderType>('IMMEDIATE')
  const [scheduledDate, setScheduledDate] = useState('2026-12-20T13:00')
  const [recurringDays, setRecurringDays] = useState('كل إثنين وخميس الساعة 1:00 ظهراً')

  const [customerName, setCustomerName] = useState(currentUser?.name || '')
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '')
  const [deliveryAddress, setDeliveryAddress] = useState(currentUser?.deliveryAddress || '')
  const [deliveryNotes, setDeliveryNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('IBAN_TRANSFER')
  const [paymentOption, setPaymentOption] = useState<'Deposit' | 'FullAmount'>('Deposit')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [createdOrder, setCreatedOrder] = useState<MasterOrder | null>(null)
  const [waNotification, setWaNotification] = useState<WhatsAppNotificationLog | null>(null)

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name)
      setCustomerPhone((prev) => prev || currentUser.phone)
      setDeliveryAddress((prev) => prev || currentUser.deliveryAddress || '')
    }
  }, [currentUser])

  if (!isOpen) return null

  // Single-kitchen cart (structured cleanly to scale later)
  const activeKitchenId = cartItems[0]?.kitchenId
  const activeKitchen = kitchens.find((k) => k.id === activeKitchenId)

  const subtotal = cartItems.reduce(
    (sum, item) => sum + (item.menuItem.discountPrice || item.menuItem.price) * item.quantity,
    0
  )
  const deliveryFee = activeKitchen?.deliverySettings.deliveryFee || 0
  const grandTotal = subtotal + deliveryFee
  const depositPct = activeKitchen?.depositPercentage || 30
  const depositAmount = Math.round(grandTotal * (depositPct / 100) * 100) / 100

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!currentUser) {
      onOpenAuthModal()
      return
    }
    if (!activeKitchen) return setError('لا يوجد مطبخ محدد في السلة.')
    if (!activeKitchen.isAvailable) return setError('هذا المطبخ غير متاح حالياً لاستقبال الطلبات.')

    const nameErr = validateSafeText(customerName, 'الاسم', 2, 150)
    if (nameErr) return setError(nameErr)
    const phoneErr = validatePhone(customerPhone)
    if (phoneErr) return setError(phoneErr)
    const addrErr = validateSafeText(deliveryAddress, 'عنوان التوصيل', 5, 500)
    if (addrErr) return setError(addrErr)
    const notesErr = validateSafeText(deliveryNotes, 'ملاحظات التوصيل', 0, 500)
    if (notesErr) return setError(notesErr)

    setSubmitting(true)
    try {
      const apiOrderType =
        orderType === 'SCHEDULED_PREORDER'
          ? 'ScheduledPreorder'
          : orderType === 'RECURRING_PREORDER'
          ? 'RecurringPreorder'
          : 'Immediate'

      const apiPayMethod =
        paymentMethod === 'CASH_ON_DELIVERY'
          ? 'CashOnDelivery'
          : paymentMethod === 'CREDIT_CARD_IYZICO'
          ? 'CreditCardIyzico'
          : 'IbanTransfer'

      const { order, whatsAppNotification } = await createOrderInDb({
        kitchenId: activeKitchen.id,
        kitchenName: activeKitchen.businessName[currentLang] || activeKitchen.businessName.ar,
        customerName,
        customerPhone,
        customerWhatsApp: currentUser.whatsAppNumber || customerPhone,
        deliveryAddress,
        deliveryNotes,
        orderType: apiOrderType,
        scheduledDateTime: orderType === 'SCHEDULED_PREORDER' ? scheduledDate : undefined,
        recurringScheduleText: orderType === 'RECURRING_PREORDER' ? recurringDays : undefined,
        paymentMethod: apiPayMethod,
        paymentOption,
        items: cartItems.map((ci) => ({
          menuItemId: ci.menuItem.id,
          itemName: ci.menuItem.name[currentLang] || ci.menuItem.name.ar,
          quantity: ci.quantity,
          specialInstructions: ci.specialInstructions || '',
        })),
      })

      setCreatedOrder(order)
      setWaNotification(whatsAppNotification || null)
      onOrderPlaced(order)
      kitchenAudio.playSuccessPing()
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } })
      setStep('success')
    } catch (err: any) {
      setError(err?.message || 'فشل إرسال الطلب. تأكد من اتصالك بالخادم وتسجيل دخولك.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-[#FBF7F2] dark:bg-[#1E0C0D] h-full flex flex-col shadow-2xl border-s border-[#D9BF77]/40">
        {/* Header */}
        <div className="p-5 border-b border-[#D9BF77]/30 flex items-center justify-between">
          <div>
            <h2 className="font-black text-lg text-[#2B1414] dark:text-[#F5EDE4]">
              {step === 'cart' ? 'سلة الطلب (مطبخ واحد)' : step === 'checkout' ? 'إرسال الطلب للمطبخ' : 'تم إرسال الطلب بنجاح'}
            </h2>
            {activeKitchen && step !== 'success' && (
              <p className="text-xs text-[#6A2C2E] dark:text-[#D9BF77] font-bold flex items-center gap-1 mt-0.5">
                <Store className="w-3.5 h-3.5" />
                <span>{activeKitchen.businessName[currentLang]}</span>
              </p>
            )}
          </div>
          <button
            onClick={() => { setStep('cart'); onClose() }}
            className="p-2 rounded-xl hover:bg-[#F0E5D8] dark:hover:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'cart' && (
            <>
              {cartItems.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#6A2C2E]/70 dark:text-[#D9BF77]/70">
                  سلة التسوق فارغة. اختر أطباقك من مطبخ واحد متاح.
                </div>
              ) : (
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#2B1414] dark:text-[#F5EDE4] truncate">
                          {item.menuItem.name[currentLang]}
                        </div>
                        <div className="text-xs font-bold text-[#A45B3D]">
                          {(item.menuItem.discountPrice || item.menuItem.price) * item.quantity} ₺
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="p-1.5 rounded-lg bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-black">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="p-1.5 rounded-lg bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="p-4 rounded-2xl bg-[#F0E5D8]/70 dark:bg-[#2A1112] border border-[#D9BF77]/50 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span>المجموع الفرعي</span>
                      <span className="font-bold">{subtotal} ₺</span>
                    </div>
                    <div className="flex justify-between">
                      <span>رسوم التوصيل</span>
                      <span className="font-bold">{deliveryFee} ₺</span>
                    </div>
                    <div className="flex justify-between text-sm font-black text-[#6A2C2E] dark:text-[#D9BF77] pt-2 border-t border-[#D9BF77]/40">
                      <span>الإجمالي</span>
                      <span>{grandTotal} ₺</span>
                    </div>
                    <p className="text-[11px] text-[#6A2C2E]/80 dark:text-[#D9BF77]/80 pt-1">
                      ℹ️ بعد موافقة المطبخ على طلبك، ستتمكن من تأكيده بدفع العربون ({depositAmount} ₺) أو المبلغ الكامل.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-3.5">
              {!currentUser && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-xs font-bold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-4 h-4" />
                    يجب تسجيل الدخول أولاً لإرسال الطلب
                  </span>
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="px-3 py-1.5 rounded-lg bg-[#6A2C2E] text-white"
                  >
                    دخول
                  </button>
                </div>
              )}

              {/* Order Type */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'IMMEDIATE', label: 'فوري', icon: <Store className="w-3.5 h-3.5" /> },
                  { id: 'SCHEDULED_PREORDER', label: 'مجدول', icon: <Calendar className="w-3.5 h-3.5" /> },
                  { id: 'RECURRING_PREORDER', label: 'أسبوعي', icon: <Repeat className="w-3.5 h-3.5" /> },
                ].map((ot) => (
                  <button
                    key={ot.id}
                    type="button"
                    onClick={() => setOrderType(ot.id as OrderType)}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 ${
                      orderType === ot.id
                        ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                        : 'bg-white dark:bg-[#2A1112] border-[#D9BF77]/40'
                    }`}
                  >
                    {ot.icon}
                    <span>{ot.label}</span>
                  </button>
                ))}
              </div>

              {orderType === 'SCHEDULED_PREORDER' && (
                <input
                  type="datetime-local"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 text-xs"
                />
              )}

              {orderType === 'RECURRING_PREORDER' && (
                <input
                  type="text"
                  value={recurringDays}
                  onChange={(e) => setRecurringDays(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 text-xs"
                />
              )}

              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="الاسم الكامل"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 text-xs"
              />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="رقم الهاتف / واتساب (+905551234567)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 text-xs"
              />
              <input
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="عنوان التوصيل بالتفصيل"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 text-xs"
              />
              <textarea
                rows={2}
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="ملاحظات للمطبخ أو المندوب (اختياري)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#2A1112] border border-[#D9BF77]/40 text-xs"
              />

              <div className="space-y-2 p-3.5 rounded-2xl bg-[#F0E5D8]/60 dark:bg-[#2A1112] border border-[#D9BF77]/40">
                <div className="text-xs font-extrabold text-[#6A2C2E] dark:text-[#D9BF77]">
                  خيار التأكيد المفضل بعد موافقة المطبخ:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentOption('Deposit')}
                    className={`p-2 rounded-xl text-xs font-bold border ${
                      paymentOption === 'Deposit'
                        ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                        : 'bg-white dark:bg-[#16090A] border-[#D9BF77]/40'
                    }`}
                  >
                    عربون ({depositPct}% = {depositAmount} ₺)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentOption('FullAmount')}
                    className={`p-2 rounded-xl text-xs font-bold border ${
                      paymentOption === 'FullAmount'
                        ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                        : 'bg-white dark:bg-[#16090A] border-[#D9BF77]/40'
                    }`}
                  >
                    المبلغ الكامل ({grandTotal} ₺)
                  </button>
                </div>

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/40 text-xs font-bold"
                >
                  <option value="IBAN_TRANSFER">تحويل بنكي (IBAN)</option>
                  <option value="CREDIT_CARD_IYZICO">بطاقة بنكية (Online)</option>
                  <option value="CASH_ON_DELIVERY">الدفع عند الاستلام (بعد العربون)</option>
                </select>
              </div>
            </form>
          )}

          {step === 'success' && createdOrder && (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <h3 className="text-xl font-black text-[#2B1414] dark:text-[#F5EDE4]">
                تم إرسال طلبك #{createdOrder.orderNumber}
              </h3>
              <p className="text-xs text-[#6A2C2E]/80 dark:text-[#D9BF77]/80 leading-relaxed">
                طلبك الآن بانتظار موافقة المطبخ. فور الموافقة سيصلك إشعار واتساب لتأكيد الطلب بدفع العربون ({createdOrder.depositAmount} ₺) أو المبلغ الكامل.
              </p>

              {waNotification?.whatsAppDeepLink && (
                <a
                  href={waNotification.whatsAppDeepLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>فتح إشعار واتساب المطبخ</span>
                </a>
              )}

              <div>
                <button
                  onClick={() => {
                    setStep('cart')
                    onClose()
                    onGoToMyOrders()
                  }}
                  className="w-full py-3 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-extrabold"
                >
                  الانتقال إلى طلباتي وتتبع الطلب
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step !== 'success' && cartItems.length > 0 && (
          <div className="p-5 border-t border-[#D9BF77]/30 flex gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="px-4 py-3 rounded-xl bg-[#F0E5D8] dark:bg-[#2A1112] text-xs font-bold"
              >
                رجوع
              </button>
            )}
            {step === 'cart' ? (
              <button
                onClick={() => setStep('checkout')}
                className="flex-1 py-3 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-sm font-extrabold"
              >
                المتابعة لإرسال الطلب ({grandTotal} ₺)
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="flex-1 py-3 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-sm font-extrabold disabled:opacity-60"
              >
                {submitting ? 'جاري الإرسال...' : 'إرسال الطلب للمطبخ للموافقة'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

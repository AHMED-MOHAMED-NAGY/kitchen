import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  Bike, 
  Store, 
  CreditCard, 
  Banknote, 
  Calendar, 
  Repeat, 
  Sparkles, 
  Upload, 
  CheckCircle2, 
  MessageCircle,
  AlertCircle
} from 'lucide-react'
import confetti from 'canvas-confetti'
import type { 
  CartItem, 
  KitchenProfile, 
  OrderType, 
  PaymentMethod, 
  MasterOrder, 
  SubOrder,
  SupportedLanguage 
} from '../types'
import { kitchenAudio } from '../lib/audioAlarm'

interface CartAndCheckoutDrawerProps {
  isOpen: boolean
  onClose: () => void
  cartItems: CartItem[]
  kitchens: KitchenProfile[]
  onUpdateQuantity: (itemId: string, change: number) => void
  onRemoveItem: (itemId: string) => void
  onOrderPlaced: (newOrder: MasterOrder) => void
}

export const CartAndCheckoutDrawer: React.FC<CartAndCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  kitchens,
  onUpdateQuantity,
  onRemoveItem,
  onOrderPlaced,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart')
  const [orderType, setOrderType] = useState<OrderType>('IMMEDIATE')
  const [scheduledDate, setScheduledDate] = useState('2026-10-12T13:00')
  const [recurringDays, setRecurringDays] = useState('Every Monday & Thursday at 1:00 PM')
  
  // Checkout form state
  const [customerName, setCustomerName] = useState('أحمد العلي')
  const [customerPhone, setCustomerPhone] = useState('+90 553 444 8899')
  const [deliveryAddress, setDeliveryAddress] = useState('İstanbul, Başakşehir 4. Etap No: 18 D:6')
  const [deliveryNotes, setDeliveryNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('IBAN_TRANSFER')
  const [receiptUploaded, setReceiptUploaded] = useState(false)
  const [createdOrderNumber, setCreatedOrderNumber] = useState('')

  if (!isOpen) return null

  // Group cart items by kitchen ID
  const groupedByKitchen = cartItems.reduce((acc, item) => {
    if (!acc[item.kitchenId]) {
      acc[item.kitchenId] = []
    }
    acc[item.kitchenId].push(item)
    return acc
  }, {} as Record<string, CartItem[]>)

  const kitchenIds = Object.keys(groupedByKitchen)
  const isMultiKitchen = kitchenIds.length > 1

  // Compute Subtotals and Delivery
  let subtotalAll = 0
  let totalDeliveryFees = 0

  kitchenIds.forEach((kId) => {
    const kItems = groupedByKitchen[kId]
    const kSub = kItems.reduce((sum, item) => sum + (item.menuItem.discountPrice || item.menuItem.price) * item.quantity, 0)
    subtotalAll += kSub
    const kitchen = kitchens.find((k) => k.id === kId)
    if (kitchen) {
      totalDeliveryFees += kitchen.deliverySettings.deliveryFee
    }
  })

  const grandTotal = subtotalAll + totalDeliveryFees

  const handlePlaceOrder = () => {
    const orderNum = `KT-${Math.floor(100000 + Math.random() * 900000)}`
    setCreatedOrderNumber(orderNum)

    const subOrders: SubOrder[] = kitchenIds.map((kId) => {
      const kItems = groupedByKitchen[kId]
      const kSub = kItems.reduce((sum, item) => sum + (item.menuItem.discountPrice || item.menuItem.price) * item.quantity, 0)
      const kitchen = kitchens.find((k) => k.id === kId)
      const fee = kitchen?.deliverySettings.deliveryFee || 0

      return {
        id: `so-${Date.now()}-${kId}`,
        kitchenId: kId,
        kitchenName: kitchen?.businessName[currentLang] || 'Kitchen',
        items: kItems,
        orderType,
        scheduledDateTime: orderType === 'SCHEDULED_PREORDER' ? scheduledDate : undefined,
        recurringScheduleText: orderType === 'RECURRING_PREORDER' ? recurringDays : undefined,
        status: 'PENDING',
        subtotal: kSub,
        deliveryFee: fee,
        total: kSub + fee,
      }
    })

    const masterOrder: MasterOrder = {
      id: `mo-${Date.now()}`,
      orderNumber: orderNum,
      customerId: 'usr-customer-1',
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryNotes,
      subOrders,
      paymentMethod,
      paymentStatus: paymentMethod === 'CREDIT_CARD_IYZICO' ? 'PAID' : 'PENDING',
      paymentReceiptUrl: receiptUploaded ? 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400' : undefined,
      grandTotal,
      createdAt: new Date().toISOString(),
    }

    onOrderPlaced(masterOrder)
    kitchenAudio.playSuccessPing()
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    })
    setStep('success')
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm flex justify-end transition-opacity">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col justify-between overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {step === 'cart' && t('cart.title')}
              {step === 'checkout' && t('checkout.title')}
              {step === 'success' && t('checkout.orderSuccess')}
            </h2>
            {cartItems.length > 0 && step === 'cart' && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-xs font-bold">
                {cartItems.reduce((acc, i) => acc + i.quantity, 0)}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* STEP 1: CART LIST */}
          {step === 'cart' && (
            <>
              {cartItems.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">
                    {t('cart.empty')}
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Multi-kitchen announcement pill */}
                  {isMultiKitchen && (
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed font-medium">
                        {t('cart.multiKitchenNotice')}
                      </p>
                    </div>
                  )}

                  {/* Fulfillment Type Selector (Immediate / Preorder / Recurring) */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {t('cart.orderTypeSelect')}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => setOrderType('IMMEDIATE')}
                        className={`p-3 rounded-2xl text-xs font-bold border transition text-center flex flex-col items-center gap-1.5 ${
                          orderType === 'IMMEDIATE'
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-600 dark:text-rose-400 shadow-sm'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Bike className="w-4 h-4" />
                        <span>{t('cart.immediate')}</span>
                      </button>

                      <button
                        onClick={() => setOrderType('SCHEDULED_PREORDER')}
                        className={`p-3 rounded-2xl text-xs font-bold border transition text-center flex flex-col items-center gap-1.5 ${
                          orderType === 'SCHEDULED_PREORDER'
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-600 dark:text-rose-400 shadow-sm'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Calendar className="w-4 h-4" />
                        <span>{t('cart.scheduled')}</span>
                      </button>

                      <button
                        onClick={() => setOrderType('RECURRING_PREORDER')}
                        className={`p-3 rounded-2xl text-xs font-bold border transition text-center flex flex-col items-center gap-1.5 ${
                          orderType === 'RECURRING_PREORDER'
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-600 dark:text-rose-400 shadow-sm'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Repeat className="w-4 h-4" />
                        <span>{t('cart.recurring')}</span>
                      </button>
                    </div>

                    {orderType === 'SCHEDULED_PREORDER' && (
                      <div className="pt-2">
                        <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                          {t('cart.scheduleDatePrompt')}
                        </label>
                        <input
                          type="datetime-local"
                          value={scheduledDate}
                          onChange={(e) => setScheduledDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                        />
                      </div>
                    )}

                    {orderType === 'RECURRING_PREORDER' && (
                      <div className="pt-2">
                        <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                          {t('cart.recurringPrompt')}
                        </label>
                        <input
                          type="text"
                          value={recurringDays}
                          onChange={(e) => setRecurringDays(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                        />
                      </div>
                    )}
                  </div>

                  {/* Items Grouped per Kitchen */}
                  {kitchenIds.map((kId) => {
                    const kitchen = kitchens.find((k) => k.id === kId)
                    const items = groupedByKitchen[kId]

                    return (
                      <div
                        key={kId}
                        className="rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/60 dark:bg-slate-800/40 p-4 space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <Store className="w-4 h-4 text-rose-500" />
                            <span className="font-bold text-xs text-slate-900 dark:text-white">
                              {kitchen?.businessName[currentLang]}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500">
                            + {kitchen?.deliverySettings.deliveryFee} ₺ {t('kitchenCard.deliveryFee')}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.menuItem.imageUrl}
                                  alt={item.menuItem.name[currentLang]}
                                  className="w-12 h-12 rounded-xl object-cover"
                                />
                                <div>
                                  <h4 className="font-bold text-slate-900 dark:text-white">
                                    {item.menuItem.name[currentLang]}
                                  </h4>
                                  <span className="text-slate-500 font-medium">
                                    {item.menuItem.discountPrice || item.menuItem.price} ₺
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-1">
                                  <button
                                    onClick={() => onUpdateQuantity(item.id, -1)}
                                    className="p-1 hover:text-rose-600 transition"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-1.5 font-bold">{item.quantity}</span>
                                  <button
                                    onClick={() => onUpdateQuantity(item.id, 1)}
                                    className="p-1 hover:text-rose-600 transition"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>

                                <button
                                  onClick={() => onRemoveItem(item.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {/* STEP 2: CHECKOUT FORM & PAYMENT SELECTION */}
          {step === 'checkout' && (
            <div className="space-y-6">
              {/* Delivery Details */}
              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('checkout.customerInfo')}
                </h3>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      {t('checkout.fullName')}
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      {t('checkout.phone')}
                    </label>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      {t('checkout.address')}
                    </label>
                    <textarea
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                      {t('checkout.notes')}
                    </label>
                    <input
                      type="text"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="e.g. Please leave at front door"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('checkout.paymentMethodTitle')}
                </h3>

                {/* 1. IBAN Bank Wire */}
                <div
                  onClick={() => setPaymentMethod('IBAN_TRANSFER')}
                  className={`p-4 rounded-2xl border cursor-pointer transition space-y-2 ${
                    paymentMethod === 'IBAN_TRANSFER'
                      ? 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-500 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Banknote className="w-5 h-5 text-rose-600" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                        {t('checkout.iban')}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t('checkout.ibanDesc')}
                      </p>
                    </div>
                  </div>

                  {paymentMethod === 'IBAN_TRANSFER' && (
                    <div className="pt-2 ps-8">
                      <button
                        onClick={() => setReceiptUploaded(!receiptUploaded)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                          receiptUploaded
                            ? 'bg-emerald-100 dark:bg-emerald-950 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{receiptUploaded ? '✓ إشعار التحويل البنكي جاهز' : t('checkout.uploadReceipt')}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Cash on Delivery */}
                <div
                  onClick={() => setPaymentMethod('CASH_ON_DELIVERY')}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === 'CASH_ON_DELIVERY'
                      ? 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-500 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Bike className="w-5 h-5 text-emerald-600" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                        {t('checkout.cod')}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t('checkout.codDesc')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Credit Card (Iyzico / PayTR 3D Secure) */}
                <div
                  onClick={() => setPaymentMethod('CREDIT_CARD_IYZICO')}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === 'CREDIT_CARD_IYZICO'
                      ? 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-500 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-purple-600" />
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                        {t('checkout.card')}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t('checkout.cardDesc')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: ORDER SUCCESS */}
          {step === 'success' && (
            <div className="py-12 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950/70 border-2 border-emerald-400 text-emerald-600 dark:text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10 animate-bounce" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {t('checkout.orderSuccess')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('checkout.orderNumber')} <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{createdOrderNumber}</span>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto text-start space-y-2">
                <div className="flex justify-between font-bold">
                  <span>{t('cart.grandTotal')}:</span>
                  <span>{grandTotal} ₺</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>{t('checkout.paymentMethodTitle')}:</span>
                  <span>{paymentMethod}</span>
                </div>
              </div>

              <div className="pt-4 flex flex-col gap-2 max-w-xs mx-auto">
                <button
                  onClick={() => {
                    const text = encodeURIComponent(`مرحباً، قمت بتأكيد الطلب رقم ${createdOrderNumber} عبر منصة مطبخ، بمبلغ ${grandTotal} ₺.`)
                    window.open(`https://wa.me/905350001122?text=${text}`, '_blank')
                  }}
                  className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>تأكيد الإشعار عبر واتساب</span>
                </button>

                <button
                  onClick={() => {
                    setStep('cart')
                    onClose()
                  }}
                  className="py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold text-xs transition"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        {step !== 'success' && cartItems.length > 0 && (
          <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 space-y-4">
            
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-500">
                <span>{t('cart.subtotal')}</span>
                <span className="font-semibold">{subtotalAll} ₺</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>{t('cart.deliveryTotal')}</span>
                <span className="font-semibold">{totalDeliveryFees} ₺</span>
              </div>
              <div className="flex items-center justify-between text-base font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>{t('cart.grandTotal')}</span>
                <span className="text-rose-600">{grandTotal} ₺</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                onClick={() => setStep('checkout')}
                className="w-full py-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-xl shadow-rose-600/25 active:scale-98 transition flex items-center justify-center gap-2"
              >
                <span>{t('cart.proceedCheckout')}</span>
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setStep('cart')}
                  className="px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition"
                >
                  رجوع للسلة
                </button>
                <button
                  onClick={handlePlaceOrder}
                  className="flex-1 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xl shadow-emerald-600/25 active:scale-98 transition"
                >
                  {t('checkout.placeOrderBtn')}
                </button>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  )
}

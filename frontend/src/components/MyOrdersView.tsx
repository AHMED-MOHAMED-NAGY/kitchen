import React, { useState } from 'react'
import {
  Package,
  Clock,
  CheckCircle2,
  CreditCard,
  ChefHat,
  Truck,
  Star,
  MessageCircle,
  AlertTriangle,
  Send,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import type { MasterOrder, OrderStatus, WhatsAppNotificationLog } from '../types'
import { payOrderInDb, submitOrderReviewInDb, fetchOrderTrackingDetails } from '../services/api'
import { validateSafeText } from '../lib/security'

interface MyOrdersViewProps {
  orders: MasterOrder[]
  onRefreshOrders: () => Promise<void>
  onOrderUpdated: (updated: MasterOrder) => void
}

const TRACKING_STEPS: { status: OrderStatus; label: string; icon: React.ReactNode }[] = [
  { status: 'PENDING_APPROVAL', label: 'بانتظار موافقة المطبخ', icon: <Clock className="w-4 h-4" /> },
  { status: 'AWAITING_PAYMENT', label: 'موافق عليه — بانتظار الدفع', icon: <CreditCard className="w-4 h-4" /> },
  { status: 'CONFIRMED', label: 'تم التأكيد', icon: <CheckCircle2 className="w-4 h-4" /> },
  { status: 'PREPARING', label: 'قيد التحضير', icon: <ChefHat className="w-4 h-4" /> },
  { status: 'READY_FOR_PICKUP', label: 'جاهز للتسليم', icon: <Package className="w-4 h-4" /> },
  { status: 'OUT_FOR_DELIVERY', label: 'في الطريق إليك', icon: <Truck className="w-4 h-4" /> },
  { status: 'DELIVERED', label: 'تم التوصيل', icon: <CheckCircle2 className="w-4 h-4" /> },
]

function getStepIndex(status: OrderStatus): number {
  return TRACKING_STEPS.findIndex((s) => s.status === status)
}

export const MyOrdersView: React.FC<MyOrdersViewProps> = ({
  orders,
  onRefreshOrders,
  onOrderUpdated,
}) => {
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null)
  const [paymentOptionByOrder, setPaymentOptionByOrder] = useState<Record<string, 'Deposit' | 'FullAmount'>>({})
  const [paymentMethodByOrder, setPaymentMethodByOrder] = useState<Record<string, 'IbanTransfer' | 'CreditCardIyzico'>>({})
  const [reviewTextByOrder, setReviewTextByOrder] = useState<Record<string, string>>({})
  const [reviewRatingByOrder, setReviewRatingByOrder] = useState<Record<string, number>>({})
  const [reviewSubmitted, setReviewSubmitted] = useState<Record<string, boolean>>({})
  const [notificationsByOrder, setNotificationsByOrder] = useState<Record<string, WhatsAppNotificationLog[]>>({})
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await onRefreshOrders()
    } finally {
      setRefreshing(false)
    }
  }

  const handleLoadNotifications = async (orderId: string) => {
    try {
      const { order, notifications } = await fetchOrderTrackingDetails(orderId)
      onOrderUpdated(order)
      setNotificationsByOrder((prev) => ({ ...prev, [orderId]: notifications }))
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'تعذر تحميل تحديثات التتبع' })
    }
  }

  const handlePayOrder = async (order: MasterOrder) => {
    setFeedback(null)
    setPayingOrderId(order.id)
    const option = paymentOptionByOrder[order.id] || 'Deposit'
    const method = paymentMethodByOrder[order.id] || 'IbanTransfer'

    try {
      const { order: updated, whatsAppNotification } = await payOrderInDb(order.id, option, method)
      onOrderUpdated(updated)
      if (whatsAppNotification) {
        setNotificationsByOrder((prev) => ({
          ...prev,
          [order.id]: [whatsAppNotification, ...(prev[order.id] || [])],
        }))
      }
      setFeedback({
        type: 'success',
        text: `تم تأكيد الدفع للطلب #${order.orderNumber} وإرسال إشعار واتساب للمطبخ!`,
      })
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'فشل تأكيد الدفع' })
    } finally {
      setPayingOrderId(null)
    }
  }

  const handleSubmitReview = async (order: MasterOrder) => {
    setFeedback(null)
    const comment = reviewTextByOrder[order.id] || ''
    const rating = reviewRatingByOrder[order.id] || 5

    const err = validateSafeText(comment, 'التقييم', 3, 1000)
    if (err) {
      setFeedback({ type: 'error', text: err })
      return
    }

    const kitchenId = order.subOrders[0]?.kitchenId
    if (!kitchenId) return

    try {
      await submitOrderReviewInDb({
        orderId: order.id,
        kitchenId,
        rating,
        comment,
      })
      setReviewSubmitted((prev) => ({ ...prev, [order.id]: true }))
      setFeedback({ type: 'success', text: `شكراً لتقييمك للطلب #${order.orderNumber}!` })
    } catch (e: any) {
      setFeedback({ type: 'error', text: e?.message || 'تعذر إرسال التقييم' })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#2B1414] dark:text-[#F5EDE4]">
            طلباتي وتتبع الطلبات
          </h1>
          <p className="text-xs sm:text-sm text-[#6A2C2E]/80 dark:text-[#D9BF77]/80">
            تابع حالة طلبك خطوة بخطوة، ادفع العربون أو المبلغ الكامل بعد موافقة المطبخ، وقيّم تجربتك
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-bold transition"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>تحديث الحالة</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {feedback.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 dark:border-[#A45B3D]/30">
          <Package className="w-12 h-12 mx-auto text-[#A45B3D] mb-3 opacity-70" />
          <h3 className="font-extrabold text-lg text-[#2B1414] dark:text-[#F5EDE4]">لا توجد طلبات حتى الآن</h3>
          <p className="text-xs text-[#6A2C2E]/70 dark:text-[#D9BF77]/70 mt-1">
            تصفح المطابخ المتاحة وأضف أطباقك المفضلة إلى السلة
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const sub = order.subOrders[0]
            const status = sub?.status || 'PENDING_APPROVAL'
            const stepIndex = getStepIndex(status)
            const isRejected = status === 'REJECTED' || status === 'CANCELLED'
            const selectedPayOption = paymentOptionByOrder[order.id] || 'Deposit'
            const selectedPayMethod = paymentMethodByOrder[order.id] || 'IbanTransfer'
            const notifications = notificationsByOrder[order.id] || []

            return (
              <div
                key={order.id}
                className="rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 dark:border-[#A45B3D]/30 p-5 sm:p-6 shadow-sm space-y-5"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9BF77]/25 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-sm px-2.5 py-1 rounded-lg bg-[#6A2C2E] text-[#F0E5D8]">
                        #{order.orderNumber}
                      </span>
                      <span className="font-bold text-sm text-[#2B1414] dark:text-[#F5EDE4]">
                        {sub?.kitchenName}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6A2C2E]/70 dark:text-[#D9BF77]/70 mt-1">
                      {new Date(order.createdAt).toLocaleString()} • {order.deliveryAddress}
                    </p>
                  </div>

                  <div className="text-end">
                    <div className="text-lg font-black text-[#6A2C2E] dark:text-[#D9BF77]">
                      {order.grandTotal} ₺
                    </div>
                    <div className="text-[11px] font-semibold text-[#A45B3D]">
                      العربون: {order.depositAmount} ₺ | المدفوع: {order.paidAmount} ₺
                    </div>
                  </div>
                </div>

                {/* Live Tracking Stepper */}
                {isRejected ? (
                  <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-center gap-2 text-red-700 dark:text-red-300 text-xs font-bold">
                    <XCircle className="w-5 h-5" />
                    <span>تم رفض أو إلغاء هذا الطلب. {sub?.kitchenNotes ? `السبب: ${sub.kitchenNotes}` : ''}</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {TRACKING_STEPS.map((step, idx) => {
                      const done = idx <= stepIndex
                      const active = idx === stepIndex
                      return (
                        <div
                          key={step.status}
                          className={`p-2.5 rounded-2xl border text-center transition ${
                            active
                              ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E] shadow-md'
                              : done
                              ? 'bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] border-[#D9BF77]/60'
                              : 'bg-[#FBF7F2] dark:bg-[#16090A] text-slate-400 border-slate-200/60 dark:border-[#A45B3D]/20'
                          }`}
                        >
                          <div className="flex justify-center mb-1">{step.icon}</div>
                          <div className="text-[10px] font-bold leading-tight">{step.label}</div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Items list */}
                {sub && (
                  <div className="p-3.5 rounded-2xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/30 space-y-1.5">
                    {sub.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#2B1414] dark:text-[#F5EDE4]">
                          {item.quantity}x {item.menuItem.name.ar}
                        </span>
                        <span className="font-bold text-[#6A2C2E] dark:text-[#D9BF77]">
                          {item.menuItem.price * item.quantity} ₺
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Deposit / Full Payment Confirmation Box when AwaitingPayment */}
                {status === 'AWAITING_PAYMENT' && (
                  <div className="p-4 rounded-2xl bg-[#F0E5D8]/80 dark:bg-[#3A0B0B]/50 border border-[#D9BF77] space-y-3">
                    <div className="flex items-center gap-2 text-[#6A2C2E] dark:text-[#D9BF77] font-extrabold text-sm">
                      <CreditCard className="w-5 h-5" />
                      <span>وافق المطبخ على طلبك! اختر طريقة التأكيد (عربون أو المبلغ الكامل):</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentOptionByOrder((p) => ({ ...p, [order.id]: 'Deposit' }))}
                        className={`p-3 rounded-xl border text-xs font-bold text-start transition ${
                          selectedPayOption === 'Deposit'
                            ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                            : 'bg-white dark:bg-[#16090A] text-[#2B1414] dark:text-[#F5EDE4] border-[#D9BF77]/50'
                        }`}
                      >
                        <div>دفع العربون فقط</div>
                        <div className="text-sm font-black mt-0.5">{order.depositAmount} ₺</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentOptionByOrder((p) => ({ ...p, [order.id]: 'FullAmount' }))}
                        className={`p-3 rounded-xl border text-xs font-bold text-start transition ${
                          selectedPayOption === 'FullAmount'
                            ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                            : 'bg-white dark:bg-[#16090A] text-[#2B1414] dark:text-[#F5EDE4] border-[#D9BF77]/50'
                        }`}
                      >
                        <div>دفع المبلغ الكامل</div>
                        <div className="text-sm font-black mt-0.5">{order.grandTotal} ₺</div>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedPayMethod}
                        onChange={(e) =>
                          setPaymentMethodByOrder((p) => ({ ...p, [order.id]: e.target.value as any }))
                        }
                        className="px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs font-bold text-[#2B1414] dark:text-[#F5EDE4]"
                      >
                        <option value="IbanTransfer">تحويل بنكي (IBAN)</option>
                        <option value="CreditCardIyzico">بطاقة بنكية (Online)</option>
                      </select>

                      <button
                        type="button"
                        disabled={payingOrderId === order.id}
                        onClick={() => handlePayOrder(order)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#A45B3D] hover:bg-[#6A2C2E] text-white text-xs font-extrabold transition disabled:opacity-60"
                      >
                        {payingOrderId === order.id ? 'جاري تأكيد الدفع...' : 'تأكيد الدفع وتثبيت الطلب'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Order Review Box (XSS-protected) */}
                {!isRejected && (
                  <div className="p-4 rounded-2xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/35 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-[#2B1414] dark:text-[#F5EDE4] flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-[#D9BF77] fill-[#D9BF77]" />
                        <span>تقييم الطلب والمطبخ</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewRatingByOrder((p) => ({ ...p, [order.id]: n }))}
                            className="p-0.5"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= (reviewRatingByOrder[order.id] || 5)
                                  ? 'text-[#D9BF77] fill-[#D9BF77]'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {reviewSubmitted[order.id] ? (
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        ✅ تم إرسال تقييمك بنجاح وحفظه في قاعدة البيانات.
                      </p>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={reviewTextByOrder[order.id] || ''}
                          onChange={(e) => setReviewTextByOrder((p) => ({ ...p, [order.id]: e.target.value }))}
                          placeholder="اكتب رأيك في جودة الطعام والتوصيل..."
                          className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/50 text-xs text-[#2B1414] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#6A2C2E]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitReview(order)}
                          className="px-4 py-2 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-bold flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>إرسال</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* WhatsApp Bot Notification History */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleLoadNotifications(order.id)}
                    className="text-xs font-bold text-[#6A2C2E] dark:text-[#D9BF77] hover:underline flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>عرض إشعارات بوت واتساب لهذا الطلب</span>
                  </button>
                </div>

                {notifications.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#D9BF77]/20">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                          <span>{n.eventType} ({n.recipientRole})</span>
                          <span>{n.deliveryStatus}</span>
                        </div>
                        <p className="text-[#2B1414] dark:text-[#F5EDE4] whitespace-pre-line">{n.messageBody}</p>
                        {n.whatsAppDeepLink && (
                          <a
                            href={n.whatsAppDeepLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>فتح في واتساب</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

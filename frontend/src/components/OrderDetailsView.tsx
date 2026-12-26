import React, { useState, useEffect } from 'react'
import {
  ArrowLeft,
  Clock,
  CreditCard,
  CheckCircle2,
  ChefHat,
  Package,
  Truck,
  Upload,
  AlertTriangle,
  Star,
  Send,
  XCircle,
  MessageCircle,
  FileText,
} from 'lucide-react'
import type { MasterOrder, OrderStatus, Review, WhatsAppNotificationLog } from '../types'
import {
  fetchOrderTrackingDetails,
  payOrderInDb,
  cancelOrRequestCancelOrder,
  submitOrderReviewInDb,
  uploadImageToBackend,
} from '../services/api'
import { validateSafeText } from '../lib/security'

interface OrderDetailsViewProps {
  orderId: string
  initialOrder?: MasterOrder
  onBack: () => void
  onOrderUpdated: (updated: MasterOrder) => void
}

const TRACKING_STEPS: { status: OrderStatus; label: string; icon: React.ReactNode }[] = [
  { status: 'PENDING_APPROVAL', label: 'بانتظار موافقة المطبخ', icon: <Clock className="w-4 h-4" /> },
  { status: 'AWAITING_PAYMENT', label: 'موافق عليه — بانتظار العربون', icon: <CreditCard className="w-4 h-4" /> },
  { status: 'CONFIRMED', label: 'تم التأكيد', icon: <CheckCircle2 className="w-4 h-4" /> },
  { status: 'PREPARING', label: 'قيد التحضير', icon: <ChefHat className="w-4 h-4" /> },
  { status: 'READY_FOR_PICKUP', label: 'جاهز للتسليم', icon: <Package className="w-4 h-4" /> },
  { status: 'OUT_FOR_DELIVERY', label: 'في الطريق إليك', icon: <Truck className="w-4 h-4" /> },
  { status: 'DELIVERED', label: 'تم التوصيل', icon: <CheckCircle2 className="w-4 h-4" /> },
]

export const OrderDetailsView: React.FC<OrderDetailsViewProps> = ({
  orderId,
  initialOrder,
  onBack,
  onOrderUpdated,
}) => {
  const [order, setOrder] = useState<MasterOrder | null>(initialOrder || null)
  const [notifications, setNotifications] = useState<WhatsAppNotificationLog[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(!initialOrder)

  // Deposit / Payment state
  const [payOption, setPayOption] = useState<'Deposit' | 'FullAmount'>('Deposit')
  const [payMethod, setPayMethod] = useState<'IbanTransfer' | 'CreditCardIyzico'>('IbanTransfer')
  const [receiptUrl, setReceiptUrl] = useState('')
  const [receiptFileName, setReceiptFileName] = useState('')
  const [uploadingReceipt, setUploadingReceipt] = useState(false)
  const [cardHolder, setCardHolder] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [paying, setPaying] = useState(false)

  // Cancel / Cancel Request state
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  // Review state
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const [alert, setAlert] = useState<{ type: 'error' | 'success' | 'info'; text: string } | null>(null)

  useEffect(() => {
    fetchOrderTrackingDetails(orderId)
      .then((res) => {
        setOrder(res.order)
        setNotifications(res.notifications)
        setReviews(res.reviews)
        onOrderUpdated(res.order)
      })
      .catch((err) => setAlert({ type: 'error', text: err?.message || 'تعذر تحميل تفاصيل الطلب' }))
      .finally(() => setLoading(false))
  }, [orderId])

  if (loading || !order) {
    return (
      <div className="p-12 text-center text-sm font-bold text-[#6A2C2E] dark:text-[#D9BF77]">
        جاري تحميل تفاصيل الطلب...
      </div>
    )
  }

  const sub = order.subOrders[0]
  const status = sub?.status || 'PENDING_APPROVAL'
  const stepIndex = TRACKING_STEPS.findIndex((s) => s.status === status)
  const isClosed = status === 'DELIVERED' || status === 'CANCELLED' || status === 'REJECTED'
  const depositAlreadyPaid = order.paidAmount > 0 || order.paymentStatus === 'DEPOSIT_PAID' || order.paymentStatus === 'PAID'

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setReceiptFileName(file.name)
    setUploadingReceipt(true)
    setAlert(null)

    const reader = new FileReader()
    reader.onload = async () => {
      const base64 = String(reader.result || '')
      try {
        const res = await uploadImageToBackend(base64)
        setReceiptUrl(res.url || base64)
        setAlert({ type: 'info', text: `تم تجهيز إيصال الدفع (${file.name}). اضغط "تأكيد الدفع" لتثبيت الطلب فوراً.` })
      } catch {
        setReceiptUrl(`RECEIPT:${file.name}`)
        setAlert({ type: 'info', text: `تم إرفاق المستند (${file.name}). اضغط "تأكيد الدفع" لتثبيت الطلب فوراً.` })
      } finally {
        setUploadingReceipt(false)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleConfirmPayment = async () => {
    setAlert(null)
    if (payMethod === 'IbanTransfer' && !receiptUrl) {
      return setAlert({ type: 'error', text: 'يرجى رفع مستند / صورة إيصال دفع العربون أولاً لتأكيد الطلب.' })
    }
    setPaying(true)
    try {
      const { order: updated, whatsAppNotification } = await payOrderInDb(order.id, payOption, payMethod, {
        receiptUrl: payMethod === 'IbanTransfer' ? receiptUrl : undefined,
        cardHolderName: cardHolder,
        cardNumber,
        cardExpiry,
        cardCvc,
      })
      setOrder(updated)
      onOrderUpdated(updated)
      if (whatsAppNotification) setNotifications((prev) => [whatsAppNotification, ...prev])
      setAlert({ type: 'success', text: 'تم استلام الدفع وتأكيد طلبك تلقائياً!' })
    } catch (err: any) {
      setAlert({ type: 'error', text: err?.message || 'فشل تأكيد الدفع' })
    } finally {
      setPaying(false)
    }
  }

  const handleCancelOrder = async () => {
    setAlert(null)
    if (depositAlreadyPaid) {
      const err = validateSafeText(cancelReason, 'سبب طلب الإلغاء', 3, 500)
      if (err) return setAlert({ type: 'error', text: err })
    }
    setCancelling(true)
    try {
      const res = await cancelOrRequestCancelOrder(order.id, cancelReason)
      setOrder(res.order)
      onOrderUpdated(res.order)
      setAlert({
        type: res.cancelledDirectly ? 'success' : 'info',
        text: res.cancelledDirectly
          ? 'تم إلغاء الطلب بنجاح قبل دفع العربون.'
          : 'تم إرسال طلب الإلغاء وإشعار للمطبخ للمراجعة لأن العربون تم دفعه مسبقاً.',
      })
    } catch (err: any) {
      setAlert({ type: 'error', text: err?.message || 'تعذر تنفيذ الإلغاء' })
    } finally {
      setCancelling(false)
    }
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAlert(null)
    const err = validateSafeText(comment, 'التعليق والتقييم', 3, 1000)
    if (err) return setAlert({ type: 'error', text: err })

    setSubmittingReview(true)
    try {
      const rev = await submitOrderReviewInDb({
        orderId: order.id,
        kitchenId: sub.kitchenId,
        rating,
        comment,
      })
      setReviews((prev) => [rev, ...prev])
      setComment('')
      setAlert({ type: 'success', text: 'تم نشر تقييمك وتعليقك على الطلب بنجاح!' })
    } catch (e: any) {
      setAlert({ type: 'error', text: e?.message || 'تعذر حفظ التقييم' })
    } finally {
      setSubmittingReview(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/50 text-xs font-bold text-[#6A2C2E] dark:text-[#D9BF77]"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>العودة إلى طلباتي</span>
      </button>

      {alert && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            alert.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-300 text-red-700 dark:text-red-300'
              : alert.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-800 dark:text-amber-300'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{alert.text}</span>
        </div>
      )}

      {/* Header & Summary Card */}
      <div className="rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9BF77]/25 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-sm px-3 py-1 rounded-xl bg-[#6A2C2E] text-[#F0E5D8]">
                #{order.orderNumber}
              </span>
              <h1 className="text-lg font-black text-[#2B1414] dark:text-[#F5EDE4]">{sub?.kitchenName}</h1>
            </div>
            <p className="text-xs text-[#6A2C2E]/75 dark:text-[#D9BF77]/75 mt-1">
              {new Date(order.createdAt).toLocaleString()} • {order.deliveryAddress}
            </p>
          </div>
          <div className="text-end">
            <div className="text-xl font-black text-[#6A2C2E] dark:text-[#D9BF77]">{order.grandTotal} ₺</div>
            <div className="text-xs font-bold text-[#A45B3D]">
              العربون المقرب: {order.depositAmount} ₺ | المدفوع: {order.paidAmount} ₺
            </div>
          </div>
        </div>

        {/* Tracking Stepper */}
        {status === 'REJECTED' || status === 'CANCELLED' ? (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-red-700 dark:text-red-300 text-xs font-bold flex items-center gap-2">
            <XCircle className="w-5 h-5" />
            <span>حالة الطلب: {status === 'CANCELLED' ? 'ملغي' : 'مرفوض من المطبخ'}</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {TRACKING_STEPS.map((s, idx) => {
              const done = idx <= stepIndex
              const active = idx === stepIndex
              return (
                <div
                  key={s.status}
                  className={`p-2.5 rounded-2xl border text-center ${
                    active
                      ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E] shadow-md'
                      : done
                      ? 'bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] border-[#D9BF77]/60'
                      : 'bg-[#FBF7F2] dark:bg-[#16090A] text-slate-400 border-slate-200/60 dark:border-[#A45B3D]/20'
                  }`}
                >
                  <div className="flex justify-center mb-1">{s.icon}</div>
                  <div className="text-[10px] font-bold">{s.label}</div>
                </div>
              )
            })}
          </div>
        )}

        {/* Deposit Payment & Receipt Document Upload Box */}
        {status === 'AWAITING_PAYMENT' && (
          <div className="p-5 rounded-2xl bg-[#F0E5D8]/80 dark:bg-[#3A0B0B]/50 border-2 border-[#D9BF77] space-y-4">
            <div className="flex items-start gap-2.5 text-[#6A2C2E] dark:text-[#D9BF77]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <strong className="block text-sm font-black">تنبيه تأكيد الطلب:</strong>
                وافق المطبخ على طلبك! لتأكيد الطلب فوراً يرجى دفع العربون المقرب (<strong>{order.depositAmount} ₺</strong>) أو المبلغ الكامل (<strong>{order.grandTotal} ₺</strong>) عبر البطاقة أو رفع مستند إيصال التحويل أدناه.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPayOption('Deposit')}
                className={`p-3 rounded-xl border text-xs font-bold ${
                  payOption === 'Deposit'
                    ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                    : 'bg-white dark:bg-[#16090A] border-[#D9BF77]/50'
                }`}
              >
                دفع العربون ({order.depositAmount} ₺)
              </button>
              <button
                type="button"
                onClick={() => setPayOption('FullAmount')}
                className={`p-3 rounded-xl border text-xs font-bold ${
                  payOption === 'FullAmount'
                    ? 'bg-[#6A2C2E] text-[#F0E5D8] border-[#6A2C2E]'
                    : 'bg-white dark:bg-[#16090A] border-[#D9BF77]/50'
                }`}
              >
                دفع المبلغ الكامل ({order.grandTotal} ₺)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPayMethod('IbanTransfer')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  payMethod === 'IbanTransfer'
                    ? 'bg-[#A45B3D] text-white border-[#A45B3D]'
                    : 'bg-white dark:bg-[#16090A] border-[#D9BF77]/50'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>تحويل بنكي + رفع إيصال</span>
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('CreditCardIyzico')}
                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                  payMethod === 'CreditCardIyzico'
                    ? 'bg-[#A45B3D] text-white border-[#A45B3D]'
                    : 'bg-white dark:bg-[#16090A] border-[#D9BF77]/50'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>دفع بالبطاقة (تلقائي)</span>
              </button>
            </div>

            {payMethod === 'IbanTransfer' ? (
              <div className="p-4 rounded-xl bg-white dark:bg-[#16090A] border border-dashed border-[#6A2C2E]/50 space-y-2">
                <label className="block text-xs font-extrabold text-[#6A2C2E] dark:text-[#D9BF77]">
                  رفع مستند / صورة إيصال دفع العربون:
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="block w-full text-xs file:me-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#6A2C2E] file:text-[#F0E5D8] file:font-bold"
                />
                {uploadingReceipt && <p className="text-[11px] text-amber-600 font-bold">جاري رفع المستند...</p>}
                {receiptFileName && !uploadingReceipt && (
                  <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> تم إرفاق: {receiptFileName}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-4 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/40">
                <input
                  type="text"
                  placeholder="الاسم على البطاقة"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#220E0F] text-xs"
                />
                <input
                  type="text"
                  placeholder="رقم البطاقة (16 رقم)"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#220E0F] text-xs font-mono"
                />
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#220E0F] text-xs font-mono"
                />
                <input
                  type="password"
                  placeholder="CVC"
                  value={cardCvc}
                  onChange={(e) => setCardCvc(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#220E0F] text-xs font-mono"
                />
              </div>
            )}

            <button
              type="button"
              disabled={paying || uploadingReceipt}
              onClick={handleConfirmPayment}
              className="w-full py-3 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] font-extrabold text-xs shadow-lg transition disabled:opacity-60"
            >
              {paying ? 'جاري التأكيد...' : 'تأكيد الدفع وتثبيت الطلب فوراً'}
            </button>
          </div>
        )}

        {/* Uploaded Receipt Reference */}
        {order.paymentReceiptUrl && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex items-center justify-between gap-2">
            <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>مرجع الدفع / الإيصال المرفوع: {order.paymentReceiptUrl.slice(0, 60)}</span>
            </span>
          </div>
        )}

        {/* Items Breakdown */}
        <div className="p-4 rounded-2xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/30 space-y-2">
          <h3 className="text-xs font-black text-[#6A2C2E] dark:text-[#D9BF77]">أصناف الطلب</h3>
          {sub?.items.map((item) => (
            <div key={item.id} className="flex justify-between text-xs">
              <span className="font-bold">{item.quantity}x {item.menuItem.name.ar}</span>
              <span className="font-mono font-bold">{item.menuItem.price * item.quantity} ₺</span>
            </div>
          ))}
        </div>

        {/* Cancellation Box: Direct cancel BEFORE deposit, Cancel Request AFTER deposit */}
        {!isClosed && (
          <div className="p-4 rounded-2xl bg-red-50/60 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 space-y-2.5">
            <div className="text-xs font-extrabold text-red-700 dark:text-red-300">
              {depositAlreadyPaid
                ? 'طلب إلغاء من المطبخ (بعد دفع العربون)'
                : 'إلغاء الطلب (متاح مباشرة قبل دفع العربون)'}
            </div>
            {order.cancellationRequested ? (
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                ⏳ تم إرسال طلب الإلغاء إلى المطبخ (السبب: {order.cancellationReason}) وبانتظار رد المطبخ.
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                {depositAlreadyPaid && (
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="اكتب سبب طلب الإلغاء للتواصل مع المطبخ..."
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-red-200 text-xs"
                  />
                )}
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelOrder}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition"
                >
                  {cancelling
                    ? 'جاري التنفيذ...'
                    : depositAlreadyPaid
                    ? 'إرسال طلب إلغاء للمطبخ'
                    : 'إلغاء الطلب الآن'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reviews & Comments Section */}
      <div className="rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 p-6 space-y-4 shadow-sm">
        <h2 className="font-black text-base text-[#2B1414] dark:text-[#F5EDE4] flex items-center gap-2">
          <Star className="w-5 h-5 text-[#D9BF77] fill-[#D9BF77]" />
          <span>التعليقات والتقييمات على هذا الطلب ({reviews.length})</span>
        </h2>

        <form onSubmit={handleReviewSubmit} className="space-y-3 p-4 rounded-2xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/35">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)}>
                <Star className={`w-5 h-5 ${n <= rating ? 'text-[#D9BF77] fill-[#D9BF77]' : 'text-slate-300'}`} />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="أضف تعليقك أو تقييمك لهذا الطلب..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/50 text-xs"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="px-4 py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-bold flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>إرسال</span>
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {reviews.map((r) => (
            <div key={r.id} className="p-3.5 rounded-2xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/25 text-xs space-y-1">
              <div className="flex justify-between font-bold">
                <span>{r.customerName}</span>
                <span className="text-[#D9BF77]">{'★'.repeat(r.rating)}</span>
              </div>
              <p className="text-[#2B1414]/80 dark:text-[#F5EDE4]/80">{r.comment}</p>
            </div>
          ))}
        </div>
      </div>

      {/* WhatsApp Notification Logs */}
      {notifications.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 p-6 space-y-3 shadow-sm">
          <h2 className="font-black text-sm flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>سجل إشعارات الطلب</span>
          </h2>
          {notifications.map((n) => (
            <div key={n.id} className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 text-xs space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                <span>{n.eventType}</span>
                <span>{n.deliveryStatus}</span>
              </div>
              <p className="whitespace-pre-line">{n.messageBody}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

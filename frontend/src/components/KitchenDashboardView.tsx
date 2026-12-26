import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  Bell, 
  Volume2, 
  VolumeX, 
  CookingPot, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Palette, 
  Save,
  Tag,
  Lock,
  UserCheck
} from 'lucide-react'
import type { KitchenProfile, MenuItem, MasterOrder, OrderStatus, SupportedLanguage, User } from '../types'
import { kitchenAudio } from '../lib/audioAlarm'
import { ImageUploadDropzone } from './ImageUploadDropzone'
import { DiscountOfferModal } from './DiscountOfferModal'

interface KitchenDashboardViewProps {
  kitchen: KitchenProfile
  orders: MasterOrder[]
  menuItems: MenuItem[]
  currentUser: User | null
  onOpenAuthModal: () => void
  onUpdateKitchen: (updated: KitchenProfile) => void
  onToggleKitchenAvailability: (kitchenId: string, isAvailable: boolean) => Promise<void>
  onPaySubscriptionByCard: (
    kitchenId: string,
    card: { cardHolderName: string; cardNumber: string; expiry: string; cvc: string }
  ) => Promise<string>
  onApproveOrder: (orderId: string) => Promise<void>
  onRejectOrder: (orderId: string) => Promise<void>
  onResolveCancelRequest: (orderId: string, approveCancel: boolean) => Promise<void>
  onUpdateOrderStatus: (masterOrderId: string, subOrderId: string, newStatus: OrderStatus) => void
  onToggleItemAvailability: (itemId: string) => void
  onAddMenuItem: (newItem: MenuItem) => void
  onApplyItemDiscount: (itemId: string, discountPrice: number | null) => void
}

export const KitchenDashboardView: React.FC<KitchenDashboardViewProps> = ({
  kitchen,
  orders,
  menuItems,
  currentUser,
  onOpenAuthModal,
  onUpdateKitchen,
  onToggleKitchenAvailability,
  onPaySubscriptionByCard,
  onApproveOrder,
  onRejectOrder,
  onResolveCancelRequest,
  onUpdateOrderStatus,
  onToggleItemAvailability,
  onAddMenuItem,
  onApplyItemDiscount,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage

  const [activeTab, setActiveTab] = useState<'orders' | 'menu' | 'theme'>('orders')
  const [alarmSoundEnabled, setAlarmSoundEnabled] = useState(true)
  
  // Theme customizer state
  const [primaryColor, setPrimaryColor] = useState(kitchen.themeConfig.primaryColor)
  const [accentColor, setAccentColor] = useState(kitchen.themeConfig.accentColor)
  const [savedThemeFeedback, setSavedThemeFeedback] = useState(false)

  // New Menu item modal state
  const [showAddItemModal, setShowAddItemModal] = useState(false)
  const [newItemNameAr, setNewItemNameAr] = useState('')
  const [newItemNameEn, setNewItemNameEn] = useState('')
  const [newItemPrice, setNewItemPrice] = useState(150)
  const [newItemImageUrl, setNewItemImageUrl] = useState('https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80')

  // Discount Offer modal state
  const [selectedDiscountItem, setSelectedDiscountItem] = useState<MenuItem | null>(null)

  // Subscription Card Payment Modal State
  const [showSubPayModal, setShowSubPayModal] = useState(false)
  const [subCardHolder, setSubCardHolder] = useState('')
  const [subCardNumber, setSubCardNumber] = useState('')
  const [subCardExpiry, setSubCardExpiry] = useState('')
  const [subCardCvc, setSubCardCvc] = useState('')
  const [subPayMsg, setSubPayMsg] = useState<string | null>(null)
  const [subPaying, setSubPaying] = useState(false)

  // Strict RBAC: Only the KitchenOwner can access private Kitchen Studio (Admin cannot access!)
  const isAuthorized = currentUser && currentUser.role === 'kitchen'

  if (!isAuthorized) {
    return (
      <div className="py-20 px-4 max-w-xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-xl">
          <Lock className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            استوديو الشركاء خاص بالمطابخ فقط
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            لإدارة الطلبات الحية، تعديل قوائم الطعام والأسعار، وإضافة العروض وتخصيص هوية المتجر، يجب تسجيل الدخول بحساب شريك مطبخ معتمد.
          </p>
        </div>

        <button
          onClick={onOpenAuthModal}
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-xl shadow-emerald-600/25 active:scale-95 transition"
        >
          <UserCheck className="w-4 h-4" />
          <span>تسجيل الدخول كشريك مطبخ (أم سالم)</span>
        </button>
      </div>
    )
  }

  // Filter orders relevant to this kitchen
  const mySubOrders: { master: MasterOrder; sub: MasterOrder['subOrders'][0] }[] = []
  orders.forEach((master) => {
    master.subOrders.forEach((sub) => {
      if (sub.kitchenId === kitchen.id) {
        mySubOrders.push({ master, sub })
      }
    })
  })

  const handleTestAlarm = () => {
    kitchenAudio.playOrderChime()
  }

  const handleStatusChange = (masterId: string, subId: string, status: OrderStatus) => {
    onUpdateOrderStatus(masterId, subId, status)
    if (alarmSoundEnabled) {
      kitchenAudio.playSuccessPing()
    }
  }

  const handleSaveTheme = () => {
    onUpdateKitchen({
      ...kitchen,
      themeConfig: {
        ...kitchen.themeConfig,
        primaryColor,
        accentColor,
      },
    })
    setSavedThemeFeedback(true)
    setTimeout(() => setSavedThemeFeedback(false), 2500)
  }

  const handleCreateItem = () => {
    if (!newItemNameAr) {
      alert('يرجى إدخال اسم الصنف بالعربية')
      return
    }
    const newItem: MenuItem = {
      id: `m-${Date.now()}`,
      kitchenId: kitchen.id,
      categoryId: 'c-main',
      name: {
        ar: newItemNameAr,
        en: newItemNameEn || newItemNameAr,
        tr: newItemNameEn || newItemNameAr,
      },
      description: {
        ar: 'طبق طازج ومميز تم إعداده بأيدي طهاة المطبخ بعناية فائقة.',
        en: 'Fresh signature dish crafted with premium ingredients.',
        tr: 'Taze ve lezzetli özel mutfak yemeği.',
      },
      price: Number(newItemPrice),
      imageUrl: newItemImageUrl,
      isAvailable: true,
      dietaryTags: ['homemade', 'halal'],
    }
    onAddMenuItem(newItem)
    setShowAddItemModal(false)
    setNewItemNameAr('')
    setNewItemNameEn('')
  }

  const colorPresets = [
    { label: 'Emerald Green', color: '#059669' },
    { label: 'Rose Red', color: '#e11d48' },
    { label: 'Amber Orange', color: '#d97706' },
    { label: 'Royal Violet', color: '#7c3aed' },
    { label: 'Ocean Blue', color: '#0284c7' },
    { label: 'Deep Slate', color: '#334155' },
  ]

  return (
    <div className="space-y-6 sm:space-y-8 pb-28">
      
      {/* Studio Header & Tab Navigation */}
      <div className="p-5 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-slate-100 shrink-0">
            <img
              src={kitchen.logoUrl}
              alt={kitchen.businessName[currentLang]}
              className="w-full h-full object-cover"
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                {kitchen.businessName[currentLang]}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {t('roles.kitchen')}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              {t('kitchenDashboard.title')} • {kitchen.city}, {kitchen.district}
            </p>
          </div>
        </div>

        {/* Tab Buttons, Availability Toggle & Alarm Controller */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
          <button
            onClick={() => onToggleKitchenAvailability(kitchen.id, !kitchen.isAvailable)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
              kitchen.isAvailable
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-md'
                : 'bg-red-600 hover:bg-red-700 text-white border-red-600 shadow-md'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${kitchen.isAvailable ? 'bg-white animate-pulse' : 'bg-red-200'}`} />
            <span>{kitchen.isAvailable ? 'المطبخ متاح للطلبات (مفتوح)' : 'المطبخ غير متاح (مغلق)'}</span>
          </button>

          <button
            onClick={() => setAlarmSoundEnabled(!alarmSoundEnabled)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
              alarmSoundEnabled
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-700 dark:text-amber-400'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 text-slate-400'
            }`}
            title="Audio alarm toggle"
          >
            {alarmSoundEnabled ? <Volume2 className="w-4 h-4 text-amber-600" /> : <VolumeX className="w-4 h-4" />}
            <span>{alarmSoundEnabled ? t('kitchenDashboard.soundAlarmActive') : 'Muted'}</span>
          </button>

          <button
            onClick={handleTestAlarm}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>تجربة نغمة التنبيه</span>
          </button>
        </div>
      </div>

      {/* Subscription Status Card (Visible to Kitchen Owner + Card Auto-Renew) */}
      <div
        className={`p-5 rounded-3xl border flex flex-wrap items-center justify-between gap-4 ${
          kitchen.isFrozen || kitchen.subscriptionStatus === 'Frozen'
            ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800'
            : 'bg-[#F0E5D8]/70 dark:bg-[#2A1112] border-[#D9BF77]/60'
        }`}
      >
        <div className="space-y-1 text-xs">
          <div className="font-black text-sm text-[#2B1414] dark:text-[#F5EDE4]">
            حالة اشتراك المطبخ: {kitchen.isFrozen ? '❄️ مجمد (الاشتراك غير مدفوع)' : '✅ نشط ومدفوع'}
          </div>
          <div className="text-[#6A2C2E]/80 dark:text-[#D9BF77]/80 font-semibold">
            البداية: {kitchen.subscriptionStartDate ? new Date(kitchen.subscriptionStartDate).toLocaleDateString() : '—'} •
            الانتهاء: {kitchen.subscriptionEndDate ? new Date(kitchen.subscriptionEndDate).toLocaleDateString() : '—'} •
            الرسوم الشهرية: {kitchen.subscriptionMonthlyFee} ₺
          </div>
        </div>

        <button
          onClick={() => { setShowSubPayModal(true); setSubPayMsg(null) }}
          className="px-4 py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-extrabold shadow-md transition"
        >
          {kitchen.isFrozen ? 'دفع الاشتراك بالبطاقة وفك التجميد فوراً' : 'تجديد الاشتراك بالبطاقة (30 يوم)'}
        </button>
      </div>

      {showSubPayModal && (
        <div className="p-5 rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/60 space-y-3 shadow-lg">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-sm">دفع الاشتراك بالبطاقة ({kitchen.subscriptionMonthlyFee} ₺)</h3>
            <button onClick={() => setShowSubPayModal(false)} className="text-xs font-bold text-slate-500">إغلاق</button>
          </div>
          {subPayMsg && <div className="text-xs font-bold text-[#6A2C2E] dark:text-[#D9BF77]">{subPayMsg}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="الاسم على البطاقة"
              value={subCardHolder}
              onChange={(e) => setSubCardHolder(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#16090A] text-xs"
            />
            <input
              type="text"
              placeholder="رقم البطاقة (16 رقم)"
              value={subCardNumber}
              onChange={(e) => setSubCardNumber(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#16090A] text-xs font-mono"
            />
            <input
              type="text"
              placeholder="MM/YY"
              value={subCardExpiry}
              onChange={(e) => setSubCardExpiry(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#16090A] text-xs font-mono"
            />
            <input
              type="password"
              placeholder="CVC"
              value={subCardCvc}
              onChange={(e) => setSubCardCvc(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#16090A] text-xs font-mono"
            />
          </div>
          <button
            disabled={subPaying}
            onClick={async () => {
              setSubPaying(true)
              setSubPayMsg(null)
              try {
                const msg = await onPaySubscriptionByCard(kitchen.id, {
                  cardHolderName: subCardHolder,
                  cardNumber: subCardNumber,
                  expiry: subCardExpiry,
                  cvc: subCardCvc,
                })
                setSubPayMsg(`✅ ${msg}`)
              } catch (err: any) {
                setSubPayMsg(`❌ ${err?.message || 'فشل الدفع'}`)
              } finally {
                setSubPaying(false)
              }
            }}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
          >
            {subPaying ? 'جاري معالجة البطاقة...' : `تأكيد دفع ${kitchen.subscriptionMonthlyFee} ₺`}
          </button>
        </div>
      )}

      {/* Main Tabs (Horizontal Scrollable on Mobile) */}
      <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
            activeTab === 'orders'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CookingPot className="w-4 h-4" />
          <span>{t('kitchenDashboard.incomingOrders')} ({mySubOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('menu')}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
            activeTab === 'menu'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>{t('kitchenDashboard.menuManagement')}</span>
        </button>

        <button
          onClick={() => setActiveTab('theme')}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
            activeTab === 'theme'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>{t('kitchenDashboard.themeCustomizer')}</span>
        </button>
      </div>

      {/* TAB 1: LIVE INCOMING ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {mySubOrders.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
              <Clock className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                لا توجد طلبات واردة حالياً
              </h3>
              <p className="text-xs text-slate-400">
                ستظهر الطلبات الجديدة هنا فور قيام الزبائن بتأكيدها مع إطلاق إنذار صوتي فوري.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {mySubOrders.map(({ master, sub }) => (
                <div
                  key={sub.id}
                  className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border transition-all space-y-5 shadow-sm ${
                    sub.status === 'PENDING_APPROVAL'
                      ? 'border-[#6A2C2E] ring-2 ring-[#6A2C2E]/25 animate-order-alert'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Order Card Top Bar */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {master.orderNumber}
                        </span>
                        {sub.orderType === 'SCHEDULED_PREORDER' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            📅 حجز مسبق ({sub.scheduledDateTime})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        الزبون: {master.customerName} • {master.customerPhone}
                      </p>
                    </div>

                    <span className="text-xs font-black px-3 py-1 rounded-full uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {sub.status}
                    </span>
                  </div>

                  {/* Items List */}
                  <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                    {sub.items.map((it) => (
                      <div key={it.id} className="flex justify-between items-center">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {it.quantity}x {it.menuItem.name[currentLang]}
                        </span>
                        <span className="text-slate-500 font-mono">
                          {(it.menuItem.discountPrice || it.menuItem.price) * it.quantity} ₺
                        </span>
                      </div>
                    ))}
                    {master.deliveryNotes && (
                      <p className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                        ⚠️ ملاحظة: {master.deliveryNotes}
                      </p>
                    )}
                  </div>

                  {/* Financials & Payment Method */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-500">
                      الدفع: <strong className="text-slate-800 dark:text-slate-200">{master.paymentMethod}</strong>
                    </span>
                    <span className="text-sm font-extrabold text-rose-600">
                      المجموع: {sub.total} ₺
                    </span>
                  </div>

                  {/* Operational Action Buttons */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                    {master.cancellationRequested && (
                      <div className="w-full p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 space-y-2">
                        <div className="text-xs font-extrabold text-red-700 dark:text-red-300">
                          ⚠️ طلب العميل إلغاء هذا الطلب (بعد دفع العربون): "{master.cancellationReason}"
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => onResolveCancelRequest(master.id, true)}
                            className="flex-1 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                          >
                            قبول الإلغاء
                          </button>
                          <button
                            onClick={() => onResolveCancelRequest(master.id, false)}
                            className="flex-1 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-bold"
                          >
                            رفض الإلغاء والمتابعة
                          </button>
                        </div>
                      </div>
                    )}

                    {sub.status === 'PENDING_APPROVAL' && (
                      <>
                        <button
                          onClick={() => onApproveOrder(master.id)}
                          className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition"
                        >
                          موافقة وطلب العربون / الدفع ({master.depositAmount} ₺)
                        </button>
                        <button
                          onClick={() => onRejectOrder(master.id)}
                          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 font-bold text-xs transition"
                        >
                          {t('kitchenDashboard.rejectOrder')}
                        </button>
                      </>
                    )}

                    {sub.status === 'AWAITING_PAYMENT' && (
                      <div className="w-full py-2 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-amber-800 dark:text-amber-300 text-xs font-bold text-center">
                        ⏳ بانتظار قيام العميل بدفع العربون ({master.depositAmount} ₺) أو المبلغ الكامل لتأكيد الطلب
                      </div>
                    )}

                    {sub.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleStatusChange(master.id, sub.id, 'PREPARING')}
                        className="w-full py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-white font-bold text-xs shadow-md transition"
                      >
                        {t('kitchenDashboard.markPreparing')}
                      </button>
                    )}

                    {sub.status === 'PREPARING' && (
                      <button
                        onClick={() => handleStatusChange(master.id, sub.id, 'READY_FOR_PICKUP')}
                        className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition"
                      >
                        {t('kitchenDashboard.markReady')}
                      </button>
                    )}

                    {sub.status === 'READY_FOR_PICKUP' && (
                      <button
                        onClick={() => handleStatusChange(master.id, sub.id, 'OUT_FOR_DELIVERY')}
                        className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition"
                      >
                        {t('kitchenDashboard.markOutForDelivery')}
                      </button>
                    )}

                    {sub.status === 'OUT_FOR_DELIVERY' && (
                      <button
                        onClick={() => handleStatusChange(master.id, sub.id, 'DELIVERED')}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition"
                      >
                        {t('kitchenDashboard.markDelivered')}
                      </button>
                    )}

                    {sub.status === 'DELIVERED' && (
                      <span className="w-full py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs text-center flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        تم التسليم وإنهاء الطلب
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MENU, STOCK, & DISCOUNT/OFFER MANAGER */}
      {activeTab === 'menu' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                {t('kitchenDashboard.menuManagement')}
              </h3>
              <p className="text-xs text-slate-500">
                التحكم بالتوفر، إضافة خصومات وعروض، وإضافة أطباق جديدة
              </p>
            </div>
            <button
              onClick={() => setShowAddItemModal(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t('kitchenDashboard.addItem')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {menuItems.filter((i) => i.kitchenId === kitchen.id).map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="relative h-40 rounded-2xl overflow-hidden bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.name[currentLang]}
                      className="w-full h-full object-cover"
                    />
                    {item.discountPrice && (
                      <span className="absolute top-2 start-2 px-2.5 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-black shadow-md animate-pulse">
                        عرض خاص SALE
                      </span>
                    )}
                    {!item.isAvailable && (
                      <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px] flex items-center justify-center text-white font-bold text-xs">
                        {t('menu.outOfStock')}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {item.name[currentLang]}
                    </h4>
                    
                    {/* Price with Discount */}
                    <div className="flex items-center gap-2 mt-1">
                      {item.discountPrice ? (
                        <>
                          <span className="text-base font-extrabold text-rose-600">
                            {item.discountPrice} ₺
                          </span>
                          <span className="text-xs text-slate-400 line-through">
                            {item.price} ₺
                          </span>
                        </>
                      ) : (
                        <span className="text-base font-extrabold text-slate-900 dark:text-white">
                          {item.price} ₺
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Management Action Buttons: Discount + Stock Toggle */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <button
                    onClick={() => setSelectedDiscountItem(item)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 transition"
                    title="تعديل أو إضافة خصم"
                  >
                    <Tag className="w-3.5 h-3.5 text-amber-600" />
                    <span>{item.discountPrice ? 'تعديل الخصم' : 'إضافة خصم'}</span>
                  </button>

                  <button
                    onClick={() => onToggleItemAvailability(item.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition ${
                      item.isAvailable
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {item.isAvailable ? t('menu.inStock') : t('menu.outOfStock')}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Item Modal with DRAG & DROP PHOTO UPLOADER */}
          {showAddItemModal && (
            <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {t('kitchenDashboard.addItem')}
                  </h3>
                  <button
                    onClick={() => setShowAddItemModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">اسم الصنف (بالعربية)</label>
                    <input
                      type="text"
                      value={newItemNameAr}
                      onChange={(e) => setNewItemNameAr(e.target.value)}
                      placeholder="مثال: منسف لحم بلدي فاخر"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Item Name (English / Turkish)</label>
                    <input
                      type="text"
                      value={newItemNameEn}
                      onChange={(e) => setNewItemNameEn(e.target.value)}
                      placeholder="e.g. Royal Lamb Mansaf"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">السعر (ليرة ₺)</label>
                    <input
                      type="number"
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                    />
                  </div>

                  {/* Drag and Drop Image Uploader (Solves User's Request!) */}
                  <ImageUploadDropzone
                    currentImageUrl={newItemImageUrl}
                    onImageSelected={(url) => setNewItemImageUrl(url)}
                    label="صورة الطبق (اسحب الصورة أو اختر من جهازك أو اختر نموذجاً):"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setShowAddItemModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    onClick={handleCreateItem}
                    className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/25 transition active:scale-95"
                  >
                    {t('common.save')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: THEME & VISUAL BRANDING CUSTOMIZER */}
      {activeTab === 'theme' && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm max-w-2xl space-y-6">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {t('kitchenDashboard.themeCustomizer')}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              اختر الألوان التي تعكس هوية مطبخك وتظهر للزبائن في صفحة البورتفوليو الخاصة بك.
            </p>
          </div>

          {/* Color Presets */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              قوالب الألوان السريعة:
            </label>
            <div className="flex flex-wrap gap-2.5">
              {colorPresets.map((p) => (
                <button
                  key={p.color}
                  onClick={() => setPrimaryColor(p.color)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                    primaryColor === p.color
                      ? 'border-slate-900 dark:border-white shadow-md'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full" style={{ backgroundColor: p.color }} />
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Hex Pickers */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('kitchenDashboard.primaryColor')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0"
                />
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('kitchenDashboard.accentColor')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0"
                />
                <input
                  type="text"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono font-bold"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              onClick={handleSaveTheme}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-rose-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-rose-500 text-white font-bold text-xs shadow-md transition active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>{t('kitchenDashboard.saveTheme')}</span>
            </button>

            {savedThemeFeedback && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 animate-pulse">
                <CheckCircle2 className="w-4 h-4" />
                تم حفظ وتطبيق التخصيص بنجاح!
              </span>
            )}
          </div>
        </div>
      )}

      {/* Discount / Offer Modal */}
      <DiscountOfferModal
        isOpen={Boolean(selectedDiscountItem)}
        onClose={() => setSelectedDiscountItem(null)}
        item={selectedDiscountItem}
        currentLang={currentLang}
        onApplyDiscount={onApplyItemDiscount}
      />

    </div>
  )
}

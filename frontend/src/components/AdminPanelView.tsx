import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShieldCheck,
  Store,
  ShoppingBag,
  CheckCircle2,
  Search,
  Lock,
  Plus,
  Trash2,
  Snowflake,
  Sun,
  X,
  AlertTriangle,
} from 'lucide-react'
import type { KitchenProfile, MasterOrder, SupportedLanguage, User } from '../types'
import { validateEmail, validatePassword, validatePhone, validateSafeText } from '../lib/security'

interface AdminPanelViewProps {
  kitchens: KitchenProfile[]
  orders: MasterOrder[]
  currentUser: User | null
  onOpenAuthModal: () => void
  onApproveKitchen: (kitchenId: string) => Promise<void>
  onRejectKitchen: (kitchenId: string) => Promise<void>
  onAddKitchen: (payload: {
    businessName: string
    ownerName: string
    ownerEmail: string
    ownerPassword: string
    phoneNumber: string
    city: string
    subscriptionMonthlyFee: number
    subscriptionDays: number
  }) => Promise<void>
  onDeleteKitchen: (kitchenId: string) => Promise<void>
  onFreezeKitchen: (kitchenId: string) => Promise<void>
  onUnfreezeKitchen: (kitchenId: string) => Promise<void>
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  kitchens,
  orders,
  currentUser,
  onOpenAuthModal,
  onApproveKitchen,
  onRejectKitchen,
  onAddKitchen,
  onDeleteKitchen,
  onFreezeKitchen,
  onUnfreezeKitchen,
}) => {
  const { i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage

  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [businessName, setBusinessName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [city, setCity] = useState('İstanbul')
  const [monthlyFee, setMonthlyFee] = useState(500)
  const [subDays, setSubDays] = useState(30)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isAdmin = currentUser && currentUser.role === 'admin'

  if (!isAdmin) {
    return (
      <div className="py-20 px-4 max-w-md mx-auto text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-[#2B1414] dark:text-[#F5EDE4]">غير مصرح بالوصول</h2>
        <button
          onClick={onOpenAuthModal}
          className="px-5 py-2.5 rounded-xl bg-[#6A2C2E] text-[#F0E5D8] font-bold text-xs"
        >
          تسجيل الدخول
        </button>
      </div>
    )
  }

  const activeSubscriptions = kitchens.filter((k) => !k.isFrozen && k.subscriptionStatus === 'Active').length
  const frozenKitchens = kitchens.filter((k) => k.isFrozen || k.subscriptionStatus === 'Frozen').length
  const pendingApprovals = kitchens.filter((k) => k.approvalStatus === 'Pending').length

  const filteredKitchens = kitchens.filter(
    (k) =>
      k.businessName[currentLang]?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      k.city.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateKitchen = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const nameErr = validateSafeText(businessName, 'اسم المطبخ', 2, 120)
    if (nameErr) return setFormError(nameErr)
    const emailErr = validateEmail(ownerEmail)
    if (emailErr) return setFormError(emailErr)
    const passErr = validatePassword(ownerPassword, true)
    if (passErr) return setFormError(passErr)
    const phoneErr = validatePhone(phoneNumber)
    if (phoneErr) return setFormError(phoneErr)

    setSubmitting(true)
    try {
      await onAddKitchen({
        businessName,
        ownerName: ownerName || businessName,
        ownerEmail,
        ownerPassword,
        phoneNumber,
        city,
        subscriptionMonthlyFee: Number(monthlyFee),
        subscriptionDays: Number(subDays),
      })
      setShowAddModal(false)
      setBusinessName('')
      setOwnerName('')
      setOwnerEmail('')
      setOwnerPassword('')
      setPhoneNumber('')
    } catch (err: any) {
      setFormError(err?.message || 'تعذر إضافة المطبخ')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Compact Operational Header (No marketing text) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-[#6A2C2E] text-[#F0E5D8]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-black text-[#2B1414] dark:text-[#F5EDE4]">
            لوحة الإدارة والاشتراكات
          </h1>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-extrabold shadow-md transition"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة مطبخ جديد</span>
        </button>
      </div>

      {/* Compact KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40">
          <div className="text-xs font-bold text-[#6A2C2E]/75 dark:text-[#D9BF77]/75 flex items-center gap-1.5">
            <Store className="w-4 h-4" /> إجمالي المطابخ
          </div>
          <div className="text-2xl font-black mt-1">{kitchens.length}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40">
          <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">اشتراكات نشطة</div>
          <div className="text-2xl font-black mt-1 text-emerald-600">{activeSubscriptions}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40">
          <div className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
            <Snowflake className="w-4 h-4" /> مطابخ مجمدة
          </div>
          <div className="text-2xl font-black mt-1 text-blue-600">{frozenKitchens}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40">
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4" /> طلبات بانتظار الموافقة / الكل
          </div>
          <div className="text-2xl font-black mt-1">
            {pendingApprovals} / {orders.length}
          </div>
        </div>
      </div>

      {/* Kitchen & Subscription Management Table */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-black text-base text-[#2B1414] dark:text-[#F5EDE4]">
            إدارة المطابخ، الاشتراكات، والتجميد التلقائي
          </h2>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value.replace(/[<>]/g, ''))}
              placeholder="بحث..."
              className="w-full py-2 ps-9 pe-3 rounded-xl border border-[#D9BF77]/50 bg-[#FBF7F2] dark:bg-[#16090A] text-xs"
            />
            <Search className="w-4 h-4 text-[#A45B3D] absolute start-3 top-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-[#F0E5D8]/60 dark:bg-[#3A0B0B]/50 text-[#6A2C2E] dark:text-[#D9BF77] font-bold">
              <tr>
                <th className="py-3 px-3 text-start">المطبخ</th>
                <th className="py-3 px-3 text-start">الاعتماد</th>
                <th className="py-3 px-3 text-start">الاشتراك (البداية / الانتهاء)</th>
                <th className="py-3 px-3 text-start">حالة الاشتراك</th>
                <th className="py-3 px-3 text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9BF77]/20">
              {filteredKitchens.map((k) => {
                const startStr = k.subscriptionStartDate
                  ? new Date(k.subscriptionStartDate).toLocaleDateString()
                  : '—'
                const endStr = k.subscriptionEndDate
                  ? new Date(k.subscriptionEndDate).toLocaleDateString()
                  : '—'
                return (
                  <tr key={k.id} className="hover:bg-[#FBF7F2] dark:hover:bg-[#2A1112]/40">
                    <td className="py-3.5 px-3 font-bold flex items-center gap-2.5">
                      <img src={k.logoUrl} alt="" className="w-8 h-8 rounded-lg object-cover" />
                      <div>
                        <div>{k.businessName[currentLang]}</div>
                        <div className="text-[10px] text-slate-500">{k.city} • {k.subscriptionMonthlyFee} ₺/شهر</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      {k.approvalStatus === 'Approved' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> معتمد
                        </span>
                      ) : k.approvalStatus === 'Rejected' ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">مرفوض</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">معلق</span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[11px]">
                      <div>من: {startStr}</div>
                      <div>إلى: {endStr}</div>
                    </td>

                    <td className="py-3.5 px-3">
                      {k.isFrozen || k.subscriptionStatus === 'Frozen' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[11px]">
                          <Snowflake className="w-3 h-3" /> مجمد (غير مدفوع)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                          مدفوع ونشط
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-end">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {k.approvalStatus !== 'Approved' && (
                          <button
                            onClick={() => onApproveKitchen(k.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                          >
                            قبول
                          </button>
                        )}
                        {k.approvalStatus === 'Pending' && (
                          <button
                            onClick={() => onRejectKitchen(k.id)}
                            className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold"
                          >
                            رفض
                          </button>
                        )}
                        {k.isFrozen ? (
                          <button
                            onClick={() => onUnfreezeKitchen(k.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold inline-flex items-center gap-1"
                          >
                            <Sun className="w-3 h-3" /> فك التجميد
                          </button>
                        ) : (
                          <button
                            onClick={() => onFreezeKitchen(k.id)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold inline-flex items-center gap-1"
                          >
                            <Snowflake className="w-3 h-3" /> تجميد
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (window.confirm(`هل تريد حذف المطبخ "${k.businessName[currentLang]}" نهائياً؟`)) {
                              onDeleteKitchen(k.id)
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Kitchen Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateKitchen}
            className="w-full max-w-md rounded-3xl bg-[#FBF7F2] dark:bg-[#220E0F] border border-[#D9BF77]/50 p-6 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D9BF77]/30 pb-3">
              <h3 className="font-black text-base">إضافة مطبخ جديد</h3>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="اسم المطبخ"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
            />
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="اسم صاحب المطبخ"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
            />
            <input
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="البريد الإلكتروني لصاحب المطبخ"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
            />
            <input
              type="password"
              required
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="كلمة المرور (8 أحرف + كبير + صغير + رقم)"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
            />
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="رقم الهاتف / واتساب (+905551234567)"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="المدينة"
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
              />
              <input
                type="number"
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(Number(e.target.value))}
                placeholder="الاشتراك ₺"
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
              />
              <input
                type="number"
                value={subDays}
                onChange={(e) => setSubDays(Number(e.target.value))}
                placeholder="الأيام"
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] font-extrabold text-xs"
            >
              {submitting ? 'جاري الإضافة...' : 'حفظ وإضافة المطبخ'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  ShieldCheck, 
  Store, 
  ShoppingBag, 
  TrendingUp, 
  DollarSign, 
  Server, 
  Activity, 
  CheckCircle2, 
  Search,
  Lock,
  UserCheck
} from 'lucide-react'
import type { KitchenProfile, MasterOrder, SupportedLanguage, User } from '../types'

interface AdminPanelViewProps {
  kitchens: KitchenProfile[]
  orders: MasterOrder[]
  currentUser: User | null
  onOpenAuthModal: () => void
  onApproveKitchen: (kitchenId: string) => Promise<void>
  onRejectKitchen: (kitchenId: string) => Promise<void>
  onToggleKitchenActive: (kitchenId: string) => void
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  kitchens,
  orders,
  currentUser,
  onOpenAuthModal,
  onApproveKitchen,
  onRejectKitchen,
  onToggleKitchenActive,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage

  const [searchTerm, setSearchTerm] = useState('')
  const [commissionRate, setCommissionRate] = useState(8) // 8% platform fee

  // RBAC Check: Only Platform Admin can enter Admin Panel
  const isAdmin = currentUser && currentUser.role === 'admin'

  if (!isAdmin) {
    return (
      <div className="py-20 px-4 max-w-xl mx-auto text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-purple-100 dark:bg-purple-950/70 border border-purple-300 dark:border-purple-800 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto shadow-xl">
          <Lock className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            لوحة الإدارة المركزية مقفلة للمسؤولين فقط
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            هذه المنطقة مخصصة لمسؤولي المنصة لمراجعة السجلات المالية، اعتماد وثائق المطابخ وتحديد نسب العمولات.
          </p>
        </div>

        <button
          onClick={onOpenAuthModal}
          className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-xl shadow-purple-600/25 active:scale-95 transition"
        >
          <UserCheck className="w-4 h-4" />
          <span>تسجيل الدخول كمدير منصة (Admin Demo)</span>
        </button>
      </div>
    )
  }

  // Calculate high-level platform KPIs
  const totalOrdersCount = orders.length
  const totalVolume = orders.reduce((sum, o) => sum + o.grandTotal, 0)
  const totalPlatformRevenue = (totalVolume * (commissionRate / 100)).toFixed(2)

  const filteredKitchens = kitchens.filter((k) =>
    k.businessName[currentLang]?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    k.city.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 sm:space-y-10 pb-28">
      
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-purple-200 text-xs font-bold border border-white/10">
            <ShieldCheck className="w-4 h-4 text-purple-300" />
            <span>Super-Admin Core</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            {t('admin.title')}
          </h1>
          <p className="text-xs text-purple-200 max-w-xl">
            مراقبة شاملة لكافة طلبات المنصة، إدارة شركاء المطابخ، والتحكم بمعدلات العمولة ومطابقة المدفوعات.
          </p>
        </div>

        {/* Commission quick adjuster */}
        <div className="p-4 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md space-y-1.5 text-xs">
          <span className="text-purple-200 font-bold block">معدل عمولة المنصة:</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="30"
              value={commissionRate}
              onChange={(e) => setCommissionRate(Number(e.target.value))}
              className="w-16 px-2 py-1 rounded-lg bg-white/20 text-white font-bold font-mono text-center border-0"
            />
            <span className="font-bold">%</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        
        {/* Total Kitchens */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.totalKitchens')}</span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600">
              <Store className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {kitchens.length}
          </div>
          <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
            <Activity className="w-3.5 h-3.5" />
            100% نشط وجاهز للطلبات
          </span>
        </div>

        {/* Total Orders */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.totalOrders')}</span>
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {totalOrdersCount}
          </div>
          <span className="text-[11px] text-slate-400">
            يشمل الطلبات الفورية والمسبقة
          </span>
        </div>

        {/* Gross Volume */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.grossVolume')}</span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {totalVolume.toFixed(2)} ₺
          </div>
          <span className="text-[11px] text-slate-400">
            حجم التداول المالي عبر المنصة
          </span>
        </div>

        {/* Platform Revenue */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">{t('admin.platformCommission')}</span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
            {totalPlatformRevenue} ₺
          </div>
          <span className="text-[11px] text-purple-600 font-bold">
            صافي إيرادات بنسبة {commissionRate}%
          </span>
        </div>

      </div>

      {/* Kitchen Management & Verification Table */}
      <div className="p-5 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              إدارة وتوثيق المطابخ الشريكة
            </h3>
            <p className="text-xs text-slate-500">
              اعتماد الوثائق الصحية، التحقق من الجودة وتفعيل/تعليق الشركاء.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث عن مطبخ..."
              className="w-full py-2 ps-9 pe-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
            />
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 text-start">المطبخ</th>
                <th className="py-3 px-4 text-start">المدينة / الحي</th>
                <th className="py-3 px-4 text-start">التقييم</th>
                <th className="py-3 px-4 text-start">توثيق المنصة</th>
                <th className="py-3 px-4 text-start">حالة الحساب</th>
                <th className="py-3 px-4 text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredKitchens.map((k) => (
                <tr key={k.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                  <td className="py-4 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <img src={k.logoUrl} alt="logo" className="w-8 h-8 rounded-lg object-cover" />
                    <span>{k.businessName[currentLang]}</span>
                  </td>
                  <td className="py-4 px-4 text-slate-600 dark:text-slate-400">
                    {k.city}, {k.district}
                  </td>
                  <td className="py-4 px-4 font-bold text-slate-800 dark:text-slate-200">
                    ⭐ {k.rating} ({k.reviewCount})
                  </td>
                  <td className="py-4 px-4">
                    {k.approvalStatus === 'Approved' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        معتمد ومقبول
                      </span>
                    ) : k.approvalStatus === 'Rejected' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                        مرفوض
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        بانتظار موافقة الإدارة
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    {k.isAvailable ? (
                      <span className="text-emerald-600 font-bold">متاح</span>
                    ) : (
                      <span className="text-rose-600 font-bold">غير متاح</span>
                    )}
                  </td>
                  <td className="py-4 px-4 text-end space-x-2 rtl:space-x-reverse">
                    {k.approvalStatus !== 'Approved' && (
                      <button
                        onClick={() => onApproveKitchen(k.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition"
                      >
                        قبول المطبخ
                      </button>
                    )}
                    {k.approvalStatus !== 'Rejected' && (
                      <button
                        onClick={() => onRejectKitchen(k.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-bold transition"
                      >
                        رفض
                      </button>
                    )}
                    <button
                      onClick={() => onToggleKitchenActive(k.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
                    >
                      {k.isActive ? 'تعليق' : 'تنشيط'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Telemetry & SignalR Status */}
      <div className="p-6 rounded-3xl bg-slate-900 text-slate-300 border border-slate-800 shadow-sm space-y-4 text-xs font-mono">
        <div className="flex items-center justify-between text-slate-400 font-sans font-bold">
          <span className="flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400" />
            <span>{t('admin.systemHealth')} (.NET 9 Web API + PostgreSQL + SignalR)</span>
          </span>
          <span className="text-emerald-400">● 100% OPERATIONAL</span>
        </div>

        <div className="p-4 rounded-2xl bg-black/40 space-y-1 text-slate-400">
          <p>[SignalR Hub] KitchenAlarmHub connected on wss://localhost:5000/hubs/kitchen-alarm</p>
          <p>[Database] PostgreSQL Npgsql: Connected to kitchen_db on localhost:5432</p>
          <p>[Security] RBAC Gate Active: PlatformAdmin authenticated.</p>
        </div>
      </div>

    </div>
  )
}

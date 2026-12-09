import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  User as UserIcon, 
  ChefHat, 
  ShieldCheck, 
  Lock, 
  X, 
  Sparkles, 
  Mail, 
  Phone 
} from 'lucide-react'
import type { User, UserRole } from '../types'
import { loginAndGetJwt } from '../services/api'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  onLoginSuccess: (user: User) => void
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [role, setRole] = useState<UserRole>('customer')
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')

  if (!isOpen) return null

  // Fast 1-Click Demo Profiles
  const demoProfiles: { label: string; role: UserRole; icon: React.ReactNode; user: User }[] = [
    {
      label: 'دخول كزبون (Customer)',
      role: 'customer',
      icon: <UserIcon className="w-4 h-4 text-blue-500" />,
      user: {
        id: 'usr-customer-demo',
        name: 'طارق الدوسري',
        email: 'customer@matbakh.app',
        phone: '+90 552 111 2233',
        role: 'customer',
        preferredLanguage: 'ar',
      },
    },
    {
      label: 'دخول كشيف مطبخ (أم سالم)',
      role: 'kitchen',
      icon: <ChefHat className="w-4 h-4 text-emerald-500" />,
      user: {
        id: 'usr-kitchen-demo',
        name: 'أم سالم - مطبخ المأكولات الشامية',
        email: 'umsalem@matbakh.app',
        phone: '+90 535 000 1122',
        role: 'kitchen',
        preferredLanguage: 'ar',
      },
    },
    {
      label: 'دخول كمدير منصة (Platform Admin)',
      role: 'admin',
      icon: <ShieldCheck className="w-4 h-4 text-purple-500" />,
      user: {
        id: 'usr-admin-demo',
        name: 'مدير النظام المركزي',
        email: 'admin@matbakh.app',
        phone: '+90 555 000 0001',
        role: 'admin',
        preferredLanguage: 'ar',
      },
    },
  ]

  const handleDemoLogin = async (user: User) => {
    try {
      await loginAndGetJwt(user.email, 'password')
    } catch (e) {
      console.warn('API JWT fetch fallback:', e)
    }
    onLoginSuccess(user)
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await loginAndGetJwt(email, password || 'password')
    } catch (e) {
      console.warn('API JWT fetch fallback:', e)
    }
    const user: User = {
      id: `usr-${Date.now()}`,
      name: fullName || (email.split('@')[0] || 'مستخدم جديد'),
      email: email || 'user@matbakh.app',
      phone: phone || '+90 555 000 0000',
      role: role,
      preferredLanguage: 'ar',
    }
    onLoginSuccess(user)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {mode === 'login' ? 'تسجيل الدخول إلى مطبخ' : 'إنشاء حساب جديد'}
              </h3>
              <p className="text-[11px] text-slate-400">
                منصة المطابخ السحابية والمأكولات المنزلية
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1-Click Fast Demo Logins */}
        <div className="space-y-2 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50">
          <span className="text-[11px] font-black text-amber-800 dark:text-amber-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>تجربة سريعة بنقرة واحدة (One-Click Demo):</span>
          </span>
          <div className="space-y-1.5 pt-1">
            {demoProfiles.map((dp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleDemoLogin(dp.user)}
                className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-900/40 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-amber-400 hover:bg-amber-100/30 transition flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  {dp.icon}
                  <span>{dp.label}</span>
                </div>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 uppercase font-mono">
                  {dp.role}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {mode === 'register' && (
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">الاسم الكامل</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="محمد أحمد"
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
                <UserIcon className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
              </div>
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">البريد الإلكتروني</label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">كلمة المرور</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">رقم الهاتف</label>
                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+90 555 123 4567"
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                  <Phone className="w-4 h-4 text-slate-400 absolute start-3 top-3" />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">نوع الحساب:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('customer')}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs transition ${
                      role === 'customer'
                        ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    زبون / مشتري
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('kitchen')}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs transition ${
                      role === 'kitchen'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    شريك مطبخ / شيف
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/25 active:scale-98 transition mt-2"
          >
            {mode === 'login' ? t('nav.login') : 'إنشاء الحساب ومتابعة'}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="text-center pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-xs text-rose-600 dark:text-rose-400 font-bold hover:underline"
          >
            {mode === 'login'
              ? 'ليس لديك حساب؟ سجل حساباً جديداً كزبون أو شيف'
              : 'لديك حساب بالفعل؟ تسجيل الدخول'}
          </button>
        </div>

      </div>
    </div>
  )
}

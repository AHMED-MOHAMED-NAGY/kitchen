import React, { useState } from 'react'
import { Lock, X, Mail, Phone, User as UserIcon, ChefHat, AlertTriangle, CheckCircle2, MapPin } from 'lucide-react'
import type { User } from '../types'
import { loginUnified, registerUser } from '../services/api'
import { validateEmail, validatePassword, validatePhone, validateSafeText } from '../lib/security'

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
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [applyAsKitchen, setApplyAsKitchen] = useState(false)
  const [kitchenBusinessName, setKitchenBusinessName] = useState('')
  const [kitchenDescription, setKitchenDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfoMsg(null)

    const emailErr = validateEmail(email)
    if (emailErr) return setError(emailErr)

    const passErr = validatePassword(password, mode === 'register')
    if (passErr) return setError(passErr)

    if (mode === 'register') {
      const nameErr = validateSafeText(fullName, 'الاسم الكامل', 2, 150)
      if (nameErr) return setError(nameErr)
      const phoneErr = validatePhone(phone)
      if (phoneErr) return setError(phoneErr)
      const addrErr = validateSafeText(deliveryAddress, 'العنوان', 0, 500)
      if (addrErr) return setError(addrErr)
      if (applyAsKitchen) {
        const kNameErr = validateSafeText(kitchenBusinessName, 'اسم المطبخ', 2, 120)
        if (kNameErr) return setError(kNameErr)
        const kDescErr = validateSafeText(kitchenDescription, 'وصف المطبخ', 0, 400)
        if (kDescErr) return setError(kDescErr)
      }
    }

    setIsSubmitting(true)
    try {
      if (mode === 'login') {
        const { user } = await loginUnified(email, password)
        onLoginSuccess(user)
        onClose()
      } else {
        const { user, message } = await registerUser({
          email,
          password,
          fullName,
          phoneNumber: phone,
          whatsAppNumber: phone,
          deliveryAddress,
          applyAsKitchen,
          kitchenBusinessName: applyAsKitchen ? kitchenBusinessName : undefined,
          kitchenDescription: applyAsKitchen ? kitchenDescription : undefined,
        })
        if (applyAsKitchen) {
          setInfoMsg(message || 'تم إرسال طلب المطبخ بنجاح. بانتظار موافقة مدير المنصة.')
        }
        onLoginSuccess(user)
        onClose()
      }
    } catch (err: any) {
      setError(err?.message || 'فشل الاتصال بالخادم. يرجى التحقق من البيانات.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FBF7F2] dark:bg-[#220E0F] rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#D9BF77]/40 dark:border-[#A45B3D]/40 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D9BF77]/30 dark:border-[#A45B3D]/30 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-[#6A2C2E] text-[#F0E5D8]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[#2B1414] dark:text-[#F5EDE4]">
                {mode === 'login' ? 'تسجيل الدخول الموحد' : 'إنشاء حساب جديد'}
              </h3>
              <p className="text-[11px] text-[#6A2C2E]/80 dark:text-[#D9BF77]/80">
                {mode === 'login'
                  ? 'يحدد النظام صلاحيتك تلقائياً (زبون / مطبخ / إدارة) من قاعدة البيانات'
                  : 'انضم كعميل أو قدّم طلب تسجيل مطبخ (بموافقة الإدارة)'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#6A2C2E] dark:text-[#D9BF77] hover:bg-[#F0E5D8] dark:hover:bg-[#3A0B0B] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">
                  الاسم الكامل
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 absolute top-3 start-3 text-[#A45B3D]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: أحمد محمد"
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 text-sm text-[#2B1414] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#6A2C2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">
                  رقم الهاتف / واتساب
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute top-3 start-3 text-[#A45B3D]" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+905551234567"
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 text-sm text-[#2B1414] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#6A2C2E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">
                  عنوان التوصيل
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute top-3 start-3 text-[#A45B3D]" />
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="المدينة، الحي، الشارع..."
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 text-sm text-[#2B1414] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#6A2C2E]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute top-3 start-3 text-[#A45B3D]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 text-sm text-[#2B1414] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#6A2C2E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute top-3 start-3 text-[#A45B3D]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? '8 أحرف على الأقل (حرف كبير + صغير + رقم)' : '••••••••'}
                className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 text-sm text-[#2B1414] dark:text-[#F5EDE4] focus:outline-none focus:ring-2 focus:ring-[#6A2C2E]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div className="p-3 rounded-2xl bg-[#F0E5D8]/60 dark:bg-[#3A0B0B]/40 border border-[#D9BF77]/40 space-y-2.5">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8]">
                <input
                  type="checkbox"
                  checked={applyAsKitchen}
                  onChange={(e) => setApplyAsKitchen(e.target.checked)}
                  className="rounded accent-[#6A2C2E]"
                />
                <ChefHat className="w-4 h-4 text-[#A45B3D]" />
                <span>تقديم طلب تسجيل مطبخ جديد (يتطلب موافقة الإدارة)</span>
              </label>

              {applyAsKitchen && (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    required
                    value={kitchenBusinessName}
                    onChange={(e) => setKitchenBusinessName(e.target.value)}
                    placeholder="اسم المطبخ التجاري"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs text-[#2B1414] dark:text-[#F5EDE4]"
                  />
                  <textarea
                    rows={2}
                    value={kitchenDescription}
                    onChange={(e) => setKitchenDescription(e.target.value)}
                    placeholder="نبذة قصيرة عن المأكولات التي تقدمها..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#16090A] border border-[#D9BF77]/50 text-xs text-[#2B1414] dark:text-[#F5EDE4]"
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] font-bold text-sm shadow-lg transition disabled:opacity-60"
          >
            {isSubmitting
              ? 'جاري التحقق...'
              : mode === 'login'
              ? 'تسجيل الدخول'
              : applyAsKitchen
              ? 'إرسال طلب المطبخ'
              : 'إنشاء الحساب'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-[#D9BF77]/30 dark:border-[#A45B3D]/30">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
              setInfoMsg(null)
            }}
            className="text-xs font-bold text-[#6A2C2E] dark:text-[#D9BF77] hover:underline"
          >
            {mode === 'login' ? 'ليس لديك حساب؟ أنشئ حساباً جديداً أو سجّل مطبخك' : 'لديك حساب بالفعل؟ سجل الدخول'}
          </button>
        </div>
      </div>
    </div>
  )
}

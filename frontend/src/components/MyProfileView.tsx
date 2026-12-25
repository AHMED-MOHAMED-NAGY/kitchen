import React, { useState } from 'react'
import { User as UserIcon, Phone, MapPin, Lock, Save, CheckCircle2, AlertTriangle, MessageCircle } from 'lucide-react'
import type { SupportedLanguage, User } from '../types'
import { updateMyProfile, changeMyPassword } from '../services/api'
import { validatePassword, validatePhone, validateSafeText } from '../lib/security'

interface MyProfileViewProps {
  user: User
  onProfileUpdated: (user: User) => void
}

export const MyProfileView: React.FC<MyProfileViewProps> = ({ user, onProfileUpdated }) => {
  const [fullName, setFullName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone)
  const [whatsApp, setWhatsApp] = useState(user.whatsAppNumber || user.phone)
  const [address, setAddress] = useState(user.deliveryAddress || '')
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(user.preferredLanguage || 'ar')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')

  const [status, setStatus] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus(null)

    const nameErr = validateSafeText(fullName, 'الاسم الكامل', 2, 150)
    if (nameErr) return setStatus({ type: 'error', text: nameErr })

    const phoneErr = validatePhone(phone)
    if (phoneErr) return setStatus({ type: 'error', text: phoneErr })

    const waErr = validatePhone(whatsApp)
    if (waErr) return setStatus({ type: 'error', text: waErr })

    const addrErr = validateSafeText(address, 'عنوان التوصيل', 0, 500)
    if (addrErr) return setStatus({ type: 'error', text: addrErr })

    setSaving(true)
    try {
      const updated = await updateMyProfile({
        fullName,
        phoneNumber: phone,
        whatsAppNumber: whatsApp,
        deliveryAddress: address,
        preferredLanguage,
      })
      onProfileUpdated(updated)
      setStatus({ type: 'success', text: 'تم حفظ بيانات ملفك الشخصي في قاعدة البيانات بنجاح!' })
    } catch (err: any) {
      setStatus({ type: 'error', text: err?.message || 'فشل تحديث الملف الشخصي' })
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus(null)

    const passErr = validatePassword(newPassword, true)
    if (passErr) return setStatus({ type: 'error', text: passErr })

    setSaving(true)
    try {
      await changeMyPassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setStatus({ type: 'success', text: 'تم تغيير كلمة المرور بنجاح!' })
    } catch (err: any) {
      setStatus({ type: 'error', text: err?.message || 'فشل تغيير كلمة المرور' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#2B1414] dark:text-[#F5EDE4]">
          ملفي الشخصي
        </h1>
        <p className="text-xs sm:text-sm text-[#6A2C2E]/80 dark:text-[#D9BF77]/80">
          إدارة بيانات التواصل، رقم واتساب للإشعارات، عنوان التوصيل، وكلمة المرور
        </p>
      </div>

      {status && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            status.type === 'error'
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {status.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{status.text}</span>
        </div>
      )}

      {/* Profile Info Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 dark:border-[#A45B3D]/30 p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-[#D9BF77]/25 pb-3">
          <div className="flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-[#6A2C2E] dark:text-[#D9BF77]" />
            <h2 className="font-extrabold text-base text-[#2B1414] dark:text-[#F5EDE4]">البيانات الأساسية</h2>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] uppercase">
            {user.role}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">الاسم الكامل</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#16090A]/60 border border-[#D9BF77]/30 text-sm text-slate-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-[#A45B3D]" /> رقم الهاتف
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1 flex items-center gap-1">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> رقم واتساب للإشعارات
            </label>
            <input
              type="tel"
              value={whatsApp}
              onChange={(e) => setWhatsApp(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#A45B3D]" /> عنوان التوصيل الافتراضي
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">اللغة المفضلة</label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
            className="px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] text-xs font-extrabold flex items-center gap-2 transition"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
        </button>
      </form>

      {/* Change Password Form */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-3xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/40 dark:border-[#A45B3D]/30 p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2 border-b border-[#D9BF77]/25 pb-3">
          <Lock className="w-5 h-5 text-[#6A2C2E] dark:text-[#D9BF77]" />
          <h2 className="font-extrabold text-base text-[#2B1414] dark:text-[#F5EDE4]">تغيير كلمة المرور</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">كلمة المرور الحالية</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] mb-1">كلمة المرور الجديدة</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8 أحرف + كبير + صغير + رقم"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F2] dark:bg-[#16090A] border border-[#D9BF77]/50 text-sm text-[#2B1414] dark:text-[#F5EDE4]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#A45B3D] hover:bg-[#6A2C2E] text-white text-xs font-extrabold transition"
        >
          تحديث كلمة المرور
        </button>
      </form>
    </div>
  )
}

import React, { useState, useEffect } from 'react'
import { 
  KeyRound, 
  Copy, 
  Check, 
  ShieldCheck, 
  X, 
  Info, 
  Clock, 
  Sparkles 
} from 'lucide-react'
import { 
  getActiveToken, 
  fetchJwtTokenDirectly, 
  verifyJwtTokenWithBackend, 
  decodeJwtPayload 
} from '../services/api'

interface JwtViewerModalProps {
  isOpen: boolean
  onClose: () => void
}

export const JwtViewerModal: React.FC<JwtViewerModalProps> = ({ isOpen, onClose }) => {
  const [token, setToken] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [selectedRole, setSelectedRole] = useState<'admin' | 'kitchen' | 'customer'>('admin')
  const [loading, setLoading] = useState(false)
  const [verificationResult, setVerificationResult] = useState<any>(null)
  const [verifying, setVerifying] = useState(false)

  useEffect(() => {
    if (isOpen) {
      const current = getActiveToken()
      setToken(current)
      setVerificationResult(null)
    }
  }, [isOpen])

  if (!isOpen) return null

  const decoded = decodeJwtPayload(token)

  const handleCopy = () => {
    navigator.clipboard.writeText(token)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleFetchNewToken = async (role: 'admin' | 'kitchen' | 'customer') => {
    try {
      setLoading(true)
      setSelectedRole(role)
      const res = await fetchJwtTokenDirectly(role)
      setToken(res.token)
      setVerificationResult(null)
    } catch (err: any) {
      alert(`Error fetching token: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async () => {
    try {
      setVerifying(true)
      const result = await verifyJwtTokenWithBackend()
      setVerificationResult(result)
    } catch (err: any) {
      setVerificationResult({ valid: false, message: err.message })
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-md shadow-rose-500/20">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                  فاحص ومولد رموز JWT (JWT Token Inspector)
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">
                  HMAC-SHA256
                </span>
              </div>
              <p className="text-xs text-slate-400">
                الحصول على رمز المصادقة المشفر وربطه برأس الطلبات (Authorization Bearer Header)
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

        {/* Role Selector & Fetch Controls */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
            <span>جلب رمز جديد حسب نوع المستخدم (Fetch Token by Role):</span>
            <span className="text-[11px] text-slate-400 font-normal">GET /api/auth/token?role=...</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleFetchNewToken('admin')}
              disabled={loading}
              className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                selectedRole === 'admin'
                  ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-500 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Admin (المدير)</span>
            </button>

            <button
              type="button"
              onClick={() => handleFetchNewToken('kitchen')}
              disabled={loading}
              className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                selectedRole === 'kitchen'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kitchen (المطبخ)</span>
            </button>

            <button
              type="button"
              onClick={() => handleFetchNewToken('customer')}
              disabled={loading}
              className={`py-2 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                selectedRole === 'customer'
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Customer (الزبون)</span>
            </button>
          </div>
        </div>

        {/* Raw Token Box */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              رمز JWT الحالي (Active JWT Token):
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'تم النسخ!' : 'نسخ الرمز'}</span>
              </button>

              <button
                type="button"
                onClick={handleVerify}
                disabled={verifying}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shadow-sm"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{verifying ? 'جار التحقق...' : 'التحقق مع السيرفر'}</span>
              </button>
            </div>
          </div>

          <div className="p-3 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <p className="font-mono text-[11px] break-all select-all text-slate-800 dark:text-slate-200 leading-relaxed max-h-24 overflow-y-auto">
              {token || 'لا يوجد رمز نشط حالياً'}
            </p>
          </div>
        </div>

        {/* Verification Alert */}
        {verificationResult && (
          <div className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between ${
            verificationResult.valid
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{verificationResult.message}</span>
            </div>
            {verificationResult.claims && (
              <span className="font-mono text-[10px] bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md font-bold">
                Role: {verificationResult.claims.role}
              </span>
            )}
          </div>
        )}

        {/* Decoded Claims Details */}
        {decoded && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <span className="font-black text-slate-800 dark:text-slate-200 block border-b border-slate-200 dark:border-slate-700/60 pb-1.5">
              بيانات الرمز المفكوكة (Decoded Claims Payload):
            </span>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
              <div>
                <span className="text-slate-400 block text-[10px]">البريد الإلكتروني (email):</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{decoded.email || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">الدور (role):</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">{decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || decoded.role || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">الجهة المصدرة (iss):</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{decoded.iss || 'matbakh.app'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">مدة الصلاحية (Expiration):</span>
                <span className="font-bold flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Clock className="w-3 h-3" />
                  {decoded.exp ? new Date(decoded.exp * 1000).toLocaleString() : 'دائم بدون انتهاء (Permanent / Over all)'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Explanation Note on 7 Days vs Permanent */}
        <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>لماذا توجد صلاحية افتراضية وكيف تجعلها دائمة (Over all)؟</span>
          </div>
          <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
            أمنياً (RFC 7519)، الرموز تنتهي صلاحيتها لمنع وصول المخترق في حال سرقة الرمز من المتصفح. يمكنك جعل الرمز <strong>دائماً ولا ينتهي أبداً (Never Expire)</strong> عبر ضبط <code className="px-1 py-0.5 bg-white dark:bg-slate-900 rounded font-mono">JWT_EXPIRATION_DAYS=0</code> في ملف <code className="px-1 py-0.5 bg-white dark:bg-slate-900 rounded font-mono">.env</code>.
          </p>
        </div>

      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { X, Tag, Percent, Check, Trash2 } from 'lucide-react'
import type { MenuItem, SupportedLanguage } from '../types'

interface DiscountOfferModalProps {
  isOpen: boolean
  onClose: () => void
  item: MenuItem | null
  currentLang: SupportedLanguage
  onApplyDiscount: (itemId: string, discountPrice: number | null) => void
}

export const DiscountOfferModal: React.FC<DiscountOfferModalProps> = ({
  isOpen,
  onClose,
  item,
  currentLang,
  onApplyDiscount,
}) => {
  if (!isOpen || !item) return null

  const [discountPrice, setDiscountPrice] = useState<number>(
    item.discountPrice ?? Math.round(item.price * 0.85)
  )

  const handlePercentageClick = (percent: number) => {
    const discounted = Math.round(item.price * (1 - percent / 100))
    setDiscountPrice(discounted)
  }

  const handleSave = () => {
    if (discountPrice <= 0 || discountPrice >= item.price) {
      alert('يجب أن يكون سعر الخصم أقل من السعر الأصلي وأكبر من الصفر.')
      return
    }
    onApplyDiscount(item.id, discountPrice)
    onClose()
  }

  const handleRemove = () => {
    onApplyDiscount(item.id, null)
    onClose()
  }

  const currentPercent = Math.round(((item.price - discountPrice) / item.price) * 100)

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                إضافة عرض خاص / تخفيض السعر
              </h3>
              <p className="text-xs text-slate-400 font-medium line-clamp-1">
                {item.name[currentLang]}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Price overview card */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-500 font-semibold block">السعر الأصلي:</span>
            <span className="text-lg font-bold text-slate-800 dark:text-slate-200 line-through">
              {item.price} ₺
            </span>
          </div>

          <div className="text-end">
            <span className="text-[11px] text-rose-500 font-bold block">السعر بعد التخفيض:</span>
            <span className="text-2xl font-black text-rose-600 dark:text-rose-400">
              {discountPrice} ₺
            </span>
          </div>
        </div>

        {/* Quick Percent Presets */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
            <Percent className="w-3.5 h-3.5 text-amber-500" />
            <span>نسبة الخصم السريعة:</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[10, 15, 20, 25].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => handlePercentageClick(pct)}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  currentPercent === pct
                    ? 'bg-rose-50 dark:bg-rose-950 border-rose-500 text-rose-600 dark:text-rose-400 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                %{pct} خصم
              </button>
            ))}
          </div>
        </div>

        {/* Custom Price Input */}
        <div>
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
            أو حدد السعر المخفض يدوياً (ليرة ₺):
          </label>
          <input
            type="number"
            min="1"
            max={item.price - 1}
            value={discountPrice}
            onChange={(e) => setDiscountPrice(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
          />
        </div>

        {/* Footer Actions */}
        <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
          {item.discountPrice ? (
            <button
              type="button"
              onClick={handleRemove}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition"
            >
              <Trash2 className="w-4 h-4" />
              <span>إلغاء الخصم</span>
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/25 active:scale-95 transition"
            >
              <Check className="w-4 h-4" />
              <span>تطبيق العرض</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}

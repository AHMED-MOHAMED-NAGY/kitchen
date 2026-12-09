import React, { useState, useRef } from 'react'
import { Upload, X, Image as ImageIcon, Sparkles, Check } from 'lucide-react'

interface ImageUploadDropzoneProps {
  currentImageUrl: string
  onImageSelected: (url: string) => void
  label?: string
}

export const ImageUploadDropzone: React.FC<ImageUploadDropzoneProps> = ({
  currentImageUrl,
  onImageSelected,
  label = 'صورة الطبق / الملف',
}) => {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Quick food photo presets for instant testing
  const presets = [
    { label: 'منسف بلدي', url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80' },
    { label: 'ورق عنب ومحاشي', url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80' },
    { label: 'كبة مقلية', url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&auto=format&fit=crop&q=80' },
    { label: 'بقلاوة فستق', url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80' },
    { label: 'حلاوة الجبن', url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80' },
    { label: 'سلطة سلمون صحية', url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80' },
  ]

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('يرجى اختيار ملف صورة صالح (JPG, PNG, WEBP)')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const result = e.target?.result as string
      if (result) {
        onImageSelected(result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0])
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0])
    }
  }

  return (
    <div className="space-y-3">
      {label && (
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
          {label}
        </label>
      )}

      {/* Drag & Drop Box */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center min-h-[140px] ${
          isDragging
            ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30 scale-[1.01]'
            : 'border-slate-300 dark:border-slate-700 hover:border-rose-400 bg-slate-50/60 dark:bg-slate-800/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          className="hidden"
        />

        {currentImageUrl ? (
          <div className="relative group w-full h-32 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900">
            <img
              src={currentImageUrl}
              alt="Preview"
              className="w-full h-full object-cover group-hover:scale-105 transition"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1.5">
              <Upload className="w-4 h-4" />
              <span>اضغط للتغيير</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onImageSelected('')
              }}
              className="absolute top-2 end-2 p-1 rounded-full bg-black/70 hover:bg-rose-600 text-white transition shadow"
              title="إزالة الصورة"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-2 py-2">
            <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-sm">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                اسحب الصورة هنا أو اضغط للاختيار من جهازك
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                PNG, JPG, WEBP (يتم الحفظ المباشر في قاعدة البيانات)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Instant Gourmet Presets Selector */}
      <div className="space-y-1.5 pt-1">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>أو اختر صورة جاهزة بنقرة واحدة:</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => onImageSelected(p.url)}
              className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition flex items-center gap-1 ${
                currentImageUrl === p.url
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-600 dark:text-rose-400 font-bold'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              {currentImageUrl === p.url && <Check className="w-3 h-3" />}
              <ImageIcon className="w-3 h-3 text-slate-400" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

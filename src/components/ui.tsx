import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Scallop } from './Art'

// Hindi first and larger, English below it.
export function Bi({ hi, en, className = '' }: { hi: string; en: string; className?: string }) {
  return (
    <span className={`block ${className}`}>
      <span lang="hi" className="block">{hi}</span>
      <span lang="en" className="block font-body text-[0.72em] leading-snug opacity-80">{en}</span>
    </span>
  )
}

export function Page({ hi, en, children, back = true }: { hi: string; en: string; children: ReactNode; back?: boolean }) {
  const go = useNavigate()
  return (
    <>
      <div className="h-2 bg-rani" />
      <Scallop className="text-rani" />
      <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-2 pb-10">
        {back && (
          <button type="button" onClick={() => go(-1)} className="min-h-12 self-start pr-4 text-lg underline underline-offset-4">
            वापस <span lang="en">Back</span>
          </button>
        )}
        <h1 className="font-sign text-3xl leading-tight"><Bi hi={hi} en={en} /></h1>
        {children}
      </main>
    </>
  )
}

const looks = {
  main: 'bg-road text-white',
  plain: 'border-2 border-road bg-white text-road',
  stop: 'bg-stop text-white',
}

export function Button({ hi, en, look = 'main', className = '', ...rest }: { hi: string; en: string; look?: keyof typeof looks } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={`min-h-16 w-full rounded-xl px-4 py-2 text-left font-sign text-xl leading-tight active:translate-y-px disabled:opacity-40 ${looks[look]} ${className}`}>
      <Bi hi={hi} en={en} />
    </button>
  )
}

export interface Option<T> { value: T; hi: string; en: string }

// A question answered with one tap. No dropdowns, no small radio dots.
export function Choice<T>({ hi, en, options, value, onPick }: { hi: string; en: string; options: Option<T>[]; value?: T; onPick: (v: T) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-xl leading-snug"><Bi hi={hi} en={en} /></legend>
      <div className={options.length > 2 ? 'grid gap-2' : 'grid grid-cols-2 gap-2'}>
        {options.map((o) => (
          <button
            key={o.en}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onPick(o.value)}
            className={`min-h-14 rounded-xl border-2 border-road px-3 py-1.5 text-left text-lg leading-tight ${value === o.value ? 'bg-road text-white' : 'bg-white'}`}
          >
            <Bi hi={o.hi} en={o.en} />
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export const yesNo: Option<boolean>[] = [
  { value: true, hi: 'हाँ', en: 'Yes' },
  { value: false, hi: 'नहीं', en: 'No' },
]

export function Field({ hi, en, ...rest }: { hi: string; en: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-lg">
      <Bi hi={hi} en={en} />
      <input {...rest} className="mt-1 min-h-14 w-full rounded-xl border-2 border-road px-3 text-xl" />
    </label>
  )
}

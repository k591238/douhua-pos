import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { parseIntInput } from '../lib/format'

const VARIANTS = {
  primary: 'bg-emerald-800 text-white active:bg-emerald-950',
  secondary: 'bg-white text-stone-950 border-2 border-stone-500 active:bg-stone-200',
  danger: 'bg-red-700 text-white active:bg-red-900',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`min-h-14 rounded-xl px-4 text-lg font-bold disabled:border-stone-300 disabled:bg-stone-300 disabled:text-stone-700 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** 單選／切換用的按鈕，選取時深色反白 */
export function Choice({
  selected,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`min-h-14 rounded-xl border-2 px-2 text-lg font-bold disabled:border-stone-300 disabled:bg-stone-200 disabled:text-stone-600 ${
        selected ? 'border-stone-950 bg-stone-950 text-white' : 'border-stone-500 bg-white text-stone-950 active:bg-stone-200'
      } ${className}`}
      {...props}
    />
  )
}

export const inputClass =
  'min-h-14 w-full min-w-0 rounded-xl border-2 border-stone-500 bg-white px-3 font-bold text-stone-950 placeholder:font-normal placeholder:text-stone-600'

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>

export function TextInput({
  value,
  onChange,
  className = '',
  ...props
}: InputProps & { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text"
      autoComplete="off"
      className={`${inputClass} ${className}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...props}
    />
  )
}

export function IntInput({
  value,
  onChange,
  ...props
}: InputProps & { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <TextInput
      inputMode="numeric"
      value={value === null ? '' : String(value)}
      onChange={(v) => onChange(parseIntInput(v))}
      {...props}
    />
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-bold">{label}</span>
      {children}
    </label>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-lg font-black">{title}</h3>
      {children}
    </section>
  )
}

export function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border-2 border-stone-400 bg-white p-4">
      <h2 className="text-xl font-black">{title}</h2>
      {hint && <p className="mt-1">{hint}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}

export function Dialog({
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (ref.current?.open) return
    ref.current?.showModal()
    // 預設會聚焦「關閉」鈕並顯示藍框，改為聚焦視窗本身
    ref.current?.focus()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      tabIndex={-1}
      onCancel={(e) => {
        // 內層視窗（數字盤）的事件不可連帶關閉外層
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        onClose()
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className={`m-auto max-h-none outline-none w-full max-w-none overflow-hidden bg-transparent p-0 text-stone-950 backdrop:bg-black/60 md:w-[calc(100%-2rem)] ${
        wide ? 'md:max-w-5xl' : 'md:max-w-lg'
      } max-md:mb-0 max-md:shadow-[0_env(safe-area-inset-top)_0_0_white]`}
    >
      <div className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-0.5rem)] flex-col overflow-hidden rounded-t-2xl bg-white md:rounded-2xl">
        <header className="flex touch-none items-center justify-between gap-3 border-b-2 border-stone-300 py-2 pr-2 pl-4">
          <h2 className="text-xl font-black">{title}</h2>
          <Button onClick={onClose}>關閉</Button>
        </header>
        <div className="scroll-area min-h-0 flex-1 p-4">{children}</div>
        <footer className="touch-none border-t-2 border-stone-300 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {footer}
        </footer>
      </div>
    </dialog>
  )
}

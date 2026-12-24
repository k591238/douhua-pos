import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { parseIntInput } from '../lib/format'
import { CheckIcon } from './icons'

const VARIANTS = {
  /** 每頁最重要的一個動作 */
  primary: 'bg-primary text-on-primary active:bg-primary-press trial:font-black',
  /** 次要動作 */
  accent: 'bg-accent text-on-accent active:bg-accent-press',
  secondary: 'bg-tonal text-ink border-2 border-tonal-edge active:bg-press',
  /** 重要但不是錯誤，例如結束場次 */
  strong: 'bg-strong text-on-strong active:bg-strong-press trial:font-black',
  danger: 'bg-danger text-on-danger active:bg-danger-press trial:font-black',
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={`min-h-14 rounded-xl px-4 text-lg font-bold disabled:border-stone-300 disabled:bg-stone-300 disabled:text-stone-700 trial:disabled:border-transparent trial:disabled:bg-off trial:disabled:text-on-off ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** 單選／切換用的按鈕，選取時深色反白 */
export function Choice({
  selected,
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`relative min-h-14 rounded-xl border-2 px-2 text-lg font-bold disabled:border-stone-300 disabled:bg-stone-200 disabled:text-stone-600 trial:disabled:border-transparent trial:disabled:bg-off trial:disabled:text-on-off ${
        selected ? 'border-ink bg-ink text-white' : 'border-tonal-edge bg-tonal text-ink active:bg-press'
      } ${className}`}
      {...props}
    >
      {children}
      {selected && (
        <CheckIcon className="absolute top-1.5 right-1.5 hidden! size-4 trial:block!" />
      )}
    </button>
  )
}

export const inputClass =
  'min-h-14 w-full min-w-0 rounded-xl border-2 border-edge bg-surface px-3 font-bold text-ink placeholder:font-normal placeholder:text-stone-600'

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
    <section className="rounded-xl border-2 border-line bg-surface p-4">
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
      className={`m-auto max-h-none outline-none w-full max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-black/60 md:w-[calc(100%-2rem)] ${
        wide ? 'md:max-w-5xl' : 'md:max-w-lg'
      } max-md:mb-0 max-md:shadow-[0_env(safe-area-inset-top)_0_0_var(--surface)] trial:motion-safe:animate-rise`}
    >
      <div className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-0.5rem)] flex-col overflow-hidden rounded-t-2xl bg-surface md:rounded-2xl">
        <header className="flex touch-none items-center justify-between gap-3 border-b-2 border-rule py-2 pr-2 pl-4">
          <h2 className="text-xl font-black">{title}</h2>
          <Button onClick={onClose}>關閉</Button>
        </header>
        <div className="scroll-area min-h-0 flex-1 p-4">{children}</div>
        <footer className="touch-none border-t-2 border-rule p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {footer}
        </footer>
      </div>
    </dialog>
  )
}

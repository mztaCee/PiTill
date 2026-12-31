import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cleanAmount } from '../amount'
import { cleanRecipient, idBody, type Recipient } from '../recipients'

export function GlowPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-[#0a0e0a] p-5 text-white shadow-2xl shadow-black/40 sm:p-6 ${className}`}>
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#b8ff1a]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#b8ff1a]/08 blur-3xl" />
      <div className="relative">{children}</div>
    </div>
  )
}

export function GlowButton({
  busy,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...props}
      className={`group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#b8ff1a] via-[#9ad914] to-[#7ab80f] px-5 py-4 text-base font-bold text-[#0a0e0a] shadow-[0_12px_40px_rgba(184,255,26,0.2)] transition-all disabled:cursor-not-allowed disabled:from-[#243024] disabled:via-[#243024] disabled:to-[#243024] disabled:text-[#5a6a50] disabled:shadow-none ${className}`}
    >
      <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-enabled:group-hover:translate-x-full" />
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0a0e0a]/30 border-t-[#0a0e0a]" /> : null}
      {children}
    </button>
  )
}

export function FieldLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-[#8a9a80]">{children}</span>
      {aside ? <span className="text-xs text-[#8a9a80]">{aside}</span> : null}
    </div>
  )
}

export function Chip({ active, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      {...props}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all disabled:opacity-50 ${
        active ? 'bg-[#b8ff1a] text-[#0a0e0a] shadow-md' : 'bg-[#161e16] text-[#f4f7f0] hover:bg-[#1c261c]'
      }`}
    />
  )
}

const AVATARS = [
  'from-[#b8ff1a] to-[#6b9a0a]',
  'from-indigo-500 to-indigo-700',
  'from-amber-400 to-orange-600',
  'from-fuchsia-500 to-purple-700',
  'from-cyan-400 to-blue-600',
]

export function IdAvatar({ id, name, className = 'h-11 w-11 rounded-2xl text-sm' }: { id: string; name?: string; className?: string }) {
  const letters = name
    ? name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2)
    : idBody(id).slice(0, 2)
  const tone = id ? AVATARS[[...idBody(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATARS.length] : 'from-slate-300 to-slate-400'
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center bg-gradient-to-br font-black uppercase text-white ${tone} ${className}`}>
      {letters || '?'}
    </span>
  )
}

export function IdInput({
  value, onChange, disabled, bad, good, label, compact,
}: {
  value: string
  onChange: (body: string) => void
  disabled?: boolean
  bad?: boolean
  good?: boolean
  label: string
  compact?: boolean
}) {
  return (
    <label className={`flex min-w-0 items-center rounded-2xl bg-[#0a0e0a] ring-1 transition-all focus-within:ring-2 ${
      bad ? 'ring-rose-400 focus-within:ring-rose-400' : good ? 'ring-emerald-400 focus-within:ring-emerald-400' : 'ring-[#243024] focus-within:ring-[#b8ff1a]'
    }`}>
      <input
        aria-label={label}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder="@username or Pi ID"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(cleanRecipient(e.target.value))}
        className={`w-full min-w-0 bg-transparent px-4 font-mono font-semibold text-[#f4f7f0] outline-none placeholder:font-sans placeholder:font-normal placeholder:text-[#6b7a60] ${compact ? 'py-2.5 text-sm' : 'py-4 text-lg'}`}
      />
    </label>
  )
}

export function AmountInput({
  value, onChange, disabled, bad, label, compact, children,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  bad?: boolean
  label: string
  compact?: boolean
  children?: ReactNode
}) {
  return (
    <label className={`flex min-w-0 items-center gap-1 rounded-2xl bg-[#0a0e0a] ring-1 transition-all focus-within:ring-2 ${
      bad ? 'ring-rose-400' : 'ring-[#243024] focus-within:ring-[#b8ff1a]'
    } ${compact ? 'px-3 py-2.5' : 'px-4 py-3'}`}>
      <span className={`font-bold text-[#8a9a80] ${compact ? 'text-sm' : 'text-3xl'}`}>π</span>
      <input
        aria-label={label}
        inputMode="decimal"
        placeholder="0.00"
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const v = cleanAmount(e.target.value)
          if (v !== null) onChange(v)
        }}
        className={`w-full min-w-0 bg-transparent font-extrabold tabular-nums tracking-tight text-[#f4f7f0] outline-none placeholder:text-[#6b7a60] ${compact ? 'text-sm' : 'text-4xl'}`}
      />
      {children}
    </label>
  )
}

export function RecipientLine({ recipient, self, hint }: { recipient: Recipient; self?: boolean; hint?: string }) {
  if (self) return <span className="text-rose-400">That is your own ID</span>
  if (recipient.state === 'checking') return <span className="text-[#8a9a80]">Looking them up…</span>
  if (recipient.state === 'missing') return <span className="text-rose-400">No user found</span>
  if (recipient.state === 'found')
    return (
      <span className="text-[#b8ff1a]">
        ✓ {recipient.name || 'User'}
        {recipient.username ? ` · @${recipient.username}` : ` · ${recipient.fiberId}`}
      </span>
    )
  return <span className="text-[#8a9a80]">{hint}</span>
}

export function PageShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-5xl space-y-6 ${className}`}>{children}</div>
}

export function SoftCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border border-[#243024] bg-[#111811] p-5 shadow-sm sm:p-6 ${className}`}>
      {children}
    </div>
  )
}

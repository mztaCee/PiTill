import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cleanAmount } from '../amount'
import { cleanRecipient, idBody, type Recipient } from '../recipients'

export function GlowPanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-raised p-5 text-fg shadow-sm ring-1 ring-line sm:p-6 ${className}`}>
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl dark:bg-lime/15" />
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
      className={`group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-lime px-5 py-4 text-base font-bold text-ink shadow-[0_12px_40px_color-mix(in_oklab,var(--lime)_25%,transparent)] transition-all disabled:cursor-not-allowed disabled:bg-raised disabled:text-muted disabled:shadow-none ${className}`}
    >
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" /> : null}
      {children}
    </button>
  )
}

export function FieldLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted">{children}</span>
      {aside ? <span className="text-xs text-muted">{aside}</span> : null}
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
        active ? 'bg-lime text-ink shadow-md' : 'bg-raised text-fg hover:brightness-95'
      }`}
    />
  )
}

const AVATARS = [
  'from-lime to-[#6b9a0a]',
  'from-indigo-500 to-indigo-700',
  'from-amber-400 to-orange-600',
  'from-fuchsia-500 to-purple-700',
  'from-cyan-400 to-blue-600',
]

export function IdAvatar({ id, name, className = 'h-11 w-11 rounded-2xl text-sm' }: { id: string; name?: string; className?: string }) {
  const letters = name
    ? name
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
    : idBody(id).slice(0, 2)
  const tone = id
    ? AVATARS[[...idBody(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATARS.length]
    : 'from-slate-300 to-slate-400'
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br font-black uppercase text-white ${tone} ${className}`}
    >
      {letters || '?'}
    </span>
  )
}

export function IdInput({
  value,
  onChange,
  disabled,
  bad,
  good,
  label,
  compact,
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
    <label
      className={`flex min-w-0 items-center rounded-2xl bg-bg ring-1 transition-all focus-within:ring-2 ${
        bad
          ? 'ring-rose-400 focus-within:ring-rose-400'
          : good
            ? 'ring-emerald-400 focus-within:ring-emerald-400'
            : 'ring-line focus-within:ring-lime'
      }`}
    >
      <input
        aria-label={label}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder="@username or Pi ID"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(cleanRecipient(e.target.value))}
        className={`w-full min-w-0 bg-transparent px-4 font-mono font-semibold text-fg outline-none placeholder:font-sans placeholder:font-normal placeholder:text-muted ${
          compact ? 'py-2.5 text-sm' : 'py-4 text-lg'
        }`}
      />
    </label>
  )
}

export function AmountInput({
  value,
  onChange,
  disabled,
  bad,
  label,
  compact,
  children,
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
    <label
      className={`flex min-w-0 items-center gap-1 rounded-2xl bg-bg ring-1 transition-all focus-within:ring-2 ${
        bad ? 'ring-rose-400' : 'ring-line focus-within:ring-lime'
      } ${compact ? 'px-3 py-2.5' : 'px-4 py-3'}`}
    >
      <span className={`font-bold text-muted ${compact ? 'text-sm' : 'text-3xl'}`}>π</span>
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
        className={`w-full min-w-0 bg-transparent font-extrabold tabular-nums tracking-tight text-fg outline-none placeholder:text-muted ${
          compact ? 'text-sm' : 'text-4xl'
        }`}
      />
      {children}
    </label>
  )
}

export function RecipientLine({ recipient, self, hint }: { recipient: Recipient; self?: boolean; hint?: string }) {
  if (self) return <span className="text-rose-500">That is your own ID</span>
  if (recipient.state === 'checking') return <span className="text-muted">Looking them up…</span>
  if (recipient.state === 'missing') return <span className="text-rose-500">No user found</span>
  if (recipient.state === 'found')
    return (
      <span className="text-lime">
        ✓ {recipient.name || 'User'}
        {recipient.username ? ` · @${recipient.username}` : ` · ${recipient.fiberId}`}
      </span>
    )
  return <span className="text-muted">{hint}</span>
}

export function PageShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-5xl space-y-6 ${className}`}>{children}</div>
}

export function SoftCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6 ${className}`}>{children}</div>
}

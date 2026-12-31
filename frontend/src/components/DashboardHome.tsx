import type { ReactNode, SVGProps } from 'react'
import type { TilloraRoute } from '../routes'
import { StoreIcon, LockIcon, VaultIcon, UsersIcon, ListIcon, ShieldIcon } from './icons'

function ActionCard({
  icon: Icon,
  title,
  detail,
  cta,
  onClick,
}: {
  icon: (p: SVGProps<SVGSVGElement>) => ReactNode
  title: string
  detail: string
  cta: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col rounded-2xl border border-[#243024] bg-[#111811] p-5 text-left transition hover:border-[#b8ff1a]/40 hover:shadow-[0_0_24px_rgba(184,255,26,0.08)]"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b8ff1a]/15 text-[#b8ff1a]">
        <Icon width={18} height={18} />
      </span>
      <p className="mt-4 text-sm font-semibold text-[#f4f7f0]">{title}</p>
      <p className="mt-1 flex-1 text-xs leading-5 text-[#8a9a80]">{detail}</p>
      <span className="mt-3 text-xs font-semibold text-[#b8ff1a]">{cta} →</span>
    </button>
  )
}

export default function DashboardHome({
  session,
  onNavigate,
  onSignIn,
}: {
  session: { username: string } | null
  onNavigate: (r: TilloraRoute) => void
  onSignIn: () => void
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="overflow-hidden rounded-3xl border border-[#243024] bg-[#111811] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b8ff1a]">Tillora workspace</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#f4f7f0] sm:text-4xl">
              {session ? `@${session.username}` : 'Explore without signing in'}
            </p>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#8a9a80]">
              Merchant till, loyalty, vaults, batch pay, and escrow — on Pi. Sign in only when you charge or pay.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ff1a]/30 bg-[#b8ff1a]/10 px-3 py-1 text-xs font-semibold text-[#b8ff1a]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#b8ff1a]" />
            Pi Staging
          </span>
        </div>
        {!session && (
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 rounded-full bg-[#b8ff1a] px-5 py-2.5 text-sm font-bold text-[#0a0e0a] hover:bg-[#c8ff4a]"
          >
            Sign in with Pi
          </button>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-[#f4f7f0]">Quick actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <ActionCard icon={StoreIcon} title="Merchant till" detail="Charge a sale in Pi and stamp loyalty on paid tills." cta="Open till" onClick={() => onNavigate('till')} />
          <ActionCard icon={UsersIcon} title="Loyalty" detail="Set N payments → reward for returning customers." cta="Set rewards" onClick={() => onNavigate('loyalty')} />
          <ActionCard icon={LockIcon} title="Escrow" detail="Buyer locks Pi. Release, refund, or dispute." cta="Open escrow" onClick={() => onNavigate('escrow')} />
          <ActionCard icon={VaultIcon} title="Vaults" detail="Park Pi away from everyday till activity." cta="Open vaults" onClick={() => onNavigate('vaults')} />
          <ActionCard icon={UsersIcon} title="Batch pay" detail="Pay multiple Pi usernames in one run." cta="Open batch pay" onClick={() => onNavigate('batch-pay')} />
          <ActionCard icon={ListIcon} title="Transactions" detail="Till history, escrow outcomes, stamp progress." cta="View activity" onClick={() => onNavigate('transactions')} />
        </div>
      </section>

      <section className="rounded-2xl border border-[#243024] bg-[#111811] p-5">
        <div className="flex gap-3">
          <ShieldIcon width={20} height={20} className="mt-0.5 text-[#b8ff1a]" />
          <div>
            <p className="text-sm font-semibold text-[#f4f7f0]">How access works</p>
            <p className="mt-1 text-sm leading-6 text-[#8a9a80]">
              The full shell is open. Pi Sign-in is an in-app action — not a wall before you can see Tillora.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

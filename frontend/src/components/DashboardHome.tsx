import type { ReactNode, SVGProps } from 'react'
import type { TilloraRoute } from '../routes'
import { StoreIcon, LockIcon, VaultIcon, UsersIcon, ListIcon, ShieldIcon } from './icons'

function ActionCard({
  icon: Icon,
  iconClass,
  title,
  detail,
  cta,
  onClick,
}: {
  icon: (p: SVGProps<SVGSVGElement>) => ReactNode
  iconClass: string
  title: string
  detail: string
  cta: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
    >
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow ${iconClass}`}>
        <Icon width={18} height={18} />
      </span>
      <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</p>
      <p className="mt-1 flex-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{detail}</p>
      <span className="mt-3 text-xs font-semibold text-teal-600 dark:text-teal-400">{cta} →</span>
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
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-teal-900 p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-300">Tillora workspace</p>
            <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {session ? `@${session.username}` : 'Explore without signing in'}
            </p>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-300">
              Merchant till, loyalty stamps, vaults, batch pay, and escrow — built for Pi. Sign in only when you need
              to send or receive Pi.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Pi Staging
          </span>
        </div>
        {!session && (
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            Sign in with Pi
          </button>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Quick actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <ActionCard
            icon={StoreIcon}
            iconClass="bg-gradient-to-br from-teal-500 to-teal-700"
            title="Merchant till"
            detail="Charge a sale in Pi, show status, and stamp loyalty on paid tills."
            cta="Open till"
            onClick={() => onNavigate('till')}
          />
          <ActionCard
            icon={UsersIcon}
            iconClass="bg-gradient-to-br from-violet-500 to-violet-700"
            title="Loyalty"
            detail="Set N payments → reward. Customers collect stamps automatically."
            cta="Set rewards"
            onClick={() => onNavigate('loyalty')}
          />
          <ActionCard
            icon={LockIcon}
            iconClass="bg-gradient-to-br from-orange-500 to-amber-600"
            title="Escrow"
            detail="Buyer locks Pi. Release to seller, refund, or flag a dispute."
            cta="Open escrow"
            onClick={() => onNavigate('escrow')}
          />
          <ActionCard
            icon={VaultIcon}
            iconClass="bg-gradient-to-br from-indigo-500 to-indigo-700"
            title="Vaults"
            detail="Park Pi away from everyday till activity with simple locks."
            cta="Open vaults"
            onClick={() => onNavigate('vaults')}
          />
          <ActionCard
            icon={UsersIcon}
            iconClass="bg-gradient-to-br from-sky-500 to-blue-600"
            title="Batch pay"
            detail="Pay multiple Pi usernames in one run when you settle a roster."
            cta="Open batch pay"
            onClick={() => onNavigate('batch-pay')}
          />
          <ActionCard
            icon={ListIcon}
            iconClass="bg-gradient-to-br from-slate-600 to-slate-800"
            title="Transactions"
            detail="Review till history, escrow outcomes, and stamp progress."
            cta="View activity"
            onClick={() => onNavigate('transactions')}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex gap-3">
          <ShieldIcon width={20} height={20} className="mt-0.5 text-teal-600" />
          <div>
            <p className="text-sm font-semibold">How access works</p>
            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
              The full shell is open. Pi Sign-in is an in-app action (header, settings, or when a payment starts) —
              not a hard gate before you can see Tillora.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

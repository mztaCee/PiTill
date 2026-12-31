import { useEffect, type ReactNode, type SVGProps } from 'react'
import type { TilloraRoute } from '../routes'
import ThemeToggle from './ThemeToggle'
import {
  HomeIcon,
  ListIcon,
  StoreIcon,
  VaultIcon,
  LockIcon,
  UsersIcon,
  SettingsIcon,
  ShieldIcon,
} from './icons'

type NavItem = { screen: TilloraRoute; label: string; icon: (p: SVGProps<SVGSVGElement>) => ReactNode }

const NAV: NavItem[] = [
  { screen: 'dashboard', label: 'Dashboard', icon: HomeIcon },
  { screen: 'transactions', label: 'Transactions', icon: ListIcon },
  { screen: 'till', label: 'Merchant till', icon: StoreIcon },
  { screen: 'loyalty', label: 'Loyalty', icon: UsersIcon },
  { screen: 'vaults', label: 'Vaults', icon: VaultIcon },
  { screen: 'escrow', label: 'Escrow', icon: LockIcon },
  { screen: 'batch-pay', label: 'Batch pay', icon: UsersIcon },
  { screen: 'settings', label: 'Settings', icon: SettingsIcon },
]

const MOBILE_NAV: TilloraRoute[] = ['dashboard', 'till', 'escrow', 'vaults', 'settings']

const TITLES: Record<TilloraRoute, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Pay local shops with Pi, earn stamps, hold funds in escrow' },
  transactions: { title: 'Transactions', subtitle: 'Till sales, escrow moves, and loyalty stamps' },
  till: { title: 'Merchant till', subtitle: 'Charge a customer in Pi and track paid sales' },
  loyalty: { title: 'Loyalty', subtitle: 'Set stamp rewards for returning customers' },
  vaults: { title: 'Vaults', subtitle: 'Set aside Pi from everyday spending' },
  escrow: { title: 'Escrow', subtitle: 'Hold Pi until release, refund, or dispute' },
  'batch-pay': { title: 'Batch pay', subtitle: 'Pay several Pi usernames in one flow' },
  settings: { title: 'Settings', subtitle: 'Pi account, theme, and privacy' },
  privacy: { title: 'Privacy', subtitle: 'How Tillora uses Pi data' },
}

export type TilloraSession = { uid: string; username: string } | null

interface TilloraLayoutProps {
  screen: TilloraRoute
  session: TilloraSession
  onNavigate: (screen: TilloraRoute) => void
  onSignIn: () => void
  onSignOut: () => void
  signInBusy?: boolean
  children: ReactNode
}

function NavButton({ item, active, onClick }: { item: NavItem; active: boolean; onClick: () => void }) {
  const Icon = item.icon
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active ? 'bg-[#b8ff1a] text-[#0a0e0a]' : 'text-[#8a9a80] hover:bg-[#161e16] hover:text-[#f4f7f0]'
      }`}
    >
      <Icon width={18} height={18} />
      {item.label}
    </button>
  )
}

export default function TilloraLayout({
  screen,
  session,
  onNavigate,
  onSignIn,
  onSignOut,
  signInBusy,
  children,
}: TilloraLayoutProps) {
  const page = TITLES[screen]

  useEffect(() => {
    document.title = page ? `${page.title} · Tillora` : 'Tillora'
  }, [page])

  return (
    <div className="min-h-screen bg-[#0a0e0a] font-sans text-[#f4f7f0] antialiased">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-[#243024] bg-[#111811] lg:flex">
        <div className="flex items-center gap-2.5 px-7 pb-7 pt-7">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-9 w-9 drop-shadow-md" />
          <span className="text-2xl font-extrabold tracking-tight">Tillora</span>
        </div>

        <p className="px-8 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6b7a60]">Menu</p>
        <nav className="flex-1 space-y-1 overflow-y-auto px-4">
          {NAV.map((item) => (
            <NavButton key={item.screen} item={item} active={screen === item.screen} onClick={() => onNavigate(item.screen)} />
          ))}
        </nav>

        <div className="border-t border-[#243024] p-4">
          <div className="rounded-2xl border border-[#243024] bg-[#161e16] p-4 text-[#f4f7f0]">
            <div className="flex items-start gap-2">
              <ShieldIcon width={18} height={18} className="mt-0.5 shrink-0 text-[#b8ff1a]" />
              <div>
                <p className="text-sm font-semibold leading-snug">Pi payments inside the app</p>
                <p className="mt-1 text-xs leading-5 text-[#8a9a80]">Browse freely. Sign in with Pi when you charge, pay, or open escrow.</p>
              </div>
            </div>
            {!session ? (
              <button
                type="button"
                disabled={signInBusy}
                onClick={onSignIn}
                className="mt-3 w-full rounded-xl bg-[#b8ff1a] px-3 py-2 text-sm font-semibold text-[#0a0e0a] hover:bg-[#c8ff4a] disabled:opacity-60"
              >
                {signInBusy ? 'Signing in…' : 'Sign in with Pi'}
              </button>
            ) : (
              <p className="mt-3 truncate text-xs text-[#8a9a80]">@{session.username}</p>
            )}
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-[#243024] bg-[#0a0e0a]/90 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold tracking-tight sm:text-xl">
                {session ? `Hi, @${session.username}` : 'Welcome to Tillora'}
              </p>
              <p className="truncate text-sm text-[#8a9a80]">{page?.subtitle}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle />
              {session ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="hidden rounded-full border border-[#243024] bg-[#111811] px-3 py-1.5 text-xs font-semibold text-[#f4f7f0] sm:inline-flex"
                >
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signInBusy}
                  onClick={onSignIn}
                  className="rounded-full bg-[#b8ff1a] px-3 py-1.5 text-xs font-semibold text-[#0a0e0a] hover:bg-[#c8ff4a] disabled:opacity-60"
                >
                  {signInBusy ? '…' : 'Sign in with Pi'}
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[#243024] bg-[#111811]/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-stretch justify-between px-2 pb-[env(safe-area-inset-bottom)]">
          {NAV.filter((n) => MOBILE_NAV.includes(n.screen)).map((item) => {
            const Icon = item.icon
            const active = screen === item.screen
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => onNavigate(item.screen)}
                className={`flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium ${
                  active ? 'text-[#b8ff1a]' : 'text-[#6b7a60]'
                }`}
              >
                <Icon width={20} height={20} />
                {item.label.split(' ')[0]}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

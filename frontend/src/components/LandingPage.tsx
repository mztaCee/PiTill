import { StoreIcon, LockIcon, VaultIcon, UsersIcon, ShieldIcon } from './icons'

const FEATURES = [
  { icon: StoreIcon, label: 'Merchant till (Pi U2A)' },
  { icon: UsersIcon, label: 'Loyalty stamps' },
  { icon: LockIcon, label: 'Pi escrow' },
  { icon: VaultIcon, label: 'Pi vaults' },
  { icon: ShieldIcon, label: 'Batch pay (A2U)' },
] as const

export default function LandingPage({
  onEnter,
  onSignIn,
}: {
  onEnter: () => void
  onSignIn: () => void
}) {
  return (
    <div className="tillora-hero-bg min-h-dvh text-[#f4f7f0]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-8 w-8" />
          <span className="text-lg font-extrabold tracking-tight">Tillora</span>
        </div>
        <nav className="hidden items-center gap-6 text-sm text-[#8a9a80] md:flex">
          <button type="button" onClick={onEnter} className="hover:text-white">
            Workspace
          </button>
          <button type="button" onClick={onEnter} className="hover:text-white">
            Till
          </button>
          <button type="button" onClick={onEnter} className="hover:text-white">
            Escrow
          </button>
        </nav>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSignIn}
            className="rounded-full border border-[#243024] px-4 py-2 text-sm font-semibold text-[#f4f7f0] hover:border-[#b8ff1a]/40"
          >
            Sign in with Pi
          </button>
          <button
            type="button"
            onClick={onEnter}
            className="rounded-full bg-[#b8ff1a] px-4 py-2 text-sm font-bold text-[#0a0e0a] shadow-[0_0_24px_rgba(184,255,26,0.25)] hover:bg-[#c8ff4a]"
          >
            Open app
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pt-16">
        <div className="animate-[float-in_0.6s_ease-out]">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#b8ff1a]">
            Pi-native merchant workspace
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Charge in Pi.
            <br />
            Keep customers.
            <br />
            <span className="text-[#b8ff1a]">Hold funds safely.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#8a9a80] sm:text-lg">
            Tillora is built for the Pi Browser — not fiat ramps or external chains. Merchants open a till and take
            Pi payments (U2A). Buyers lock Pi in escrow until work is done. Loyalty stamps reward return visits. Vaults
            set Pi aside; batch pay settles many Pi usernames in one flow.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onEnter}
              className="rounded-full bg-[#b8ff1a] px-6 py-3 text-sm font-bold text-[#0a0e0a] shadow-[0_0_28px_rgba(184,255,26,0.3)] hover:bg-[#c8ff4a]"
            >
              Open workspace
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="rounded-full border border-[#243024] bg-transparent px-6 py-3 text-sm font-semibold text-[#f4f7f0] hover:border-[#b8ff1a]/50"
            >
              Sign in with Pi
            </button>
          </div>
          <p className="mt-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6b7a60]">
            Official Pi authentication · Staging now · Mainnet when listed
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-sm animate-[float-in_0.7s_ease-out]">
          <div className="absolute -inset-4 rounded-[2rem] bg-[#b8ff1a]/10 blur-2xl" />
          <div className="relative overflow-hidden rounded-3xl border border-[#243024] bg-[#111811] shadow-2xl shadow-black/50">
            <div className="flex items-center justify-between border-b border-[#243024] px-4 py-3">
              <span className="font-mono text-xs text-[#8a9a80]">TILLORA · PI</span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#b8ff1a]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#b8ff1a]" />
                STAGING
              </span>
            </div>
            <div className="bg-[#f4f7f0] px-5 py-6 text-[#0a0e0a]">
              <p className="text-center text-lg font-extrabold tracking-tight">Tillora</p>
              <p className="mt-0.5 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6b7a60]">
                Pi payments inside one app
              </p>
              <ul className="mt-5 space-y-0 divide-y divide-[#e2e8d8]">
                {FEATURES.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center justify-between py-2.5 text-sm font-medium">
                    <span className="flex items-center gap-2">
                      <Icon width={16} height={16} className="text-[#6b9a0a]" />
                      {label}
                    </span>
                    <span className="text-[#6b9a0a]">✓</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-col items-center gap-2">
                <div className="h-8 w-full max-w-[200px] bg-[repeating-linear-gradient(90deg,#0a0e0a_0_2px,transparent_2px_4px)] opacity-80" />
                <span className="rounded border-2 border-[#6b9a0a] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6b9a0a]">
                  Pi SDK · /me verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

/** Screens that appear in the Tillora product shell URLs. */
export const TILLORA_ROUTES = [
  'dashboard',
  'transactions',
  'till',
  'loyalty',
  'vaults',
  'escrow',
  'batch-pay',
  'settings',
  'privacy',
] as const

/** Legacy Zitere dashboard routes still referenced by unused layout screens. */
export const LEGACY_ROUTES = [
  'wallet',
  'add-money',
  'cash-out',
  'receive',
  'send',
  'invite',
] as const

const ROUTES = [...TILLORA_ROUTES, ...LEGACY_ROUTES] as const

export type Route = (typeof ROUTES)[number]
export type TilloraRoute = (typeof TILLORA_ROUTES)[number]

export const isRoute = (value: string): value is Route =>
  (ROUTES as readonly string[]).includes(value)

export const isTilloraRoute = (value: string): value is TilloraRoute =>
  (TILLORA_ROUTES as readonly string[]).includes(value)

export function currentPath(base = import.meta.env.BASE_URL || '/'): string {
  const { pathname } = window.location
  const normalized = base.endsWith('/') ? base.slice(0, -1) : base
  const path = pathname.startsWith(normalized) ? pathname.slice(normalized.length) : pathname
  return path.replace(/^\/+|\/+$/g, '')
}

export function hrefOf(route: Route, base = import.meta.env.BASE_URL || '/'): string {
  const root = base.endsWith('/') ? base : `${base}/`
  if (route === 'dashboard' || route === 'wallet') return root
  return `${root}${route}`
}

export function routeFromUrl(): TilloraRoute {
  const path = currentPath().toLowerCase()
  if (path.startsWith('pay/')) return 'till'
  return isTilloraRoute(path) ? path : 'dashboard'
}

export function setUrl(route: TilloraRoute, { replace = false } = {}) {
  const href = hrefOf(route)
  if (window.location.pathname.replace(/\/+$/, '') === href.replace(/\/+$/, '')) return
  if (replace) window.history.replaceState(null, '', href)
  else window.history.pushState(null, '', href)
}

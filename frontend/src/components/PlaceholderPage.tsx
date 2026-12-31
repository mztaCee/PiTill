export default function PlaceholderPage({
  title,
  body,
  needsPi,
  signedIn,
  onSignIn,
}: {
  title: string
  body: string
  needsPi?: boolean
  signedIn?: boolean
  onSignIn?: () => void
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">{title}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p>
      {needsPi && !signedIn && onSignIn && (
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 rounded-2xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
        >
          Sign in with Pi to continue
        </button>
      )}
      {needsPi && signedIn && (
        <p className="mt-6 text-sm font-medium text-teal-700 dark:text-teal-400">Signed in — product wiring continues on this page.</p>
      )}
    </div>
  )
}

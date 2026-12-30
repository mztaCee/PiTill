import type { ReactNode } from 'react'
import type { ButtonProps, InputProps } from '../types'

const buttonStyles = {
  primary:
    'bg-blue-600 text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)] hover:bg-blue-500 dark:shadow-[0_10px_24px_rgba(37,99,235,0.35)]',
  secondary:
    'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-start justify-center bg-slate-50 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] font-sans dark:bg-slate-950 sm:items-center sm:px-5">
      {children}
    </div>
  )
}

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-sm rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_18px_44px_rgba(0,0,0,0.38)] sm:p-8">
      {children}
    </div>
  )
}

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-[1.65rem] font-semibold tracking-tight text-slate-900 dark:text-slate-50">{children}</h1>
}

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-6 min-h-11 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
    >
      Back
    </button>
  )
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`mt-3 min-h-12 w-full rounded-2xl px-4 py-3.5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  )
}

export function Input({ className = '', ...props }: InputProps) {
  return (
    <input
      className={`mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:placeholder:text-slate-500 dark:focus:ring-blue-950 ${className}`}
      {...props}
    />
  )
}

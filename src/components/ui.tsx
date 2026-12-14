import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Prioridad } from '../lib/types'
import { diffDays, relativeLabel, today } from '../lib/date'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title?: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const first = ref.current?.querySelector<HTMLElement>('input, textarea, select')
    first?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-start sm:pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        className={cx(
          'animate-pop flex max-h-[88vh] w-full flex-col rounded-t-2xl border border-line bg-surface shadow-2xl sm:rounded-2xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        {title && (
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h3 className="text-[15px] font-semibold">{title}</h3>
            <button className="btn-ghost -mr-2 p-1.5" onClick={onClose} aria-label="Tanca">
              <X size={16} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="flex items-center gap-2 border-t border-line px-5 py-3 pb-safe">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mt-3 block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode }[]
}) {
  return (
    <div className="inline-flex rounded-lg bg-surface-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition',
            value === o.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const PRIO: Record<Prioridad, { label: string; cls: string }> = {
  alta: { label: 'Alta', cls: 'bg-danger/12 text-danger' },
  normal: { label: 'Normal', cls: 'bg-accent-soft text-accent' },
  baja: { label: 'Baixa', cls: 'bg-ok/12 text-ok' },
}

export const prioLabel = (p: Prioridad) => PRIO[p].label

export function PrioChip({ p }: { p: Prioridad }) {
  if (p === 'normal') return null
  return <span className={cx('chip', PRIO[p].cls)}>{PRIO[p].label}</span>
}

export function DateChip({ date, done }: { date: string; done?: boolean }) {
  const d = diffDays(date, today())
  const cls = done ? 'text-faint' : d < 0 ? 'text-danger' : d === 0 ? 'text-warn' : 'text-muted'
  return <span className={cx('text-[11px] font-medium tabular-nums', cls)}>{relativeLabel(date)}</span>
}

export function Checkbox({
  checked,
  onChange,
  prio,
}: {
  checked: boolean
  onChange: () => void
  prio?: Prioridad
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={(e) => {
        e.stopPropagation()
        onChange()
      }}
      className={cx(
        'grid size-[18px] shrink-0 cursor-pointer place-items-center rounded-full border-[1.5px] transition',
        checked
          ? 'border-accent bg-accent text-accent-fg'
          : prio === 'alta'
            ? 'border-danger hover:bg-danger/10'
            : 'border-faint hover:border-accent hover:bg-accent-soft',
      )}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="size-2.5">
          <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </button>
  )
}

export function Empty({ icon, title, hint }: { icon: ReactNode; title: string; hint?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-surface-2 text-faint">{icon}</div>
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Section({ title, count, action, children }: { title: string; count?: number; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">
          {title}
          {count !== undefined && <span className="ml-1.5 text-faint">{count}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

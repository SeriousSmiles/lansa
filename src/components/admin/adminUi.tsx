import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Download, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAdminExport } from '@/hooks/admin/useAdminData';
import { EXPORTS, type ExportKind } from '@/lib/admin/adminExport';
import { SEGMENTS, pct } from '@/lib/admin/adminModel';

export type AdminTone = 'lagoon' | 'blue' | 'mango' | 'coral';
const n = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('en-US') : (v as ReactNode));

export function AdminStat({ label, value, hint, tone, to }: { label: string; value: ReactNode; hint?: ReactNode; tone?: AdminTone; to?: string }) {
  const body = (
    <>
      <span className="ad-stat-label">{label}</span>
      <span className="ad-stat-value">{n(value)}</span>
      {hint ? <span className="ad-stat-hint">{hint}</span> : null}
    </>
  );
  return to
    ? <Link to={to} className="ad-stat ad-link-reset" data-tone={tone}>{body}</Link>
    : <div className="ad-stat" data-tone={tone}>{body}</div>;
}

export function AdminPanel({ title, description, action, flush, children, className = '' }: { title: string; description?: ReactNode; action?: ReactNode; flush?: boolean; children: ReactNode; className?: string }) {
  return (
    <section className={`ad-panel ${className}`}>
      <div className="ad-panel-head">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {action}
      </div>
      <div className={`ad-panel-body${flush ? ' is-flush' : ''}`}>{children}</div>
    </section>
  );
}

export interface BarRow { label: string; value: number; note?: string; tone?: AdminTone }
/** Horizontal bars; `of` sets what 100% means (defaults to the largest row). */
export function AdminBars({ rows, of, showShare = false }: { rows: BarRow[]; of?: number; showShare?: boolean }) {
  const max = of ?? Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <div className="ad-bars">
      {rows.map((r) => (
        <div key={r.label} className="ad-bar" data-tone={r.tone}>
          <div className="ad-bar-top">
            <span>{r.label}{r.note ? <small>{r.note}</small> : null}</span>
            <strong>{r.value.toLocaleString('en-US')}{showShare ? <small>{pct(r.value, total)}%</small> : null}</strong>
          </div>
          <div className="ad-bar-track"><span style={{ width: `${r.value > 0 ? Math.max(1, (r.value / max) * 100) : 0}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export function AdminColumns({ points, label }: { points: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="ad-cols" role="img" aria-label={`${label}: ${points.map((p) => `${p.label} ${p.value}`).join(', ')}`}>
      {points.map((p) => (
        <div key={p.label} className={`ad-col${p.value ? '' : ' is-zero'}`} aria-hidden="true">
          <b>{p.value || ''}</b>
          <i style={{ height: `${(p.value / max) * 100}%` }} />
          <small>{p.label}</small>
        </div>
      ))}
    </div>
  );
}

export function SegmentPill({ segment }: { segment?: string | null }) {
  const s = SEGMENTS.find((x) => x.key === segment);
  return s ? <span className="ad-pill" data-tone={s.tone} title={s.meaning}>{s.label}</span> : <span className="ad-pill is-quiet">Not scored</span>;
}

export function AdminPill({ tone, quiet, children }: { tone?: AdminTone; quiet?: boolean; children: ReactNode }) {
  return <span className={`ad-pill${quiet ? ' is-quiet' : ''}`} data-tone={tone}>{children}</span>;
}

export function ExportButton({ kind, label }: { kind: ExportKind; label?: string }) {
  const { exportList, busy } = useAdminExport();
  return (
    <Button variant="pill-white" size="sm" onClick={() => exportList(kind)} disabled={busy === kind} title={EXPORTS[kind].about}>
      {busy === kind ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {label ?? 'Export CSV'}
    </Button>
  );
}

export function RefreshButton({ onClick, busy, label = 'Refresh' }: { onClick: () => void; busy?: boolean; label?: string }) {
  return (
    <Button variant="pill-white" size="sm" onClick={onClick} disabled={busy}>
      <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
      {label}
    </Button>
  );
}

export function AdminEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="ad-empty"><h3>{title}</h3>{children ? <p>{children}</p> : null}</div>;
}

export function AdminLoading({ rows = 2 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      <div className="ad-stats">{[0, 1, 2, 3].map((i) => <div key={i} className="ad-skel" style={{ height: 96 }} />)}</div>
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="ad-skel" style={{ height: 220 }} />)}
    </div>
  );
}

export function AdminError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = (error as any)?.message || 'Something went wrong.';
  return (
    <section className="ad-panel" role="alert">
      <div className="ad-empty">
        <h3>These numbers could not be loaded</h3>
        <p>{/admin access/i.test(message) ? 'Your account does not have admin access.' : message}</p>
        {onRetry ? <div className="mt-4"><Button variant="primary" size="sm" onClick={onRetry}>Try again</Button></div> : null}
      </div>
    </section>
  );
}

export interface AdminColumn<T> { header: string; cell: (row: T) => ReactNode; num?: boolean }
export function AdminTable<T>({ columns, rows, keyOf, empty }: { columns: AdminColumn<T>[]; rows: T[]; keyOf: (row: T, i: number) => string; empty: ReactNode }) {
  if (!rows.length) return <>{empty}</>;
  return (
    <div className="ad-table-wrap">
      <table className="ad-table">
        <thead><tr>{columns.map((c) => <th key={c.header} className={c.num ? 'is-num' : undefined}>{c.header}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={keyOf(row, i)}>{columns.map((c) => <td key={c.header} className={c.num ? 'is-num' : undefined}>{c.cell(row)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

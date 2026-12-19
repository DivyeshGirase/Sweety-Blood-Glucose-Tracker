import React from 'react';

const TONE_STYLES = {
  pink: 'bg-pink-50 text-pink-500',
  lavender: 'bg-violet-50 text-violet-500',
  emerald: 'bg-emerald-50 text-emerald-500',
  amber: 'bg-amber-50 text-amber-500',
  rose: 'bg-rose-50 text-rose-500',
  sky: 'bg-sky-50 text-sky-500',
};

export default function StatCard({ label, value, unit, subtitle, icon: Icon, tone = 'lavender' }) {
  const iconClass = TONE_STYLES[tone] || TONE_STYLES.lavender;

  return (
    <div className="card p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {value !== null && value !== undefined ? value : '—'}
            </span>
            {unit && value !== null && value !== undefined ? (
              <span className="text-xs font-medium text-slate-400">{unit}</span>
            ) : null}
          </div>
          {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {Icon ? (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

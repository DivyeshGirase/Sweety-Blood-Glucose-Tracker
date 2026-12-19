import React from 'react';
import { Activity } from 'lucide-react';

export default function EmptyState({ icon: Icon = Activity, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-violet-200 bg-violet-50/30 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-100 to-violet-100 text-violet-600">
        <Icon className="h-6 w-6" />
      </div>
      {title ? <h3 className="mt-4 text-base font-semibold text-slate-800">{title}</h3> : null}
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className="btn-primary mt-5">
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

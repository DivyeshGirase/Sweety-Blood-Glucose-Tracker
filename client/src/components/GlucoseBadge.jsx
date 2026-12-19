import React from 'react';
import { getGlucoseStatus, TIME_SLOT_MAP } from '../utils/constants';

export function GlucoseStatusBadge({ value }) {
  const status = getGlucoseStatus(value);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
      {status.label}
    </span>
  );
}

export function TimeSlotBadge({ slot }) {
  const info = TIME_SLOT_MAP[slot] || {
    label: slot,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${info.badgeClass}`}>
      {info.label}
    </span>
  );
}

import React from 'react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'min-h-screen flex flex-col items-center justify-center gap-3 p-6'
    : 'flex flex-col items-center justify-center gap-3 py-12';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-violet-100 border-t-pink-500" />
      {label ? <p className="text-sm font-medium text-slate-500">{label}</p> : null}
    </div>
  );
}

import React from 'react';
import { Droplets, ShieldCheck, BarChart3, Clock } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Clock,
    title: 'Structured Daily Slots',
    description: 'Track morning, after breakfast, lunch, and dinner readings cleanly.',
  },
  {
    icon: BarChart3,
    title: 'Insightful Reports',
    description: 'Daily, month-to-date, and previous monthly summaries in one place.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure',
    description: 'Your health logs are encrypted and strictly accessible only by you.',
  },
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-soft lg:grid-cols-12">
        {/* Left brand panel */}
        <div className="relative flex flex-col justify-between bg-gradient-to-br from-pink-50 via-fuchsia-50 to-violet-100 p-8 sm:p-10 lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-violet-500 text-white shadow-sm">
                <Droplets className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xl font-bold tracking-tight text-slate-900">Sweety</p>
                <p className="text-xs font-medium text-violet-600">Blood Glucose Tracker</p>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
              Gentle, clear glucose tracking every day.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Log your blood glucose readings in seconds, spot patterns early, and keep clean monthly reports ready for your doctor.
            </p>

            <div className="mt-8 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, description }) => (
                <div key={itemTitle} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-pink-500 shadow-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{itemTitle}</p>
                    <p className="text-xs text-slate-600">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-8 text-xs text-slate-500">
            For personal tracking only. Always consult your healthcare provider for medical advice.
          </p>
        </div>

        {/* Right form panel */}
        <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            {subtitle ? <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p> : null}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

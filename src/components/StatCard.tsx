import React from 'react';

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: 'brand' | 'slate' | 'amber' | 'rose' | 'sky';
  badge?: string;
}

const ACCENT_MAP = {
  brand: 'bg-brand-50 text-brand-700',
  slate: 'bg-slate-100 text-slate-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-600',
  sky: 'bg-sky-50 text-sky-700',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  accent = 'brand',
  badge,
}) => {
  const valueSizeClass =
    value.length > 12 ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl';

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-card transition-shadow hover:shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className={`mt-1.5 ${valueSizeClass} font-extrabold tracking-tight text-slate-900`}>
            {value}
          </p>
        </div>
        <div className={`rounded-xl p-2.5 shrink-0 ${ACCENT_MAP[accent]}`}>{icon}</div>
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">{subtitle}</span>
          {badge && (
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

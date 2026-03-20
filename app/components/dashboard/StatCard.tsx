import { formatCurrency } from '../../lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: number; // positive = up, negative = down
  icon: React.ReactNode;
  color: string; // tailwind bg color class
}

export function StatCard({ title, value, subtitle, trend, icon, color }: StatCardProps) {
  const displayValue = typeof value === 'number' ? formatCurrency(value) : value;
  const trendUp = trend !== undefined && trend > 0;
  const trendDown = trend !== undefined && trend < 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 flex items-start gap-4 shadow-sm hover:shadow-md transition-shadow">
      <div className={`p-3 rounded-xl ${color}`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5 truncate">{displayValue}</p>
        {(subtitle || trend !== undefined) && (
          <div className="flex items-center gap-2 mt-1">
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
            {trend !== undefined && trend !== 0 && (
              <span
                className={`flex items-center text-xs font-medium ${
                  trendUp ? 'text-red-500' : 'text-emerald-500'
                }`}
              >
                {trendUp ? (
                  <svg className="w-3 h-3 mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3 mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                  </svg>
                )}
                {Math.abs(trend).toFixed(1)}% vs last month
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

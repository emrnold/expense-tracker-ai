import { CategorySummary } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../../lib/constants';

interface CategoryBreakdownProps {
  data: CategorySummary[];
}

export function CategoryBreakdown({ data }: CategoryBreakdownProps) {
  const active = data.filter((d) => d.total > 0);

  if (active.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-gray-400">
        <p className="text-sm">No expenses yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {active.map((item) => {
        const color = CATEGORY_COLORS[item.category];
        const icon = CATEGORY_ICONS[item.category];
        return (
          <div key={item.category} className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">{icon}</span>
                <span className="text-sm font-medium text-gray-700">{item.category}</span>
                <span className="text-xs text-gray-400">({item.count})</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-semibold text-gray-900">{formatCurrency(item.total)}</span>
                <span className="text-xs text-gray-400 ml-1.5">{item.percentage.toFixed(1)}%</span>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${item.percentage}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

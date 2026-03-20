import { Category } from '../../types';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../../lib/constants';

interface BadgeProps {
  category: Category;
  size?: 'sm' | 'md';
}

export function CategoryBadge({ category, size = 'md' }: BadgeProps) {
  const color = CATEGORY_COLORS[category];
  const icon = CATEGORY_ICONS[category];

  const sizeClasses = size === 'sm'
    ? 'text-xs px-2 py-0.5 gap-1'
    : 'text-sm px-3 py-1 gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${sizeClasses}`}
      style={{
        backgroundColor: color + '20',
        color: color,
        border: `1px solid ${color}30`,
      }}
    >
      <span>{icon}</span>
      {category}
    </span>
  );
}

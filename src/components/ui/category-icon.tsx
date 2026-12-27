import {
  ArrowUpCircle,
  Fuel,
  Heart,
  Shirt,
  Tag,
  Users,
  Utensils,
} from 'lucide-react';
import { getCategoryColor } from '../../lib/analytics';
import { cn } from '../../lib/utils';

export interface CategoryIconBadgeProps {
  type: 'income' | 'expense';
  category?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CategoryGlyph({
  type,
  category,
  className,
}: {
  type: 'income' | 'expense';
  category?: string;
  className?: string;
}) {
  const strokeWidth = 1.9;
  if (type === 'income') {
    return <ArrowUpCircle className={className} strokeWidth={strokeWidth} />;
  }

  switch (category) {
    case 'Food':
      return <Utensils className={className} strokeWidth={strokeWidth} />;
    case 'Dress':
      return <Shirt className={className} strokeWidth={strokeWidth} />;
    case 'Petrol':
      return <Fuel className={className} strokeWidth={strokeWidth} />;
    case 'Date':
      return <Heart className={className} strokeWidth={strokeWidth} />;
    case 'Split':
      return <Users className={className} strokeWidth={strokeWidth} />;
    default:
      return <Tag className={className} strokeWidth={strokeWidth} />;
  }
}

export function CategoryIconBadge({
  type,
  category,
  size = 'md',
  className,
}: CategoryIconBadgeProps) {
  const color = type === 'income' ? '#34C759' : getCategoryColor(category ?? 'Other');

  const sizeClasses =
    size === 'sm'
      ? 'h-8 w-8 rounded-[10px]'
      : size === 'lg'
        ? 'h-11 w-11 rounded-[14px]'
        : 'h-10 w-10 rounded-[12px]';

  const iconSize =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center shrink-0',
        sizeClasses,
        className
      )}
      style={{
        backgroundColor: `${color}18`,
        color,
      }}
      aria-hidden="true"
    >
      <CategoryGlyph type={type} category={category} className={iconSize} />
    </span>
  );
}

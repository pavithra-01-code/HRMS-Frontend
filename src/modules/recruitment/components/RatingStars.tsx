import { Star } from 'lucide-react';

import { cn } from '@/utils/cn';

import { MAX_RATING } from '../constants/recruitment.constants';

interface RatingStarsProps {
  value: number;
  className?: string;
}

export function RatingStars({ value, className }: RatingStarsProps) {
  const label = value > 0 ? `Rated ${value} of ${MAX_RATING}` : 'Not rated yet';
  return (
    <span
      className={cn('flex items-center gap-0.5', className)}
      title={label}
      role="img"
      aria-label={label}
    >
      {Array.from({ length: MAX_RATING }, (_, index) => (
        <Star
          key={index}
          className={cn(
            'size-3',
            index < value ? 'fill-warning text-warning' : 'fill-muted text-muted-foreground/30',
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}

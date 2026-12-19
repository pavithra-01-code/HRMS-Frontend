import { ProgressBar } from '@/components/common/ProgressBar';
import { TONE_STYLES } from '@/components/common/tones';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_CATEGORY_META,
} from '../constants/communications.constants';
import type { Announcement } from '../types/communications.types';

/** Read rate per category, across published announcements. */
export function ReachByCategoryCard({ announcements }: { announcements: Announcement[] }) {
  const rows = ANNOUNCEMENT_CATEGORIES.map((category) => {
    const published = announcements.filter(
      (item) => item.category === category && item.status === 'PUBLISHED',
    );
    const audience = published.reduce((total, item) => total + item.audienceSize, 0);
    const read = published.reduce((total, item) => total + item.readCount, 0);
    return {
      category,
      count: published.length,
      rate: audience ? Math.round((read / audience) * 100) : 0,
    };
  })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.rate - a.rate);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Read rate by category</CardTitle>
        <CardDescription className="text-[13px]">
          Share of the audience who opened it
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3.5">
          {rows.map(({ category, count, rate }) => {
            const meta = ANNOUNCEMENT_CATEGORY_META[category];
            return (
              <li key={category} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="truncate font-medium">{meta.label}</span>
                  <span className="shrink-0 tabular-nums">
                    <span className="text-xs text-muted-foreground">
                      {count} {count === 1 ? 'post' : 'posts'} ·{' '}
                    </span>
                    <span className="font-semibold">{rate}%</span>
                  </span>
                </div>
                <ProgressBar
                  value={rate}
                  label={`${meta.label} read rate`}
                  barClassName={TONE_STYLES[meta.tone].solid}
                />
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

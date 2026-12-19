import { PieChart } from '@/components/charts/PieChart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { ENPS_SEGMENT_META, ENPS_SEGMENTS } from '../constants/engagement.constants';
import type { EnpsBreakdown } from '../types/engagement.types';
import { enpsScore, percentOf, responsesOf, signed } from '../utils/enps';

const COUNT_OF = {
  PROMOTERS: 'promoters',
  PASSIVES: 'passives',
  DETRACTORS: 'detractors',
} as const;

interface EnpsCardProps {
  breakdown: EnpsBreakdown;
  survey: string;
}

export function EnpsCard({ breakdown, survey }: EnpsCardProps) {
  const total = responsesOf(breakdown);
  const slices = ENPS_SEGMENTS.map((segment) => ({
    key: segment.toLowerCase(),
    label: ENPS_SEGMENT_META[segment].label,
    value: breakdown[COUNT_OF[segment]],
    color: ENPS_SEGMENT_META[segment].color,
  }));

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Employee NPS</CardTitle>
        <CardDescription className="text-[13px]">
          {survey} · {total} responses
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <PieChart
          data={slices}
          height={190}
          innerRadius={58}
          outerRadius={82}
          legend={false}
          centerLabel={{ value: signed(enpsScore(breakdown)), caption: 'eNPS' }}
        />
        <ul className="space-y-2">
          {ENPS_SEGMENTS.map((segment) => {
            const count = breakdown[COUNT_OF[segment]];
            return (
              <li key={segment} className="flex items-center gap-3 text-[13px]">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: ENPS_SEGMENT_META[segment].color }}
                  aria-hidden
                />
                <span className="font-medium">{ENPS_SEGMENT_META[segment].label}</span>
                <span className="text-xs text-muted-foreground">
                  {ENPS_SEGMENT_META[segment].range}
                </span>
                <span className="ml-auto tabular-nums">
                  {count} · {percentOf(count, total)}%
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

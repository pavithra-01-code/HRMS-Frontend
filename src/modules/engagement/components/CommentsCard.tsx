import { MessageSquareQuote } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { SENTIMENT_META, SENTIMENTS } from '../constants/engagement.constants';
import type { SurveyComment } from '../types/engagement.types';

const ALL = 'ALL';

export function CommentsCard({ comments }: { comments: readonly SurveyComment[] }) {
  const format = useFormatters();
  const [sentiment, setSentiment] = useState<string>(ALL);
  const visible = comments.filter(
    (comment) => sentiment === ALL || comment.sentiment === sentiment,
  );

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base">What people are saying</CardTitle>
          <CardDescription className="text-[13px]">
            Anonymous comments; only the department is shown
          </CardDescription>
        </div>
        <Tabs value={sentiment} onValueChange={setSentiment}>
          <TabsList className="h-auto max-w-full justify-start overflow-x-auto">
            <TabsTrigger value={ALL}>All</TabsTrigger>
            {SENTIMENTS.map((item) => (
              <TabsTrigger key={item} value={item}>
                {SENTIMENT_META[item].label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((comment) => (
            <li key={comment.id} className="flex gap-3 rounded-lg border p-4">
              <MessageSquareQuote
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-[13px] leading-relaxed">{comment.text}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <StatusBadge
                    tone={SENTIMENT_META[comment.sentiment].tone}
                    label={comment.topic}
                    dot={false}
                  />
                  <span>
                    {comment.departmentName} · {comment.survey} · {format.date(comment.submittedOn)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { ProgressBar } from '@/components/common/ProgressBar';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { ManagerScreen } from '../components/ManagerScreen';
import { SectionCard } from '../components/SectionCard';

const BOXES = [
  { title: 'Rough diamond', people: [] as string[], tone: 'bg-muted/60', count: 0 },
  { title: 'Future star', people: [] as string[], tone: 'bg-success/10', count: 0 },
  { title: 'Star', people: [] as string[], tone: 'bg-warning/15', count: 0 },
  { title: 'Inconsistent', people: [] as string[], tone: 'bg-warning/15', count: 0 },
  { title: 'Core player', people: [] as string[], tone: 'bg-muted/40', count: 0 },
  { title: 'High performer', people: [] as string[], tone: 'bg-success/10', count: 0 },
  { title: 'Risk', people: [] as string[], tone: 'bg-destructive/10', count: 0 },
  { title: 'Effective', people: [] as string[], tone: 'bg-muted/40', count: 0 },
  { title: 'Trusted pro', people: [] as string[], tone: 'bg-info/10', count: 0 },
];

const RATINGS = [
  { label: 'Exceeds (5) · guide 15%', value: 0 },
  { label: 'Strong (4) · guide 25%', value: 0 },
  { label: 'Meets (3) · guide 45%', value: 0 },
  { label: 'Partly (2) · guide 10%', value: 0 },
  { label: 'Below (1) · guide 5%', value: 0 },
];

/** M-9 · Performance Calibration. */
export default function PerformanceCalibration() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <ManagerScreen
      title="Performance calibration"
      documentTitle="Performance Calibration"
      description="H1 FY 2026-27 · drag is represented as the current placement. Ratings lock when HR closes calibration on Nov 25."
      actions={
        <Button
          disabled={submitted}
          onClick={() => {
            setSubmitted(true);
            notify.success('Calibration submitted to HR');
          }}
        >
          Submit to HR
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            title="9-box · Engineering"
            description="Performance vs potential · 42 people"
            className="h-full"
            contentClassName="flex flex-1 flex-col"
          >
            <div className="grid flex-1 auto-rows-fr grid-cols-3 gap-2">
              {BOXES.map((box) => (
                <div key={box.title} className={cn('min-h-28 rounded-lg p-3', box.tone)}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-medium">{box.title}</p>
                    <span className="text-sm font-semibold tabular-nums">{box.count}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {box.people
                      .filter((person) => person !== '—')
                      .map((person) => (
                        <span
                          key={person}
                          className="rounded-full bg-background/80 px-1.5 py-0.5 text-[11px] font-medium"
                        >
                          {person}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Below expectations · Meets · Exceeds
            </p>
          </SectionCard>
        </div>
        <div className="flex flex-col gap-4">
          <SectionCard title="Rating distribution" description="Guideline vs proposed">
            <ul className="space-y-3">
              {RATINGS.map((rating) => (
                <li key={rating.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{rating.label}</span>
                    <span className="tabular-nums">{rating.value}%</span>
                  </div>
                  <ProgressBar value={rating.value} label={rating.label} />
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning">
              AI check · “Strong” is 6 points above guideline, mostly in Platform. Review 3
              borderline cases before submitting.
            </p>
          </SectionCard>
          <SectionCard
            title="Fairness signals"
            description="Within ±3% across boxes"
            className="flex-1"
          >
            <ul className="space-y-2 text-[13px]">
              <li className="flex justify-between">
                Gender split <StatusBadge tone="success" label="OK" />
              </li>
              <li className="flex justify-between">
                Remote vs office <StatusBadge tone="warning" label="Review" />
              </li>
              <li className="flex justify-between">
                New joiners <StatusBadge tone="info" label="Review" />
              </li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </ManagerScreen>
  );
}

import { Download } from 'lucide-react';
import { useState } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';
import { printStatement } from '@/utils/export/exportPdf';
import { cn } from '@/utils/cn';

import { ManagerScreen } from '../components/ManagerScreen';
import { SectionCard } from '../components/SectionCard';

const CRITERIA = [
  'Problem solving',
  'System design',
  'Code quality',
  'Communication',
  'Culture add',
];
const PANEL: { name: string; scores: number[] }[] = [];

/** M-8 · Interview Feedback. */
export default function InterviewFeedback() {
  const [mine, setMine] = useState([0, 0, 0, 0, 0]);
  const [notes, setNotes] = useState('');
  const [decided, setDecided] = useState<string>();
  const [resumeOpen, setResumeOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);

  return (
    <ManagerScreen
      title="Interview feedback"
      documentTitle="Interview Feedback"
      description="Scores are hidden from other panelists until everyone submits."
      actions={
        <>
          <Button
            variant="outline"
            disabled={Boolean(decided)}
            onClick={() => {
              setDecided('Rejected');
              notify.success('Candidate rejected');
            }}
          >
            Reject
          </Button>
          <Button
            disabled={Boolean(decided)}
            onClick={() => {
              setDecided('Moved to offer');
              notify.success('Candidate moved to offer');
            }}
          >
            Move to offer
          </Button>
        </>
      }
    >
      {decided && (
        <StatusBadge tone={decided === 'Rejected' ? 'danger' : 'success'} label={decided} />
      )}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <SectionCard title="Candidate" description="Open a live requisition to review a candidate">
          <div className="mb-3 flex items-center gap-3">
            <PersonAvatar name="Candidate" size="lg" />
            <div className="text-[13px]">
              <p className="text-muted-foreground">No candidate loaded from hiring.</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => setResumeOpen(true)}>
            View résumé
          </Button>
          <ul className="mt-4 space-y-2 text-[13px]">
            {[
              ['Screening', 'Passed', 'success'],
              ['Coding round', 'Passed', 'success'],
              ['System design', 'Passed', 'success'],
              ['Manager round', 'You · today', 'warning'],
              ['HR round', 'Not started', 'neutral'],
            ].map(([stage, state, tone]) => (
              <li key={stage} className="flex items-center justify-between">
                <span>{stage}</span>
                <StatusBadge tone={tone as 'success'} label={state ?? ''} />
              </li>
            ))}
          </ul>
        </SectionCard>
        <div className="xl:col-span-2">
          <SectionCard title="Panel scorecard" description="4 of 5 panelists submitted">
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] tracking-wide text-muted-foreground uppercase">
                    <th className="py-2 font-medium">Criterion</th>
                    {PANEL.map((person) => (
                      <th key={person.name} className="py-2 font-medium">
                        {person.name}
                      </th>
                    ))}
                    <th className="py-2 font-medium">You</th>
                  </tr>
                </thead>
                <tbody>
                  {CRITERIA.map((criterion, index) => (
                    <tr key={criterion} className="border-t">
                      <td className="py-2">{criterion}</td>
                      {PANEL.map((person) => (
                        <td key={person.name} className="py-2">
                          <Stars value={person.scores[index] ?? 0} />
                        </td>
                      ))}
                      <td className="py-2">
                        <Stars
                          value={mine[index] ?? 0}
                          onChange={(value) =>
                            setMine((current) =>
                              current.map((score, at) => (at === index ? value : score)),
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <p className="rounded-lg bg-success/10 px-3 py-2 text-xs">Panel average · 4.1 / 5</p>
              <p className="rounded-lg bg-success/10 px-3 py-2 text-xs">
                Recommendation · 3 of 3 hire
              </p>
              <p className="rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning">
                Flag · Salary at top of band
              </p>
            </div>
            <label className="mt-4 block space-y-1.5 text-sm">
              Your notes
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
            </label>
            <Button className="mt-3" variant="outline" onClick={() => setSubmitOpen(true)}>
              Submit my scores
            </Button>
          </SectionCard>
        </div>
      </div>

      <SideSheet
        open={resumeOpen}
        onOpenChange={setResumeOpen}
        title="Résumé"
        description="Attach a résumé from a live requisition"
        footer={
          <>
            <Button variant="outline" onClick={() => setResumeOpen(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                printStatement({
                  filename: 'candidate-resume.pdf',
                  title: 'Candidate résumé',
                  subtitle: 'No live résumé attached',
                  paragraphs: ['Open a hiring requisition to load a candidate résumé from the database.'],
                });
                notify.success('Résumé is ready to print');
              }}
            >
              <Download aria-hidden />
              Download PDF
            </Button>
          </>
        }
      >
        <DetailList
          items={[
            { label: 'Experience', value: '7 years · Fintech' },
            { label: 'Location', value: 'Bengaluru' },
            { label: 'Current CTC', value: '₹ 28 L' },
            { label: 'Expected CTC', value: '₹ 34 L' },
            { label: 'Notice', value: '30 days' },
            { label: 'Source', value: 'Employee referral' },
          ]}
        />
      </SideSheet>

      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Submit scorecard?</DialogTitle>
            <DialogDescription>
              Your ratings and notes go to HR and the hiring panel. You can still view panel scores
              after submit.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSubmitOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setSubmitOpen(false);
                notify.success('Your scorecard was submitted');
              }}
            >
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ManagerScreen>
  );
}

function Stars({ value, onChange }: { value: number; onChange?: (value: number) => void }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!onChange}
          aria-label={`${star} of 5`}
          className={cn(
            'size-3 rounded-sm',
            star <= value ? 'bg-primary' : 'bg-muted',
            onChange && 'cursor-pointer',
          )}
          onClick={() => onChange?.(star)}
        />
      ))}
    </span>
  );
}

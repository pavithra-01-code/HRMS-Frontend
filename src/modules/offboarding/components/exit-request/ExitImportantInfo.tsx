import { Info } from 'lucide-react';

const ITEMS = [
  'Complete handover tasks before your last working day.',
  'Final settlement is prepared after clearances and approvals.',
  'Your relieving letter is released by HR after processing.',
  'Contact HR if you need to update personal email or documents.',
];

export function ExitImportantInfo() {
  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Info className="size-4 text-primary" aria-hidden />
        Important information
      </div>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        {ITEMS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

import { Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { AI_POLICY_LIMITS } from '../constants/aiPolicies.constants';
import type { AiPolicyInput } from '../schemas/aiPolicies.schema';

/** Editable list of topics the assistant refuses to discuss, shown as chips. */
export function BlockedTopicsField({ disabled }: { disabled: boolean }) {
  const { control } = useFormContext<AiPolicyInput>();
  const { field, fieldState } = useController({ control, name: 'guardrails.blockedTopics' });
  const [draft, setDraft] = useState('');
  const id = useId();
  const topics = field.value;
  const full = topics.length >= AI_POLICY_LIMITS.topicsMax;

  const add = () => {
    const topic = draft.trim();
    setDraft('');
    if (!topic || topics.some((item) => item.toLowerCase() === topic.toLowerCase())) return;
    field.onChange([...topics, topic]);
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Blocked topics</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          maxLength={AI_POLICY_LIMITS.topicMax}
          disabled={disabled || full}
          placeholder={full ? 'Topic limit reached' : 'e.g. Colleagues’ salaries'}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={field.onBlur}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={add}
          disabled={disabled || full || !draft.trim()}
        >
          <Plus aria-hidden />
          Add
        </Button>
      </div>
      {topics.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Blocked topics">
          {topics.map((topic) => (
            <li
              key={topic}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-destructive/10 py-1 pr-1 pl-2.5 text-xs font-medium text-destructive"
            >
              <span className="truncate">{topic}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => field.onChange(topics.filter((item) => item !== topic))}
                className="rounded-full p-0.5 hover:bg-destructive/15 disabled:opacity-50"
                aria-label={`Remove ${topic}`}
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">No topics blocked.</p>
      )}
      <p className="text-xs text-muted-foreground">
        The assistant declines these and points the user to HR. {topics.length} of{' '}
        {AI_POLICY_LIMITS.topicsMax}.
      </p>
      {fieldState.error?.message && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}

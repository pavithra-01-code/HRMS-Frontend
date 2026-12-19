import { Send, Sparkles } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

import { ManagerScreen } from '../components/ManagerScreen';
import { SectionCard } from '../components/SectionCard';

interface Message {
  from: 'you' | 'assistant';
  text: string;
  sources?: string[];
}

const SUGGESTIONS = [
  'How many leave days do I have left?',
  'When is my next payslip?',
  'What is the work-from-home policy?',
  'Who on my team is out this week?',
];

const STARTER: Message[] = [];

function answer(_prompt: string): Message {
  return {
    from: 'assistant',
    text: 'I will not invent leave balances, payslips or who is out. Open Leave, Payslips or Team leave from the menu to see live records.',
  };
}

/** E-2 · Ask AI, for the Manager’s own My Space. */
export default function AskAi() {
  const [messages, setMessages] = useState(STARTER);
  const [draft, setDraft] = useState('');

  const send = (prompt: string) => {
    const text = prompt.trim();
    if (!text) return;
    setMessages((current) => [...current, { from: 'you', text }, answer(text)]);
    setDraft('');
  };

  return (
    <ManagerScreen
      title="Ask AI"
      description="Drafts answers from your own records and the policies you can see."
    >
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <SectionCard title="Try asking">
          <div className="flex flex-col gap-2">
            {SUGGESTIONS.map((prompt) => (
              <Button
                key={prompt}
                variant="outline"
                className="h-auto justify-start py-2 text-left whitespace-normal"
                onClick={() => send(prompt)}
              >
                {prompt}
              </Button>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Conversation"
          action={
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" aria-hidden /> Cites sources
            </span>
          }
        >
          <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto pr-1">
            {messages.map((message, index) => (
              <div
                key={`${message.from}-${index}`}
                className={
                  message.from === 'you'
                    ? 'ml-auto max-w-[85%] rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground'
                    : 'max-w-[85%] rounded-xl bg-muted px-3 py-2 text-sm'
                }
              >
                <p>{message.text}</p>
                {message.sources && (
                  <p className="mt-2 text-[11px] opacity-80">{message.sources.join(' · ')}</p>
                )}
              </div>
            ))}
          </div>
          <form
            className="mt-4 flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
          >
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about leave, pay or policy"
              aria-label="Message"
              className="min-h-16"
            />
            <Button type="submit" aria-label="Send">
              <Send aria-hidden />
            </Button>
          </form>
        </SectionCard>
      </div>
    </ManagerScreen>
  );
}

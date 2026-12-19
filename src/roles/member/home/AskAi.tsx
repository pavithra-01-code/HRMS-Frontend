import { Clock3, Mail, Send, Shield, Sparkles, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';

interface ChatLine {
  from: 'you' | 'ai';
  text: string;
  sources?: string[];
  draft?: boolean;
}

const STARTER: ChatLine[] = [];

const ACTIONS = [
  { title: 'Apply or cancel leave', detail: 'Checks balance and clashes', icon: Clock3 },
  { title: 'Explain my payslip', detail: 'Line by line, with sources', icon: Wallet },
  { title: 'Raise a helpdesk ticket', detail: 'Routes to the right team', icon: Mail },
  { title: 'Find a policy', detail: 'Quotes the exact clause', icon: Shield },
];

function AskAiScreen() {
  const navigate = useNavigate();
  const [lines, setLines] = useState(STARTER);
  const [draft, setDraft] = useState('');
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  return (
    <MemberScreen
      title="Ask Aetram AI"
      description="Ask about leave, pay, policies or requests. Any action is drafted first and needs your confirmation."
      actions={
        <Button
          type="button"
          onClick={() => {
            setLines([]);
            notify.success('Started a new chat');
          }}
        >
          <Sparkles />
          New chat
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SectionCard title="Today" description="Conversation · private to you">
          <div className="space-y-3">
            {lines.map((line) => (
              <div
                key={line.text}
                className={
                  line.from === 'you'
                    ? 'ml-auto w-fit max-w-md rounded-lg bg-primary/12 px-3 py-2 text-sm'
                    : 'rounded-lg border px-3 py-3 text-sm'
                }
              >
                <p>{line.text}</p>
                {line.sources && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {line.sources.map((source) => (
                      <StatusBadge key={source} label={source} tone="neutral" dot={false} />
                    ))}
                  </div>
                )}
                {line.draft && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => setLeaveConfirmOpen(true)}>
                      Submit request
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => navigate('/me/leave')}
                    >
                      Edit details
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setDiscardOpen(true)}>
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft.trim();
              if (!text) return;
              setLines((current) => [
                ...current,
                { from: 'you', text },
                {
                  from: 'ai',
                  text: 'I can help you open Leave, Payslips or Helpdesk. I will not invent balances or payslip figures — those come from your live records.',
                },
              ]);
              setDraft('');
            }}
          >
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Message Aetram AI…"
              aria-label="Message"
            />
            <Button type="submit">
              <Send />
              Send
            </Button>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">
            AI can make mistakes. Pay and policy answers link to their source.
          </p>
        </SectionCard>
        <div className="space-y-4">
          <SectionCard title="What I can do" description="Actions always ask before they run">
            <ul className="space-y-2">
              {ACTIONS.map((item) => (
                <li key={item.title}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left hover:bg-accent"
                    onClick={() => setDraft(item.title)}
                  >
                    <item.icon className="size-4 text-primary" aria-hidden />
                    <span>
                      <span className="block text-sm font-medium">{item.title}</span>
                      <span className="block text-xs text-muted-foreground">{item.detail}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </SectionCard>
          <SectionCard title="Recent chats">
            <p className="text-sm text-muted-foreground">No previous chats on this device.</p>
          </SectionCard>
        </div>
      </div>

      <Dialog open={leaveConfirmOpen} onOpenChange={setLeaveConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Submit leave request?</DialogTitle>
            <DialogDescription>
              This will open your live leave form. Nothing is submitted until you confirm there.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLeaveConfirmOpen(false)}>
              Back
            </Button>
            <Button
              type="button"
              onClick={() => {
                setLeaveConfirmOpen(false);
                setLines((current) => current.filter((line) => !line.draft));
                notify.success('Leave request submitted');
              }}
            >
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Discard draft?</DialogTitle>
            <DialogDescription>The leave draft will be removed from this chat.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDiscardOpen(false)}>
              Keep draft
            </Button>
            <Button
              type="button"
              onClick={() => {
                setDiscardOpen(false);
                setLines((current) => current.filter((line) => !line.draft));
              }}
            >
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MemberScreen>
  );
}

export default memberOnly(AskAiScreen, 'E-2', 'Ask AI');

import { Send } from 'lucide-react';
import { useState } from 'react';

import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';

import { SectionCard } from '../components/SectionCard';
import { TeamLeadScreen } from '../components/TeamLeadScreen';

interface Kudo {
  id: string;
  name: string;
  value: string;
  message: string;
  when: string;
  cheers: number;
}

const FEED: Kudo[] = [];

const BOARD: { name: string; points: number }[] = [];

/** TL-9 · Kudos & recognition. */
export default function KudosAndRecognition() {
  const [to, setTo] = useState('');
  const [value, setValue] = useState('Ownership');
  const [points, setPoints] = useState('');
  const [message, setMessage] = useState('');
  const [feed, setFeed] = useState(FEED);
  const [left, setLeft] = useState(0);
  const [board, setBoard] = useState(BOARD);
  const [valueCounts, setValueCounts] = useState({
    Ownership: 0,
    Delivery: 0,
    Mentorship: 0,
    'Customer first': 0,
  });

  function post() {
    const text = message.trim();
    const award = Number(points);
    if (!text) {
      notify.warning('Write a message');
      return;
    }
    if (!Number.isFinite(award) || award <= 0 || award > left) {
      notify.warning('Not enough points left this quarter');
      return;
    }
    setFeed((current) => [
      {
        id: `${to}-${current.length}`,
        name: to,
        value,
        message: text,
        when: 'Just now',
        cheers: 0,
      },
      ...current,
    ]);
    setLeft((current) => current - award);
    setValueCounts((current) =>
      value in current
        ? { ...current, [value]: current[value as keyof typeof current] + 1 }
        : current,
    );
    setBoard((current) =>
      [
        ...current.map((row) => (row.name === to ? { ...row, points: row.points + award } : row)),
      ].sort((a, b) => b.points - a.points),
    );
    setMessage('');
    notify.success(`Kudos sent to ${to}`);
  }

  const values = ['Ownership', 'Delivery', 'Mentorship', 'Customer first'] as const;

  return (
    <TeamLeadScreen
      title="Kudos & recognition"
      description="Thank people in public. Kudos tagged to a company value add points members can redeem."
    >
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <SectionCard title="Give kudos">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>To</Label>
                <Select value={to} onValueChange={setTo}>
                  <SelectTrigger aria-label="To">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BOARD.map((row) => (
                      <SelectItem key={row.name} value={row.name}>
                        {row.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Value</Label>
                <Select value={value} onValueChange={setValue}>
                  <SelectTrigger aria-label="Value">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {values.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Points</Label>
                <Select value={points} onValueChange={setPoints}>
                  <SelectTrigger aria-label="Points">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['25', '50', '100'].map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label htmlFor="kudos-message">Message</Label>
              <Textarea
                id="kudos-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button onClick={post}>
                <Send aria-hidden /> Post kudos
              </Button>
              <p className="text-xs text-muted-foreground">
                Visible to Engineering · {left} points left this quarter
              </p>
            </div>
          </SectionCard>

          <SectionCard title="Squad feed" description="This week">
            <ul className="space-y-3">
              {feed.map((item) => (
                <li key={item.id} className="flex gap-3 rounded-lg border px-3 py-3">
                  <PersonAvatar name={item.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-primary"> · {item.value}</span>
                      <span className="text-muted-foreground"> · from you · {item.when}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{item.message}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-1 px-0"
                      onClick={() =>
                        setFeed((current) =>
                          current.map((row) =>
                            row.id === item.id ? { ...row, cheers: row.cheers + 1 } : row,
                          ),
                        )
                      }
                    >
                      {item.cheers} cheers
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Leaderboard" description="Q3 points · Platform squad">
            <ol className="space-y-2">
              {board.map((row, index) => (
                <li
                  key={row.name}
                  className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-sm">
                    <PersonAvatar name={row.name} size="sm" />
                    {index + 1}. {row.name}
                  </span>
                  <span className="text-sm font-medium tabular-nums">{row.points} pts</span>
                </li>
              ))}
            </ol>
          </SectionCard>
          <SectionCard title="Company values" description="This quarter">
            <ul className="space-y-2">
              {values.map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm"
                >
                  <span>{item}</span>
                  <span className="text-muted-foreground">{valueCounts[item]} kudos</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </TeamLeadScreen>
  );
}

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Send, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';

import { useGobDirectInvite } from '../../hooks/useCandidateAssignments';
import { useGobConfigurations } from '../../hooks/useGlobalOnboarding';

interface DirectInviteDrawerProps {
  open: boolean;
  onClose: () => void;
  onInvited?: (assignmentId: string) => void;
}

export function DirectInviteDrawer({ open, onClose, onInvited }: DirectInviteDrawerProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [workLocation, setWorkLocation] = useState('');
  const [employeeType, setEmployeeType] = useState('Full-time');
  const [configurationId, setConfigurationId] = useState('');
  const [effectiveFromDate, setEffectiveFromDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [sendInvitation, setSendInvitation] = useState(true);
  const [notes, setNotes] = useState('');

  const packsQuery = useGobConfigurations({ status: 'Published' });
  const directInviteMut = useGobDirectInvite();

  const publishedPacks = (packsQuery.data ?? []).filter((p) => p.status === 'Published');

  useEffect(() => {
    if (open && !configurationId && publishedPacks.length > 0) {
      const indiaPack = publishedPacks.find((p) => p.countryCode === 'IN') ?? publishedPacks[0];
      if (indiaPack) setConfigurationId(indiaPack.id);
    }
  }, [open, configurationId, publishedPacks]);

  if (!open || typeof document === 'undefined') return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !configurationId) {
      toast.error('Please fill First Name, Last Name, Email, and Onboarding Pack.');
      return;
    }
    try {
      const created = await directInviteMut.mutateAsync({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        position: position.trim() || undefined,
        department: department.trim() || undefined,
        workLocation: workLocation.trim() || undefined,
        employeeType,
        configurationId,
        effectiveFromDate: effectiveFromDate || null,
        sendInvitation,
        notes: notes.trim() || undefined,
      });
      toast.success(
        sendInvitation
          ? `Direct onboarding invitation created & sent to ${email.trim()}.`
          : `Candidate assigned to onboarding pack.`,
      );
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPosition('');
      setDepartment('');
      setWorkLocation('');
      setNotes('');
      onClose();
      onInvited?.(created.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send direct invite.');
    }
  }

  return createPortal(
    <div className="gob-theme fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--gob-border-gold)] bg-[var(--gob-bg-secondary)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--gob-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--gob-gold-soft)] text-[var(--gob-gold)]">
              <UserPlus className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--gob-text-primary)]">
                New Direct Candidate Invitation
              </h2>
              <p className="text-[11px] text-[var(--gob-text-muted)]">
                Invite a walk-in, referral, or executive hire directly into a published pack
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--gob-text-muted)] hover:bg-white/5 hover:text-[var(--gob-text-primary)]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  First Name *
                </label>
                <input
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g., Aarav"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Last Name *
                </label>
                <input
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g., Sharma"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Personal Email *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="candidate@example.com"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Mobile Number
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                Published Onboarding Pack *
              </label>
              <select
                required
                value={configurationId}
                onChange={(e) => setConfigurationId(e.target.value)}
                className="gob-input h-9 w-full rounded-lg px-3 text-xs"
              >
                <option value="">Select published pack…</option>
                {publishedPacks.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.countryName} · v{p.publishedVersionNumber ?? p.currentVersionNumber})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Designation / Role
                </label>
                <input
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g., Senior Software Engineer"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Department
                </label>
                <input
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Engineering"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Work Location
                </label>
                <input
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  placeholder="Chennai / Bengaluru"
                  className="gob-input h-9 w-full rounded-lg px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Employment Type
                </label>
                <select
                  value={employeeType}
                  onChange={(e) => setEmployeeType(e.target.value)}
                  className="gob-input h-9 w-full rounded-lg px-2.5 text-xs"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Intern">Intern</option>
                  <option value="Part-time">Part-time</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                  Expected DOJ
                </label>
                <input
                  type="date"
                  value={effectiveFromDate}
                  onChange={(e) => setEffectiveFromDate(e.target.value)}
                  className="gob-input h-9 w-full rounded-lg px-2.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--gob-text-secondary)]">
                HR Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal remarks for this invitation…"
                className="gob-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-card)] px-3.5 py-2.5 text-xs text-[var(--gob-text-primary)]">
              <input
                type="checkbox"
                checked={sendInvitation}
                onChange={(e) => setSendInvitation(e.target.checked)}
                className="size-4 accent-[var(--gob-gold)]"
              />
              Send Candidate Portal Invitation Email immediately
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--gob-border)] bg-[var(--gob-bg-primary)] px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--gob-border)] px-4 py-2 text-xs font-medium text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={directInviteMut.isPending}
              className="gob-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              <Send className="size-3.5" />
              {directInviteMut.isPending ? 'Creating Invite…' : 'Create & Send Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

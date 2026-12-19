import { cn } from '@/utils/cn';

import { UserAvatar } from './UserAvatar';

interface AvatarStackPerson {
  id: string;
  fullName: string;
  avatarUrl?: string;
}

interface AvatarStackProps {
  people: readonly AvatarStackPerson[];
  /** Avatars shown before the "+N" chip. */
  max?: number;
  size?: 'sm' | 'md';
  className?: string;
  /** Enables hover lift on each avatar and optional click (e.g. open holder list). */
  interactive?: boolean;
  /** Whole stack or “+N” chip — e.g. show full roster. */
  onClick?: () => void;
  /** Single avatar — e.g. employee preview card. */
  onPersonClick?: (person: AvatarStackPerson) => void;
}

/** Overlapping avatars with a "+N" chip, e.g. position holders or signers. */
export function AvatarStack({
  people,
  max = 4,
  size = 'sm',
  className,
  interactive = false,
  onClick,
  onPersonClick,
}: AvatarStackProps) {
  const shown = people.slice(0, max);
  const hidden = people.length - shown.length;
  const label = people.map((person) => person.fullName).join(', ');

  const stackClass = cn('flex items-center -space-x-2', className);
  const avatarRing = 'ring-2 ring-card';
  const chipSize = size === 'sm' ? 'size-7' : 'size-9';

  if (interactive && (onClick || onPersonClick)) {
    return (
      <div
        data-slot="avatar-stack"
        data-interactive=""
        className={stackClass}
        aria-label={label}
      >
        {shown.map((person) => (
          <button
            key={person.id}
            type="button"
            data-slot="avatar-stack-item"
            className="relative inline-flex cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Open profile for ${person.fullName}`}
            onClick={(event) => {
              event.stopPropagation();
              if (onPersonClick) onPersonClick(person);
              else onClick?.();
            }}
          >
            <UserAvatar
              name={person.fullName}
              src={person.avatarUrl}
              size={size}
              className={avatarRing}
            />
          </button>
        ))}
        {hidden > 0 && (
          <button
            type="button"
            data-slot="avatar-stack-item"
            className={cn(
              'relative flex cursor-pointer items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground outline-none ring-2 ring-card focus-visible:ring-2 focus-visible:ring-ring',
              chipSize,
            )}
            aria-label={`Show all ${people.length} people`}
            onClick={(event) => {
              event.stopPropagation();
              onClick?.();
            }}
          >
            +{hidden}
          </button>
        )}
      </div>
    );
  }

  const content = (
    <>
      {shown.map((person) => (
        <span key={person.id} data-slot="avatar-stack-item" className="relative inline-flex">
          <UserAvatar
            name={person.fullName}
            src={person.avatarUrl}
            size={size}
            className={avatarRing}
          />
        </span>
      ))}
      {hidden > 0 && (
        <span
          data-slot="avatar-stack-item"
          className={cn(
            'relative flex items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground ring-2 ring-card',
            chipSize,
          )}
        >
          +{hidden}
        </span>
      )}
    </>
  );

  return (
    <div
      data-slot="avatar-stack"
      className={stackClass}
      aria-label={label}
    >
      {content}
    </div>
  );
}

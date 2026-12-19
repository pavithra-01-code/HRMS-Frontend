import { AvatarStack } from '@/components/common/AvatarStack';
import type { EmployeeRef } from '@/types/common/common.types';

import { useEmployeePreview } from '../hooks/useEmployeePreview';

interface EmployeeAvatarStackProps {
  people: readonly EmployeeRef[];
  max?: number;
  size?: 'sm' | 'md';
  className?: string;
  /** Shown on the preview card as Role. */
  designation?: string;
  /** Opens roster when the “+N” chip is clicked. */
  onShowAll?: () => void;
}

/** Interactive avatar stack — each face opens the employee preview card. */
export function EmployeeAvatarStack({
  people,
  max = 4,
  size = 'sm',
  className,
  designation,
  onShowAll,
}: EmployeeAvatarStackProps) {
  const { openPreview } = useEmployeePreview();

  const stackPeople = people.map((person) => ({
    id: person.id,
    fullName: person.fullName,
    avatarUrl: person.avatarUrl,
  }));

  return (
    <AvatarStack
      people={stackPeople}
      max={max}
      size={size}
      className={className}
      interactive
      onPersonClick={(person) => {
        const ref = people.find((item) => item.id === person.id);
        if (!ref) return;
        openPreview({
          fullName: ref.fullName,
          avatarUrl: ref.avatarUrl,
          employeeId: ref.id,
          code: ref.code,
          designation,
        });
      }}
      onClick={onShowAll}
    />
  );
}

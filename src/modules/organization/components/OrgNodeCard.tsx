import { ChevronDown, CornerDownRight, Users } from 'lucide-react';

import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { cn } from '@/utils/cn';

import { useOrgDrag } from '../hooks/useOrgDrag';
import { orgNodeId, type OrgTreeNode } from '../utils/orgTree';

interface OrgNodeCardProps {
  node: OrgTreeNode;
  expanded: boolean;
  highlighted: boolean;
  onToggle: () => void;
  onSelect: () => void;
}

/** One person in the chart: department accent, avatar, role and a reports toggle. */
export function OrgNodeCard({ node, expanded, highlighted, onToggle, onSelect }: OrgNodeCardProps) {
  const { person, children, teamSize } = node;
  const tone = TONE_STYLES[toneFor(person.departmentId)];
  const drag = useOrgDrag(person.id, person.managerId ? person.id : undefined);
  const landed = drag.landedId === person.id;

  return (
    <div
      id={orgNodeId(person.id)}
      {...drag.handlers}
      className={cn(
        'relative w-56 overflow-hidden rounded-xl border bg-card shadow-xs transition-[box-shadow,opacity,transform] duration-200 hover:shadow-md',
        person.managerId && 'cursor-grab active:cursor-grabbing',
        (highlighted || landed) && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
        landed && 'animate-in duration-500 zoom-in-95 fade-in-0',
        drag.isDragging && 'opacity-40',
        drag.isOver && 'scale-[1.03] border-primary shadow-lg ring-2 ring-primary/60',
        drag.isBlocked && 'border-destructive/60 ring-2 ring-destructive/40',
      )}
    >
      <span className={cn('absolute inset-x-0 top-0 h-1', tone.solid)} aria-hidden />
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full flex-col items-center gap-2 px-4 pt-5 pb-3 text-center outline-none focus-visible:bg-muted/60"
      >
        <PreviewableEmployeeAvatar
          name={person.fullName}
          src={person.avatarUrl}
          className="size-12"
          employee={person}
          designation={person.designation}
        />
        <span className="w-full min-w-0">
          <span className="block truncate text-sm font-semibold">{person.fullName}</span>
          <span className="block truncate text-xs text-muted-foreground">{person.designation}</span>
        </span>
        <span className={cn('rounded-md px-2 py-0.5 text-[11px] font-medium', tone.soft)}>
          {person.departmentName}
        </span>
      </button>
      {drag.isOver ? (
        <p className="flex items-center justify-center gap-1.5 border-t bg-primary/10 py-1.5 text-xs font-medium text-primary">
          <CornerDownRight className="size-3.5" aria-hidden />
          Drop to report here
        </p>
      ) : (
        children.length > 0 && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="flex w-full items-center justify-center gap-1.5 border-t bg-muted/40 py-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted"
          >
            <Users className="size-3.5" aria-hidden />
            {children.length} direct · {teamSize} total
            <ChevronDown
              className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
              aria-hidden
            />
          </button>
        )
      )}
    </div>
  );
}

import { useState } from 'react';

import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import type { ID } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import { ORG_TEAM_PREVIEW } from '../constants/organization.constants';
import { useOrgDrag } from '../hooks/useOrgDrag';
import type { OrgPerson } from '../types/organization.types';
import { orgNodeId } from '../utils/orgTree';

interface TeamMemberProps {
  person: OrgPerson;
  highlighted: boolean;
  onSelect: (person: OrgPerson) => void;
}

function TeamMember({ person, highlighted, onSelect }: TeamMemberProps) {
  const drag = useOrgDrag(person.id, person.id);
  const landed = drag.landedId === person.id;

  return (
    <li id={orgNodeId(person.id)} {...drag.handlers} className="cursor-grab active:cursor-grabbing">
      <button
        type="button"
        onClick={() => onSelect(person)}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:bg-muted',
          (highlighted || landed) && 'bg-primary/10 ring-1 ring-primary',
          landed && 'animate-in duration-500 fade-in-0 slide-in-from-top-1',
          drag.isDragging && 'opacity-40',
          drag.isOver && 'bg-primary/10 ring-2 ring-primary',
          drag.isBlocked && 'ring-1 ring-destructive/50',
        )}
      >
        <PreviewableEmployeeAvatar
          name={person.fullName}
          src={person.avatarUrl}
          size="sm"
          employee={person}
          designation={person.designation}
        />
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium">{person.fullName}</span>
          <span className="block truncate text-[11px] text-muted-foreground">
            {drag.isOver ? 'Drop to report here' : person.designation}
          </span>
        </span>
      </button>
    </li>
  );
}

interface OrgTeamListProps {
  managerId: ID;
  people: OrgPerson[];
  highlightedId?: string;
  onSelect: (person: OrgPerson) => void;
}

/** Individual contributors under a manager, as one compact card instead of a wide row. */
export function OrgTeamList({ managerId, people, highlightedId, onSelect }: OrgTeamListProps) {
  const [showAll, setShowAll] = useState(false);
  const drag = useOrgDrag(managerId);
  const focusIndex = people.findIndex(
    (person) => person.id === highlightedId || person.id === drag.landedId,
  );
  const expanded = showAll || focusIndex >= ORG_TEAM_PREVIEW;
  const shown = expanded ? people : people.slice(0, ORG_TEAM_PREVIEW);

  return (
    <div
      {...drag.handlers}
      className={cn(
        'w-60 overflow-hidden rounded-xl border bg-card shadow-xs transition-[box-shadow,border-color]',
        drag.isOver && 'border-primary shadow-lg ring-2 ring-primary/60',
      )}
    >
      <p
        className={cn(
          'border-b px-3 py-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase',
          drag.isOver && 'bg-primary/10 text-primary',
        )}
      >
        {drag.isOver ? 'Drop to join this team' : `Team · ${people.length}`}
      </p>
      <ul className="p-1.5">
        {shown.map((person) => (
          <TeamMember
            key={person.id}
            person={person}
            highlighted={person.id === highlightedId}
            onSelect={onSelect}
          />
        ))}
      </ul>
      {people.length > ORG_TEAM_PREVIEW && (
        <button
          type="button"
          onClick={() => setShowAll(!expanded)}
          className="w-full border-t py-1.5 text-xs font-medium text-primary hover:bg-muted"
        >
          {expanded ? 'Show less' : `Show all ${people.length}`}
        </button>
      )}
    </div>
  );
}

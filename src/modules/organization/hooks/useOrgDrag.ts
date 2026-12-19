import { createContext, useContext, type DragEvent } from 'react';

import type { ID } from '@/types/common/common.types';

export interface OrgDragState {
  /** Person being dragged. */
  draggingId?: ID;
  /** Manager under the pointer while dragging. */
  overId?: ID;
  /** Person who just moved, so their card and connector stand out. */
  landedId?: ID;
  start: (personId: ID) => void;
  hover: (managerId: ID | undefined) => void;
  end: () => void;
  canDrop: (managerId: ID) => boolean;
  drop: (managerId: ID) => void;
}

export const OrgDragContext = createContext<OrgDragState | null>(null);

const MIME = 'text/plain';

/** Drag source and drop target handlers for one place in the chart. */
export function useOrgDrag(managerId: ID, personId?: ID) {
  const drag = useContext(OrgDragContext);
  const dragging = Boolean(drag?.draggingId);
  const over = dragging && drag?.overId === managerId;
  const allowed = over && Boolean(drag?.canDrop(managerId));

  const source = personId
    ? {
        draggable: true,
        onDragStart: (event: DragEvent) => {
          event.stopPropagation();
          event.dataTransfer.setData(MIME, personId);
          event.dataTransfer.effectAllowed = 'move';
          window.setTimeout(() => drag?.start(personId));
        },
        onDragEnd: () => drag?.end(),
      }
    : {};

  const target = {
    onDragOver: (event: DragEvent) => {
      if (!drag?.draggingId) return;
      event.stopPropagation();
      drag.hover(managerId);
      if (drag.canDrop(managerId)) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      } else {
        event.dataTransfer.dropEffect = 'none';
      }
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      drag?.drop(managerId);
    },
  };

  return {
    handlers: { ...source, ...target },
    isDragging: Boolean(personId) && drag?.draggingId === personId,
    isOver: allowed,
    isBlocked: over && !allowed && drag?.draggingId !== personId,
    landedId: drag?.landedId,
  };
}

import {
  Building2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  CornerDownRight,
  MapPin,
  Maximize,
  Minus,
  Network,
  Plus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';

import { TONE_STYLES, type AccentTone } from '@/components/common/tones';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/utils/cn';

export type StructureKind = 'group' | 'company' | 'location' | 'department';

export interface StructureNode {
  id: string;
  name: string;
  detail: string;
  kind: StructureKind;
  children: StructureNode[];
}

const KINDS: Record<
  StructureKind,
  { label: string; plural: string; icon: LucideIcon; tone: AccentTone }
> = {
  group: { label: 'Group', plural: 'Groups', icon: Network, tone: 'primary' },
  company: { label: 'Company', plural: 'Companies', icon: Building2, tone: 'violet' },
  location: { label: 'Location', plural: 'Locations', icon: MapPin, tone: 'info' },
  department: { label: 'Department', plural: 'Departments', icon: Users, tone: 'success' },
};

/** What each level accepts as a direct child when something is dropped on it. */
const ACCEPTS: Partial<Record<StructureKind, StructureKind>> = {
  company: 'location',
  location: 'department',
};

const ZOOM = { min: 0.5, max: 1.25, step: 0.125, initial: 1 } as const;
const DRAG = { openOnHoverMs: 700, landedMs: 2600 } as const;
const LINE = 'bg-muted-foreground/30';
const LIVE_LINE = 'bg-primary';
const MIME = 'text/plain';

function countLabel(nodes: readonly StructureNode[]) {
  const kind = KINDS[nodes[0]?.kind ?? 'department'];
  return `${nodes.length} ${(nodes.length === 1 ? kind.label : kind.plural).toLowerCase()}`;
}

function branchIds(node: StructureNode): string[] {
  if (node.children.length === 0) return [];
  return [node.id, ...node.children.flatMap(branchIds)];
}

function pathTo(node: StructureNode, id: string): string[] {
  for (const child of node.children) {
    if (child.id === id) return [node.id];
    const below = pathTo(child, id);
    if (below.length > 0) return [node.id, ...below];
  }
  return [];
}

interface Indexed {
  node: StructureNode;
  parentId?: string;
}

function indexTree(root: StructureNode): Map<string, Indexed> {
  const map = new Map<string, Indexed>();
  const visit = (node: StructureNode, parentId?: string) => {
    map.set(node.id, { node, parentId });
    for (const child of node.children) visit(child, node.id);
  };
  visit(root);
  return map;
}

interface DragState {
  draggingId?: string;
  overId?: string;
  landedId?: string;
  start: (id: string) => void;
  hover: (id: string | undefined) => void;
  end: () => void;
  canDrop: (targetId: string) => boolean;
  drop: (targetId: string) => void;
}

const DragContext = createContext<DragState | null>(null);

/** Source and target handlers for one place in the chart. */
function useStructureDrag(targetId: string, sourceId?: string) {
  const drag = useContext(DragContext);
  const over = Boolean(drag?.draggingId) && drag?.overId === targetId;
  const allowed = over && Boolean(drag?.canDrop(targetId));

  const source = sourceId
    ? {
        draggable: true,
        onDragStart: (event: DragEvent) => {
          event.stopPropagation();
          event.dataTransfer.setData(MIME, sourceId);
          event.dataTransfer.effectAllowed = 'move';
          window.setTimeout(() => drag?.start(sourceId));
        },
        onDragEnd: () => drag?.end(),
      }
    : {};

  const target = {
    onDragOver: (event: DragEvent) => {
      if (!drag?.draggingId) return;
      event.stopPropagation();
      drag.hover(targetId);
      if (drag.canDrop(targetId)) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      } else {
        event.dataTransfer.dropEffect = 'none';
      }
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      drag?.drop(targetId);
    },
  };

  return {
    handlers: { ...source, ...target },
    isDragging: Boolean(sourceId) && drag?.draggingId === sourceId,
    isOver: allowed,
    isBlocked: over && !allowed && drag?.draggingId !== sourceId,
    landed: Boolean(sourceId) && drag?.landedId === sourceId,
  };
}

const draggable = (node: StructureNode) => node.kind === 'location' || node.kind === 'department';

function NodeCard({
  node,
  open,
  highlighted,
  onToggle,
}: {
  node: StructureNode;
  open: boolean;
  highlighted: boolean;
  onToggle: () => void;
}) {
  const kind = KINDS[node.kind];
  const tone = TONE_STYLES[kind.tone];
  const Icon = kind.icon;
  const drag = useStructureDrag(node.id, draggable(node) ? node.id : undefined);
  const accepts = ACCEPTS[node.kind];

  return (
    <div
      data-structure-id={node.id}
      {...drag.handlers}
      className={cn(
        'relative w-52 overflow-hidden rounded-xl border bg-card shadow-xs transition-[box-shadow,opacity,transform] duration-200 hover:shadow-md',
        draggable(node) && 'cursor-grab active:cursor-grabbing',
        (highlighted || drag.landed) && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
        drag.landed && 'animate-in duration-500 zoom-in-95 fade-in-0',
        drag.isDragging && 'opacity-40',
        drag.isOver && 'scale-[1.03] border-primary shadow-lg ring-2 ring-primary/60',
        drag.isBlocked && 'border-destructive/60 ring-2 ring-destructive/40',
      )}
    >
      <span className={cn('absolute inset-x-0 top-0 h-1', tone.solid)} aria-hidden />
      <div className="flex flex-col items-center gap-2 px-4 pt-5 pb-3 text-center">
        <span className={cn('flex size-10 items-center justify-center rounded-lg', tone.soft)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="w-full min-w-0">
          <span className="block truncate text-sm font-semibold">{node.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{node.detail}</span>
        </span>
        <span className={cn('rounded-md px-2 py-0.5 text-[11px] font-medium', tone.soft)}>
          {kind.label}
        </span>
      </div>
      {drag.isOver && accepts ? (
        <p className="flex items-center justify-center gap-1.5 border-t bg-primary/10 py-1.5 text-xs font-medium text-primary">
          <CornerDownRight className="size-3.5" aria-hidden />
          Drop to move under {kind.label.toLowerCase()}
        </p>
      ) : (
        node.children.length > 0 && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-label={`${open ? 'Hide' : 'Show'} ${node.name} structure`}
            className="flex w-full items-center justify-center gap-1.5 border-t bg-muted/40 py-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted"
          >
            {countLabel(node.children)}
            <ChevronDown
              className={cn('size-3.5 transition-transform', open && 'rotate-180')}
              aria-hidden
            />
          </button>
        )
      )}
    </div>
  );
}

function LeafItem({ node, highlighted }: { node: StructureNode; highlighted: boolean }) {
  const kind = KINDS[node.kind];
  const Icon = kind.icon;
  const drag = useStructureDrag(node.id, draggable(node) ? node.id : undefined);
  return (
    <li
      data-structure-id={node.id}
      {...drag.handlers}
      className={cn(
        'flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors',
        draggable(node) && 'cursor-grab hover:bg-muted active:cursor-grabbing',
        (highlighted || drag.landed) && 'bg-primary/10 ring-1 ring-primary',
        drag.landed && 'animate-in duration-500 fade-in-0 slide-in-from-top-1',
        drag.isDragging && 'opacity-40',
        drag.isOver && 'bg-primary/10 ring-2 ring-primary',
        drag.isBlocked && 'ring-1 ring-destructive/50',
      )}
    >
      <span
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-md',
          TONE_STYLES[kind.tone].soft,
        )}
      >
        <Icon className="size-3.5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">{node.name}</span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {drag.isOver ? `Drop to move under ${kind.label.toLowerCase()}` : node.detail}
        </span>
      </span>
    </li>
  );
}

/** Leaf children as one compact card, like a team under a manager. Dropping on it joins the parent. */
function LeafList({
  parentId,
  nodes,
  highlightedId,
}: {
  parentId: string;
  nodes: StructureNode[];
  highlightedId?: string;
}) {
  const drag = useStructureDrag(parentId);
  const kind = KINDS[nodes[0]?.kind ?? 'department'];
  return (
    <div
      {...drag.handlers}
      className={cn(
        'w-56 overflow-hidden rounded-xl border bg-card shadow-xs transition-[box-shadow,border-color]',
        drag.isOver && 'border-primary shadow-lg ring-2 ring-primary/60',
      )}
    >
      <p
        className={cn(
          'border-b px-3 py-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase',
          drag.isOver && 'bg-primary/10 text-primary',
        )}
      >
        {drag.isOver ? 'Drop to add here' : `${kind.plural} · ${nodes.length}`}
      </p>
      <ul className="p-1.5">
        {nodes.map((node) => (
          <LeafItem key={node.id} node={node} highlighted={node.id === highlightedId} />
        ))}
      </ul>
    </div>
  );
}

/** Dashed connector and a placeholder under the card something is being dropped on. */
function DropPreview({ node }: { node: StructureNode }) {
  const kind = KINDS[node.kind];
  const Icon = kind.icon;
  return (
    <div
      className="pointer-events-none absolute top-full left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
      aria-hidden
    >
      <span className="h-6 border-l-2 border-dashed border-primary" />
      <div className="flex w-48 items-center gap-2 rounded-lg border-2 border-dashed border-primary bg-card/95 px-2.5 py-2 shadow-lg">
        <span
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-md',
            TONE_STYLES[kind.tone].soft,
          )}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium">{node.name}</span>
          <span className="block truncate text-[11px] text-primary">Will move here</span>
        </span>
      </div>
    </div>
  );
}

function Branch({
  node,
  expanded,
  highlightedId,
  dragging,
  onToggle,
}: {
  node: StructureNode;
  expanded: ReadonlySet<string>;
  highlightedId?: string;
  dragging?: StructureNode;
  onToggle: (id: string) => void;
}) {
  const drag = useContext(DragContext);
  const open = expanded.has(node.id) && node.children.length > 0;
  const leavesOnly = node.children.every((child) => child.children.length === 0);
  const dropping = Boolean(dragging) && drag?.overId === node.id && drag.canDrop(node.id);
  const liveStem = dropping || node.children.some((child) => child.id === drag?.landedId);

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <NodeCard
          node={node}
          open={open}
          highlighted={node.id === highlightedId}
          onToggle={() => onToggle(node.id)}
        />
        {dropping && !open && dragging && <DropPreview node={dragging} />}
      </div>
      {open && (
        <>
          <span
            className={cn(
              'h-6 transition-colors',
              liveStem ? cn('w-0.5', LIVE_LINE) : cn('w-px', LINE),
            )}
            aria-hidden
          />
          {leavesOnly ? (
            <LeafList parentId={node.id} nodes={node.children} highlightedId={highlightedId} />
          ) : (
            <div className="flex">
              {node.children.map((child, index) => {
                const landed = child.id === drag?.landedId;
                return (
                  <div key={child.id} className="relative flex flex-col items-center px-3 pt-6">
                    <span
                      className={cn(
                        'absolute top-0 h-px',
                        LINE,
                        index === 0 ? 'left-1/2' : 'left-0',
                        index === node.children.length - 1 ? 'right-1/2' : 'right-0',
                      )}
                      aria-hidden
                    />
                    <span
                      className={cn(
                        'absolute top-0 left-1/2 h-6 transition-colors',
                        landed ? cn('w-0.5 -translate-x-1/2', LIVE_LINE) : cn('w-px', LINE),
                      )}
                      aria-hidden
                    />
                    <Branch
                      node={child}
                      expanded={expanded}
                      highlightedId={highlightedId}
                      dragging={dragging}
                      onToggle={onToggle}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Group → company → location → department, drawn like the HR org chart. */
export function StructureChart({
  root,
  highlightedId,
  title = 'Structure',
  description,
  onMove,
}: {
  root: StructureNode;
  highlightedId?: string;
  title?: string;
  description?: string;
  /** Moves a location to another company or a department to another location. Returns the new id, or nothing when refused. */
  onMove?: (node: StructureNode, target: StructureNode) => string | undefined;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([root.id]));
  const [zoom, setZoom] = useState<number>(ZOOM.initial);
  const [shownHighlight, setShownHighlight] = useState(highlightedId);
  const [draggingId, setDraggingId] = useState<string>();
  const [overId, setOverId] = useState<string>();
  const [landedId, setLandedId] = useState<string>();
  const index = useMemo(() => indexTree(root), [root]);

  if (highlightedId !== shownHighlight) {
    setShownHighlight(highlightedId);
    if (highlightedId) {
      setExpanded((current) => new Set([...current, ...pathTo(root, highlightedId)]));
    }
  }

  const dragging = draggingId ? index.get(draggingId)?.node : undefined;

  const canDrop = (targetId: string) => {
    if (!onMove || !draggingId) return false;
    const source = index.get(draggingId);
    const target = index.get(targetId)?.node;
    if (!source || !target) return false;
    return ACCEPTS[target.kind] === source.node.kind && source.parentId !== target.id;
  };

  const endDrag = () => {
    setDraggingId(undefined);
    setOverId(undefined);
  };

  const dragState: DragState = {
    draggingId,
    overId,
    landedId,
    start: (id) => {
      setDraggingId(id);
      setLandedId(undefined);
    },
    hover: setOverId,
    end: endDrag,
    canDrop,
    drop: (targetId) => {
      const source = draggingId ? index.get(draggingId)?.node : undefined;
      const target = index.get(targetId)?.node;
      if (source && target && canDrop(targetId)) {
        const movedId = onMove?.(source, target);
        if (movedId) {
          setExpanded(
            (current) => new Set([...current, ...pathTo(root, target.id), target.id]),
          );
          setLandedId(movedId);
        }
      }
      endDrag();
    },
  };

  useEffect(() => {
    if (!landedId) return;
    const frame = requestAnimationFrame(() =>
      canvasRef.current
        ?.querySelector(`[data-structure-id="${CSS.escape(landedId)}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }),
    );
    const timer = window.setTimeout(() => setLandedId(undefined), DRAG.landedMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [landedId]);

  useEffect(() => {
    if (!overId || expanded.has(overId)) return;
    if ((index.get(overId)?.node.children.length ?? 0) === 0) return;
    const timer = window.setTimeout(
      () => setExpanded((current) => new Set([...current, overId])),
      DRAG.openOnHoverMs,
    );
    return () => window.clearTimeout(timer);
  }, [overId, expanded, index]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
  }, [zoom]);

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const changeZoom = (delta: number) =>
    setZoom((current) => Math.min(ZOOM.max, Math.max(ZOOM.min, current + delta)));

  return (
    <Card className="gap-0 overflow-hidden py-0 sm:py-0">
      <div className="flex flex-col gap-3 border-b p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(new Set(branchIds(root)))}
          >
            <ChevronsUpDown aria-hidden />
            Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={() => setExpanded(new Set([root.id]))}>
            <ChevronsDownUp aria-hidden />
            Collapse
          </Button>
          <div className="flex items-center rounded-lg border">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => changeZoom(-ZOOM.step)}
              disabled={zoom <= ZOOM.min}
              aria-label="Zoom out"
            >
              <Minus aria-hidden />
            </Button>
            <span className="w-12 text-center text-xs font-medium tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => changeZoom(ZOOM.step)}
              disabled={zoom >= ZOOM.max}
              aria-label="Zoom in"
            >
              <Plus aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setZoom(ZOOM.initial)}
              aria-label="Reset zoom"
            >
              <Maximize aria-hidden />
            </Button>
          </div>
        </div>
      </div>
      <DragContext.Provider value={dragState}>
        <div className="relative">
          {dragging && (
            <p
              className="pointer-events-none absolute top-3 left-1/2 z-30 w-max max-w-[90%] -translate-x-1/2 rounded-full border bg-card px-3 py-1 text-xs font-medium shadow-sm"
              role="status"
            >
              Drop {dragging.name} on a {dragging.kind === 'location' ? 'company' : 'location'} to
              move it
            </p>
          )}
          <div
            ref={canvasRef}
            onDragOver={() => draggingId && setOverId(undefined)}
            className="h-[min(560px,calc(100dvh-14rem))] min-h-80 overflow-auto bg-muted/30 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:18px_18px]"
            aria-label={`${title} chart`}
          >
            <div
              className="flex w-max min-w-full justify-center p-8 pb-24 select-none"
              style={{ zoom }}
            >
              <Branch
                node={root}
                expanded={expanded}
                highlightedId={highlightedId}
                dragging={dragging}
                onToggle={toggle}
              />
            </div>
          </div>
        </div>
      </DragContext.Provider>
    </Card>
  );
}

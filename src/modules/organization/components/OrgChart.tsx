import { ChevronsDownUp, ChevronsUpDown, Maximize, Minus, Plus } from 'lucide-react';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { ID, Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import { notify } from '@/services/notification/toast.service';

import { ORG_DRAG, ORG_ZOOM } from '../constants/organization.constants';
import { OrgDragContext, type OrgDragState } from '../hooks/useOrgDrag';
import type { OrgPerson } from '../types/organization.types';
import {
  buildOrgTree,
  canMoveUnder,
  managerIds,
  managersOf,
  orgNodeId,
  type OrgTreeNode,
} from '../utils/orgTree';
import { OrgNodeCard } from './OrgNodeCard';
import { OrgTeamList } from './OrgTeamList';

interface BranchProps {
  node: OrgTreeNode;
  expanded: ReadonlySet<string>;
  highlightedId?: string;
  draggingPerson?: OrgPerson;
  onToggle: (id: string) => void;
  onSelect: (person: OrgPerson) => void;
}

const LINE = 'bg-muted-foreground/30';
const LIVE_LINE = 'bg-primary';

/** Dashed connector and a placeholder card under the manager a person is being dropped on. */
function DropPreview({ person }: { person: OrgPerson }) {
  return (
    <div
      className="pointer-events-none absolute top-full left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
      aria-hidden
    >
      <span className="h-6 border-l-2 border-dashed border-primary" />
      <div className="flex w-52 items-center gap-2 rounded-lg border-2 border-dashed border-primary bg-card/95 px-2.5 py-2 shadow-lg">
        <PreviewableEmployeeAvatar
          name={person.fullName}
          src={person.avatarUrl}
          size="sm"
          employee={person}
          designation={person.designation}
        />
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium">{person.fullName}</span>
          <span className="block truncate text-[11px] text-primary">Will report here</span>
        </span>
      </div>
    </div>
  );
}

function OrgBranch({
  node,
  expanded,
  highlightedId,
  draggingPerson,
  onToggle,
  onSelect,
}: BranchProps) {
  const drag = useContext(OrgDragContext);
  const reports = node.children ?? [];
  const open = expanded.has(node.person.id) && reports.length > 0;
  const onlyIndividuals = reports.every((child) => (child.children ?? []).length === 0);
  const dropping = Boolean(draggingPerson) && drag?.overId === node.person.id && drag.canDrop(node.person.id);
  const liveStem =
    dropping || reports.some((child) => child.person.id === drag?.landedId);

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <OrgNodeCard
          node={node}
          expanded={open}
          highlighted={node.person.id === highlightedId}
          onToggle={() => onToggle(node.person.id)}
          onSelect={() => onSelect(node.person)}
        />
        {dropping && !open && draggingPerson && <DropPreview person={draggingPerson} />}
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
          {onlyIndividuals ? (
            <OrgTeamList
              managerId={node.person.id}
              people={reports.map((child) => child.person)}
              highlightedId={highlightedId}
              onSelect={onSelect}
            />
          ) : (
            <div className="flex">
              {reports.map((child, index) => {
                const landed = child.person.id === drag?.landedId;
                return (
                  <div
                    key={child.person.id}
                    className="relative flex flex-col items-center px-3 pt-6"
                  >
                    <span
                      className={cn(
                        'absolute top-0 h-px',
                        LINE,
                        index === 0 ? 'left-1/2' : 'left-0',
                        index === reports.length - 1 ? 'right-1/2' : 'right-0',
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
                    <OrgBranch
                      node={child}
                      expanded={expanded}
                      highlightedId={highlightedId}
                      draggingPerson={draggingPerson}
                      onToggle={onToggle}
                      onSelect={onSelect}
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

interface OrgChartProps {
  people: OrgPerson[];
  onSelect: (person: OrgPerson) => void;
}

/** Zoomable, searchable reporting tree; opens on the leadership row, centred on the top. */
export function OrgChart({ people, onSelect }: OrgChartProps) {
  const roster = people ?? [];
  const [moves, setMoves] = useState<Record<string, string>>({});
  const [source, setSource] = useState(roster);
  if (roster !== source) {
    setSource(roster);
    setMoves({});
  }
  const placed = useMemo(
    () =>
      roster.map((person) => {
        const managerId = moves[person.id];
        return managerId ? { ...person, managerId } : person;
      }),
    [roster, moves],
  );
  const tree = useMemo(() => buildOrgTree(placed), [placed]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(tree ? [tree.person.id] : []),
  );
  const [zoom, setZoom] = useState<number>(ORG_ZOOM.initial);
  const [departmentId, setDepartmentId] = useState<string>();
  const [search, setSearch] = useState('');
  const [draggingId, setDraggingId] = useState<ID>();
  const [overId, setOverId] = useState<ID>();
  const [landedId, setLandedId] = useState<ID>();

  const departments: Option[] = useMemo(() => {
    const byId = new Map(placed.map((person) => [person.departmentId, person.departmentName]));
    return [...byId].map(([value, label]) => ({ value, label }));
  }, [placed]);

  const needle = search.trim().toLowerCase();
  const match = needle
    ? placed.find((person) => person.fullName.toLowerCase().includes(needle))
    : undefined;

  const root = useMemo(() => {
    if (!tree || !departmentId) return tree;
    return tree.children.find((child) => child.person.departmentId === departmentId) ?? tree;
  }, [tree, departmentId]);

  const visibleExpanded = useMemo(
    () => (match ? new Set([...expanded, ...managersOf(placed, match.id)]) : expanded),
    [expanded, match, placed],
  );

  const draggingPerson = draggingId ? placed.find((item) => item.id === draggingId) : undefined;

  const canDrop = (managerId: ID) =>
    Boolean(draggingPerson) &&
    draggingPerson?.managerId !== managerId &&
    canMoveUnder(placed, draggingId ?? '', managerId);

  const moveUnder = (personId: ID, managerId: ID) => {
    const person = placed.find((item) => item.id === personId);
    const manager = placed.find((item) => item.id === managerId);
    if (!person || !manager || person.managerId === managerId) return;
    if (!canMoveUnder(placed, personId, managerId)) {
      notify.warning(
        `${person.fullName} cannot report to ${manager.fullName}`,
        'A person cannot move under themselves or anyone in their own team.',
      );
      return;
    }
    setMoves((current) => ({ ...current, [personId]: managerId }));
    setExpanded(new Set([...visibleExpanded, ...managersOf(placed, managerId), managerId]));
    setLandedId(personId);
    notify.info(
      `${person.fullName} now reports to ${manager.fullName}`,
      'Kept for this session. Saving the reporting line needs an organization update.',
    );
  };

  const endDrag = () => {
    setDraggingId(undefined);
    setOverId(undefined);
  };

  const dragState: OrgDragState = {
    draggingId,
    overId,
    landedId,
    start: (personId) => {
      setDraggingId(personId);
      setLandedId(undefined);
    },
    hover: setOverId,
    end: endDrag,
    canDrop,
    drop: (managerId) => {
      if (draggingId && draggingId !== managerId) moveUnder(draggingId, managerId);
      endDrag();
    },
  };

  useEffect(() => {
    if (!match) return;
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(orgNodeId(match.id))
        ?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [match]);

  useEffect(() => {
    if (!landedId) return;
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(orgNodeId(landedId))
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }),
    );
    const timer = window.setTimeout(() => setLandedId(undefined), ORG_DRAG.landedMs);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [landedId]);

  useEffect(() => {
    if (!overId || visibleExpanded.has(overId)) return;
    if (!placed.some((person) => person.managerId === overId)) return;
    const timer = window.setTimeout(
      () => setExpanded((current) => new Set([...current, overId])),
      ORG_DRAG.openOnHoverMs,
    );
    return () => window.clearTimeout(timer);
  }, [overId, visibleExpanded, placed]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
  }, [root, zoom]);

  if (!tree || !root) return null;

  const toggle = (id: string) =>
    setExpanded(() => {
      const next = new Set(visibleExpanded);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const changeZoom = (delta: number) =>
    setZoom((current) => Math.min(ORG_ZOOM.max, Math.max(ORG_ZOOM.min, current + delta)));

  return (
    <Card className="gap-0 overflow-hidden py-0 sm:py-0">
      <div className="flex flex-col gap-3 border-b p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput onSearch={setSearch} placeholder="Find a person" />
          <FilterSelect
            label="Departments"
            value={departmentId}
            options={departments}
            onChange={setDepartmentId}
          />
          {needle && (
            <p className="text-xs text-muted-foreground" role="status">
              {match ? `Showing ${match.fullName}` : 'No one matches'}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(new Set(managerIds(tree)))}
          >
            <ChevronsUpDown aria-hidden />
            Expand all
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpanded(new Set([tree.person.id]))}
          >
            <ChevronsDownUp aria-hidden />
            Collapse
          </Button>
          <div className="flex items-center rounded-lg border">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => changeZoom(-ORG_ZOOM.step)}
              disabled={zoom <= ORG_ZOOM.min}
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
              onClick={() => changeZoom(ORG_ZOOM.step)}
              disabled={zoom >= ORG_ZOOM.max}
              aria-label="Zoom in"
            >
              <Plus aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setZoom(ORG_ZOOM.initial)}
              aria-label="Reset zoom"
            >
              <Maximize aria-hidden />
            </Button>
          </div>
        </div>
      </div>
      <OrgDragContext.Provider value={dragState}>
        <div className="relative">
          {draggingPerson && (
            <p
              className="pointer-events-none absolute top-3 left-1/2 z-30 w-max max-w-[90%] -translate-x-1/2 rounded-full border bg-card px-3 py-1 text-xs font-medium shadow-sm"
              role="status"
            >
              Drop {draggingPerson.fullName} on a manager or a team to change who they report to
            </p>
          )}
          <div
            ref={canvasRef}
            onDragOver={() => draggingId && setOverId(undefined)}
            className="h-[min(640px,calc(100dvh-14rem))] min-h-96 overflow-auto bg-muted/30 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:18px_18px]"
            aria-label="Organisation chart"
          >
            <div
              className="flex w-max min-w-full justify-center p-8 pb-24 select-none"
              style={{ zoom }}
            >
              <OrgBranch
                node={root}
                expanded={visibleExpanded}
                highlightedId={match?.id}
                draggingPerson={draggingPerson}
                onToggle={toggle}
                onSelect={onSelect}
              />
            </div>
          </div>
        </div>
      </OrgDragContext.Provider>
    </Card>
  );
}

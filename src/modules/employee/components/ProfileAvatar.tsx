import { UserAvatar } from '@/components/common/UserAvatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/utils/cn';

import { useEmployeePreviewOptional } from '../hooks/useEmployeePreview';
import type { Employee } from '../types/employee.types';

interface ProfileAvatarProps {
  name: string;
  src?: string;
  /** 0–100, from profileCompletionReport. */
  percent: number;
  /** Sections still empty. Empty when the profile is complete. */
  incomplete: readonly string[];
  /** Draws the ring red whatever the percentage. */
  rejected?: boolean;
  employee?: Employee;
  previewable?: boolean;
}

const HALF = 50;

function ringClass(value: number, complete: boolean, rejected: boolean) {
  if (rejected) return 'stroke-destructive';
  if (complete) return 'stroke-success';
  return value < HALF ? 'stroke-warning' : 'stroke-info';
}

const RADIUS = 20.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Profile photo with a thin ring. Details appear on hover and keyboard focus. */
export function ProfileAvatar({
  name,
  src,
  percent,
  incomplete,
  rejected = false,
  employee,
  previewable = true,
}: ProfileAvatarProps) {
  const preview = useEmployeePreviewOptional();
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const offset = CIRCUMFERENCE - (value / 100) * CIRCUMFERENCE;
  const complete = incomplete.length === 0;

  const openPreview = () => {
    if (!previewable || !preview) return;
    if (employee) preview.openPreview(employee);
    else preview.openPreview({ fullName: name, avatarUrl: src });
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          tabIndex={0}
          className="relative grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${name} profile ${value}% complete`}
          onClick={(event) => {
            event.stopPropagation();
            openPreview();
          }}
        >
          <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden>
            <circle
              cx="24"
              cy="24"
              r={RADIUS}
              className="fill-none stroke-muted"
              strokeWidth="1.5"
            />
            <circle
              cx="24"
              cy="24"
              r={RADIUS}
              className={cn('fill-none', ringClass(value, complete, rejected))}
              strokeWidth={complete ? 2 : 1.5}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
            />
          </svg>
          <UserAvatar name={name} src={src} size="sm" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={6} className="max-w-64 px-3 py-2 text-left">
        <p className="font-medium">Profile Completion: {value}%</p>
        {rejected && <p className="mt-1">Employee is inactive</p>}
        {complete ? (
          <p className="mt-1">✓ Profile is complete</p>
        ) : (
          <>
            <p className="mt-1.5 font-medium">Incomplete:</p>
            <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
              {incomplete.map((section) => (
                <li key={section}>{section}</li>
              ))}
            </ul>
          </>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

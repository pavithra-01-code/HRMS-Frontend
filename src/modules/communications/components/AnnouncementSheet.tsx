import { Pin, PinOff } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  ANNOUNCEMENT_CATEGORY_META,
  ANNOUNCEMENT_STATUS_META,
} from '../constants/communications.constants';
import type { Announcement } from '../types/communications.types';
import { readRate } from '../utils/communicationStats';

interface AnnouncementSheetProps {
  announcement: Announcement | null;
  onOpenChange: (open: boolean) => void;
  onTogglePin: (announcement: Announcement) => void;
}

export function AnnouncementSheet({
  announcement,
  onOpenChange,
  onTogglePin,
}: AnnouncementSheetProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.COMMUNICATIONS.MANAGE_ANNOUNCEMENTS);
  const category = announcement ? ANNOUNCEMENT_CATEGORY_META[announcement.category] : null;

  return (
    <SideSheet
      open={announcement !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={announcement?.title}
      header={
        announcement &&
        category && (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge tone={category.tone} label={category.label} dot={false} />
            <StatusBadge
              tone={ANNOUNCEMENT_STATUS_META[announcement.status].tone}
              label={ANNOUNCEMENT_STATUS_META[announcement.status].label}
            />
            {announcement.pinned && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                <Pin className="size-3.5" aria-hidden />
                Pinned
              </span>
            )}
          </div>
        )
      }
      footer={
        announcement &&
        canManage && (
          <Button variant="outline" onClick={() => onTogglePin(announcement)}>
            {announcement.pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
            {announcement.pinned ? 'Unpin' : 'Pin to top'}
          </Button>
        )
      }
    >
      {announcement && category && (
        <>
          {announcement.status === 'PUBLISHED' && (
            <div className="rounded-xl border p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-medium">Read rate</p>
                <p className="text-2xl font-semibold tabular-nums">{readRate(announcement)}%</p>
              </div>
              <ProgressBar
                className="mt-2"
                value={readRate(announcement)}
                label={`${announcement.title} read rate`}
                barClassName={TONE_STYLES[category.tone].solid}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {format.number(announcement.readCount)} of{' '}
                {format.number(announcement.audienceSize)} people opened it
              </p>
            </div>
          )}

          <SheetSection title="Message">
            <p className="text-[13px] leading-relaxed whitespace-pre-line text-muted-foreground">
              {announcement.body}
            </p>
          </SheetSection>

          <DetailList
            items={[
              {
                label: announcement.status === 'SCHEDULED' ? 'Goes out' : 'Published',
                value: format.dateTime(announcement.publishAt),
              },
              {
                label: 'Audience',
                value: `${announcement.audience} · ${format.number(announcement.audienceSize)} people`,
              },
              {
                label: 'Author',
                value: (
                  <span className="flex min-w-0 items-center gap-2">
                    <UserAvatar
                      name={announcement.author}
                      src={announcement.authorAvatarUrl}
                      size="sm"
                    />
                    <span className="truncate">{announcement.author}</span>
                  </span>
                ),
              },
            ]}
          />
        </>
      )}
    </SideSheet>
  );
}

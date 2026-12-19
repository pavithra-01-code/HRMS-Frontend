import type { ReactNode } from 'react';

import { DetailList, type DetailItem } from '@/components/common/DetailList';
import { SideSheet } from '@/components/common/SideSheet';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { PersonAvatar } from '@/roles/common/PersonAvatar';

export function PersonDetailSheet({
  open,
  onOpenChange,
  name,
  subtitle,
  status,
  items,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name?: string;
  subtitle?: string;
  status?: { label: string; tone: StatusTone };
  items: DetailItem[];
  footer?: ReactNode;
}) {
  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      title={name}
      description={subtitle}
      header={
        name && (
          <div className="flex items-center gap-3">
            <PersonAvatar name={name} size="md" />
            {status && <StatusBadge label={status.label} tone={status.tone} />}
          </div>
        )
      }
      footer={footer}
    >
      <DetailList items={items} />
    </SideSheet>
  );
}

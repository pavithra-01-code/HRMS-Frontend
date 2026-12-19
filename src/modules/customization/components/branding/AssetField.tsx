import { ImageUp } from 'lucide-react';
import { useState } from 'react';

import { FormField } from '@/components/forms/FormField';
import { cn } from '@/utils/cn';
import { formatFileSize } from '@/utils/format/formatFileSize';

import {
  BRAND_ASSET_META,
  BRANDING_LIMITS,
  type BrandAssetSlot,
} from '../../constants/branding.constants';
import type { BrandAsset } from '../../types/branding.types';

const isBrandAsset = (value: unknown): value is BrandAsset =>
  typeof value === 'object' && value !== null && 'url' in value && typeof value.url === 'string';

/** Why a picked file cannot be used, or null when it can. */
function rejection(file: File): string | null {
  if (!file.type.startsWith('image/')) return `${file.name} is not an image`;
  if (file.size > BRANDING_LIMITS.assetMaxBytes) {
    return `${file.name} is larger than ${formatFileSize(BRANDING_LIMITS.assetMaxBytes)}`;
  }
  return null;
}

/**
 * Picks an image and previews it through an object URL. Nothing is uploaded here: the URL and
 * file name travel with the published settings.
 */
export function AssetField({ slot, disabled }: { slot: BrandAssetSlot; disabled?: boolean }) {
  const meta = BRAND_ASSET_META[slot];
  const [rejected, setRejected] = useState<string | null>(null);
  const square = slot !== 'logoLight';

  return (
    <FormField
      name={slot}
      label={meta.label}
      description={meta.hint}
      disabled={disabled}
      className="min-w-0 content-start"
    >
      {(field, a11y) => {
        const asset = isBrandAsset(field.value) ? field.value : null;
        return (
          <div className="grid min-w-0 gap-2">
            <div
              className={cn(
                'flex h-24 items-center justify-center rounded-lg border bg-[repeating-conic-gradient(var(--muted)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] p-3',
                (rejected || a11y['aria-invalid']) && 'border-destructive',
              )}
            >
              {asset ? (
                <img
                  src={asset.url}
                  alt={`${meta.label} preview`}
                  className={cn('max-h-full object-contain', square ? 'size-14' : 'max-w-full')}
                />
              ) : (
                <ImageUp className="size-6 text-muted-foreground" aria-hidden />
              )}
            </div>
            <div className="flex min-w-0 items-center justify-between gap-2">
              <p className="truncate text-xs text-muted-foreground" title={asset?.fileName}>
                {asset?.fileName ?? 'Current image'}
              </p>
              <label
                htmlFor={a11y.id}
                className={cn(
                  'shrink-0 cursor-pointer text-xs font-semibold text-primary hover:underline',
                  field.disabled && 'pointer-events-none opacity-50',
                )}
              >
                Replace
              </label>
            </div>
            <input
              {...a11y}
              ref={field.ref}
              type="file"
              className="sr-only"
              accept={meta.accept}
              disabled={field.disabled}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                const reason = rejection(file);
                setRejected(reason);
                if (!reason) {
                  field.onChange({
                    url: URL.createObjectURL(file),
                    fileName: file.name,
                  } satisfies BrandAsset);
                }
              }}
            />
            {rejected && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {rejected}
              </p>
            )}
          </div>
        );
      }}
    </FormField>
  );
}

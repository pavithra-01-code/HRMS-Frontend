import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  variant?: 'full' | 'mark';
  className?: string;
}

export function BrandLogo({ variant = 'full', className }: BrandLogoProps) {
  const { branding } = useClientConfig();
  const src =
    variant === 'mark' ? (branding.logo.mark ?? branding.logo.light) : branding.logo.light;

  return (
    <img
      src={src}
      alt={branding.productName}
      className={cn(variant === 'mark' ? 'size-8' : 'h-8 w-auto', className)}
    />
  );
}

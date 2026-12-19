import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { isRealPhotoUrl } from '@/roles/common/photoFor';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format/formatName';

interface UserAvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = { sm: 'size-7 text-xs', md: 'size-9 text-sm', lg: 'size-14 text-lg' } as const;

export function UserAvatar({ name, src, size = 'md', className }: UserAvatarProps) {
  const photo = isRealPhotoUrl(src) ? src : undefined;
  return (
    <Avatar className={cn(SIZE_CLASSES[size], className)}>
      {photo && <AvatarImage src={photo} alt={name} />}
      <AvatarFallback className="bg-primary/10 font-medium text-primary">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

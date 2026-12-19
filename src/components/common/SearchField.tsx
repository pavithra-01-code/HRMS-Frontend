import { Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';
import { fitTextWidth } from '@/utils/format/fitTextWidth';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

/** Controlled search box with the same fill, icon and height as the directory search. */
export function SearchField({
  value,
  onChange,
  placeholder = 'Search…',
  label,
  className,
}: SearchFieldProps) {
  return (
    <div
      className={cn('relative w-full text-base sm:max-w-xs md:text-sm', className)}
      style={{ minWidth: fitTextWidth([placeholder], '5rem') }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="border-transparent bg-muted/70 pr-8 pl-8 shadow-none [&::-ms-clear]:hidden [&::-webkit-search-cancel-button]:hidden dark:bg-muted/70"
      />
      {value && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <X />
        </Button>
      )}
    </div>
  );
}

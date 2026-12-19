import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { APP_CONFIG } from '@/config/app.config';
import { useDebounce } from '@/hooks/common/useDebounce';
import { cn } from '@/utils/cn';
import { fitTextWidth } from '@/utils/format/fitTextWidth';

interface SearchInputProps {
  /** Initial value. To reset from outside, change the component's `key`. */
  defaultValue?: string;
  /** Called with the debounced value whenever it changes. */
  onSearch: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  className?: string;
  inputClassName?: string;
}

export function SearchInput({
  defaultValue = '',
  onSearch,
  placeholder = 'Search…',
  debounceMs = APP_CONFIG.search.debounceMs,
  className,
  inputClassName,
}: SearchInputProps) {
  const [draft, setDraft] = useState(defaultValue);
  const debounced = useDebounce(draft, debounceMs);
  const lastEmitted = useRef(defaultValue);
  const onSearchRef = useRef(onSearch);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    if (debounced === lastEmitted.current) return;
    lastEmitted.current = debounced;
    onSearchRef.current(debounced);
  }, [debounced]);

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
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(
          'border-transparent bg-muted/70 pr-8 pl-8 shadow-none [&::-ms-clear]:hidden [&::-webkit-search-cancel-button]:hidden dark:bg-muted/70',
          inputClassName,
        )}
      />
      {draft && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => setDraft('')}
        >
          <X />
        </Button>
      )}
    </div>
  );
}

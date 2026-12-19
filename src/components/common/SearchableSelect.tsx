import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type SearchableOption = { id: string; name: string };

export function SearchableSelect({
  value,
  options,
  placeholder = "All",
  disabled,
  ariaLabel,
  onChange
}: {
  value: string;
  options: SearchableOption[];
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  
  const selected = options.find((item) => 
    item.id.localeCompare(value, undefined, { sensitivity: "accent" }) === 0
  );
  const needle = query.trim().toLowerCase();
  const matches = options.filter((item) => 
    !needle || item.name.toLowerCase().includes(needle)
  );

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  function choose(id: string) {
    onChange(id);
    setQuery("");
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (matches.length ? (index + 1) % matches.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (matches.length ? (index - 1 + matches.length) % matches.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = matches[activeIndex];
      if (item) choose(item.id);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={`aetram-ss aetram-ss--single aetram-ss--sm${open ? " is-open" : ""}${disabled ? " is-disabled" : ""}`}>
      <div
        className="aetram-ss__control"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        onMouseDown={(event) => {
          if (disabled) return;
          if (event.target === inputRef.current) return;
          setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <div className="aetram-ss__chips">
          {selected ? (
            <span className="aetram-ss__value">{selected.name}</span>
          ) : (
            <span className="aetram-ss__placeholder">{placeholder}</span>
          )}
        </div>
        <input
          ref={inputRef}
          className="aetram-ss__input"
          type="text"
          autoComplete="off"
          aria-autocomplete="list"
          aria-label={ariaLabel ?? placeholder}
          placeholder=""
          disabled={disabled}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (!disabled) setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      {open ? (
        <div className="aetram-ss__menu" id={listId} role="listbox">
          {matches.length ? (
            matches.map((item, index) => (
              <button
                key={item.id || `opt-${item.name}`}
                type="button"
                role="option"
                aria-selected={item.id === value}
                className={`aetram-ss__option${index === activeIndex || item.id === value ? " is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item.id)}
              >
                {item.name}
              </button>
            ))
          ) : (
            <div className="aetram-ss__empty">No matching options</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

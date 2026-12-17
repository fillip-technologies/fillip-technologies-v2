"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Building2 } from "lucide-react";
import { controlClass } from "./formFields";

type CollegeOption = { id: string; name: string; city: string | null; state: string | null };

type Props = {
  /** DOM id of the input (the registration form focuses `intern-college` on error). */
  id: string;
  /** Text in the box. Sent as the custom college name when `collegeId` is empty. */
  value: string;
  /** Id of the chosen listed college, or "" for a typed / custom entry. */
  collegeId: string;
  onChange: (next: { value: string; collegeId: string }) => void;
  invalid?: boolean;
  describedBy?: string;
};

/**
 * College picker: searches our colleges as you type and lets the student pick
 * one, or keep what they typed as a custom entry. If the search fails it
 * degrades to a plain text field, so a student is never blocked.
 */
export default function CollegeCombobox({ id, value, collegeId, onChange, invalid, describedBy }: Props) {
  const listId = useId();
  const [results, setResults] = useState<{ q: string; options: CollegeOption[] }>({ q: "", options: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);

  const text = value.trim();
  const searching = open && text.length >= 2 && !collegeId;
  // Results belong to the query they were fetched for; anything else is stale.
  const options = searching && results.q === text ? results.options : [];
  const loading = searching && results.q !== text;
  const hasExact = options.some((o) => o.name.toLowerCase() === text.toLowerCase());
  // Offer the custom entry when something is typed and it isn't an exact listed match.
  const showCustom = text.length >= 2 && !hasExact && !collegeId;
  const total = options.length + (showCustom ? 1 : 0);

  // Debounced search; the cleanup cancels superseded requests.
  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/colleges?q=${encodeURIComponent(text)}`, { signal: controller.signal });
        const data = (await res.json()) as { colleges?: CollegeOption[] };
        setResults({ q: text, options: res.ok ? (data.colleges ?? []) : [] });
      } catch (err) {
        // Aborted = superseded by a newer query; any other failure just means no suggestions.
        if ((err as Error).name !== "AbortError") setResults({ q: text, options: [] });
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [text, searching]);

  // Close when focus/click moves outside the widget.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const pick = (option: CollegeOption) => {
    onChange({ value: option.name, collegeId: option.id });
    setOpen(false);
    setActive(-1);
  };

  const chooseCustom = () => {
    onChange({ value: text, collegeId: "" });
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!total) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % total);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? total - 1 : a - 1));
    } else if (e.key === "Enter" && open && active >= 0) {
      e.preventDefault(); // don't submit the form while choosing
      if (active < options.length) pick(options[active]);
      else chooseCustom();
    }
  };

  const panelVisible = open && text.length >= 2 && !collegeId && (total > 0 || loading);

  return (
    <div ref={wrapRef} className="relative">
      <Building2
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-6 size-[18px] -translate-y-1/2 text-slate-400"
      />
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={panelVisible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          // Typing after choosing a listed college clears the selection.
          onChange({ value: e.target.value, collegeId: "" });
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Start typing your college or university name"
        className={controlClass(!!invalid, true)}
      />

      {panelVisible ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
        >
          {options.map((o, i) => (
            <li
              key={o.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={active === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(o)}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-4 py-2.5 text-sm ${active === i ? "bg-primary/[0.07]" : ""}`}
            >
              <span className="font-medium text-slate-900">{o.name}</span>
              {o.city || o.state ? (
                <span className="ml-2 text-xs text-slate-500">{[o.city, o.state].filter(Boolean).join(", ")}</span>
              ) : null}
            </li>
          ))}
          {loading && !options.length ? <li className="px-4 py-2.5 text-sm text-slate-500">Searching…</li> : null}
          {showCustom ? (
            <li
              id={`${listId}-${options.length}`}
              role="option"
              aria-selected={active === options.length}
              onMouseDown={(e) => e.preventDefault()}
              onClick={chooseCustom}
              onMouseEnter={() => setActive(options.length)}
              className={`cursor-pointer border-t border-slate-100 px-4 py-2.5 text-sm ${
                active === options.length ? "bg-primary/[0.07]" : ""
              }`}
            >
              Use <strong className="text-primary">&ldquo;{text}&rdquo;</strong>{" "}
              <span className="text-slate-500">(my college isn&apos;t listed)</span>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

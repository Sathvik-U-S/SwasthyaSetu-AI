import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { INDIC_LANGUAGES } from '../i18n/translations';

export default function LanguageDropdown({ value, onChange, ariaLabel = 'Language Selector' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const current = INDIC_LANGUAGES.find((l) => l.code === value) || INDIC_LANGUAGES[0];

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`h-8 min-w-[78px] px-2 rounded-md border text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
          open
            ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/15 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
            : 'border-slate-200 dark:border-slate-700 hover:border-[#FF6B00] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100'
        }`}
      >
        <span className="truncate">{current.nativeLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#FF6B00]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-40 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1 z-50 space-y-0.5">
          {INDIC_LANGUAGES.map((l) => {
            const active = l.code === value;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => {
                  onChange(l.code);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-2 rounded-md text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-[#FFF7ED] dark:bg-[#FF6B00]/15 text-[#FF6B00] font-semibold'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-[#FFF7ED]/70 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{l.nativeLabel}</span>
                {active && <Check className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

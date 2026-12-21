import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { CARIBBEAN_COUNTRIES, OTHER_COUNTRIES, canonicalCountry, countryKeywords } from "@/lib/geo/countries";

type Props = { id?: string; value: string; onChange: (country: string) => void; className?: string };

/** Searchable country list with the Caribbean first. Stores the country's name. */
export function CountryPicker({ id, value, onChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const current = canonicalCountry(value);
  const item = (c: string) => (
    <CommandItem key={c} value={c} keywords={countryKeywords(c)} className="min-h-[44px] text-base" onSelect={() => { onChange(c); setOpen(false); }}>
      <span className="flex-1">{c}</span>
      {current === c && <Check className="h-4 w-4" aria-hidden="true" />}
    </CommandItem>
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" role="combobox" aria-expanded={open} aria-haspopup="listbox" className={`${className || ''} flex items-center justify-between gap-2 text-left`}>
          <span className={current ? '' : 'text-muted-foreground'}>{current || 'Choose a country'}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[240px] p-0 rounded-2xl overflow-hidden">
        <Command>
          <CommandInput placeholder="Search countries" className="text-base" />
          <CommandList className="max-h-[260px]">
            <CommandEmpty>No country matches.</CommandEmpty>
            <CommandGroup heading="Caribbean">{CARIBBEAN_COUNTRIES.map(item)}</CommandGroup>
            <CommandGroup heading="All other countries">{OTHER_COUNTRIES.map(item)}</CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

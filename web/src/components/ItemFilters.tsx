'use client';

import { useMemo } from 'react';
import Select, { type SelectOption } from '@/components/Select';
import type { ItemMeta, ItemType } from '@/types';
import { inputClass } from '@/lib/ui';

export interface Filters {
  q: string;
  type: '' | ItemType;
  category: string;
  campusZone: string;
}

export const EMPTY_FILTERS: Filters = { q: '', type: '', category: '', campusZone: '' };

const TYPE_OPTIONS: SelectOption[] = [
  { value: '', label: 'All types' },
  { value: 'LOST', label: 'Lost' },
  { value: 'FOUND', label: 'Found' },
];

interface Props {
  filters: Filters;
  meta: ItemMeta | null;
  onChange: (filters: Filters) => void;
}

export default function ItemFilters({ filters, meta, onChange }: Props) {
  const active = Boolean(filters.q || filters.type || filters.category || filters.campusZone);
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });

  const categoryOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All categories' },
      ...(meta?.categories ?? []).map((c) => ({ value: c, label: c })),
    ],
    [meta],
  );
  const zoneOptions = useMemo<SelectOption[]>(
    () => [
      { value: '', label: 'All locations' },
      ...(meta?.campusZones ?? []).map((z) => ({ value: z, label: z })),
    ],
    [meta],
  );

  return (
    <div className="space-y-2">
      <input
        type="search"
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
        placeholder="Search items, e.g. charger"
        aria-label="Search items"
        className={inputClass}
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Select
          size="compact"
          ariaLabel="Type"
          value={filters.type}
          onChange={(v) => set({ type: v as Filters['type'] })}
          options={TYPE_OPTIONS}
        />
        <Select
          size="compact"
          ariaLabel="Category"
          value={filters.category}
          onChange={(v) => set({ category: v })}
          options={categoryOptions}
        />
        <div className="col-span-2 sm:col-span-1">
          <Select
            size="compact"
            ariaLabel="Location"
            value={filters.campusZone}
            onChange={(v) => set({ campusZone: v })}
            options={zoneOptions}
          />
        </div>
      </div>
      {active && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="text-sm text-accent hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
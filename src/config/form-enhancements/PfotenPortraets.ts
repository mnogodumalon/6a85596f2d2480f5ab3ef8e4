import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'buchung',
    'hund',
    'titel',
    'versandstatus',
    'erstellungsdatum',
    'widmung',
  ],
  defaults: {
    'erstellungsdatum': { kind: 'today' },
    'versandstatus': { kind: 'lookup', key: 'in_bearbeitung', label: 'In Bearbeitung' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};

export const computedApplookupRefs: Record<string, { lookupKey: string }[]> = {};

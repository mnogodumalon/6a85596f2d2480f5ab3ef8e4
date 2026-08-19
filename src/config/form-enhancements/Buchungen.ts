import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'kunde',
    'hund',
    'platz',
    { row: ['anreisedatum', 'abreisedatum'] },
    'status',
    'preis',
    'besondere_hinweise',
    'interne_notizen',
  ],
  defaults: {
    'anreisedatum': { kind: 'today' },
    'abreisedatum': { kind: 'todayOffset', days: 3 },
    'status': { kind: 'lookup', key: 'bestaetigt', label: 'Bestätigt' },
  },
  computed: {
    '_aufenthalt_dauer_nächte': { kind: 'dateDiff', from: 'anreisedatum', to: 'abreisedatum', unit: 'days' },
  },
};

export const computedDeps: Record<string, string[]> = {};

export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};

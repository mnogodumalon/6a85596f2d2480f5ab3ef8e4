import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'interessent_vorname',
    'interessent_nachname',
    'interessent_telefon',
    'interessent_email',
    'hund_name',
    'hund_rasse',
    { row: ['wunsch_anreise', 'wunsch_abreise'] },
    'anfrage_status',
    'nachricht',
    'interne_notizen_anfrage',
  ],
  defaults: {
    'wunsch_anreise': { kind: 'today' },
    'wunsch_abreise': { kind: 'todayOffset', days: 3 },
    'anfrage_status': { kind: 'lookup', key: 'neu', label: 'Neu' },
  },
  computed: {
    '_anfrage_dauer_nächte': { kind: 'dateDiff', from: 'wunsch_anreise', to: 'wunsch_abreise', unit: 'days' },
  },
};

export const computedDeps: Record<string, string[]> = {};

export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};

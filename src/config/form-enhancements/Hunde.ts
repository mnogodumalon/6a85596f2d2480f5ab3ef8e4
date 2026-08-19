import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'name',
    'besitzer',
    'rasse',
    'geschlecht',
    'geburtsdatum',
    'gewicht_kg',
    'impfstatus',
    'gesundheitshinweise',
    'futterhinweise',
  ],
  defaults: {
    'impfstatus': { kind: 'literal', value: false },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};

export const computedApplookupRefs: Record<string, { lookupKey: string }[]> = {};

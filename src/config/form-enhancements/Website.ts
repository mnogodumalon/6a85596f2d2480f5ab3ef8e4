import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'unternehmensname',
    'website_ort',
    'slogan',
    'anzahl_plaetze',
    'ueber_uns',
    'leistungen',
    'preise',
    'oeffnungszeiten',
    'website_strasse',
    'website_hausnummer',
    'website_plz',
    'website_telefon',
    'website_email',
  ],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};

export const computedApplookupRefs: Record<string, { lookupKey: string }[]> = {};

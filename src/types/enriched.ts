import type { Buchungen, Hunde, PfotenPortraets } from './app';

export type EnrichedHunde = Hunde & {
  besitzerName: string;
};

export type EnrichedBuchungen = Buchungen & {
  kundeName: string;
  hundName: string;
  platzName: string;
};

export type EnrichedPfotenPortraets = PfotenPortraets & {
  buchungName: string;
  hundName: string;
};

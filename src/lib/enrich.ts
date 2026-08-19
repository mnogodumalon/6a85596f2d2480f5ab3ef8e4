import type { EnrichedBuchungen, EnrichedHunde, EnrichedPfotenPortraets } from '@/types/enriched';
import type { Buchungen, Hunde, Kunden, PfotenPortraets, Plaetze } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface HundeMaps {
  kundenMap: Map<string, Kunden>;
}

export function enrichHunde(
  hunde: Hunde[],
  maps: HundeMaps
): EnrichedHunde[] {
  return hunde.map(r => ({
    ...r,
    besitzerName: resolveDisplay(r.fields.besitzer, maps.kundenMap, 'vorname', 'nachname'),
  }));
}

interface BuchungenMaps {
  kundenMap: Map<string, Kunden>;
  hundeMap: Map<string, Hunde>;
  plaetzeMap: Map<string, Plaetze>;
}

export function enrichBuchungen(
  buchungen: Buchungen[],
  maps: BuchungenMaps
): EnrichedBuchungen[] {
  return buchungen.map(r => ({
    ...r,
    kundeName: resolveDisplay(r.fields.kunde, maps.kundenMap, 'vorname', 'nachname'),
    hundName: resolveDisplay(r.fields.hund, maps.hundeMap, 'name'),
    platzName: resolveDisplay(r.fields.platz, maps.plaetzeMap, 'bezeichnung'),
  }));
}

interface PfotenPortraetsMaps {
  buchungenMap: Map<string, Buchungen>;
  hundeMap: Map<string, Hunde>;
}

export function enrichPfotenPortraets(
  pfotenPortraets: PfotenPortraets[],
  maps: PfotenPortraetsMaps
): EnrichedPfotenPortraets[] {
  return pfotenPortraets.map(r => ({
    ...r,
    buchungName: resolveDisplay(r.fields.buchung, maps.buchungenMap, 'besondere_hinweise'),
    hundName: resolveDisplay(r.fields.hund, maps.hundeMap, 'name'),
  }));
}

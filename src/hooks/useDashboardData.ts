import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kunden, Hunde, Plaetze, Buchungen, Buchungsanfragen, PfotenPortraets, Website } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { t } from '@/i18n';

/** Dashboard data + the OPTIMISTIC-WRITE API.
 *
 *  The per-entity setters (`set<Entity>`) are exported for exactly one job:
 *  optimistic updates on drag writes (onEventDrop / onEventResize /
 *  onCardMove). Call the setter FIRST — the bar/card lands instantly — then
 *  fire the PATCH in the background and call `fetchAll()` ONLY in the catch.
 *  Never await the PATCH before updating state (the UI freezes for the full
 *  round-trip on every drag) and never refetch after a successful write.
 *  There is no other mechanism (no `__optimistic`, no `mutate`).
 */
export function useDashboardData() {
  const [kunden, setKunden] = useState<Kunden[]>([]);
  const [hunde, setHunde] = useState<Hunde[]>([]);
  const [plaetze, setPlaetze] = useState<Plaetze[]>([]);
  const [buchungen, setBuchungen] = useState<Buchungen[]>([]);
  const [buchungsanfragen, setBuchungsanfragen] = useState<Buchungsanfragen[]>([]);
  const [pfotenPortraets, setPfotenPortraets] = useState<PfotenPortraets[]>([]);
  const [website, setWebsite] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kundenData, hundeData, plaetzeData, buchungenData, buchungsanfragenData, pfotenPortraetsData, websiteData] = await Promise.all([
        LivingAppsService.getKunden(),
        LivingAppsService.getHunde(),
        LivingAppsService.getPlaetze(),
        LivingAppsService.getBuchungen(),
        LivingAppsService.getBuchungsanfragen(),
        LivingAppsService.getPfotenPortraets(),
        LivingAppsService.getWebsite(),
      ]);
      setKunden(kundenData);
      setHunde(hundeData);
      setPlaetze(plaetzeData);
      setBuchungen(buchungenData);
      setBuchungsanfragen(buchungsanfragenData);
      setPfotenPortraets(pfotenPortraetsData);
      setWebsite(websiteData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(t('data_load_failed')));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kundenData, hundeData, plaetzeData, buchungenData, buchungsanfragenData, pfotenPortraetsData, websiteData] = await Promise.all([
          LivingAppsService.getKunden(),
          LivingAppsService.getHunde(),
          LivingAppsService.getPlaetze(),
          LivingAppsService.getBuchungen(),
          LivingAppsService.getBuchungsanfragen(),
          LivingAppsService.getPfotenPortraets(),
          LivingAppsService.getWebsite(),
        ]);
        setKunden(kundenData);
        setHunde(hundeData);
        setPlaetze(plaetzeData);
        setBuchungen(buchungenData);
        setBuchungsanfragen(buchungsanfragenData);
        setPfotenPortraets(pfotenPortraetsData);
        setWebsite(websiteData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kundenMap = useMemo(() => {
    const m = new Map<string, Kunden>();
    kunden.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kunden]);

  const hundeMap = useMemo(() => {
    const m = new Map<string, Hunde>();
    hunde.forEach(r => m.set(r.record_id, r));
    return m;
  }, [hunde]);

  const plaetzeMap = useMemo(() => {
    const m = new Map<string, Plaetze>();
    plaetze.forEach(r => m.set(r.record_id, r));
    return m;
  }, [plaetze]);

  const buchungenMap = useMemo(() => {
    const m = new Map<string, Buchungen>();
    buchungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [buchungen]);

  return { kunden, setKunden, hunde, setHunde, plaetze, setPlaetze, buchungen, setBuchungen, buchungsanfragen, setBuchungsanfragen, pfotenPortraets, setPfotenPortraets, website, setWebsite, loading, error, fetchAll, kundenMap, hundeMap, plaetzeMap, buchungenMap };
}
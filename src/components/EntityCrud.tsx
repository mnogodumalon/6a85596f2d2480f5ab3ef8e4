/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'kunden'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *   …
 *   crud.kunden.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.kunden.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.kunden.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.hunde              // memoized Enriched* arrays — reuse these,
 *                                       // never call enrich*() yourself in the page
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   kunden: vorname, nachname, telefon, email, strasse, hausnummer, plz, ort, …  ·  ← hunde (list + contextual +) · ← buchungen (list + contextual +)
 *   hunde: name, rasse, geburtsdatum, geschlecht, gewicht_kg, foto, impfstatus, gesundheitshinweise, …  ·  → kunden · ← buchungen (list + contextual +) · ← pfoten_portraets (list + contextual +)
 *   plaetze: bezeichnung, beschreibung, typ, verfuegbar  ·  ← buchungen (list + contextual +)
 *   buchungen: kunde, hund, platz, anreisedatum, abreisedatum, status, preis, besondere_hinweise, …  ·  → kunden · → hunde · → plaetze · ← pfoten_portraets (list + contextual +)
 *   buchungsanfragen: interessent_vorname, interessent_nachname, interessent_telefon, interessent_email, hund_name, hund_rasse, wunsch_anreise, wunsch_abreise, …
 *   pfoten_portraets: buchung, hund, titel, widmung, foto_1, foto_2, foto_3, foto_4, …  ·  → buchungen · → hunde
 *   website: website_ort, logo, titelbild, galerie_bild_1, galerie_bild_2, galerie_bild_3, galerie_bild_4, galerie_bild_5, …
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Kunden, Hunde, Plaetze, Buchungen, Buchungsanfragen, PfotenPortraets, Website } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichHunde, enrichBuchungen, enrichPfotenPortraets } from '@/lib/enrich';
import type { EnrichedHunde, EnrichedBuchungen, EnrichedPfotenPortraets } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { KundenDialog, type KundenDialogDefaults } from '@/components/dialogs/KundenDialog';
import { KundenDetails } from '@/components/details/KundenDetails';
import { HundeDialog, type HundeDialogDefaults } from '@/components/dialogs/HundeDialog';
import { HundeDetails } from '@/components/details/HundeDetails';
import { PlaetzeDialog, type PlaetzeDialogDefaults } from '@/components/dialogs/PlaetzeDialog';
import { PlaetzeDetails } from '@/components/details/PlaetzeDetails';
import { BuchungenDialog, type BuchungenDialogDefaults } from '@/components/dialogs/BuchungenDialog';
import { BuchungenDetails } from '@/components/details/BuchungenDetails';
import { BuchungsanfragenDialog, type BuchungsanfragenDialogDefaults } from '@/components/dialogs/BuchungsanfragenDialog';
import { BuchungsanfragenDetails } from '@/components/details/BuchungsanfragenDetails';
import { PfotenPortraetsDialog, type PfotenPortraetsDialogDefaults } from '@/components/dialogs/PfotenPortraetsDialog';
import { PfotenPortraetsDetails } from '@/components/details/PfotenPortraetsDetails';
import { WebsiteDialog, type WebsiteDialogDefaults } from '@/components/dialogs/WebsiteDialog';
import { WebsiteDetails } from '@/components/details/WebsiteDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'kunden'; record: Kunden }
  | { type: 'hunde'; record: EnrichedHunde }
  | { type: 'plaetze'; record: Plaetze }
  | { type: 'buchungen'; record: EnrichedBuchungen }
  | { type: 'buchungsanfragen'; record: Buchungsanfragen }
  | { type: 'pfoten_portraets'; record: EnrichedPfotenPortraets }
  | { type: 'website'; record: Website };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  kunden: EntityCrudApi<Kunden, KundenDialogDefaults>;
  hunde: EntityCrudApi<Hunde, HundeDialogDefaults>;
  plaetze: EntityCrudApi<Plaetze, PlaetzeDialogDefaults>;
  buchungen: EntityCrudApi<Buchungen, BuchungenDialogDefaults>;
  buchungsanfragen: EntityCrudApi<Buchungsanfragen, BuchungsanfragenDialogDefaults>;
  pfotenPortraets: EntityCrudApi<PfotenPortraets, PfotenPortraetsDialogDefaults>;
  website: EntityCrudApi<Website, WebsiteDialogDefaults>;
  /** Memoized Enriched* arrays — reuse these, never re-enrich in the page. */
  enriched: { hunde: EnrichedHunde[]; buchungen: EnrichedBuchungen[]; pfotenPortraets: EnrichedPfotenPortraets[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  const [kundenDialog, setKundenDialog] = useState<{ defaults?: KundenDialogDefaults; editing?: Kunden } | null>(null);
  const [hundeDialog, setHundeDialog] = useState<{ defaults?: HundeDialogDefaults; editing?: Hunde } | null>(null);
  const [plaetzeDialog, setPlaetzeDialog] = useState<{ defaults?: PlaetzeDialogDefaults; editing?: Plaetze } | null>(null);
  const [buchungenDialog, setBuchungenDialog] = useState<{ defaults?: BuchungenDialogDefaults; editing?: Buchungen } | null>(null);
  const [buchungsanfragenDialog, setBuchungsanfragenDialog] = useState<{ defaults?: BuchungsanfragenDialogDefaults; editing?: Buchungsanfragen } | null>(null);
  const [pfotenPortraetsDialog, setPfotenPortraetsDialog] = useState<{ defaults?: PfotenPortraetsDialogDefaults; editing?: PfotenPortraets } | null>(null);
  const [websiteDialog, setWebsiteDialog] = useState<{ defaults?: WebsiteDialogDefaults; editing?: Website } | null>(null);
  const enrichedHunde = useMemo(() => enrichHunde(data.hunde, { kundenMap: data.kundenMap }), [data.hunde, data.kundenMap]);
  const enrichedBuchungen = useMemo(() => enrichBuchungen(data.buchungen, { kundenMap: data.kundenMap, hundeMap: data.hundeMap, plaetzeMap: data.plaetzeMap }), [data.buchungen, data.kundenMap, data.hundeMap, data.plaetzeMap]);
  const enrichedPfotenPortraets = useMemo(() => enrichPfotenPortraets(data.pfotenPortraets, { buchungenMap: data.buchungenMap, hundeMap: data.hundeMap }), [data.pfotenPortraets, data.buchungenMap, data.hundeMap]);

  function detailKunden(record: Kunden, push = false) {
    const item: OverlayItem = { type: 'kunden', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKunden(fields: Kunden['fields']) {
    const editing = kundenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKunden(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKundenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kunden')} — ${t('crud_updated')}`, async () => {
        data.setKunden(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKundenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createKundenEntry(fields);
      undoToast(`${appLabel('kunden')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailHunde(record: Hunde, push = false) {
    const rec = enrichedHunde.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'hunde', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitHunde(fields: Hunde['fields']) {
    const editing = hundeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setHunde(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateHundeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('hunde')} — ${t('crud_updated')}`, async () => {
        data.setHunde(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateHundeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createHundeEntry(fields);
      undoToast(`${appLabel('hunde')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailPlaetze(record: Plaetze, push = false) {
    const item: OverlayItem = { type: 'plaetze', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitPlaetze(fields: Plaetze['fields']) {
    const editing = plaetzeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setPlaetze(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updatePlaetzeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('plaetze')} — ${t('crud_updated')}`, async () => {
        data.setPlaetze(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updatePlaetzeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createPlaetzeEntry(fields);
      undoToast(`${appLabel('plaetze')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailBuchungen(record: Buchungen, push = false) {
    const rec = enrichedBuchungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'buchungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBuchungen(fields: Buchungen['fields']) {
    const editing = buchungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBuchungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBuchungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('buchungen')} — ${t('crud_updated')}`, async () => {
        data.setBuchungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBuchungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createBuchungenEntry(fields);
      undoToast(`${appLabel('buchungen')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailBuchungsanfragen(record: Buchungsanfragen, push = false) {
    const item: OverlayItem = { type: 'buchungsanfragen', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBuchungsanfragen(fields: Buchungsanfragen['fields']) {
    const editing = buchungsanfragenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBuchungsanfragen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBuchungsanfragenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('buchungsanfragen')} — ${t('crud_updated')}`, async () => {
        data.setBuchungsanfragen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBuchungsanfragenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createBuchungsanfragenEntry(fields);
      undoToast(`${appLabel('buchungsanfragen')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailPfotenPortraets(record: PfotenPortraets, push = false) {
    const rec = enrichedPfotenPortraets.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'pfoten_portraets', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitPfotenPortraets(fields: PfotenPortraets['fields']) {
    const editing = pfotenPortraetsDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setPfotenPortraets(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updatePfotenPortraet(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('pfoten_portraets')} — ${t('crud_updated')}`, async () => {
        data.setPfotenPortraets(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updatePfotenPortraet(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createPfotenPortraet(fields);
      undoToast(`${appLabel('pfoten_portraets')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailWebsite(record: Website, push = false) {
    const item: OverlayItem = { type: 'website', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitWebsite(fields: Website['fields']) {
    const editing = websiteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setWebsite(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateWebsiteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('website')} — ${t('crud_updated')}`, async () => {
        data.setWebsite(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateWebsiteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createWebsiteEntry(fields);
      undoToast(`${appLabel('website')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <KundenDialog
        open={kundenDialog !== null}
        onClose={() => setKundenDialog(null)}
        onSubmit={submitKunden}
        defaultValues={kundenDialog?.defaults}
        recordId={kundenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Kunden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kunden']}
      />
      <HundeDialog
        open={hundeDialog !== null}
        onClose={() => setHundeDialog(null)}
        onSubmit={submitHunde}
        defaultValues={hundeDialog?.defaults}
        recordId={hundeDialog?.editing?.record_id}
        kundenList={data.kunden}
        enablePhotoScan={AI_PHOTO_SCAN['Hunde']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Hunde']}
      />
      <PlaetzeDialog
        open={plaetzeDialog !== null}
        onClose={() => setPlaetzeDialog(null)}
        onSubmit={submitPlaetze}
        defaultValues={plaetzeDialog?.defaults}
        recordId={plaetzeDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Plaetze']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Plaetze']}
      />
      <BuchungenDialog
        open={buchungenDialog !== null}
        onClose={() => setBuchungenDialog(null)}
        onSubmit={submitBuchungen}
        defaultValues={buchungenDialog?.defaults}
        recordId={buchungenDialog?.editing?.record_id}
        kundenList={data.kunden}
        hundeList={data.hunde}
        plaetzeList={data.plaetze}
        enablePhotoScan={AI_PHOTO_SCAN['Buchungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Buchungen']}
      />
      <BuchungsanfragenDialog
        open={buchungsanfragenDialog !== null}
        onClose={() => setBuchungsanfragenDialog(null)}
        onSubmit={submitBuchungsanfragen}
        defaultValues={buchungsanfragenDialog?.defaults}
        recordId={buchungsanfragenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Buchungsanfragen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Buchungsanfragen']}
      />
      <PfotenPortraetsDialog
        open={pfotenPortraetsDialog !== null}
        onClose={() => setPfotenPortraetsDialog(null)}
        onSubmit={submitPfotenPortraets}
        defaultValues={pfotenPortraetsDialog?.defaults}
        recordId={pfotenPortraetsDialog?.editing?.record_id}
        buchungenList={data.buchungen}
        hundeList={data.hunde}
        enablePhotoScan={AI_PHOTO_SCAN['PfotenPortraets']}
        enablePhotoLocation={AI_PHOTO_LOCATION['PfotenPortraets']}
      />
      <WebsiteDialog
        open={websiteDialog !== null}
        onClose={() => setWebsiteDialog(null)}
        onSubmit={submitWebsite}
        defaultValues={websiteDialog?.defaults}
        recordId={websiteDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Website']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Website']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'kunden') {
            return (
              <>
                <RecordHeader title={top.record.fields.vorname ?? appLabel('kunden')} subtitle={undefined} />
                <KundenDetails
                  record={top.record}
                  hundeList={data.hunde}
                  onOpenHunde={(r) => detailHunde(r, true)}
                  onAddHunde={() => setHundeDialog({ defaults: { besitzer: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } })}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                  onAddBuchungen={() => setBuchungenDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'hunde') {
            return (
              <>
                <RecordHeader title={top.record.fields.name ?? appLabel('hunde')} subtitle={top.record.fields.geburtsdatum ? formatDate(top.record.fields.geburtsdatum) : undefined} />
                <HundeDetails
                  record={top.record}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                  onAddBuchungen={() => setBuchungenDialog({ defaults: { hund: createRecordUrl(APP_IDS.HUNDE, top.record.record_id) } })}
                  pfotenPortraetsList={data.pfotenPortraets}
                  onOpenPfotenPortraets={(r) => detailPfotenPortraets(r, true)}
                  onAddPfotenPortraets={() => setPfotenPortraetsDialog({ defaults: { hund: createRecordUrl(APP_IDS.HUNDE, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'plaetze') {
            return (
              <>
                <RecordHeader title={top.record.fields.bezeichnung ?? appLabel('plaetze')} subtitle={undefined} />
                <PlaetzeDetails
                  record={top.record}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                  onAddBuchungen={() => setBuchungenDialog({ defaults: { platz: createRecordUrl(APP_IDS.PLAETZE, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'buchungen') {
            return (
              <>
                <RecordHeader title={appLabel('buchungen')} subtitle={top.record.fields.anreisedatum ? formatDate(top.record.fields.anreisedatum) : undefined} />
                <BuchungenDetails
                  record={top.record}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  hundeList={data.hunde}
                  onOpenHunde={(r) => detailHunde(r, true)}
                  plaetzeList={data.plaetze}
                  onOpenPlaetze={(r) => detailPlaetze(r, true)}
                  pfotenPortraetsList={data.pfotenPortraets}
                  onOpenPfotenPortraets={(r) => detailPfotenPortraets(r, true)}
                  onAddPfotenPortraets={() => setPfotenPortraetsDialog({ defaults: { buchung: createRecordUrl(APP_IDS.BUCHUNGEN, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'buchungsanfragen') {
            return (
              <>
                <RecordHeader title={top.record.fields.interessent_vorname ?? appLabel('buchungsanfragen')} subtitle={top.record.fields.wunsch_anreise ? formatDate(top.record.fields.wunsch_anreise) : undefined} />
                <BuchungsanfragenDetails
                  record={top.record}
                />
              </>
            );
          }
          if (top.type === 'pfoten_portraets') {
            return (
              <>
                <RecordHeader title={top.record.fields.titel ?? appLabel('pfoten_portraets')} subtitle={top.record.fields.erstellungsdatum ? formatDate(top.record.fields.erstellungsdatum) : undefined} />
                <PfotenPortraetsDetails
                  record={top.record}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                  hundeList={data.hunde}
                  onOpenHunde={(r) => detailHunde(r, true)}
                />
              </>
            );
          }
          if (top.type === 'website') {
            return (
              <>
                <RecordHeader title={top.record.fields.website_ort ?? appLabel('website')} subtitle={undefined} />
                <WebsiteDetails
                  record={top.record}
                />
              </>
            );
          }
          return null;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'kunden') setKundenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'hunde') setHundeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'plaetze') setPlaetzeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'buchungen') setBuchungenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'buchungsanfragen') setBuchungsanfragenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'pfoten_portraets') setPfotenPortraetsDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'website') setWebsiteDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    kunden: {
      openCreate: (defaults?: KundenDialogDefaults) => setKundenDialog({ defaults }),
      openEdit: (record: Kunden) => setKundenDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Kunden) => detailKunden(record, false),
    },
    hunde: {
      openCreate: (defaults?: HundeDialogDefaults) => setHundeDialog({ defaults }),
      openEdit: (record: Hunde) => setHundeDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Hunde) => detailHunde(record, false),
    },
    plaetze: {
      openCreate: (defaults?: PlaetzeDialogDefaults) => setPlaetzeDialog({ defaults }),
      openEdit: (record: Plaetze) => setPlaetzeDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Plaetze) => detailPlaetze(record, false),
    },
    buchungen: {
      openCreate: (defaults?: BuchungenDialogDefaults) => setBuchungenDialog({ defaults }),
      openEdit: (record: Buchungen) => setBuchungenDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Buchungen) => detailBuchungen(record, false),
    },
    buchungsanfragen: {
      openCreate: (defaults?: BuchungsanfragenDialogDefaults) => setBuchungsanfragenDialog({ defaults }),
      openEdit: (record: Buchungsanfragen) => setBuchungsanfragenDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Buchungsanfragen) => detailBuchungsanfragen(record, false),
    },
    pfotenPortraets: {
      openCreate: (defaults?: PfotenPortraetsDialogDefaults) => setPfotenPortraetsDialog({ defaults }),
      openEdit: (record: PfotenPortraets) => setPfotenPortraetsDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: PfotenPortraets) => detailPfotenPortraets(record, false),
    },
    website: {
      openCreate: (defaults?: WebsiteDialogDefaults) => setWebsiteDialog({ defaults }),
      openEdit: (record: Website) => setWebsiteDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Website) => detailWebsite(record, false),
    },
    enriched: { hunde: enrichedHunde, buchungen: enrichedBuchungen, pfotenPortraets: enrichedPfotenPortraets },
  };
}

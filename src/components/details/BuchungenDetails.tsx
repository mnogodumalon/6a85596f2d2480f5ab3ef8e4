import type { Buchungen, Kunden, Hunde, Plaetze, PfotenPortraets } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface BuchungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungen;
  /** N:1-Ziel „Kunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kundenList: Kunden[];
  /** Klick auf die Kunden-Relation → overlay.push auf dessen Detail. */
  onOpenKunden?: (record: Kunden) => void;
  /** N:1-Ziel „Hunde": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  hundeList: Hunde[];
  /** Klick auf die Hunde-Relation → overlay.push auf dessen Detail. */
  onOpenHunde?: (record: Hunde) => void;
  /** N:1-Ziel „Plaetze": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  plaetzeList: Plaetze[];
  /** Klick auf die Plaetze-Relation → overlay.push auf dessen Detail. */
  onOpenPlaetze?: (record: Plaetze) => void;
  /** 1:N „Pfoten-Porträts" (buchung): VOLLE Liste — der Block filtert auf diesen Record. */
  pfotenPortraetsList: PfotenPortraets[];
  /** Zeilen-Klick → overlay.push auf das PfotenPortraets-Detail (nie der Edit-Dialog). */
  onOpenPfotenPortraets: (record: PfotenPortraets) => void;
  /** Kontextuelles „+": öffnet den PfotenPortraets-Dialog mit diesem Record vorgesetzt. */
  onAddPfotenPortraets: () => void;
}

export function BuchungenDetails({
  record,
  kundenList,
  onOpenKunden,
  hundeList,
  onOpenHunde,
  plaetzeList,
  onOpenPlaetze,
  pfotenPortraetsList,
  onOpenPfotenPortraets,
  onAddPfotenPortraets,
}: BuchungenDetailsProps) {
  const kundeTarget = kundenList.find(r => r.record_id === extractRecordId(record.fields.kunde));
  const hundTarget = hundeList.find(r => r.record_id === extractRecordId(record.fields.hund));
  const platzTarget = plaetzeList.find(r => r.record_id === extractRecordId(record.fields.platz));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungen', 'anreisedatum')} value={record.fields.anreisedatum} format="date" />
        <RecordField label={fieldLabel('buchungen', 'abreisedatum')} value={record.fields.abreisedatum} format="date" />
        <RecordField label={fieldLabel('buchungen', 'status')} value={record.fields.status} format="pill" />
        <RecordField label={fieldLabel('buchungen', 'preis')} value={record.fields.preis} format="text" />
        <RecordField label={fieldLabel('buchungen', 'besondere_hinweise')} value={record.fields.besondere_hinweise} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('buchungen', 'interne_notizen')} value={record.fields.interne_notizen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('buchungen', 'kunde')}
          name={kundeTarget?.fields.vorname ?? '—'}
          meta={[kundeTarget?.fields.telefon, kundeTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={kundeTarget && onOpenKunden ? () => onOpenKunden!(kundeTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('buchungen', 'hund')}
          name={hundTarget?.fields.name ?? '—'}
          meta={[hundTarget?.fields.rasse].filter(Boolean).join(' · ') || undefined}
          onClick={hundTarget && onOpenHunde ? () => onOpenHunde!(hundTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('buchungen', 'platz')}
          name={platzTarget?.fields.bezeichnung ?? '—'}
          meta={undefined}
          onClick={platzTarget && onOpenPlaetze ? () => onOpenPlaetze!(platzTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('pfoten_portraets')}
        items={pfotenPortraetsList.filter(r => extractRecordId(r.fields.buchung) === record.record_id)}
        map={r => ({ name: r.fields.titel ?? appLabel('pfoten_portraets'), meta: r.fields.erstellungsdatum })}
        onOpen={onOpenPfotenPortraets}
        onAdd={onAddPfotenPortraets}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.BUCHUNGEN} recordId={record.record_id} />
    </>
  );
}

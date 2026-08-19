import type { PfotenPortraets, Buchungen, Hunde } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';

export interface PfotenPortraetsDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: PfotenPortraets;
  /** N:1-Ziel „Buchungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  buchungenList: Buchungen[];
  /** Klick auf die Buchungen-Relation → overlay.push auf dessen Detail. */
  onOpenBuchungen?: (record: Buchungen) => void;
  /** N:1-Ziel „Hunde": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  hundeList: Hunde[];
  /** Klick auf die Hunde-Relation → overlay.push auf dessen Detail. */
  onOpenHunde?: (record: Hunde) => void;
}

export function PfotenPortraetsDetails({
  record,
  buchungenList,
  onOpenBuchungen,
  hundeList,
  onOpenHunde,
}: PfotenPortraetsDetailsProps) {
  const buchungTarget = buchungenList.find(r => r.record_id === extractRecordId(record.fields.buchung));
  const hundTarget = hundeList.find(r => r.record_id === extractRecordId(record.fields.hund));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('pfoten_portraets', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('pfoten_portraets', 'widmung')} value={record.fields.widmung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('pfoten_portraets', 'foto_1')} className="md:col-span-2">
          {record.fields.foto_1 ? (
            <MediaThumbnail src={record.fields.foto_1 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('pfoten_portraets', 'foto_2')} className="md:col-span-2">
          {record.fields.foto_2 ? (
            <MediaThumbnail src={record.fields.foto_2 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('pfoten_portraets', 'foto_3')} className="md:col-span-2">
          {record.fields.foto_3 ? (
            <MediaThumbnail src={record.fields.foto_3 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('pfoten_portraets', 'foto_4')} className="md:col-span-2">
          {record.fields.foto_4 ? (
            <MediaThumbnail src={record.fields.foto_4 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('pfoten_portraets', 'foto_5')} className="md:col-span-2">
          {record.fields.foto_5 ? (
            <MediaThumbnail src={record.fields.foto_5 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('pfoten_portraets', 'erstellungsdatum')} value={record.fields.erstellungsdatum} format="date" />
        <RecordField label={fieldLabel('pfoten_portraets', 'versandstatus')} value={record.fields.versandstatus} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('pfoten_portraets', 'buchung')}
          name={buchungTarget?.fields.besondere_hinweise ?? '—'}
          meta={undefined}
          onClick={buchungTarget && onOpenBuchungen ? () => onOpenBuchungen!(buchungTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('pfoten_portraets', 'hund')}
          name={hundTarget?.fields.name ?? '—'}
          meta={[hundTarget?.fields.rasse].filter(Boolean).join(' · ') || undefined}
          onClick={hundTarget && onOpenHunde ? () => onOpenHunde!(hundTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.PFOTEN_PORTRAETS} recordId={record.record_id} />
    </>
  );
}

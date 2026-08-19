import type { Website } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';

export interface WebsiteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Website;
}

export function WebsiteDetails({
  record,
}: WebsiteDetailsProps) {
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('website', 'website_ort')} value={record.fields.website_ort} format="text" />
        <RecordField label={fieldLabel('website', 'logo')} className="md:col-span-2">
          {record.fields.logo ? (
            <MediaThumbnail src={record.fields.logo as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'titelbild')} className="md:col-span-2">
          {record.fields.titelbild ? (
            <MediaThumbnail src={record.fields.titelbild as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'galerie_bild_1')} className="md:col-span-2">
          {record.fields.galerie_bild_1 ? (
            <MediaThumbnail src={record.fields.galerie_bild_1 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'galerie_bild_2')} className="md:col-span-2">
          {record.fields.galerie_bild_2 ? (
            <MediaThumbnail src={record.fields.galerie_bild_2 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'galerie_bild_3')} className="md:col-span-2">
          {record.fields.galerie_bild_3 ? (
            <MediaThumbnail src={record.fields.galerie_bild_3 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'galerie_bild_4')} className="md:col-span-2">
          {record.fields.galerie_bild_4 ? (
            <MediaThumbnail src={record.fields.galerie_bild_4 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'galerie_bild_5')} className="md:col-span-2">
          {record.fields.galerie_bild_5 ? (
            <MediaThumbnail src={record.fields.galerie_bild_5 as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('website', 'unternehmensname')} value={record.fields.unternehmensname} format="text" />
        <RecordField label={fieldLabel('website', 'slogan')} value={record.fields.slogan} format="text" />
        <RecordField label={fieldLabel('website', 'ueber_uns')} value={record.fields.ueber_uns} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('website', 'leistungen')} value={record.fields.leistungen} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('website', 'anzahl_plaetze')} value={record.fields.anzahl_plaetze} format="text" />
        <RecordField label={fieldLabel('website', 'preise')} value={record.fields.preise} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('website', 'oeffnungszeiten')} value={record.fields.oeffnungszeiten} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('website', 'website_telefon')} value={record.fields.website_telefon} format="text" />
        <RecordField label={fieldLabel('website', 'website_email')} value={record.fields.website_email} format="email" />
        <RecordField label={fieldLabel('website', 'website_strasse')} value={record.fields.website_strasse} format="text" />
        <RecordField label={fieldLabel('website', 'website_hausnummer')} value={record.fields.website_hausnummer} format="text" />
        <RecordField label={fieldLabel('website', 'website_plz')} value={record.fields.website_plz} format="text" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.WEBSITE} recordId={record.record_id} />
    </>
  );
}

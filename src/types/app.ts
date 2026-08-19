import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Kunden {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    telefon?: string;
    email?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    notizen?: string;
  };
}

export interface Hunde {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    name?: string;
    rasse?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    geschlecht?: LookupValue;
    gewicht_kg?: number;
    foto?: string;
    impfstatus?: boolean;
    gesundheitshinweise?: string;
    futterhinweise?: string;
    besitzer?: string; // applookup -> URL zu 'Kunden' Record
  };
}

export interface Plaetze {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    beschreibung?: string;
    typ?: LookupValue;
    verfuegbar?: boolean;
  };
}

export interface Buchungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    kunde?: string; // applookup -> URL zu 'Kunden' Record
    hund?: string; // applookup -> URL zu 'Hunde' Record
    platz?: string; // applookup -> URL zu 'Plaetze' Record
    anreisedatum?: string; // Format: YYYY-MM-DD oder ISO String
    abreisedatum?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    preis?: number;
    besondere_hinweise?: string;
    interne_notizen?: string;
  };
}

export interface Buchungsanfragen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    interessent_vorname?: string;
    interessent_nachname?: string;
    interessent_telefon?: string;
    interessent_email?: string;
    hund_name?: string;
    hund_rasse?: string;
    wunsch_anreise?: string; // Format: YYYY-MM-DD oder ISO String
    wunsch_abreise?: string; // Format: YYYY-MM-DD oder ISO String
    nachricht?: string;
    anfrage_status?: LookupValue;
    interne_notizen_anfrage?: string;
  };
}

export interface PfotenPortraets {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    buchung?: string; // applookup -> URL zu 'Buchungen' Record
    hund?: string; // applookup -> URL zu 'Hunde' Record
    titel?: string;
    widmung?: string;
    foto_1?: string;
    foto_2?: string;
    foto_3?: string;
    foto_4?: string;
    foto_5?: string;
    erstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    versandstatus?: LookupValue;
  };
}

export interface Website {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    website_ort?: string;
    logo?: string;
    titelbild?: string;
    galerie_bild_1?: string;
    galerie_bild_2?: string;
    galerie_bild_3?: string;
    galerie_bild_4?: string;
    galerie_bild_5?: string;
    unternehmensname?: string;
    slogan?: string;
    ueber_uns?: string;
    leistungen?: string;
    anzahl_plaetze?: number;
    preise?: string;
    oeffnungszeiten?: string;
    website_telefon?: string;
    website_email?: string;
    website_strasse?: string;
    website_hausnummer?: string;
    website_plz?: string;
  };
}

export const APP_IDS = {
  KUNDEN: '6a8559357027c0f3a9027f4d',
  HUNDE: '6a85593a8b9e9a1560a25dda',
  PLAETZE: '6a85593bb8dc59e9f43438cc',
  BUCHUNGEN: '6a85593be5e7818ec29b5eb7',
  BUCHUNGSANFRAGEN: '6a85593c8794e9d667a66d83',
  PFOTEN_PORTRAETS: '6a85593c0eb369bbe159fbba',
  WEBSITE: '6a85593d351209bf61eba8bc',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'hunde': {
    geschlecht: [{ key: "maennlich", get label() { return lookupLabel('hunde', 'geschlecht', "maennlich") ?? "Männlich"; } }, { key: "weiblich", get label() { return lookupLabel('hunde', 'geschlecht', "weiblich") ?? "Weiblich"; } }, { key: "unbekannt", get label() { return lookupLabel('hunde', 'geschlecht', "unbekannt") ?? "Unbekannt"; } }],
  },
  'plaetze': {
    typ: [{ key: "innenplatz", get label() { return lookupLabel('plaetze', 'typ', "innenplatz") ?? "Innenplatz"; } }, { key: "aussenplatz", get label() { return lookupLabel('plaetze', 'typ', "aussenplatz") ?? "Außenplatz"; } }, { key: "zwinger", get label() { return lookupLabel('plaetze', 'typ', "zwinger") ?? "Zwinger"; } }, { key: "sonstiges", get label() { return lookupLabel('plaetze', 'typ', "sonstiges") ?? "Sonstiges"; } }],
  },
  'buchungen': {
    status: [{ key: "bestaetigt", get label() { return lookupLabel('buchungen', 'status', "bestaetigt") ?? "Bestätigt"; } }, { key: "eingecheckt", get label() { return lookupLabel('buchungen', 'status', "eingecheckt") ?? "Eingecheckt"; } }, { key: "ausgecheckt", get label() { return lookupLabel('buchungen', 'status', "ausgecheckt") ?? "Ausgecheckt"; } }, { key: "storniert", get label() { return lookupLabel('buchungen', 'status', "storniert") ?? "Storniert"; } }],
  },
  'buchungsanfragen': {
    anfrage_status: [{ key: "neu", get label() { return lookupLabel('buchungsanfragen', 'anfrage_status', "neu") ?? "Neu"; } }, { key: "bestaetigt", get label() { return lookupLabel('buchungsanfragen', 'anfrage_status', "bestaetigt") ?? "Bestätigt"; } }, { key: "abgelehnt", get label() { return lookupLabel('buchungsanfragen', 'anfrage_status', "abgelehnt") ?? "Abgelehnt"; } }],
  },
  'pfoten_portraets': {
    versandstatus: [{ key: "in_bearbeitung", get label() { return lookupLabel('pfoten_portraets', 'versandstatus', "in_bearbeitung") ?? "In Bearbeitung"; } }, { key: "versendet", get label() { return lookupLabel('pfoten_portraets', 'versandstatus', "versendet") ?? "Versendet"; } }, { key: "uebergeben", get label() { return lookupLabel('pfoten_portraets', 'versandstatus', "uebergeben") ?? "Übergeben"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kunden': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'telefon': 'string/tel',
    'email': 'string/email',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'notizen': 'string/textarea',
  },
  'hunde': {
    'name': 'string/text',
    'rasse': 'string/text',
    'geburtsdatum': 'date/date',
    'geschlecht': 'lookup/radio',
    'gewicht_kg': 'number',
    'foto': 'file',
    'impfstatus': 'bool',
    'gesundheitshinweise': 'string/textarea',
    'futterhinweise': 'string/textarea',
    'besitzer': 'applookup/select',
  },
  'plaetze': {
    'bezeichnung': 'string/text',
    'beschreibung': 'string/textarea',
    'typ': 'lookup/select',
    'verfuegbar': 'bool',
  },
  'buchungen': {
    'kunde': 'applookup/select',
    'hund': 'applookup/select',
    'platz': 'applookup/select',
    'anreisedatum': 'date/date',
    'abreisedatum': 'date/date',
    'status': 'lookup/select',
    'preis': 'number',
    'besondere_hinweise': 'string/textarea',
    'interne_notizen': 'string/textarea',
  },
  'buchungsanfragen': {
    'interessent_vorname': 'string/text',
    'interessent_nachname': 'string/text',
    'interessent_telefon': 'string/tel',
    'interessent_email': 'string/email',
    'hund_name': 'string/text',
    'hund_rasse': 'string/text',
    'wunsch_anreise': 'date/date',
    'wunsch_abreise': 'date/date',
    'nachricht': 'string/textarea',
    'anfrage_status': 'lookup/select',
    'interne_notizen_anfrage': 'string/textarea',
  },
  'pfoten_portraets': {
    'buchung': 'applookup/select',
    'hund': 'applookup/select',
    'titel': 'string/text',
    'widmung': 'string/textarea',
    'foto_1': 'file',
    'foto_2': 'file',
    'foto_3': 'file',
    'foto_4': 'file',
    'foto_5': 'file',
    'erstellungsdatum': 'date/date',
    'versandstatus': 'lookup/select',
  },
  'website': {
    'website_ort': 'string/text',
    'logo': 'file',
    'titelbild': 'file',
    'galerie_bild_1': 'file',
    'galerie_bild_2': 'file',
    'galerie_bild_3': 'file',
    'galerie_bild_4': 'file',
    'galerie_bild_5': 'file',
    'unternehmensname': 'string/text',
    'slogan': 'string/text',
    'ueber_uns': 'string/textarea',
    'leistungen': 'string/textarea',
    'anzahl_plaetze': 'number',
    'preise': 'string/textarea',
    'oeffnungszeiten': 'string/textarea',
    'website_telefon': 'string/tel',
    'website_email': 'string/email',
    'website_strasse': 'string/text',
    'website_hausnummer': 'string/text',
    'website_plz': 'string/text',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKunden = StripLookup<Kunden['fields']>;
export type CreateHunde = StripLookup<Hunde['fields']>;
export type CreatePlaetze = StripLookup<Plaetze['fields']>;
export type CreateBuchungen = StripLookup<Buchungen['fields']>;
export type CreateBuchungsanfragen = StripLookup<Buchungsanfragen['fields']>;
export type CreatePfotenPortraets = StripLookup<PfotenPortraets['fields']>;
export type CreateWebsite = StripLookup<Website['fields']>;
// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Restaurant {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    restaurant_name?: string;
    beschreibung?: string;
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    telefon?: string;
    webseite?: string;
    email?: string;
  };
}

export interface Speisekarte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    restaurant?: string; // applookup -> URL zu 'Restaurant' Record
    gericht_name?: string;
    gericht_beschreibung?: string;
    kategorie?: LookupValue;
    preis?: number;
    allergene?: string;
  };
}

export interface Gruppenbestellung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    bestellung_titel?: string;
    restaurant_auswahl?: string; // applookup -> URL zu 'Restaurant' Record
    bestelldatum?: string; // Format: YYYY-MM-DD oder ISO String
    bestellfrist?: string; // Format: YYYY-MM-DD oder ISO String
    organisator_vorname?: string;
    organisator_nachname?: string;
    organisator_email?: string;
    status?: LookupValue;
    hinweise?: string;
  };
}

export interface MeineBestellung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer_vorname?: string;
    teilnehmer_nachname?: string;
    teilnehmer_email?: string;
    gruppenbestellung_auswahl?: string; // applookup -> URL zu 'Gruppenbestellung' Record
    menue_auswahl?: string; // applookup -> URL zu 'Speisekarte' Record
    menge?: number;
    sonderwunsch?: string;
    zahlungsbetrag?: number;
    zahlungsart?: LookupValue;
  };
}

export const APP_IDS = {
  RESTAURANT: '69d24b2ba9f98b24cbdc38fc',
  SPEISEKARTE: '69d24b2f40cc1ca759a258ca',
  GRUPPENBESTELLUNG: '69d24b303b91c0fd7ed73782',
  MEINE_BESTELLUNG: '69d24b312f7279b05ff9885a',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'speisekarte': {
    kategorie: [{ key: "vorspeise", label: "Vorspeise" }, { key: "hauptgericht", label: "Hauptgericht" }, { key: "dessert", label: "Dessert" }, { key: "getraenk", label: "Getränk" }, { key: "beilage", label: "Beilage" }, { key: "sonstiges", label: "Sonstiges" }],
  },
  'gruppenbestellung': {
    status: [{ key: "offen", label: "Offen" }, { key: "abgeschlossen", label: "Abgeschlossen" }, { key: "storniert", label: "Storniert" }],
  },
  'meine_bestellung': {
    zahlungsart: [{ key: "bar", label: "Bar" }, { key: "ueberweisung", label: "Überweisung" }, { key: "paypal", label: "PayPal" }, { key: "sonstiges", label: "Sonstiges" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'restaurant': {
    'restaurant_name': 'string/text',
    'beschreibung': 'string/textarea',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'telefon': 'string/tel',
    'webseite': 'string/url',
    'email': 'string/email',
  },
  'speisekarte': {
    'restaurant': 'applookup/select',
    'gericht_name': 'string/text',
    'gericht_beschreibung': 'string/textarea',
    'kategorie': 'lookup/select',
    'preis': 'number',
    'allergene': 'string/text',
  },
  'gruppenbestellung': {
    'bestellung_titel': 'string/text',
    'restaurant_auswahl': 'applookup/select',
    'bestelldatum': 'date/datetimeminute',
    'bestellfrist': 'date/datetimeminute',
    'organisator_vorname': 'string/text',
    'organisator_nachname': 'string/text',
    'organisator_email': 'string/email',
    'status': 'lookup/radio',
    'hinweise': 'string/textarea',
  },
  'meine_bestellung': {
    'teilnehmer_vorname': 'string/text',
    'teilnehmer_nachname': 'string/text',
    'teilnehmer_email': 'string/email',
    'gruppenbestellung_auswahl': 'applookup/select',
    'menue_auswahl': 'applookup/select',
    'menge': 'number',
    'sonderwunsch': 'string/textarea',
    'zahlungsbetrag': 'number',
    'zahlungsart': 'lookup/radio',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateRestaurant = StripLookup<Restaurant['fields']>;
export type CreateSpeisekarte = StripLookup<Speisekarte['fields']>;
export type CreateGruppenbestellung = StripLookup<Gruppenbestellung['fields']>;
export type CreateMeineBestellung = StripLookup<MeineBestellung['fields']>;
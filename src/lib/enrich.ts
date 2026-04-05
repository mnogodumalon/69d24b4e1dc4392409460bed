import type { EnrichedGruppenbestellung, EnrichedMeineBestellung, EnrichedSpeisekarte } from '@/types/enriched';
import type { Gruppenbestellung, MeineBestellung, Restaurant, Speisekarte } from '@/types/app';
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

interface SpeisekarteMaps {
  restaurantMap: Map<string, Restaurant>;
}

export function enrichSpeisekarte(
  speisekarte: Speisekarte[],
  maps: SpeisekarteMaps
): EnrichedSpeisekarte[] {
  return speisekarte.map(r => ({
    ...r,
    restaurantName: resolveDisplay(r.fields.restaurant, maps.restaurantMap, 'restaurant_name'),
  }));
}

interface MeineBestellungMaps {
  gruppenbestellungMap: Map<string, Gruppenbestellung>;
  speisekarteMap: Map<string, Speisekarte>;
}

export function enrichMeineBestellung(
  meineBestellung: MeineBestellung[],
  maps: MeineBestellungMaps
): EnrichedMeineBestellung[] {
  return meineBestellung.map(r => ({
    ...r,
    gruppenbestellung_auswahlName: resolveDisplay(r.fields.gruppenbestellung_auswahl, maps.gruppenbestellungMap, 'bestellung_titel'),
    menue_auswahlName: resolveDisplay(r.fields.menue_auswahl, maps.speisekarteMap, 'gericht_name'),
  }));
}

interface GruppenbestellungMaps {
  restaurantMap: Map<string, Restaurant>;
}

export function enrichGruppenbestellung(
  gruppenbestellung: Gruppenbestellung[],
  maps: GruppenbestellungMaps
): EnrichedGruppenbestellung[] {
  return gruppenbestellung.map(r => ({
    ...r,
    restaurant_auswahlName: resolveDisplay(r.fields.restaurant_auswahl, maps.restaurantMap, 'restaurant_name'),
  }));
}

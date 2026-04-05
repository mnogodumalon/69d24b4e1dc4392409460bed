import type { Gruppenbestellung, MeineBestellung, Speisekarte } from './app';

export type EnrichedSpeisekarte = Speisekarte & {
  restaurantName: string;
};

export type EnrichedGruppenbestellung = Gruppenbestellung & {
  restaurant_auswahlName: string;
};

export type EnrichedMeineBestellung = MeineBestellung & {
  gruppenbestellung_auswahlName: string;
  menue_auswahlName: string;
};

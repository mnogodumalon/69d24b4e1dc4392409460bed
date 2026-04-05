import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Speisekarte, Restaurant, MeineBestellung, Gruppenbestellung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [speisekarte, setSpeisekarte] = useState<Speisekarte[]>([]);
  const [restaurant, setRestaurant] = useState<Restaurant[]>([]);
  const [meineBestellung, setMeineBestellung] = useState<MeineBestellung[]>([]);
  const [gruppenbestellung, setGruppenbestellung] = useState<Gruppenbestellung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [speisekarteData, restaurantData, meineBestellungData, gruppenbestellungData] = await Promise.all([
        LivingAppsService.getSpeisekarte(),
        LivingAppsService.getRestaurant(),
        LivingAppsService.getMeineBestellung(),
        LivingAppsService.getGruppenbestellung(),
      ]);
      setSpeisekarte(speisekarteData);
      setRestaurant(restaurantData);
      setMeineBestellung(meineBestellungData);
      setGruppenbestellung(gruppenbestellungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [speisekarteData, restaurantData, meineBestellungData, gruppenbestellungData] = await Promise.all([
          LivingAppsService.getSpeisekarte(),
          LivingAppsService.getRestaurant(),
          LivingAppsService.getMeineBestellung(),
          LivingAppsService.getGruppenbestellung(),
        ]);
        setSpeisekarte(speisekarteData);
        setRestaurant(restaurantData);
        setMeineBestellung(meineBestellungData);
        setGruppenbestellung(gruppenbestellungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const speisekarteMap = useMemo(() => {
    const m = new Map<string, Speisekarte>();
    speisekarte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [speisekarte]);

  const restaurantMap = useMemo(() => {
    const m = new Map<string, Restaurant>();
    restaurant.forEach(r => m.set(r.record_id, r));
    return m;
  }, [restaurant]);

  const gruppenbestellungMap = useMemo(() => {
    const m = new Map<string, Gruppenbestellung>();
    gruppenbestellung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [gruppenbestellung]);

  return { speisekarte, setSpeisekarte, restaurant, setRestaurant, meineBestellung, setMeineBestellung, gruppenbestellung, setGruppenbestellung, loading, error, fetchAll, speisekarteMap, restaurantMap, gruppenbestellungMap };
}
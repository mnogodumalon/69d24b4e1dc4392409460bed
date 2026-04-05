import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Restaurant, Speisekarte, Gruppenbestellung, MeineBestellung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [restaurant, setRestaurant] = useState<Restaurant[]>([]);
  const [speisekarte, setSpeisekarte] = useState<Speisekarte[]>([]);
  const [gruppenbestellung, setGruppenbestellung] = useState<Gruppenbestellung[]>([]);
  const [meineBestellung, setMeineBestellung] = useState<MeineBestellung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [restaurantData, speisekarteData, gruppenbestellungData, meineBestellungData] = await Promise.all([
        LivingAppsService.getRestaurant(),
        LivingAppsService.getSpeisekarte(),
        LivingAppsService.getGruppenbestellung(),
        LivingAppsService.getMeineBestellung(),
      ]);
      setRestaurant(restaurantData);
      setSpeisekarte(speisekarteData);
      setGruppenbestellung(gruppenbestellungData);
      setMeineBestellung(meineBestellungData);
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
        const [restaurantData, speisekarteData, gruppenbestellungData, meineBestellungData] = await Promise.all([
          LivingAppsService.getRestaurant(),
          LivingAppsService.getSpeisekarte(),
          LivingAppsService.getGruppenbestellung(),
          LivingAppsService.getMeineBestellung(),
        ]);
        setRestaurant(restaurantData);
        setSpeisekarte(speisekarteData);
        setGruppenbestellung(gruppenbestellungData);
        setMeineBestellung(meineBestellungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const restaurantMap = useMemo(() => {
    const m = new Map<string, Restaurant>();
    restaurant.forEach(r => m.set(r.record_id, r));
    return m;
  }, [restaurant]);

  const speisekarteMap = useMemo(() => {
    const m = new Map<string, Speisekarte>();
    speisekarte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [speisekarte]);

  const gruppenbestellungMap = useMemo(() => {
    const m = new Map<string, Gruppenbestellung>();
    gruppenbestellung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [gruppenbestellung]);

  return { restaurant, setRestaurant, speisekarte, setSpeisekarte, gruppenbestellung, setGruppenbestellung, meineBestellung, setMeineBestellung, loading, error, fetchAll, restaurantMap, speisekarteMap, gruppenbestellungMap };
}
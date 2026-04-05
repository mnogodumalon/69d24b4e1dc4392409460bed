import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichSpeisekarte, enrichGruppenbestellung, enrichMeineBestellung } from '@/lib/enrich';
import type { EnrichedSpeisekarte, EnrichedGruppenbestellung, EnrichedMeineBestellung } from '@/types/enriched';
import type { MeineBestellung } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { IconAlertCircle, IconTool, IconRefresh, IconCheck, IconPlus, IconShoppingCart, IconUsers, IconClock, IconChefHat, IconTrash, IconReceipt, IconBuildingStore, IconCircleCheck, IconCircleX, IconFilter } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { GruppenbestellungDialog } from '@/components/dialogs/GruppenbestellungDialog';
import { MeineBestellungDialog } from '@/components/dialogs/MeineBestellungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

const APPGROUP_ID = '69d24b4e1dc4392409460bed';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    restaurant, speisekarte, gruppenbestellung, meineBestellung,
    restaurantMap, speisekarteMap, gruppenbestellungMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedSpeisekarte = enrichSpeisekarte(speisekarte, { restaurantMap });
  const enrichedGruppenbestellung = enrichGruppenbestellung(gruppenbestellung, { restaurantMap });
  const enrichedMeineBestellung = enrichMeineBestellung(meineBestellung, { gruppenbestellungMap, speisekarteMap });

  const [selectedBestellungId, setSelectedBestellungId] = useState<string | null>(null);
  const [gruppenDialog, setGruppenDialog] = useState(false);
  const [editGruppe, setEditGruppe] = useState<EnrichedGruppenbestellung | null>(null);
  const [meineDialog, setMeineDialog] = useState(false);
  const [editMeine, setEditMeine] = useState<EnrichedMeineBestellung | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'gruppe' | 'meine'; id: string } | null>(null);
  const [kategorieFilter, setKategorieFilter] = useState<string>('alle');

  const offeneBestellungen = useMemo(
    () => enrichedGruppenbestellung.filter(g => g.fields.status?.key === 'offen'),
    [enrichedGruppenbestellung]
  );

  const selectedBestellung = useMemo(
    () => enrichedGruppenbestellung.find(g => g.record_id === selectedBestellungId) ?? offeneBestellungen[0] ?? enrichedGruppenbestellung[0] ?? null,
    [enrichedGruppenbestellung, selectedBestellungId, offeneBestellungen]
  );

  const activeId = selectedBestellung?.record_id ?? null;

  const menuFuerBestellung = useMemo(() => {
    if (!selectedBestellung) return [];
    const restaurantId = extractRecordId(selectedBestellung.fields.restaurant_auswahl);
    if (!restaurantId) return enrichedSpeisekarte;
    return enrichedSpeisekarte.filter(s => extractRecordId(s.fields.restaurant) === restaurantId);
  }, [selectedBestellung, enrichedSpeisekarte]);

  const gefiltertesMenu = useMemo(() => {
    if (kategorieFilter === 'alle') return menuFuerBestellung;
    return menuFuerBestellung.filter(s => s.fields.kategorie?.key === kategorieFilter);
  }, [menuFuerBestellung, kategorieFilter]);

  const bestellungenFuerAktive = useMemo(() => {
    if (!activeId) return [];
    return enrichedMeineBestellung.filter(b => {
      const id = extractRecordId(b.fields.gruppenbestellung_auswahl);
      return id === activeId;
    });
  }, [enrichedMeineBestellung, activeId]);

  const gesamtbetrag = useMemo(
    () => bestellungenFuerAktive.reduce((sum, b) => sum + (b.fields.zahlungsbetrag ?? 0), 0),
    [bestellungenFuerAktive]
  );

  const kategorieOptions = LOOKUP_OPTIONS['speisekarte']?.['kategorie'] ?? [];

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'gruppe') {
      await LivingAppsService.deleteGruppenbestellungEntry(deleteTarget.id);
    } else {
      await LivingAppsService.deleteMeineBestellungEntry(deleteTarget.id);
    }
    setDeleteTarget(null);
    fetchAll();
  };

  const statusBadge = (status?: { key: string; label: string }) => {
    if (!status) return null;
    const map: Record<string, string> = {
      offen: 'bg-green-500/10 text-green-700 border-green-200',
      abgeschlossen: 'bg-blue-500/10 text-blue-700 border-blue-200',
      storniert: 'bg-red-500/10 text-red-700 border-red-200',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${map[status.key] ?? 'bg-muted text-muted-foreground border-border'}`}>
        {status.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI-Zeile */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Bestellrunden"
          value={String(gruppenbestellung.length)}
          description="Gesamt"
          icon={<IconShoppingCart size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offen"
          value={String(offeneBestellungen.length)}
          description="Aktive Runden"
          icon={<IconClock size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teilnahmen"
          value={String(meineBestellung.length)}
          description="Bestellungen"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Restaurants"
          value={String(restaurant.length)}
          description="Verfügbar"
          icon={<IconBuildingStore size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Hauptbereich: Bestellrunden + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Linke Spalte: Bestellrunden-Liste */}
        <div className="lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Bestellrunden</h2>
            <Button size="sm" onClick={() => { setEditGruppe(null); setGruppenDialog(true); }}>
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Neue Runde</span>
              <span className="sm:hidden">Neu</span>
            </Button>
          </div>

          {enrichedGruppenbestellung.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 flex flex-col items-center gap-3 text-center">
              <IconShoppingCart size={36} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground">Noch keine Bestellrunden. Starte jetzt eine!</p>
              <Button size="sm" variant="outline" onClick={() => { setEditGruppe(null); setGruppenDialog(true); }}>
                <IconPlus size={14} className="mr-1 shrink-0" />Runde erstellen
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {enrichedGruppenbestellung.map(g => (
                <div
                  key={g.record_id}
                  onClick={() => setSelectedBestellungId(g.record_id)}
                  className={`rounded-2xl border p-3 cursor-pointer transition-all ${
                    activeId === g.record_id
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border bg-card hover:border-primary/40 hover:bg-accent/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{g.fields.bestellung_titel || 'Unbenannte Runde'}</p>
                      <p className="text-xs text-muted-foreground truncate">{g.restaurant_auswahlName || '—'}</p>
                      {g.fields.bestellfrist && (
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <IconClock size={11} className="shrink-0" />
                          Frist: {formatDate(g.fields.bestellfrist)}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {statusBadge(g.fields.status)}
                      <div className="flex gap-1 mt-1">
                        <button
                          onClick={e => { e.stopPropagation(); setEditGruppe(g); setGruppenDialog(true); }}
                          className="p-1 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                          title="Bearbeiten"
                        >
                          <IconChefHat size={13} />
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteTarget({ type: 'gruppe', id: g.record_id }); }}
                          className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          title="Löschen"
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rechte Spalte: Menü + Bestellungen */}
        <div className="lg:col-span-2 space-y-4">
          {selectedBestellung ? (
            <>
              {/* Bestellrunden-Header */}
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start gap-3 justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-semibold text-foreground truncate">
                        {selectedBestellung.fields.bestellung_titel || 'Unbenannte Runde'}
                      </h2>
                      {statusBadge(selectedBestellung.fields.status)}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{selectedBestellung.restaurant_auswahlName || 'Kein Restaurant gewählt'}</p>
                    {selectedBestellung.fields.hinweise && (
                      <p className="text-xs text-muted-foreground mt-1 italic">{selectedBestellung.fields.hinweise}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0 text-xs text-muted-foreground">
                    {selectedBestellung.fields.bestelldatum && (
                      <span className="flex items-center gap-1"><IconClock size={11} />Bestellung: {formatDate(selectedBestellung.fields.bestelldatum)}</span>
                    )}
                    {selectedBestellung.fields.bestellfrist && (
                      <span className="flex items-center gap-1"><IconClock size={11} />Frist: {formatDate(selectedBestellung.fields.bestellfrist)}</span>
                    )}
                    {selectedBestellung.fields.organisator_vorname && (
                      <span className="flex items-center gap-1">
                        <IconUsers size={11} />
                        {selectedBestellung.fields.organisator_vorname} {selectedBestellung.fields.organisator_nachname}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Menü-Auswahl */}
              <div>
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <IconChefHat size={15} className="text-muted-foreground shrink-0" />
                    Speisekarte
                  </h3>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <IconFilter size={13} className="text-muted-foreground shrink-0" />
                    <button
                      onClick={() => setKategorieFilter('alle')}
                      className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${kategorieFilter === 'alle' ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border text-muted-foreground hover:border-primary/40'}`}
                    >
                      Alle
                    </button>
                    {kategorieOptions.map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => setKategorieFilter(opt.key)}
                        className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${kategorieFilter === opt.key ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border text-muted-foreground hover:border-primary/40'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {gefiltertesMenu.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    Keine Gerichte gefunden.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {gefiltertesMenu.map((item: EnrichedSpeisekarte) => (
                      <div
                        key={item.record_id}
                        className="rounded-2xl border border-border bg-card p-3 flex items-start justify-between gap-2 hover:border-primary/40 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{item.fields.gericht_name}</p>
                          {item.fields.gericht_beschreibung && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{item.fields.gericht_beschreibung}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            {item.fields.kategorie && (
                              <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full text-muted-foreground">{item.fields.kategorie.label}</span>
                            )}
                            {item.fields.allergene && (
                              <span className="text-xs text-muted-foreground truncate max-w-[120px]" title={item.fields.allergene}>{item.fields.allergene}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                            {item.fields.preis != null ? formatCurrency(item.fields.preis) : '—'}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7 px-2"
                            onClick={() => {
                              const gOpt = LOOKUP_OPTIONS['gruppenbestellung']?.['status']?.find(o => o.key === 'offen');
                              void gOpt;
                              setEditMeine(null);
                              // Pre-fill with this item & active group order
                              setMeineDialog(true);
                            }}
                          >
                            <IconPlus size={12} className="mr-1 shrink-0" />Bestellen
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bestellungen für diese Runde */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <IconReceipt size={15} className="text-muted-foreground shrink-0" />
                    Teilnehmer-Bestellungen
                    {bestellungenFuerAktive.length > 0 && (
                      <Badge variant="secondary" className="ml-1 text-xs">{bestellungenFuerAktive.length}</Badge>
                    )}
                  </h3>
                  <Button size="sm" variant="outline" onClick={() => { setEditMeine(null); setMeineDialog(true); }}>
                    <IconPlus size={14} className="mr-1 shrink-0" />
                    <span className="hidden sm:inline">Bestellung hinzufügen</span>
                    <span className="sm:hidden">Hinzufügen</span>
                  </Button>
                </div>

                {bestellungenFuerAktive.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    Noch keine Bestellungen für diese Runde.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">Teilnehmer</th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground hidden sm:table-cell">Gericht</th>
                          <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Menge</th>
                          <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground">Betrag</th>
                          <th className="text-right px-3 py-2 text-xs font-medium text-muted-foreground hidden sm:table-cell">Zahlung</th>
                          <th className="px-3 py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {bestellungenFuerAktive.map((b: EnrichedMeineBestellung) => (
                          <tr key={b.record_id} className="border-b border-border last:border-0 hover:bg-accent/20 transition-colors">
                            <td className="px-3 py-2">
                              <p className="font-medium text-foreground truncate max-w-[120px]">
                                {b.fields.teilnehmer_vorname} {b.fields.teilnehmer_nachname}
                              </p>
                              {b.fields.sonderwunsch && (
                                <p className="text-xs text-muted-foreground italic truncate max-w-[120px]">{b.fields.sonderwunsch}</p>
                              )}
                            </td>
                            <td className="px-3 py-2 hidden sm:table-cell text-muted-foreground truncate max-w-[160px]">
                              {b.menue_auswahlName || '—'}
                            </td>
                            <td className="px-3 py-2 text-right text-foreground">{b.fields.menge ?? 1}</td>
                            <td className="px-3 py-2 text-right font-medium text-foreground whitespace-nowrap">
                              {b.fields.zahlungsbetrag != null ? formatCurrency(b.fields.zahlungsbetrag) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right hidden sm:table-cell">
                              {b.fields.zahlungsart ? (
                                <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full text-muted-foreground">{b.fields.zahlungsart.label}</span>
                              ) : '—'}
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => { setEditMeine(b); setMeineDialog(true); }}
                                  className="p-1 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                                  title="Bearbeiten"
                                >
                                  <IconReceipt size={13} />
                                </button>
                                <button
                                  onClick={() => setDeleteTarget({ type: 'meine', id: b.record_id })}
                                  className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                  title="Löschen"
                                >
                                  <IconTrash size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      {bestellungenFuerAktive.length > 1 && (
                        <tfoot>
                          <tr className="bg-muted/30 border-t border-border">
                            <td className="px-3 py-2 text-xs font-medium text-muted-foreground" colSpan={3}>Gesamt</td>
                            <td className="px-3 py-2 text-right text-sm font-semibold text-foreground whitespace-nowrap">
                              {formatCurrency(gesamtbetrag)}
                            </td>
                            <td colSpan={2}></td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-12 flex flex-col items-center gap-3 text-center">
              <IconShoppingCart size={48} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground">Wähle links eine Bestellrunde aus oder erstelle eine neue.</p>
            </div>
          )}
        </div>
      </div>

      {/* Dialoge */}
      <GruppenbestellungDialog
        open={gruppenDialog}
        onClose={() => { setGruppenDialog(false); setEditGruppe(null); }}
        onSubmit={async (fields) => {
          if (editGruppe) {
            await LivingAppsService.updateGruppenbestellungEntry(editGruppe.record_id, fields);
          } else {
            await LivingAppsService.createGruppenbestellungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editGruppe?.fields}
        restaurantList={restaurant}
        enablePhotoScan={AI_PHOTO_SCAN['Gruppenbestellung']}
      />

      <MeineBestellungDialog
        open={meineDialog}
        onClose={() => { setMeineDialog(false); setEditMeine(null); }}
        onSubmit={async (fields: MeineBestellung['fields']) => {
          const enriched = editMeine;
          if (enriched) {
            await LivingAppsService.updateMeineBestellungEntry(enriched.record_id, fields);
          } else {
            const defaultFields = { ...fields };
            if (activeId && !defaultFields.gruppenbestellung_auswahl) {
              defaultFields.gruppenbestellung_auswahl = createRecordUrl(APP_IDS.GRUPPENBESTELLUNG, activeId);
            }
            await LivingAppsService.createMeineBestellungEntry(defaultFields);
          }
          fetchAll();
        }}
        defaultValues={
          editMeine
            ? editMeine.fields
            : activeId
              ? { gruppenbestellung_auswahl: createRecordUrl(APP_IDS.GRUPPENBESTELLUNG, activeId) }
              : undefined
        }
        gruppenbestellungList={gruppenbestellung}
        speisekarteList={speisekarte}
        enablePhotoScan={AI_PHOTO_SCAN['MeineBestellung']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description="Möchtest du diesen Eintrag wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Skeleton className="h-64 rounded-2xl" />
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte lade die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktiere den Support.</p>}
    </div>
  );
}

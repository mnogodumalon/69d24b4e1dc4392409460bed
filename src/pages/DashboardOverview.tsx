import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichMeineBestellung, enrichGruppenbestellung } from '@/lib/enrich';
import type { EnrichedMeineBestellung, EnrichedGruppenbestellung } from '@/types/enriched';
import type { MeineBestellung, Gruppenbestellung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { GruppenbestellungDialog } from '@/components/dialogs/GruppenbestellungDialog';
import { MeineBestellungDialog } from '@/components/dialogs/MeineBestellungDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconUsers, IconShoppingBag,
  IconToolsKitchen2Off, IconChevronRight, IconClock, IconBuildingStore,
  IconCurrencyEuro,
} from '@tabler/icons-react';

const APPGROUP_ID = '69d24b4e1dc4392409460bed';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    speisekarte, restaurant, meineBestellung, gruppenbestellung,
    speisekarteMap, restaurantMap, gruppenbestellungMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedMeineBestellung = enrichMeineBestellung(meineBestellung, { gruppenbestellungMap, speisekarteMap });
  const enrichedGruppenbestellung = enrichGruppenbestellung(gruppenbestellung, { restaurantMap });

  // All hooks before any early returns
  const [selectedGruppenbestellungId, setSelectedGruppenbestellungId] = useState<string | null>(null);

  const [gruppenDialogOpen, setGruppenDialogOpen] = useState(false);
  const [editGruppe, setEditGruppe] = useState<EnrichedGruppenbestellung | null>(null);
  const [deleteGruppe, setDeleteGruppe] = useState<EnrichedGruppenbestellung | null>(null);

  const [bestellungDialogOpen, setBestellungDialogOpen] = useState(false);
  const [editBestellung, setEditBestellung] = useState<EnrichedMeineBestellung | null>(null);
  const [deleteBestellung, setDeleteBestellung] = useState<EnrichedMeineBestellung | null>(null);

  const selectedGruppe = useMemo(() =>
    enrichedGruppenbestellung.find(g => g.record_id === selectedGruppenbestellungId) ?? null,
    [enrichedGruppenbestellung, selectedGruppenbestellungId]
  );

  const bestellungenForSelected = useMemo(() =>
    enrichedMeineBestellung.filter(b => {
      if (!selectedGruppenbestellungId) return false;
      const url = b.fields.gruppenbestellung_auswahl ?? '';
      return url.endsWith(selectedGruppenbestellungId);
    }),
    [enrichedMeineBestellung, selectedGruppenbestellungId]
  );

  const totalBetrag = useMemo(() =>
    bestellungenForSelected.reduce((sum, b) => sum + (b.fields.zahlungsbetrag ?? 0), 0),
    [bestellungenForSelected]
  );

  const offeneBestellungen = useMemo(() =>
    enrichedGruppenbestellung.filter(g => g.fields.status?.key === 'offen').length,
    [enrichedGruppenbestellung]
  );

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const statusColor = (key?: string) => {
    if (key === 'offen') return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
    if (key === 'abgeschlossen') return 'bg-green-500/10 text-green-700 dark:text-green-400';
    if (key === 'storniert') return 'bg-red-500/10 text-red-700 dark:text-red-400';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Bestellrunden"
          value={String(gruppenbestellung.length)}
          description="Gesamt"
          icon={<IconShoppingBag size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offen"
          value={String(offeneBestellungen)}
          description="Aktive Runden"
          icon={<IconClock size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teilnehmer"
          value={String(meineBestellung.length)}
          description="Bestellungen gesamt"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Restaurants"
          value={String(restaurant.length)}
          description="Verfügbar"
          icon={<IconBuildingStore size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Master: Gruppenbestellungen */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Bestellrunden</h2>
            <Button size="sm" onClick={() => { setEditGruppe(null); setGruppenDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Neue Runde</span>
              <span className="sm:hidden">Neu</span>
            </Button>
          </div>

          {enrichedGruppenbestellung.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border border-dashed border-border">
              <IconToolsKitchen2Off size={40} stroke={1.5} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground text-center">Noch keine Bestellrunden vorhanden.</p>
              <Button size="sm" variant="outline" onClick={() => { setEditGruppe(null); setGruppenDialogOpen(true); }}>
                <IconPlus size={14} className="mr-1" />Erste Runde erstellen
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {enrichedGruppenbestellung.map(gruppe => {
                const isSelected = gruppe.record_id === selectedGruppenbestellungId;
                const count = enrichedMeineBestellung.filter(b => (b.fields.gruppenbestellung_auswahl ?? '').endsWith(gruppe.record_id)).length;
                return (
                  <div
                    key={gruppe.record_id}
                    onClick={() => setSelectedGruppenbestellungId(isSelected ? null : gruppe.record_id)}
                    className={`cursor-pointer rounded-xl border p-4 transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border bg-card hover:border-primary/40 hover:bg-accent/30'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm truncate text-foreground">
                            {gruppe.fields.bestellung_titel ?? '(Kein Titel)'}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(gruppe.fields.status?.key)}`}>
                            {gruppe.fields.status?.label ?? '–'}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                          {gruppe.restaurant_auswahlName && (
                            <span className="truncate">{gruppe.restaurant_auswahlName}</span>
                          )}
                          {gruppe.fields.bestellfrist && (
                            <span>Frist: {formatDate(gruppe.fields.bestellfrist)}</span>
                          )}
                          <span>{count} Bestellung{count !== 1 ? 'en' : ''}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={e => { e.stopPropagation(); setEditGruppe(gruppe); setGruppenDialogOpen(true); }}
                          className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                          aria-label="Bearbeiten"
                        >
                          <IconPencil size={14} />
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteGruppe(gruppe); }}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          aria-label="Löschen"
                        >
                          <IconTrash size={14} />
                        </button>
                        <IconChevronRight size={14} className={`text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail: Bestellungen der ausgewählten Runde */}
        <div className="lg:col-span-3 flex flex-col gap-3">
          {!selectedGruppe ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 rounded-2xl border border-dashed border-border h-full">
              <IconChevronRight size={40} stroke={1.5} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground text-center max-w-xs">
                Wähle links eine Bestellrunde aus, um die Teilnehmerbestellungen zu sehen.
              </p>
            </div>
          ) : (
            <>
              {/* Detail Header */}
              <div className="flex items-start justify-between flex-wrap gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-foreground truncate">
                    {selectedGruppe.fields.bestellung_titel ?? 'Bestellrunde'}
                  </h2>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
                    {selectedGruppe.restaurant_auswahlName && <span>{selectedGruppe.restaurant_auswahlName}</span>}
                    {selectedGruppe.fields.bestelldatum && <span>Bestelldatum: {formatDate(selectedGruppe.fields.bestelldatum)}</span>}
                    {selectedGruppe.fields.organisator_vorname && (
                      <span>Org.: {selectedGruppe.fields.organisator_vorname} {selectedGruppe.fields.organisator_nachname}</span>
                    )}
                  </div>
                  {selectedGruppe.fields.hinweise && (
                    <p className="mt-1 text-xs text-muted-foreground italic line-clamp-2">{selectedGruppe.fields.hinweise}</p>
                  )}
                </div>
                <Button
                  size="sm"
                  onClick={() => { setEditBestellung(null); setBestellungDialogOpen(true); }}
                >
                  <IconPlus size={14} className="mr-1 shrink-0" />Bestellung hinzufügen
                </Button>
              </div>

              {/* Summary */}
              {bestellungenForSelected.length > 0 && (
                <div className="flex gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <IconUsers size={15} className="shrink-0" />
                    <span>{bestellungenForSelected.length} Teilnehmer</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <IconCurrencyEuro size={15} className="shrink-0" />
                    <span>Gesamt: <strong className="text-foreground">{formatCurrency(totalBetrag)}</strong></span>
                  </div>
                </div>
              )}

              {/* Bestellungen */}
              {bestellungenForSelected.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border border-dashed border-border">
                  <IconUsers size={36} stroke={1.5} className="text-muted-foreground" />
                  <p className="text-sm text-muted-foreground text-center">Noch keine Bestellungen in dieser Runde.</p>
                  <Button size="sm" variant="outline" onClick={() => { setEditBestellung(null); setBestellungDialogOpen(true); }}>
                    <IconPlus size={14} className="mr-1" />Erste Bestellung hinzufügen
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40">
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Teilnehmer</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden sm:table-cell">Gericht</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden md:table-cell">Menge</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden md:table-cell">Betrag</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground hidden lg:table-cell">Zahlung</th>
                        <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Aktionen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bestellungenForSelected.map((b, idx) => (
                        <tr
                          key={b.record_id}
                          className={`border-b border-border last:border-0 ${idx % 2 === 0 ? '' : 'bg-muted/20'}`}
                        >
                          <td className="px-4 py-3">
                            <div className="font-medium text-foreground truncate max-w-[120px]">
                              {[b.fields.teilnehmer_vorname, b.fields.teilnehmer_nachname].filter(Boolean).join(' ') || '–'}
                            </div>
                            {b.fields.teilnehmer_email && (
                              <div className="text-xs text-muted-foreground truncate max-w-[120px]">{b.fields.teilnehmer_email}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            <div className="text-foreground truncate max-w-[160px]">{b.menue_auswahlName || '–'}</div>
                            {b.fields.sonderwunsch && (
                              <div className="text-xs text-muted-foreground italic truncate max-w-[160px]">{b.fields.sonderwunsch}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell text-foreground">
                            {b.fields.menge ?? '–'}
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell text-foreground">
                            {b.fields.zahlungsbetrag != null ? formatCurrency(b.fields.zahlungsbetrag) : '–'}
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell">
                            {b.fields.zahlungsart?.label ? (
                              <Badge variant="secondary" className="text-xs">{b.fields.zahlungsart.label}</Badge>
                            ) : '–'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => { setEditBestellung(b); setBestellungDialogOpen(true); }}
                                className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                                aria-label="Bearbeiten"
                              >
                                <IconPencil size={14} />
                              </button>
                              <button
                                onClick={() => setDeleteBestellung(b)}
                                className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                aria-label="Löschen"
                              >
                                <IconTrash size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Gruppenbestellung Dialog */}
      <GruppenbestellungDialog
        open={gruppenDialogOpen}
        onClose={() => { setGruppenDialogOpen(false); setEditGruppe(null); }}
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
        enablePhotoLocation={AI_PHOTO_LOCATION['Gruppenbestellung']}
      />

      {/* Bestellung Dialog */}
      <MeineBestellungDialog
        open={bestellungDialogOpen}
        onClose={() => { setBestellungDialogOpen(false); setEditBestellung(null); }}
        onSubmit={async (fields) => {
          // Pre-fill the Gruppenbestellung reference if creating new
          const finalFields: MeineBestellung['fields'] = { ...fields };
          if (!editBestellung && selectedGruppenbestellungId && !finalFields.gruppenbestellung_auswahl) {
            finalFields.gruppenbestellung_auswahl = createRecordUrl(APP_IDS.GRUPPENBESTELLUNG, selectedGruppenbestellungId);
          }
          if (editBestellung) {
            await LivingAppsService.updateMeineBestellungEntry(editBestellung.record_id, finalFields);
          } else {
            await LivingAppsService.createMeineBestellungEntry(finalFields);
          }
          fetchAll();
        }}
        defaultValues={editBestellung ? editBestellung.fields : (
          selectedGruppenbestellungId
            ? { gruppenbestellung_auswahl: createRecordUrl(APP_IDS.GRUPPENBESTELLUNG, selectedGruppenbestellungId) }
            : undefined
        )}
        gruppenbestellungList={gruppenbestellung}
        speisekarteList={speisekarte}
        enablePhotoScan={AI_PHOTO_SCAN['MeineBestellung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['MeineBestellung']}
      />

      {/* Delete Gruppenbestellung */}
      <ConfirmDialog
        open={!!deleteGruppe}
        title="Bestellrunde löschen"
        description={`Möchtest du die Runde "${deleteGruppe?.fields.bestellung_titel ?? ''}" wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteGruppe) return;
          await LivingAppsService.deleteGruppenbestellungEntry(deleteGruppe.record_id);
          if (selectedGruppenbestellungId === deleteGruppe.record_id) setSelectedGruppenbestellungId(null);
          setDeleteGruppe(null);
          fetchAll();
        }}
        onClose={() => setDeleteGruppe(null)}
      />

      {/* Delete Bestellung */}
      <ConfirmDialog
        open={!!deleteBestellung}
        title="Bestellung löschen"
        description={`Möchtest du die Bestellung von "${[deleteBestellung?.fields.teilnehmer_vorname, deleteBestellung?.fields.teilnehmer_nachname].filter(Boolean).join(' ') || 'diesem Teilnehmer'}" wirklich löschen?`}
        onConfirm={async () => {
          if (!deleteBestellung) return;
          await LivingAppsService.deleteMeineBestellungEntry(deleteBestellung.record_id);
          setDeleteBestellung(null);
          fetchAll();
        }}
        onClose={() => setDeleteBestellung(null)}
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
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-24" />
          </div>
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
        <div className="lg:col-span-3">
          <Skeleton className="h-64 rounded-xl" />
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

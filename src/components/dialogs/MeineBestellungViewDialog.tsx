import type { MeineBestellung, Gruppenbestellung, Speisekarte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface MeineBestellungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: MeineBestellung | null;
  onEdit: (record: MeineBestellung) => void;
  gruppenbestellungList: Gruppenbestellung[];
  speisekarteList: Speisekarte[];
}

export function MeineBestellungViewDialog({ open, onClose, record, onEdit, gruppenbestellungList, speisekarteList }: MeineBestellungViewDialogProps) {
  function getGruppenbestellungDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return gruppenbestellungList.find(r => r.record_id === id)?.fields.bestellung_titel ?? '—';
  }

  function getSpeisekarteDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return speisekarteList.find(r => r.record_id === id)?.fields.gericht_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Meine Bestellung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname</Label>
            <p className="text-sm">{record.fields.teilnehmer_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname</Label>
            <p className="text-sm">{record.fields.teilnehmer_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">E-Mail-Adresse</Label>
            <p className="text-sm">{record.fields.teilnehmer_email ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bestellrunde</Label>
            <p className="text-sm">{getGruppenbestellungDisplayName(record.fields.gruppenbestellung_auswahl)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ausgewähltes Gericht / Getränk</Label>
            <p className="text-sm">{getSpeisekarteDisplayName(record.fields.menue_auswahl)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Anzahl / Menge</Label>
            <p className="text-sm">{record.fields.menge ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Sonderwünsche / Anmerkungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.sonderwunsch ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Geschätzter Betrag (€)</Label>
            <p className="text-sm">{record.fields.zahlungsbetrag ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zahlungsart</Label>
            <Badge variant="secondary">{record.fields.zahlungsart?.label ?? '—'}</Badge>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
import type { Gruppenbestellung, Restaurant } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface GruppenbestellungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Gruppenbestellung | null;
  onEdit: (record: Gruppenbestellung) => void;
  restaurantList: Restaurant[];
}

export function GruppenbestellungViewDialog({ open, onClose, record, onEdit, restaurantList }: GruppenbestellungViewDialogProps) {
  function getRestaurantDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return restaurantList.find(r => r.record_id === id)?.fields.restaurant_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gruppenbestellung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Titel der Bestellrunde</Label>
            <p className="text-sm">{record.fields.bestellung_titel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Restaurant</Label>
            <p className="text-sm">{getRestaurantDisplayName(record.fields.restaurant_auswahl)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bestelldatum und -uhrzeit</Label>
            <p className="text-sm">{formatDate(record.fields.bestelldatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Bestellfrist (bis wann können Bestellungen eingehen)</Label>
            <p className="text-sm">{formatDate(record.fields.bestellfrist)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname des Organisators</Label>
            <p className="text-sm">{record.fields.organisator_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname des Organisators</Label>
            <p className="text-sm">{record.fields.organisator_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">E-Mail des Organisators</Label>
            <p className="text-sm">{record.fields.organisator_email ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Status der Bestellung</Label>
            <Badge variant="secondary">{record.fields.status?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Hinweise für Teilnehmer</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.hinweise ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
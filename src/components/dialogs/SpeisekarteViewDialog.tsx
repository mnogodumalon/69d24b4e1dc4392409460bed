import type { Speisekarte, Restaurant } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface SpeisekarteViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Speisekarte | null;
  onEdit: (record: Speisekarte) => void;
  restaurantList: Restaurant[];
}

export function SpeisekarteViewDialog({ open, onClose, record, onEdit, restaurantList }: SpeisekarteViewDialogProps) {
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
          <DialogTitle>Speisekarte anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Restaurant</Label>
            <p className="text-sm">{getRestaurantDisplayName(record.fields.restaurant)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Name des Gerichts / Getränks</Label>
            <p className="text-sm">{record.fields.gericht_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.gericht_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kategorie</Label>
            <Badge variant="secondary">{record.fields.kategorie?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Preis (€)</Label>
            <p className="text-sm">{record.fields.preis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Allergene / Hinweise</Label>
            <p className="text-sm">{record.fields.allergene ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorspeise</Label>
            <Badge variant="secondary">{record.fields.vorspeise_auswahl?.label ?? '—'}</Badge>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
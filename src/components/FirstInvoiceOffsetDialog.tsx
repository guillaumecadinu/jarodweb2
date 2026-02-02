import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Hash, Info, ArrowRight } from 'lucide-react';

interface FirstInvoiceOffsetDialogProps {
  open: boolean;
  onConfirm: (offset: number) => void;
  onCancel: () => void;
}

export function FirstInvoiceOffsetDialog({ open, onConfirm, onCancel }: FirstInvoiceOffsetDialogProps) {
  const [offset, setOffset] = useState<number>(0);

  const handleConfirm = () => {
    onConfirm(offset);
  };

  const handleSkip = () => {
    onConfirm(0); // Start from 1
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Hash className="w-5 h-5 text-primary" />
            Première facture
          </DialogTitle>
          <DialogDescription>
            C'est votre première facture archivée. Souhaitez-vous commencer à un numéro spécifique ?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="p-4 bg-muted/50 rounded-xl border border-border">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium mb-1">Migration depuis un autre logiciel ?</p>
                <p className="text-muted-foreground">
                  Si vous aviez des factures numérotées (ex: FAC-2025-12-0042), 
                  entrez le dernier numéro utilisé (42) pour continuer la séquence.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="invoice-offset" className="text-sm">
              Dernier numéro de facture utilisé
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="invoice-offset"
                type="number"
                min="0"
                value={offset || ''}
                onChange={(e) => setOffset(parseInt(e.target.value) || 0)}
                placeholder="0"
                className="w-32"
              />
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Prochaine facture : <strong className="text-foreground">FAC-...-{String(offset + 1).padStart(4, '0')}</strong>
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="flex gap-2 sm:gap-2">
          <Button variant="outline" onClick={handleSkip}>
            Commencer à 1
          </Button>
          <Button onClick={handleConfirm} className="bg-primary">
            Confirmer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

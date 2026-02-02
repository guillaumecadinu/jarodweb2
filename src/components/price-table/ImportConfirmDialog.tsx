import React from 'react';
import { PriceTableEntry } from '@/types/billing';
import { Plus, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

export interface ImportChanges {
  added: PriceTableEntry[];
  removed: PriceTableEntry[];
  modified: { article: string; oldPrice: number; newPrice: number }[];
}

interface ImportConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  changes: ImportChanges | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ImportConfirmDialog({ 
  open, 
  onOpenChange, 
  changes, 
  onConfirm, 
  onCancel 
}: ImportConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning" />
            Confirmer l'import
          </DialogTitle>
          <DialogDescription>
            Vérifiez les modifications avant de valider.
          </DialogDescription>
        </DialogHeader>

        {changes && (
          <ScrollArea className="max-h-[300px] pr-4">
            <div className="space-y-4">
              {/* Added articles */}
              {changes.added.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-success flex items-center gap-2 mb-2">
                    <Plus className="w-4 h-4" />
                    Articles ajoutés ({changes.added.length})
                  </h4>
                  <div className="space-y-1">
                    {changes.added.map((item, i) => (
                      <div key={i} className="text-sm bg-success/10 text-success px-3 py-1.5 rounded flex justify-between">
                        <span className="font-mono">{item.article}</span>
                        <span>{item.priceHT.toFixed(2)} €</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Removed articles */}
              {changes.removed.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-destructive flex items-center gap-2 mb-2">
                    <Trash2 className="w-4 h-4" />
                    Articles supprimés ({changes.removed.length})
                  </h4>
                  <div className="space-y-1">
                    {changes.removed.map((item, i) => (
                      <div key={i} className="text-sm bg-destructive/10 text-destructive px-3 py-1.5 rounded flex justify-between">
                        <span className="font-mono">{item.article}</span>
                        <span>{item.priceHT.toFixed(2)} €</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Modified articles */}
              {changes.modified.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-warning flex items-center gap-2 mb-2">
                    <Edit2 className="w-4 h-4" />
                    Prix modifiés ({changes.modified.length})
                  </h4>
                  <div className="space-y-1">
                    {changes.modified.map((item, i) => (
                      <div key={i} className="text-sm bg-warning/10 text-warning px-3 py-1.5 rounded flex justify-between items-center">
                        <span className="font-mono">{item.article}</span>
                        <span>
                          <span className="line-through opacity-60">{item.oldPrice.toFixed(2)} €</span>
                          {' → '}
                          <span className="font-medium">{item.newPrice.toFixed(2)} €</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {changes.added.length === 0 && changes.removed.length === 0 && changes.modified.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Aucune modification détectée
                </p>
              )}
            </div>
          </ScrollArea>
        )}

        <DialogFooter className="gap-2 sm:gap-0 pt-4">
          <Button variant="outline" onClick={onCancel}>
            Annuler
          </Button>
          <Button onClick={onConfirm}>
            Confirmer l'import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar, ChevronLeft, ChevronRight, Check } from 'lucide-react';

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

interface WorkPeriodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPeriod?: string;
  onConfirm: (period: string) => void;
}

export function WorkPeriodDialog({ 
  open, 
  onOpenChange, 
  currentPeriod,
  onConfirm 
}: WorkPeriodDialogProps) {
  const currentDate = new Date();
  
  const [selectedYear, setSelectedYear] = useState(() => {
    if (currentPeriod) {
      const parts = currentPeriod.split(' ');
      if (parts.length === 2) {
        const year = parseInt(parts[1]);
        if (!isNaN(year)) return year;
      }
    }
    return currentDate.getFullYear();
  });

  const [selectedMonth, setSelectedMonth] = useState(() => {
    if (currentPeriod) {
      const monthIndex = MONTHS_FR.findIndex(m => currentPeriod.startsWith(m));
      if (monthIndex >= 0) return monthIndex;
    }
    return currentDate.getMonth();
  });

  const handleConfirm = () => {
    const period = `${MONTHS_FR[selectedMonth]} ${selectedYear}`;
    onConfirm(period);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Modifier la période de travaux
          </DialogTitle>
          <DialogDescription>
            Sélectionnez le mois et l'année pour les documents.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Year navigation */}
          <div className="flex items-center justify-between bg-muted/50 rounded-lg p-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setSelectedYear(y => y - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="font-bold text-lg">{selectedYear}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setSelectedYear(y => y + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Month grid */}
          <div className="grid grid-cols-3 gap-2">
            {MONTHS_FR.map((month, index) => (
              <Button
                key={month}
                variant={selectedMonth === index ? 'default' : 'outline'}
                size="sm"
                className={selectedMonth === index ? 'bg-primary text-primary-foreground' : ''}
                onClick={() => setSelectedMonth(index)}
              >
                {month.substring(0, 4)}
              </Button>
            ))}
          </div>

          {/* Preview */}
          <div className="bg-primary/5 rounded-lg p-3 text-center">
            <p className="text-sm text-muted-foreground">Période sélectionnée</p>
            <p className="font-semibold text-primary">{MONTHS_FR[selectedMonth]} {selectedYear}</p>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
            Annuler
          </Button>
          <Button onClick={handleConfirm} className="flex-1">
            <Check className="w-4 h-4 mr-2" />
            Confirmer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
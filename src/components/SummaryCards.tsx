import React from 'react';
import { BillingSummary } from '@/types/billing';
import { FileCheck, Euro, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface SummaryCardsProps {
  summary: BillingSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
      <div className="card-stat animate-fade-in !p-3 sm:!p-6">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <FileCheck className="w-4 h-4 sm:w-6 sm:h-6 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-sm text-muted-foreground truncate">Attachements</p>
            <p className="text-lg sm:text-2xl font-bold text-foreground">{summary.totalInterventions}</p>
          </div>
        </div>
      </div>

      <div className="card-stat animate-fade-in !p-3 sm:!p-6" style={{ animationDelay: '0.1s' }}>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-success/10 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-6 sm:h-6 text-success" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-sm text-muted-foreground truncate">Facturables</p>
            <p className="text-lg sm:text-2xl font-bold text-foreground">{summary.interventionsFacturables}</p>
          </div>
        </div>
      </div>

      <div className="card-stat animate-fade-in !p-3 sm:!p-6" style={{ animationDelay: '0.2s' }}>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Euro className="w-4 h-4 sm:w-6 sm:h-6 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-sm text-muted-foreground truncate">Total HT</p>
            <p className="text-lg sm:text-2xl font-bold text-foreground">{summary.totalHT.toFixed(2)} €</p>
          </div>
        </div>
      </div>

      <div className="card-stat animate-fade-in !p-3 sm:!p-6" style={{ animationDelay: '0.3s' }}>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className={`w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 ${
            summary.hasErrors ? 'bg-destructive/10' : 'bg-success/10'
          }`}>
            {summary.hasErrors ? (
              <AlertTriangle className="w-4 h-4 sm:w-6 sm:h-6 text-destructive" />
            ) : (
              <CheckCircle2 className="w-4 h-4 sm:w-6 sm:h-6 text-success" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-sm text-muted-foreground truncate">Erreurs</p>
            <p className={`text-lg sm:text-2xl font-bold ${
              summary.hasErrors ? 'text-destructive' : 'text-success'
            }`}>
              {summary.errorCount}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

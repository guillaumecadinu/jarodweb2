import React from 'react';
import { Sector } from '@/types/billing';

interface SectorFilterProps {
  value: Sector | 'all';
  onChange: (value: Sector | 'all') => void;
}

export function SectorFilter({ value, onChange }: SectorFilterProps) {
  return (
    <div data-tour="filter-sector" className="flex gap-1 border border-border rounded-lg p-1 bg-muted/30 w-full sm:w-auto">
      <button
        onClick={() => onChange('all')}
        className={`flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 rounded text-xs font-medium transition-colors touch-manipulation ${
          value === 'all' 
            ? 'bg-primary text-primary-foreground' 
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        Tous
      </button>
      <button
        onClick={() => onChange('cuivre')}
        className={`flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 rounded text-xs font-medium transition-colors touch-manipulation ${
          value === 'cuivre' 
            ? 'bg-sector-copper/10 text-sector-copper' 
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        Cuivre
      </button>
      <button
        onClick={() => onChange('fibre')}
        className={`flex-1 sm:flex-initial px-3 py-2 sm:py-1.5 rounded text-xs font-medium transition-colors touch-manipulation ${
          value === 'fibre' 
            ? 'bg-sector-fiber/10 text-sector-fiber' 
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        Fibre
      </button>
    </div>
  );
}

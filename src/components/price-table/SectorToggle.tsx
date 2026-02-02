import React from 'react';
import { Sector } from '@/types/billing';

interface SectorToggleProps {
  value: Sector;
  onChange: (value: Sector) => void;
  size?: 'sm' | 'md';
}

export function SectorToggle({ value, onChange, size = 'sm' }: SectorToggleProps) {
  const sizeClasses = size === 'sm' 
    ? 'px-1.5 py-1 text-[10px]' 
    : 'px-3 py-2 text-xs';
  
  return (
    <div className="flex gap-0.5">
      <button
        type="button"
        onClick={() => onChange('cuivre')}
        className={`${sizeClasses} rounded-l font-bold transition-colors ${
          value === 'cuivre'
            ? 'bg-sector-copper/10 text-sector-copper border border-sector-copper/30'
            : 'bg-muted text-muted-foreground border border-border'
        }`}
      >
        Cu
      </button>
      <button
        type="button"
        onClick={() => onChange('fibre')}
        className={`${sizeClasses} rounded-r font-bold transition-colors ${
          value === 'fibre'
            ? 'bg-sector-fiber/10 text-sector-fiber border border-sector-fiber/30'
            : 'bg-muted text-muted-foreground border border-border'
        }`}
      >
        Fi
      </button>
    </div>
  );
}

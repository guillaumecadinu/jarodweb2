import React from 'react';
import { Sector } from '@/types/billing';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const SECTOR_LABELS: Record<Sector, string> = {
  cuivre: 'Cuivre Lot 2',
  fibre: 'Fibre Lot 1',
};

interface SectorBadgeProps {
  sector: Sector;
  size?: 'sm' | 'md' | 'lg';
  showTooltip?: boolean;
}

export function SectorBadge({ sector, size = 'sm', showTooltip = true }: SectorBadgeProps) {
  const isFiber = sector === 'fibre';
  
  const sizeClasses = {
    sm: 'px-1.5 py-0.5 text-[10px]',
    md: 'px-2 py-1 text-xs',
    lg: 'w-12 h-10 text-[9px] leading-tight',
  };
  
  const baseClasses = `rounded font-bold transition-colors ${
    isFiber 
      ? 'bg-sector-fiber/10 text-sector-fiber' 
      : 'bg-sector-copper/10 text-sector-copper'
  }`;
  
  const badge = size === 'lg' ? (
    <div className={`${baseClasses} ${sizeClasses[size]} rounded-lg flex items-center justify-center text-center cursor-help`}>
      {isFiber ? 'Fi\nL1' : 'Cu\nL2'}
    </div>
  ) : (
    <span className={`inline-flex ${baseClasses} ${sizeClasses[size]} cursor-help`}>
      {isFiber ? 'Fi' : 'Cu'}
    </span>
  );
  
  if (!showTooltip) return badge;
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {badge}
        </TooltipTrigger>
        <TooltipContent>
          <p>{SECTOR_LABELS[sector]}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export { SECTOR_LABELS };

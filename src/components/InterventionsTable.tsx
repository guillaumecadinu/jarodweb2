import React, { useMemo } from 'react';
import { InterventionLine } from '@/types/billing';
import { isValidStatus } from '@/lib/csvParser';
import { CheckCircle2, XCircle, MinusCircle, Link2 } from 'lucide-react';

interface InterventionsTableProps {
  interventions: InterventionLine[];
  percentageCuivre: number;
  percentageFibre: number;
}

const SECTOR_COLORS = {
  cuivre: { bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-500/30' },
  fibre: { bg: 'bg-sky-500/10', text: 'text-sky-600', border: 'border-sky-500/30' },
};

// Palette de couleurs pour les groupes de ND
const GROUP_COLORS = [
  'bg-violet-500',
  'bg-emerald-500',
  'bg-rose-500',
  'bg-cyan-500',
  'bg-orange-500',
  'bg-indigo-500',
  'bg-teal-500',
  'bg-pink-500',
];

export function InterventionsTable({ interventions, percentageCuivre, percentageFibre }: InterventionsTableProps) {
  const applyPercentage = (price: number | null, sector: string | null) => {
    if (price === null) return null;
    const pct = sector === 'fibre' ? percentageFibre : percentageCuivre;
    return price * (pct / 100);
  };

  const getPercentageLabel = (sector: string | null) => {
    return sector === 'fibre' ? percentageFibre : percentageCuivre;
  };

  // Calculer les groupes de ND (ND apparaissant plus d'une fois)
  const ndGroups = useMemo(() => {
    const ndCount: Record<string, number> = {};
    interventions.forEach(line => {
      if (line.nd) {
        ndCount[line.nd] = (ndCount[line.nd] || 0) + 1;
      }
    });
    
    // Garder uniquement les ND avec plus d'une occurrence
    const multiNds = Object.entries(ndCount)
      .filter(([_, count]) => count > 1)
      .map(([nd]) => nd);
    
    // Assigner une couleur à chaque groupe
    const colorMap: Record<string, number> = {};
    multiNds.forEach((nd, index) => {
      colorMap[nd] = index % GROUP_COLORS.length;
    });
    
    return colorMap;
  }, [interventions]);

  // Vérifier si une ligne est la première de son groupe ND
  const isFirstInGroup = (index: number, nd: string | undefined) => {
    if (!nd || !(nd in ndGroups)) return false;
    // Chercher en arrière pour voir si c'est la première occurrence
    for (let i = 0; i < index; i++) {
      if (interventions[i].nd === nd) return false;
    }
    return true;
  };

  // Compter combien de lignes dans un groupe ND
  const getGroupSize = (nd: string) => {
    return interventions.filter(line => line.nd === nd).length;
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden animate-fade-in">
      <div className="px-4 sm:px-6 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-gradient-to-b from-primary to-primary/50 rounded-full" />
          <h4 className="text-sm font-bold text-primary uppercase tracking-wide">
            Vos attachements Praxedo
            <span className="text-xs font-normal text-muted-foreground normal-case ml-2">({interventions.length})</span>
          </h4>
          {Object.keys(ndGroups).length > 0 && (
            <div className="flex items-center gap-1.5 ml-3 px-2 py-1 rounded-full bg-muted/50 text-muted-foreground">
              <Link2 className="w-3 h-3" />
              <span className="text-[10px] font-medium">{Object.keys(ndGroups).length} dossiers multi-articles</span>
            </div>
          )}
        </div>
      </div>

      {/* Version mobile : cartes empilées professionnelles */}
      <div className="block sm:hidden divide-y divide-border/50">
        {interventions.map((line, index) => {
          const isBillable = isValidStatus(line.statut);
          const sectorColor = line.sector ? SECTOR_COLORS[line.sector] : SECTOR_COLORS.cuivre;
          const hasGroup = line.nd && line.nd in ndGroups;
          const groupColorIndex = hasGroup ? ndGroups[line.nd!] : -1;
          const isFirst = hasGroup && isFirstInGroup(index, line.nd);
          
          return (
            <div 
              key={line.id} 
              className={`relative p-4 space-y-3 transition-colors ${
                !isBillable 
                  ? 'opacity-60 bg-muted/20' 
                  : index % 2 === 0 
                    ? 'bg-card' 
                    : 'bg-muted/20'
              }`}
            >
              {/* Barre de groupe colorée sur le côté gauche */}
              {hasGroup && (
                <div 
                  className={`absolute left-0 top-0 bottom-0 w-1 ${GROUP_COLORS[groupColorIndex]}`}
                />
              )}
              
              {/* Indicateur de groupe multi-articles */}
              {isFirst && (
                <div className={`flex items-center gap-1.5 mb-2 px-2 py-1 rounded-md text-white text-[10px] font-medium w-fit ${GROUP_COLORS[groupColorIndex]}`}>
                  <Link2 className="w-3 h-3" />
                  <span>{getGroupSize(line.nd!)} articles liés</span>
                </div>
              )}
              
              {/* Header row with article and status icon */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`font-mono text-sm font-semibold px-2.5 py-1 rounded-md shadow-sm ${
                    line.sector === 'fibre' 
                      ? 'bg-sky-100 text-sky-700 border border-sky-200' 
                      : 'bg-amber-100 text-amber-700 border border-amber-200'
                  }`}>
                    {line.extractedArticle || '—'}
                  </span>
                  {line.sector && (
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${sectorColor.bg} ${sectorColor.text} border ${sectorColor.border || 'border-transparent'}`}>
                      {line.sector === 'fibre' ? 'Fibre L1' : 'Cuivre L2'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!isBillable ? (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted text-muted-foreground">
                      <MinusCircle className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-medium">Ignoré</span>
                    </div>
                  ) : line.validationStatus === 'OK' ? (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-success/10 text-success">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-medium">OK</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-destructive/10 text-destructive">
                      <XCircle className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-medium">Erreur</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Info row */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <span className="font-mono bg-muted/50 px-2 py-0.5 rounded">OT: {line.numeroOT || '—'}</span>
                  <span className={`font-mono px-2 py-0.5 rounded ${hasGroup ? 'bg-muted font-semibold' : 'bg-muted/50'}`}>
                    ND: {line.nd || '—'}
                  </span>
                </div>
                <span className={`status-badge text-[10px] ${isBillable ? 'status-ok' : 'status-pending'}`}>
                  {line.statut?.slice(0, 15) || 'N/A'}
                </span>
              </div>
              
              {/* Price row */}
              {isBillable && line.priceHT !== null && (
                <div className="flex items-center justify-between pt-2 border-t border-border/40">
                  <div className="text-xs text-muted-foreground">
                    <span className="font-mono">{line.priceHT.toFixed(2)} €</span>
                    <span className="mx-1.5">→</span>
                  </div>
                  <div className={`text-base font-bold font-mono tabular-nums ${line.sector === 'fibre' ? 'text-sky-600' : 'text-amber-600'}`}>
                    {applyPercentage(line.priceHT, line.sector)?.toFixed(2)} €
                    <span className="text-[10px] font-normal ml-1.5 opacity-70">({getPercentageLabel(line.sector)}%)</span>
                  </div>
                </div>
              )}
              
              {/* Error message */}
              {line.validationStatus === 'ERREUR' && (
                <p className="text-[11px] text-destructive bg-destructive/10 px-3 py-2 rounded-md border border-destructive/20">
                  {line.errorMessage}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Version desktop : tableau classique */}
      <div className="hidden sm:block overflow-x-auto custom-scrollbar">
        <table className="data-table">
          <thead>
            <tr>
              <th className="w-[30px]"></th>
              <th className="w-[120px]">ND</th>
              <th className="w-[100px]">N° OT</th>
              <th className="w-[140px]">Statut source</th>
              <th className="w-[100px]">Article</th>
              <th className="w-[120px]">Secteur</th>
              <th className="w-[100px] text-right">Prix HT</th>
              <th className="w-[120px] text-right">Montant</th>
              <th className="w-[140px]">Validation</th>
            </tr>
          </thead>
          <tbody>
            {interventions.map((line, index) => {
              const isBillable = isValidStatus(line.statut);
              const sectorColor = line.sector ? SECTOR_COLORS[line.sector] : SECTOR_COLORS.cuivre;
              const hasGroup = line.nd && line.nd in ndGroups;
              const groupColorIndex = hasGroup ? ndGroups[line.nd!] : -1;
              const isFirst = hasGroup && isFirstInGroup(index, line.nd);
              const groupSize = hasGroup ? getGroupSize(line.nd!) : 0;
              
              return (
                <tr key={line.id} className={`${!isBillable ? 'opacity-50' : ''} ${hasGroup ? 'bg-muted/30' : ''}`}>
                  {/* Colonne indicateur de groupe */}
                  <td className="!p-0 !w-[30px] relative">
                    {hasGroup && (
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${GROUP_COLORS[groupColorIndex]}`} />
                    )}
                    {isFirst && (
                      <div 
                        className={`absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-5 rounded-full text-white text-[10px] font-bold ${GROUP_COLORS[groupColorIndex]}`}
                        title={`${groupSize} articles pour ce dossier`}
                      >
                        {groupSize}
                      </div>
                    )}
                  </td>
                  <td className={`font-mono ${hasGroup ? 'font-semibold' : ''}`}>
                    {line.nd || '-'}
                    {hasGroup && !isFirst && (
                      <span className="text-[10px] text-muted-foreground ml-1">↳</span>
                    )}
                  </td>
                  <td className="font-mono">{line.numeroOT || '-'}</td>
                  <td>
                    <span className={`status-badge ${
                      isBillable ? 'status-ok' : 'status-pending'
                    }`}>
                      {line.statut || 'N/A'}
                    </span>
                  </td>
                  <td className={`font-mono font-medium ${line.sector === 'fibre' ? 'text-sky-600' : 'text-amber-600'}`}>
                    {line.extractedArticle || (
                      <span className="text-muted-foreground italic">Vide</span>
                    )}
                  </td>
                  <td>
                    {line.sector ? (
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${sectorColor.bg} ${sectorColor.text}`}>
                        {line.sector === 'fibre' ? 'Fibre Lot 1' : 'Cuivre Lot 2'}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="text-right">
                    {line.priceHT !== null ? (
                      <span className="font-mono font-medium tabular-nums">{line.priceHT.toFixed(2)} €</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="text-right">
                    {applyPercentage(line.priceHT, line.sector) !== null ? (
                      <div className="flex flex-col items-end">
                        <span className={`font-mono font-semibold tabular-nums ${line.sector === 'fibre' ? 'text-sky-600' : 'text-amber-600'}`}>
                          {applyPercentage(line.priceHT, line.sector)!.toFixed(2)} €
                        </span>
                        <span className="text-[10px] text-muted-foreground">({getPercentageLabel(line.sector)}%)</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td>
                    {!isBillable ? (
                      <div className="flex items-center gap-2">
                        <MinusCircle className="w-4 h-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Ignoré</span>
                      </div>
                    ) : line.validationStatus === 'OK' ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-success" />
                        <span className="text-xs text-success font-medium">OK</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-destructive" />
                        <div>
                          <span className="text-xs text-destructive font-medium block">ERREUR</span>
                          <span className="text-xs text-muted-foreground">{line.errorMessage}</span>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

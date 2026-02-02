import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { PriceTableEntry, Sector } from '@/types/billing';
import { Plus, Trash2, Edit2, Check, X, RotateCcw, Search, ChevronDown, Compass } from 'lucide-react';
import { SpectacularGuide, GuideStep, useSpectacularGuide } from './SpectacularGuide';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  SectorBadge, 
  SectorFilter, 
  SectorToggle, 
  ImportConfirmDialog, 
  ImportTutorialZone,
  type ImportChanges 
} from './price-table';

interface PriceTableProps {
  prices: PriceTableEntry[];
  onUpdate: (prices: PriceTableEntry[]) => void;
}

// Guide steps for Price Table tour
const priceTableGuideSteps: GuideStep[] = [
  {
    id: 'welcome-prices',
    title: 'Table des prix',
    description: 'Gérez votre catalogue de prix pour chaque article. Les tarifs sont appliqués automatiquement lors du calcul de vos factures.',
    icon: 'table',
    position: 'center',
  },
  {
    id: 'filter-sector',
    targetSelector: '[data-tour="filter-sector"]',
    title: 'Filtrer par secteur',
    description: 'Filtrez rapidement vos articles par secteur : Cuivre (Lot 2) ou Fibre (Lot 1) pour retrouver facilement un tarif.',
    icon: 'table',
  },
  {
    id: 'search-articles',
    targetSelector: '[data-tour="search-articles"]',
    title: 'Rechercher un article',
    description: 'Tapez le code article pour le retrouver instantanément dans votre catalogue.',
    icon: 'table',
  },
  {
    id: 'add-article',
    targetSelector: '[data-tour="add-article"]',
    title: 'Ajouter un article',
    description: 'Créez de nouveaux articles manuellement en cliquant ici. Renseignez le code, le prix HT et le secteur.',
    icon: 'table',
  },
  {
    id: 'import-file',
    targetSelector: '[data-tour="import-file"]',
    title: 'Importer un fichier',
    description: 'Importez votre catalogue depuis un fichier CSV ou TXT. Jarod détecte automatiquement le format et fusionne les données.',
    icon: 'file',
  },
  {
    id: 'articles-list',
    targetSelector: '[data-tour="articles-list"]',
    title: 'Liste des articles',
    description: 'Consultez, modifiez ou supprimez vos articles. Les prix sont synchronisés automatiquement avec le cloud.',
    icon: 'receipt',
  },
];

export function PriceTable({ prices, onUpdate }: PriceTableProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editArticle, setEditArticle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editSector, setEditSector] = useState<Sector>('cuivre');
  const [isArticlesOpen, setIsArticlesOpen] = useState(true);
  const [pendingImport, setPendingImport] = useState<PriceTableEntry[] | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [backup, setBackup] = useState<PriceTableEntry[] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [quickArticle, setQuickArticle] = useState('');
  const [quickPrice, setQuickPrice] = useState('');
  const [quickSector, setQuickSector] = useState<Sector>('cuivre');
  const [filterSector, setFilterSector] = useState<Sector | 'all'>('all');
  const [displayLimit, setDisplayLimit] = useState(50);
  
  // Guide state
  const { isActive: isGuideActive, startGuide, setIsActive: setGuideActive } = useSpectacularGuide();

  // Filter prices based on search and sector
  const filteredPrices = useMemo(() => {
    let result = prices;
    if (filterSector !== 'all') {
      result = result.filter(p => p.sector === filterSector);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toUpperCase().trim();
      result = result.filter(p => p.article.includes(query));
    }
    return result;
  }, [prices, searchQuery, filterSector]);

  // Paginated prices for display
  const displayedPrices = useMemo(() => {
    return filteredPrices.slice(0, displayLimit);
  }, [filteredPrices, displayLimit]);

  const hasMore = displayedPrices.length < filteredPrices.length;

  // Reset display limit when filter changes
  useEffect(() => {
    setDisplayLimit(50);
  }, [searchQuery, filterSector]);

  // Calculate changes between current and pending import (merge mode - no deletions)
  const importChanges = useMemo((): ImportChanges | null => {
    if (!pendingImport) return null;

    const currentMap = new Map(prices.map(p => [p.article, { priceHT: p.priceHT, sector: p.sector }]));

    const added: PriceTableEntry[] = [];
    const removed: PriceTableEntry[] = [];
    const modified: { article: string; oldPrice: number; newPrice: number }[] = [];

    for (const entry of pendingImport) {
      const existing = currentMap.get(entry.article);
      if (!existing) {
        added.push(entry);
      } else if (entry.priceHT > 0 && existing.priceHT !== entry.priceHT) {
        modified.push({ article: entry.article, oldPrice: existing.priceHT, newPrice: entry.priceHT });
      }
    }

    return { added, removed, modified };
  }, [prices, pendingImport]);

  const handleAdd = (article: string, priceStr: string, sector: Sector) => {
    if (!article.trim() || !priceStr.trim()) return;
    
    const price = parseFloat(priceStr);
    if (isNaN(price)) return;

    onUpdate([...prices, { article: article.toUpperCase().trim(), priceHT: price, sector }]);
  };

  const handleQuickAdd = () => {
    handleAdd(quickArticle, quickPrice, quickSector);
    setQuickArticle('');
    setQuickPrice('');
    setQuickSector('cuivre');
    setShowAddForm(false);
  };

  const handleDelete = (index: number) => {
    onUpdate(prices.filter((_, i) => i !== index));
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditArticle(prices[index].article);
    setEditPrice(prices[index].priceHT.toString());
    setEditDescription(prices[index].description || '');
    setEditSector(prices[index].sector);
  };

  const saveEdit = () => {
    if (editingIndex === null) return;
    
    const price = parseFloat(editPrice);
    if (isNaN(price)) return;

    const updated = [...prices];
    updated[editingIndex] = { 
      article: editArticle.toUpperCase().trim(), 
      priceHT: price, 
      description: editDescription.trim() || undefined,
      sector: editSector 
    };
    onUpdate(updated);
    setEditingIndex(null);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
  };

  const parseFileContent = (content: string, fileName?: string): PriceTableEntry[] => {
    const lines = content.split(/\r?\n/).filter(line => line.trim());
    const entries: PriceTableEntry[] = [];

    let detectedSector: Sector = 'cuivre';
    
    if (fileName) {
      const fileNameLower = fileName.toLowerCase();
      if (fileNameLower.includes('fibre')) {
        detectedSector = 'fibre';
      } else if (fileNameLower.includes('cuivre')) {
        detectedSector = 'cuivre';
      }
    }
    
    for (const line of lines) {
      const lineLower = line.toLowerCase().trim();
      if (lineLower.includes('article') || lineLower.includes('liste')) {
        if (lineLower.includes('fibre')) {
          detectedSector = 'fibre';
          break;
        } else if (lineLower.includes('cuivre')) {
          detectedSector = 'cuivre';
          break;
        }
      }
    }

    for (const line of lines) {
      const trimmedLine = line.trim();
      
      if (trimmedLine.startsWith('=') || 
          trimmedLine.toLowerCase().includes('liste des articles') ||
          trimmedLine.toLowerCase().includes('articles fibre') ||
          trimmedLine.toLowerCase().includes('articles cuivre') ||
          trimmedLine.toLowerCase() === 'article' ||
          trimmedLine.toLowerCase() === 'code') {
        continue;
      }

      if (trimmedLine.startsWith('- ')) {
        const article = trimmedLine.substring(2).trim().toUpperCase();
        if (article && /^[A-Z0-9]+$/.test(article)) {
          const existingPrice = prices.find(p => p.article === article);
          entries.push({ 
            article, 
            priceHT: existingPrice?.priceHT ?? 0, 
            sector: detectedSector 
          });
        }
        continue;
      }

      let parts: string[] = [];
      if (trimmedLine.includes(';')) {
        parts = trimmedLine.split(';');
      } else if (trimmedLine.includes('\t')) {
        parts = trimmedLine.split('\t');
      } else if (trimmedLine.includes(',')) {
        parts = trimmedLine.split(',');
      }

      if (parts.length >= 2) {
        const article = parts[0].trim().toUpperCase();
        
        const articleLower = article.toLowerCase();
        if (articleLower.includes('code') || articleLower.includes('article') || 
            articleLower.includes('ref') || articleLower.includes('libelle') ||
            articleLower.includes('désignation') || articleLower.includes('designation')) {
          continue;
        }
        
        let price = NaN;
        let description: string | undefined = undefined;
        let sectorColumnIndex = -1;
        let priceColumnIndex = -1;
        
        for (let i = 1; i < parts.length; i++) {
          const colVal = parts[i].trim();
          const colValLower = colVal.toLowerCase();
          
          if (colValLower === 'fibre' || colValLower === 'cuivre' || 
              colValLower === 'lot 1' || colValLower === 'lot 2' ||
              colValLower.includes('lot 1') || colValLower.includes('lot 2')) {
            sectorColumnIndex = i;
            continue;
          }
          
          const cleanedPrice = colVal.replace(',', '.').replace(/[^\d.-]/g, '');
          const parsedPrice = parseFloat(cleanedPrice);
          if (!isNaN(parsedPrice) && parsedPrice >= 0 && cleanedPrice.length > 0) {
            if (priceColumnIndex === -1 || i > priceColumnIndex) {
              price = parsedPrice;
              priceColumnIndex = i;
            }
          }
        }
        
        if (parts.length >= 3) {
          for (let i = 1; i < parts.length; i++) {
            if (i === priceColumnIndex || i === sectorColumnIndex) continue;
            const colVal = parts[i].trim();
            if (colVal && !/^\d+([.,]\d+)?$/.test(colVal)) {
              description = colVal;
              break;
            }
          }
        }
        
        if (isNaN(price) || priceColumnIndex === -1) {
          const priceStr = parts[1].trim().replace(',', '.').replace(/[^\d.-]/g, '');
          const col2Price = parseFloat(priceStr);
          if (!isNaN(col2Price)) {
            price = col2Price;
          }
        }
        
        let sector: Sector = detectedSector;
        if (sectorColumnIndex >= 0 && parts[sectorColumnIndex]) {
          const sectorStr = parts[sectorColumnIndex].trim().toLowerCase();
          if (sectorStr === 'fibre' || sectorStr === 'lot 1' || sectorStr.includes('lot 1')) {
            sector = 'fibre';
          } else if (sectorStr === 'cuivre' || sectorStr === 'lot 2' || sectorStr.includes('lot 2')) {
            sector = 'cuivre';
          }
        }

        const cleanedArticle = article.replace(/\s+/g, '');
        if (cleanedArticle && !isNaN(price) && cleanedArticle.length <= 20 && /^[A-Z0-9]+$/.test(cleanedArticle)) {
          entries.push({ article: cleanedArticle, priceHT: price, description, sector });
        }
      } else {
        const article = trimmedLine.toUpperCase();
        if (article && /^[A-Z0-9]+$/.test(article)) {
          const existingPrice = prices.find(p => p.article === article);
          entries.push({ 
            article, 
            priceHT: existingPrice?.priceHT ?? 0, 
            description: existingPrice?.description,
            sector: detectedSector 
          });
        }
      }
    }

    return entries;
  };

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsed = parseFileContent(content, file.name);
      
      if (parsed.length > 0) {
        setPendingImport(parsed);
        setShowConfirmDialog(true);
      }
    };
    reader.readAsText(file, 'UTF-8');
  }, [prices]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  }, [handleFile]);

  const confirmImport = () => {
    if (pendingImport) {
      setBackup([...prices]);
      
      const mergedPrices = [...prices];
      for (const importedEntry of pendingImport) {
        const existingIndex = mergedPrices.findIndex(p => p.article === importedEntry.article);
        if (existingIndex >= 0) {
          if (importedEntry.priceHT > 0) {
            mergedPrices[existingIndex] = importedEntry;
          } else {
            mergedPrices[existingIndex].sector = importedEntry.sector;
          }
        } else {
          mergedPrices.push(importedEntry);
        }
      }
      
      onUpdate(mergedPrices);
      setPendingImport(null);
    }
    setShowConfirmDialog(false);
  };

  const cancelImport = () => {
    setPendingImport(null);
    setShowConfirmDialog(false);
  };

  const restoreBackup = () => {
    if (backup) {
      onUpdate(backup);
      setBackup(null);
    }
  };

  return (
    <>
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border bg-gradient-to-r from-muted/50 to-muted/20">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground text-base sm:text-lg">Table des prix</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                {prices.length} article{prices.length > 1 ? 's' : ''} configuré{prices.length > 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => startGuide(priceTableGuideSteps)}
                      className="group relative flex items-center gap-2 px-3 py-2 rounded-full bg-gradient-to-r from-primary/10 to-primary/5 hover:from-primary/20 hover:to-primary/10 border border-primary/20 hover:border-primary/40 transition-all duration-300 hover:shadow-md hover:shadow-primary/10"
                    >
                      <Compass className="w-4 h-4 text-primary group-hover:rotate-45 transition-transform duration-300" />
                      <span className="text-xs font-medium text-primary hidden sm:inline">
                        Visite guidée
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="bg-primary text-primary-foreground">
                    <p className="flex items-center gap-1.5">
                      <Compass className="w-3 h-3" />
                      Découvrir les fonctionnalités
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-primary font-bold text-xs sm:text-sm">{prices.length}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
          {/* Backup restoration banner */}
          {backup && (
            <div className="p-2.5 sm:p-3 bg-warning/10 border border-warning/30 rounded-lg flex items-center justify-between animate-fade-in gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                <RotateCcw className="w-4 h-4 text-warning flex-shrink-0" />
                <span className="text-foreground truncate">
                  Sauvegarde ({backup.length} articles)
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={restoreBackup} className="gap-1.5 hover:bg-warning/10 flex-shrink-0 text-xs">
                <RotateCcw className="w-3 h-3" />
                <span className="hidden xs:inline">Restaurer</span>
              </Button>
            </div>
          )}

          {/* Actions row */}
          <div className="space-y-2 sm:space-y-0 sm:flex sm:gap-3 sm:flex-wrap sm:items-center">
            <SectorFilter value={filterSector} onChange={setFilterSector} />
            
            {/* Search input + Add button row */}
            <div className="flex gap-2 flex-1">
              <div data-tour="search-articles" className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 sm:h-9 transition-all focus:ring-2 focus:ring-primary/20"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Button
                data-tour="add-article"
                variant={showAddForm ? "default" : "outline"}
                size="default"
                onClick={() => setShowAddForm(!showAddForm)}
                className="gap-1.5 transition-all h-10 sm:h-9 touch-manipulation px-3 sm:px-4"
              >
                <Plus className={`w-4 h-4 transition-transform ${showAddForm ? 'rotate-45' : ''}`} />
                <span className="hidden sm:inline">{showAddForm ? 'Fermer' : 'Ajouter'}</span>
              </Button>
            </div>
          </div>

          {/* Quick add form */}
          <div className={`overflow-hidden transition-all duration-300 ${showAddForm ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="p-3 sm:p-4 bg-primary/5 rounded-lg border border-primary/20">
              <div className="space-y-3 sm:space-y-0 sm:flex sm:gap-3 sm:items-end sm:flex-wrap">
                <div className="sm:flex-1 sm:min-w-[150px]">
                  <Label htmlFor="quick-article" className="text-xs mb-1.5 block text-muted-foreground">Code article</Label>
                  <Input
                    id="quick-article"
                    type="text"
                    placeholder="Ex: SAVC1"
                    value={quickArticle}
                    onChange={(e) => setQuickArticle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
                    className="bg-background h-10 sm:h-9"
                  />
                </div>
                <div className="flex gap-2">
                  <div className="flex-1 sm:min-w-[100px]">
                    <Label htmlFor="quick-price" className="text-xs mb-1.5 block text-muted-foreground">Prix HT (€)</Label>
                    <Input
                      id="quick-price"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={quickPrice}
                      onChange={(e) => setQuickPrice(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
                      className="bg-background h-10 sm:h-9"
                    />
                  </div>
                  <div className="min-w-[90px]">
                    <Label className="text-xs mb-1.5 block text-muted-foreground">Secteur</Label>
                    <SectorToggle value={quickSector} onChange={setQuickSector} size="md" />
                  </div>
                </div>
                <Button 
                  onClick={handleQuickAdd} 
                  disabled={!quickArticle.trim() || !quickPrice.trim()}
                  className="w-full sm:w-auto h-10 sm:h-9"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Ajouter
                </Button>
              </div>
            </div>
          </div>

          {/* Import zone */}
          <div data-tour="import-file">
            <ImportTutorialZone onInputChange={handleInputChange} />
          </div>

          {/* Articles list */}
          <Collapsible open={isArticlesOpen} onOpenChange={setIsArticlesOpen}>
            <CollapsibleTrigger asChild>
              <button 
                data-tour="articles-list"
                className="flex items-center justify-between w-full p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors group"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-foreground">
                    Liste des articles
                  </span>
                  {searchQuery && (
                    <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                      {filteredPrices.length} résultat{filteredPrices.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {filteredPrices.length}/{prices.length}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isArticlesOpen ? 'rotate-180' : ''}`} />
                </div>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="animate-accordion-down">
              {/* Mobile card view */}
              <div className="sm:hidden mt-3 space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {displayedPrices.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    {searchQuery || filterSector !== 'all' ? (
                      <div className="flex flex-col items-center gap-2">
                        <Search className="w-8 h-8 text-muted-foreground/50" />
                        <span>Aucun article trouvé</span>
                      </div>
                    ) : (
                      <span>Aucun article configuré</span>
                    )}
                  </div>
                ) : (
                  <>
                    {displayedPrices.map((entry) => {
                      const originalIndex = prices.findIndex(p => p.article === entry.article);
                      const isEditing = editingIndex === originalIndex;
                      
                      return (
                        <div 
                          key={entry.article}
                          className={`p-3 rounded-lg border transition-all ${
                            isEditing 
                              ? 'border-primary bg-primary/5' 
                              : 'border-border bg-card hover:border-primary/30'
                          }`}
                        >
                          {isEditing ? (
                            <div className="space-y-3">
                              <Input
                                type="text"
                                value={editArticle}
                                onChange={(e) => setEditArticle(e.target.value)}
                                placeholder="Code article"
                                className="h-10 font-mono"
                                autoFocus
                              />
                              <Input
                                type="text"
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                placeholder="Description (optionnel)"
                                className="h-10"
                              />
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  step="0.01"
                                  value={editPrice}
                                  onChange={(e) => setEditPrice(e.target.value)}
                                  placeholder="Prix HT"
                                  className="h-10 flex-1"
                                />
                                <SectorToggle value={editSector} onChange={setEditSector} size="md" />
                              </div>
                              <div className="flex gap-2 justify-end">
                                <Button size="sm" variant="ghost" onClick={cancelEdit}>
                                  <X className="w-4 h-4 mr-1" /> Annuler
                                </Button>
                                <Button size="sm" onClick={saveEdit}>
                                  <Check className="w-4 h-4 mr-1" /> Enregistrer
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <SectorBadge sector={entry.sector} size="lg" />
                                <div>
                                  <span className={`font-mono font-semibold text-sm ${
                                    entry.sector === 'fibre' ? 'text-sector-fiber' : 'text-sector-copper'
                                  }`}>
                                    {entry.article}
                                  </span>
                                  <p className="text-lg font-bold text-foreground tabular-nums">
                                    {entry.priceHT.toFixed(2)} €
                                  </p>
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => startEdit(originalIndex)}
                                  className="h-9 w-9 touch-manipulation"
                                >
                                  <Edit2 className="w-4 h-4 text-muted-foreground" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleDelete(originalIndex)}
                                  className="h-9 w-9 hover:bg-destructive/10 touch-manipulation"
                                >
                                  <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {hasMore && (
                      <Button 
                        variant="outline" 
                        className="w-full mt-2" 
                        onClick={() => setDisplayLimit(prev => prev + 50)}
                      >
                        Charger plus ({filteredPrices.length - displayedPrices.length} restants)
                      </Button>
                    )}
                  </>
                )}
              </div>

              {/* Desktop table view */}
              <ScrollArea className="hidden sm:block h-[400px] mt-3 border border-border rounded-lg bg-background/50 [&_[data-radix-scroll-area-viewport]]:custom-scrollbar">
                <table className="data-table">
                  <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm z-10 border-b border-border">
                    <tr className="border-b border-border/30">
                      <th className="text-left pb-0"></th>
                      <th className="text-left pb-0"></th>
                      <th className="text-right pb-0 pt-2">
                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Prix bordereau</span>
                      </th>
                      <th className="pb-0"></th>
                    </tr>
                    <tr>
                      <th className="text-left pt-1">Article</th>
                      <th className="text-left pt-1">Description</th>
                      <th className="text-right pt-1"></th>
                      <th className="w-24 text-center pt-1">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedPrices.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-8 text-muted-foreground">
                          {searchQuery || filterSector !== 'all' ? (
                            <div className="flex flex-col items-center gap-2">
                              <Search className="w-8 h-8 text-muted-foreground/50" />
                              <span>Aucun article trouvé</span>
                            </div>
                          ) : (
                            <span>Aucun article configuré</span>
                          )}
                        </td>
                      </tr>
                    ) : (
                      <>
                        {displayedPrices.map((entry, idx) => {
                          const originalIndex = prices.findIndex(p => p.article === entry.article);
                          return (
                            <tr 
                              key={entry.article} 
                              className={`hover:bg-muted/30 transition-colors ${idx % 2 === 0 ? 'bg-background' : 'bg-muted/10'}`}
                            >
                              {editingIndex === originalIndex ? (
                                <>
                                  <td>
                                    <div className="flex items-center gap-2">
                                      <SectorToggle value={editSector} onChange={setEditSector} />
                                      <Input
                                        type="text"
                                        value={editArticle}
                                        onChange={(e) => setEditArticle(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                                        className="h-8 flex-1"
                                        autoFocus
                                      />
                                    </div>
                                  </td>
                                  <td>
                                    <Input
                                      type="text"
                                      value={editDescription}
                                      onChange={(e) => setEditDescription(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                                      placeholder="Description"
                                      className="h-8"
                                    />
                                  </td>
                                  <td>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      value={editPrice}
                                      onChange={(e) => setEditPrice(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                                      className="h-8 text-right"
                                    />
                                  </td>
                                  <td>
                                    <div className="flex gap-1 justify-center">
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={saveEdit}
                                        className="h-7 w-7 hover:bg-success/10"
                                      >
                                        <Check className="w-4 h-4 text-success" />
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={cancelEdit}
                                        className="h-7 w-7 hover:bg-destructive/10"
                                      >
                                        <X className="w-4 h-4 text-destructive" />
                                      </Button>
                                    </div>
                                  </td>
                                </>
                              ) : (
                                <>
                                  <td>
                                    <div className="flex items-center gap-2">
                                      <SectorBadge sector={entry.sector} />
                                      <span className={`font-mono font-medium ${entry.sector === 'fibre' ? 'text-sector-fiber' : 'text-sector-copper'}`}>
                                        {entry.article}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="text-muted-foreground text-sm">{entry.description || '-'}</td>
                                  <td className="text-right tabular-nums">{entry.priceHT.toFixed(2)} €</td>
                                  <td>
                                    <div className="flex gap-1 justify-center opacity-60 hover:opacity-100 transition-opacity">
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={() => startEdit(originalIndex)}
                                        className="h-7 w-7 hover:bg-primary/10"
                                      >
                                        <Edit2 className="w-3.5 h-3.5 text-muted-foreground hover:text-primary" />
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={() => handleDelete(originalIndex)}
                                        className="h-7 w-7 hover:bg-destructive/10"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                                      </Button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          );
                        })}
                        {hasMore && (
                          <tr>
                            <td colSpan={4} className="p-2">
                              <Button 
                                variant="outline" 
                                className="w-full" 
                                onClick={() => setDisplayLimit(prev => prev + 50)}
                              >
                                Charger plus ({filteredPrices.length - displayedPrices.length} restants)
                              </Button>
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </table>
              </ScrollArea>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>

      {/* Import confirmation dialog */}
      <ImportConfirmDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        changes={importChanges}
        onConfirm={confirmImport}
        onCancel={cancelImport}
      />

      {/* Spectacular Guide */}
      <SpectacularGuide
        steps={priceTableGuideSteps}
        isActive={isGuideActive}
        onComplete={() => setGuideActive(false)}
        onSkip={() => setGuideActive(false)}
      />
    </>
  );
}

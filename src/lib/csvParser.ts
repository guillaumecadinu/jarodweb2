import { InterventionLine, PriceTableEntry, BillingSummary } from '@/types/billing';

export function parseCSV(content: string): Record<string, string>[] {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(';').map(h => h.trim().replace(/"/g, ''));
  
  return lines.slice(1).map((line, index) => {
    const values = line.split(';').map(v => v.trim().replace(/"/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((header, i) => {
      row[header] = values[i] || '';
    });
    row['_rowIndex'] = String(index + 2);
    return row;
  });
}

export function extractArticle(listeArticles: string): string | null {
  if (!listeArticles || listeArticles.trim() === '') return null;
  
  // Format: "1.0 SAVC1" → "SAVC1" ou "1.0 LSIM1 | 1.0 LSIMK" → "LSIM1" (premier article)
  // On prend le premier article de la liste
  const match = listeArticles.match(/[\d.]+\s+(\w+)/);
  return match ? match[1] : listeArticles.trim();
}

// Extraire TOUS les articles d'une ligne (pour calcul multi-articles)
export function extractAllArticles(listeArticles: string): string[] {
  if (!listeArticles || listeArticles.trim() === '') return [];
  
  // Format: "1.0 LSIM1 | 1.0 LSIMK" → ["LSIM1", "LSIMK"]
  const matches = listeArticles.matchAll(/[\d.]+\s+(\w+)/g);
  return Array.from(matches, m => m[1]);
}

export function isValidStatus(statut: string, hasStatutColumn: boolean = true): boolean {
  // Si pas de colonne Statut dans le fichier, considérer toutes les lignes comme facturables
  if (!hasStatutColumn || statut === '') return true;
  
  const normalized = statut.toLowerCase().trim();
  // Support des variantes Praxedo: "Pointé PPD", "Validé par PIDI", etc.
  return normalized.includes('pointé') || normalized.includes('validé') || 
         normalized.includes('pointe') || normalized.includes('valide');
}

// Articles "plus-value matériel" : facturés au donneur d'ordre mais 0€ pour le technicien
const MATERIAL_ONLY_ARTICLES = ['LSIMP', 'LSOUP', 'LSAFP'];

export function processInterventions(
  rawData: Record<string, string>[],
  priceTable: PriceTableEntry[]
): InterventionLine[] {
  const priceMap = new Map(priceTable.map(p => [p.article.toUpperCase(), { priceHT: p.priceHT, sector: p.sector, description: p.description || '' }]));
  
  // Vérifier si la colonne Statut existe dans les données
  const hasStatutColumn = rawData.length > 0 && ('Statut' in rawData[0]);

  // Helper pour trouver une colonne avec différentes variantes de noms
  const findColumn = (row: Record<string, string>, variants: string[]): string => {
    for (const variant of variants) {
      if (row[variant] !== undefined) return row[variant];
      // Recherche insensible à la casse et aux espaces
      const key = Object.keys(row).find(k => 
        k.toLowerCase().replace(/\s+/g, '') === variant.toLowerCase().replace(/\s+/g, '')
      );
      if (key) return row[key];
    }
    return '';
  };

  const result: InterventionLine[] = [];

  rawData.forEach((row, rowIndex) => {
    const statut = findColumn(row, ['Statut', 'statut', 'Status']);
    const listeArticles = findColumn(row, ['Liste des articles', 'Liste_des_articles', 'Listedesarticles', 'Articles']);
    const nd = findColumn(row, ['ND', 'nd', 'Nd']);
    const numeroOT = row['N° OT'] || row['Numero_OT'] || row['N_OT'] || '';

    // Skip non-billable statuses (sauf si pas de colonne Statut)
    if (!isValidStatus(statut, hasStatutColumn)) {
      result.push({
        id: `line-${rowIndex}`,
        nd,
        numeroOT,
        statut,
        listeArticles,
        extractedArticle: null,
        priceHT: null,
        sector: null,
        validationStatus: 'OK' as const,
        errorMessage: 'Statut non facturable (ignoré)'
      });
      return;
    }

    const allArticles = extractAllArticles(listeArticles);
    
    // Check for empty article
    if (allArticles.length === 0) {
      result.push({
        id: `line-${rowIndex}`,
        nd,
        numeroOT,
        statut,
        listeArticles,
        extractedArticle: null,
        priceHT: null,
        sector: null,
        validationStatus: 'ERREUR' as const,
        errorMessage: 'Liste des articles vide'
      });
      return;
    }

    // Éclater chaque article en une ligne distincte
    allArticles.forEach((article, articleIndex) => {
      const lineId = `line-${rowIndex}-${articleIndex}`;
      
      // Check for ZERO article or material-only articles (non billable)
      const upperArticle = article.toUpperCase();
      if (upperArticle === 'ZERO') {
        result.push({
          id: lineId,
          nd,
          numeroOT,
          statut,
          listeArticles,
          extractedArticle: article,
          priceHT: 0,
          sector: null,
          validationStatus: 'OK' as const,
          errorMessage: 'Non facturable'
        });
        return;
      }

      // Articles plus-value matériel : non facturés au donneur d'ordre
      if (MATERIAL_ONLY_ARTICLES.includes(upperArticle)) {
        result.push({
          id: lineId,
          nd,
          numeroOT,
          statut,
          listeArticles,
          extractedArticle: article,
          priceHT: 0,
          sector: null,
          validationStatus: 'OK' as const,
          errorMessage: 'Non facturé au donneur d\'ordre'
        });
        return;
      }

      const priceData = priceMap.get(upperArticle);
      
      if (!priceData) {
        result.push({
          id: lineId,
          nd,
          numeroOT,
          statut,
          listeArticles,
          extractedArticle: article,
          priceHT: null,
          sector: null,
          validationStatus: 'ERREUR' as const,
          errorMessage: `Article introuvable: ${article}`
        });
        return;
      }

      // Vérifier si c'est un article "plus-value matériel" (0€ pour le technicien)
      const isMaterialOnly = MATERIAL_ONLY_ARTICLES.includes(article.toUpperCase());

      result.push({
        id: lineId,
        nd,
        numeroOT,
        statut,
        listeArticles,
        extractedArticle: article,
        priceHT: priceData.priceHT,
        sector: priceData.sector,
        validationStatus: 'OK' as const,
        articleDescription: priceData.description,
        isMaterialOnly
      });
    });
  });

  return result;
}

export function calculateSummary(
  interventions: InterventionLine[], 
  percentageCuivre: number = 100,
  percentageFibre: number = 100
): BillingSummary {
  const billableLines = interventions.filter(
    i => isValidStatus(i.statut) && i.validationStatus === 'OK'
  );
  
  const errorLines = interventions.filter(
    i => isValidStatus(i.statut) && i.validationStatus === 'ERREUR'
  );

  // Séparer les articles "plus-value matériel" (facturés au donneur d'ordre mais 0€ technicien)
  const cuivreLines = billableLines.filter(l => l.sector === 'cuivre' && !l.isMaterialOnly);
  const fibreLines = billableLines.filter(l => l.sector === 'fibre' && !l.isMaterialOnly);
  const materialOnlyLines = billableLines.filter(l => l.isMaterialOnly);

  const totalCuivreHT = cuivreLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);
  const totalFibreHT = fibreLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);
  // Le total HT pour le donneur d'ordre inclut les plus-values matériel
  const totalMaterialOnlyHT = materialOnlyLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);
  const totalHT = totalCuivreHT + totalFibreHT + totalMaterialOnlyHT;

  // Les totaux avec pourcentage n'incluent PAS les articles matériel (0€ pour le technicien)
  const totalCuivreWithPercentage = Math.round(
    cuivreLines.reduce((sum, line) => sum + ((line.priceHT || 0) * (percentageCuivre / 100)), 0) * 100
  ) / 100;
  
  const totalFibreWithPercentage = Math.round(
    fibreLines.reduce((sum, line) => sum + ((line.priceHT || 0) * (percentageFibre / 100)), 0) * 100
  ) / 100;

  const totalWithPercentage = Math.round((totalCuivreWithPercentage + totalFibreWithPercentage) * 100) / 100;

  return {
    totalInterventions: interventions.length,
    interventionsFacturables: billableLines.length,
    totalHT,
    totalWithPercentage,
    totalCuivreHT,
    totalFibreHT,
    totalCuivreWithPercentage,
    totalFibreWithPercentage,
    hasErrors: errorLines.length > 0,
    errorCount: errorLines.length
  };
}

export function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `FAC-${year}${month}-${random}`;
}

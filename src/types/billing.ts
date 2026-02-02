export type Sector = 'cuivre' | 'fibre';

export interface PriceTableEntry {
  article: string;
  priceHT: number;
  description?: string;
  sector: Sector;
}

export interface InterventionLine {
  id: string;
  nd: string;
  numeroOT: string;
  statut: string;
  listeArticles: string;
  extractedArticle: string | null;
  priceHT: number | null;
  sector: Sector | null;
  validationStatus: 'OK' | 'ERREUR';
  errorMessage?: string;
  articleDescription?: string;
  isMaterialOnly?: boolean; // Articles plus-value (LSIMP, LSOUP, LSAFP) - facturés au donneur d'ordre mais 0€ pour le technicien
}

export interface BillingSummary {
  totalInterventions: number;
  interventionsFacturables: number;
  totalHT: number;
  totalWithPercentage: number;
  totalCuivreHT: number;
  totalFibreHT: number;
  totalCuivreWithPercentage: number;
  totalFibreWithPercentage: number;
  hasErrors: boolean;
  errorCount: number;
}

export interface TechnicianInfo {
  firstName: string;
  lastName: string;
  name: string;
  companyName: string;
  address: string;
  postalCode: string;
  city: string;
  phone: string;
  email: string;
  siret: string;
  signature: string | null;
  logo: string | null;
  workPeriod: string;
  billedTo: string;
}

export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  companyName: string;
  lines: InterventionLine[];
  summary: BillingSummary;
  percentageCuivre: number;
  percentageFibre: number;
  deductPraxedo: boolean;
  praxedoAmount: number;
  deductMaterial: boolean;
  materialAmount: number;
  technicianInfo?: TechnicianInfo;
  priceTable?: PriceTableEntry[];
}

import { PriceTableEntry } from '@/types/billing';

// Table des prix - 22 articles (12 Fibre Lot 1 + 10 Cuivre Lot 2)
export const DEFAULT_PRICES: Omit<PriceTableEntry, 'id'>[] = [
  // ==================== FIBRE LOT 1 ====================
  { article: 'LSA1', description: 'Livraison service ligne branchement aérien Façade', priceHT: 294.84, sector: 'fibre' },
  { article: 'LSA2', description: 'Livraison service ligne branchement aérien Façade sans respect des délais palier 2', priceHT: 265.36, sector: 'fibre' },
  { article: 'LSAFP', description: 'Plus-value façade aérien', priceHT: 26.41, sector: 'fibre' },
  { article: 'LSOU1', description: 'Livraison service ligne branchement souterrain', priceHT: 222.26, sector: 'fibre' },
  { article: 'LSOU2', description: 'Livraison service ligne branchement souterrain sans respect des délais palier 2', priceHT: 199.58, sector: 'fibre' },
  { article: 'LSOUP', description: 'Plus-value souterrain', priceHT: 26.20, sector: 'fibre' },
  { article: 'LSIM1', description: 'Livraison service ligne branchement immeuble', priceHT: 113.40, sector: 'fibre' },
  { article: 'LSIM2', description: 'Livraison service ligne branchement immeuble sans respect des délais palier 2', priceHT: 102.06, sector: 'fibre' },
  { article: 'LSIMP', description: 'Plus-value immeuble', priceHT: 12.27, sector: 'fibre' },
  { article: 'PLPF1', description: 'Livraison service PLP avec RDV au domicile', priceHT: 87.89, sector: 'fibre' },
  { article: 'PLPF2', description: 'Livraison service PLP avec RDV au domicile sans respect des délais palier 2', priceHT: 79.10, sector: 'fibre' },
  { article: 'PLP1', description: 'Livraison service PLP avec RDV', priceHT: 90.72, sector: 'fibre' },
  { article: 'PLPS', description: 'PLP sans RDV client', priceHT: 31.19, sector: 'fibre' },
  { article: 'PSER1', description: 'Prestation de service GP et PRO mono-ligne', priceHT: 93.69, sector: 'fibre' },
  { article: 'PSER2', description: 'Prestation de Services GP et PRO monoligne sans respect du RDV ou des délais palier 2', priceHT: 84.21, sector: 'fibre' },
  { article: 'SAVA1', description: 'SAV Accès client FTTH', priceHT: 74.84, sector: 'fibre' },
  { article: 'SAVA2', description: 'SAV Accès client FTTH sans respect du RDV ou des délais palier 2', priceHT: 66.91, sector: 'fibre' },
  { article: 'SANR', description: 'SAV Accès client FTTH sans RDV client', priceHT: 68.04, sector: 'fibre' },
  { article: 'ETCFO', description: 'Étude technique câblage FO', priceHT: 76.55, sector: 'fibre' },

  // ==================== CUIVRE LOT 2 ====================
  { article: 'SAVC1', description: 'SAV accès cuivre non dégroupé', priceHT: 90.14, sector: 'cuivre' },
  { article: 'SAVC2', description: 'SAV accès cuivre non dégroupé', priceHT: 81.12, sector: 'cuivre' },
  { article: 'FCD1', description: 'Fiabilisation accès cuivre dégroupé', priceHT: 103.18, sector: 'cuivre' },
  { article: 'RJRT1', description: 'Raccordement avec jarretière', priceHT: 19.57, sector: 'cuivre' },
  { article: 'RAC1', description: 'Raccordement client', priceHT: 116.23, sector: 'cuivre' },
  { article: 'RAC2', description: 'P2 – Raccordement client', priceHT: 104.61, sector: 'cuivre' },
  { article: 'SAGR1', description: 'SAV simple entreprise', priceHT: 90.14, sector: 'cuivre' },
  { article: 'SAGR2', description: 'SAV simple entreprise', priceHT: 81.12, sector: 'cuivre' },
  { article: 'SAVEC', description: 'Intervention SAV complexes', priceHT: 180.27, sector: 'cuivre' },
  { article: 'EXOI', description: 'Expertise OI', priceHT: 123.34, sector: 'cuivre' },

  // ==================== COMMUN (CUIVRE & FIBRE) ====================
  { article: 'DEPE', description: 'Déplacement', priceHT: 50.00, sector: 'cuivre' },
  { article: 'DEPE', description: 'Déplacement', priceHT: 50.00, sector: 'fibre' },
];

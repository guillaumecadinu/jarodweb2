// Table de référence des catégories de répartition
export interface CategoryEntry {
  id: string;
  label: string;
  partSousTraitant: number; // Coefficient pour le sous-traitant (ex: 0.70 = 70%)
  partDonneurOrdre: number; // Coefficient pour le donneur d'ordre (ex: 0.30 = 30%)
}

export const CATEGORIES: CategoryEntry[] = [
  { id: '1.7', label: 'Catégorie 1.7', partSousTraitant: 0.70, partDonneurOrdre: 0.30 },
  { id: '1.65', label: 'Catégorie 1.65', partSousTraitant: 0.65, partDonneurOrdre: 0.35 },
  { id: '1.6', label: 'Catégorie 1.6', partSousTraitant: 0.60, partDonneurOrdre: 0.40 },
  { id: '1.5', label: 'Catégorie 1.5', partSousTraitant: 0.50, partDonneurOrdre: 0.50 },
];

// Catégorie spéciale pour désactiver (N/A)
export const DISABLED_CATEGORY: CategoryEntry = {
  id: 'N/A',
  label: 'Désactivé',
  partSousTraitant: 0,
  partDonneurOrdre: 0
};

// Catégorie spéciale pour personnalisé
export const CUSTOM_CATEGORY_ID = 'custom';

// Helper pour obtenir une catégorie par son ID
export function getCategoryById(id: string): CategoryEntry | undefined {
  return CATEGORIES.find(cat => cat.id === id);
}

// Helper pour obtenir le coefficient sous-traitant à partir d'un pourcentage (ex: 70 → 0.70)
export function percentageToCoefficient(percentage: number): number {
  return percentage / 100;
}

// Helper pour obtenir le pourcentage à partir d'un coefficient (ex: 0.70 → 70)
export function coefficientToPercentage(coefficient: number): number {
  return coefficient * 100;
}

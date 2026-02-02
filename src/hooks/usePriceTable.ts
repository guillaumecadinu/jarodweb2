import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PriceTableEntry } from '@/types/billing';
import { DEFAULT_PRICES } from '@/data/defaultPrices';
import { toast } from '@/hooks/use-toast';

const LOCAL_STORAGE_KEY = 'billing_prices';

interface UsePriceTableReturn {
  prices: PriceTableEntry[];
  loading: boolean;
  error: string | null;
  updatePrice: (article: string, updates: Partial<PriceTableEntry>) => Promise<void>;
  addPrice: (entry: Omit<PriceTableEntry, 'id'>) => Promise<void>;
  deletePrice: (article: string) => Promise<void>;
  syncToCloud: () => Promise<void>;
  importPrices: (entries: PriceTableEntry[]) => Promise<void>;
  isCloudSynced: boolean;
}

// Helper to load from localStorage
const loadFromLocalStorage = (): PriceTableEntry[] => {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored) as PriceTableEntry[];
    }
  } catch (e) {
    console.error('Failed to load prices from localStorage:', e);
  }
  return DEFAULT_PRICES;
};

// Helper to save to localStorage
const saveToLocalStorage = (prices: PriceTableEntry[]) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prices));
  } catch (e) {
    console.error('Failed to save prices to localStorage:', e);
  }
};

export function usePriceTable(): UsePriceTableReturn {
  const [prices, setPrices] = useState<PriceTableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCloudSynced, setIsCloudSynced] = useState(false);

  // Helper to get authenticated user with session refresh
  const getAuthenticatedUser = useCallback(async () => {
    let { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        console.warn('Session refresh failed:', refreshError.message);
        return null;
      }
      user = refreshData.user;
    }
    
    return user;
  }, []);

  // Load prices from cloud first, fallback to localStorage
  const loadPrices = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Get current user with session refresh
      const user = await getAuthenticatedUser();
      if (!user) {
        console.warn('User not authenticated, using localStorage');
        const localPrices = loadFromLocalStorage();
        setPrices(localPrices);
        setIsCloudSynced(false);
        setLoading(false);
        return;
      }

      // Try to fetch from Supabase (RLS will filter by user_id)
      const { data, error: fetchError } = await supabase
        .from('price_table')
        .select('*')
        .order('article');

      if (fetchError) {
        console.warn('Cloud fetch failed, using localStorage:', fetchError.message);
        const localPrices = loadFromLocalStorage();
        setPrices(localPrices);
        setIsCloudSynced(false);
        return;
      }

      if (data && data.length > 0) {
        // Cloud has data - use it as source of truth
        const cloudPrices: PriceTableEntry[] = data.map(row => ({
          article: row.article,
          description: row.description || undefined,
          priceHT: Number(row.price_ht),
          sector: row.sector as 'cuivre' | 'fibre'
        }));
        
        setPrices(cloudPrices);
        saveToLocalStorage(cloudPrices); // Sync to localStorage for offline access
        setIsCloudSynced(true);
      } else {
        // Cloud is empty - seed from localStorage automatically
        const localPrices = loadFromLocalStorage();
        setPrices(localPrices);
        
        // Auto-sync to cloud if we have local data
        if (localPrices.length > 0) {
          console.log('Auto-syncing', localPrices.length, 'local articles to cloud...');
          const success = await seedCloudFromLocal(localPrices, user.id);
          if (success) {
            toast({
              title: "☁️ Articles synchronisés",
              description: `${localPrices.length} articles ont été sauvegardés dans le cloud.`,
            });
          }
        } else {
          setIsCloudSynced(false);
        }
      }
    } catch (e) {
      console.error('Error loading prices:', e);
      const localPrices = loadFromLocalStorage();
      setPrices(localPrices);
      setIsCloudSynced(false);
    } finally {
      setLoading(false);
    }
  }, [getAuthenticatedUser]);

  // Seed cloud database from local data
  const seedCloudFromLocal = async (localPrices: PriceTableEntry[], userId: string): Promise<boolean> => {
    try {
      const rows = localPrices.map(p => ({
        article: p.article.toUpperCase().trim(),
        description: p.description || null,
        price_ht: p.priceHT,
        sector: p.sector,
        user_id: userId
      }));

      // Insert in batches of 100 to avoid timeout
      const batchSize = 100;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const { error } = await supabase
          .from('price_table')
          .insert(batch);
        
        if (error) {
          console.error('Failed to seed cloud batch:', error);
          setIsCloudSynced(false);
          return false;
        }
      }
      
      setIsCloudSynced(true);
      console.log('Successfully synced', rows.length, 'prices to cloud');
      return true;
    } catch (e) {
      console.error('Failed to seed cloud:', e);
      setIsCloudSynced(false);
      return false;
    }
  };

  // Initial load
  useEffect(() => {
    loadPrices();
  }, [loadPrices]);

  // Update a single price entry
  const updatePrice = useCallback(async (article: string, updates: Partial<PriceTableEntry>) => {
    const articleUpper = article.toUpperCase().trim();
    
    // Update local state immediately
    setPrices(prev => {
      const updated = prev.map(p => 
        p.article.toUpperCase() === articleUpper 
          ? { ...p, ...updates, article: updates.article?.toUpperCase().trim() || p.article }
          : p
      );
      saveToLocalStorage(updated);
      return updated;
    });

    // Sync to cloud
    try {
      const updateData: Record<string, unknown> = {};
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.priceHT !== undefined) updateData.price_ht = updates.priceHT;
      if (updates.sector !== undefined) updateData.sector = updates.sector;
      if (updates.article !== undefined) updateData.article = updates.article.toUpperCase().trim();

      const { error } = await supabase
        .from('price_table')
        .update(updateData)
        .eq('article', articleUpper);

      if (error) {
        console.error('Failed to update cloud:', error);
        setIsCloudSynced(false);
      }
    } catch (e) {
      console.error('Failed to sync update to cloud:', e);
      setIsCloudSynced(false);
    }
  }, []);

  // Add a new price entry
  const addPrice = useCallback(async (entry: Omit<PriceTableEntry, 'id'>) => {
    const newEntry: PriceTableEntry = {
      article: entry.article.toUpperCase().trim(),
      description: entry.description,
      priceHT: entry.priceHT,
      sector: entry.sector
    };

    // Update local state
    setPrices(prev => {
      const updated = [...prev, newEntry];
      saveToLocalStorage(updated);
      return updated;
    });

    // Sync to cloud with session refresh
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        setIsCloudSynced(false);
        return;
      }

      const { error } = await supabase
        .from('price_table')
        .insert({
          article: newEntry.article,
          description: newEntry.description || null,
          price_ht: newEntry.priceHT,
          sector: newEntry.sector,
          user_id: user.id
        });

      if (error) {
        console.error('Failed to add to cloud:', error);
        setIsCloudSynced(false);
      } else {
        setIsCloudSynced(true);
      }
    } catch (e) {
      console.error('Failed to sync add to cloud:', e);
      setIsCloudSynced(false);
    }
  }, [getAuthenticatedUser]);

  // Delete a price entry
  const deletePrice = useCallback(async (article: string) => {
    const articleUpper = article.toUpperCase().trim();

    // Update local state
    setPrices(prev => {
      const updated = prev.filter(p => p.article.toUpperCase() !== articleUpper);
      saveToLocalStorage(updated);
      return updated;
    });

    // Sync to cloud
    try {
      const { error } = await supabase
        .from('price_table')
        .delete()
        .eq('article', articleUpper);

      if (error) {
        console.error('Failed to delete from cloud:', error);
        setIsCloudSynced(false);
      }
    } catch (e) {
      console.error('Failed to sync delete to cloud:', e);
      setIsCloudSynced(false);
    }
  }, []);

  // Force sync all local prices to cloud
  const syncToCloud = useCallback(async () => {
    setLoading(true);
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        toast({
          title: "❌ Non authentifié",
          description: "Vous devez être connecté pour synchroniser.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Clear existing cloud data (RLS will only delete user's own data)
      await supabase.from('price_table').delete().neq('article', '');

      // Upload all local prices with user_id
      const rows = prices.map(p => ({
        article: p.article.toUpperCase().trim(),
        description: p.description || null,
        price_ht: p.priceHT,
        sector: p.sector,
        user_id: user.id
      }));

      const batchSize = 100;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const { error } = await supabase
          .from('price_table')
          .insert(batch);
        
        if (error) {
          throw error;
        }
      }

      setIsCloudSynced(true);
      toast({
        title: "☁️ Synchronisation réussie",
        description: `${prices.length} articles synchronisés avec le cloud.`,
      });
    } catch (e) {
      console.error('Failed to sync to cloud:', e);
      setIsCloudSynced(false);
      toast({
        title: "❌ Erreur de synchronisation",
        description: "Impossible de synchroniser avec le cloud.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [prices, getAuthenticatedUser]);

  // Import prices from CSV (merge with existing)
  const importPrices = useCallback(async (entries: PriceTableEntry[]) => {
    const existingMap = new Map(prices.map(p => [p.article.toUpperCase(), p]));
    
    // Merge: update existing, add new
    entries.forEach(entry => {
      const key = entry.article.toUpperCase().trim();
      const existing = existingMap.get(key);
      
      if (existing) {
        // Update only if price > 0 or keep existing
        existingMap.set(key, {
          ...existing,
          description: entry.description || existing.description,
          priceHT: entry.priceHT > 0 ? entry.priceHT : existing.priceHT,
          sector: entry.sector || existing.sector
        });
      } else {
        existingMap.set(key, {
          article: key,
          description: entry.description,
          priceHT: entry.priceHT,
          sector: entry.sector
        });
      }
    });

    const merged = Array.from(existingMap.values());
    setPrices(merged);
    saveToLocalStorage(merged);

    // Sync to cloud with session refresh
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        setIsCloudSynced(false);
        return;
      }

      // Delete existing user's prices and insert new ones
      await supabase.from('price_table').delete().neq('article', '');

      const rows = merged.map(p => ({
        article: p.article,
        description: p.description || null,
        price_ht: p.priceHT,
        sector: p.sector,
        user_id: user.id
      }));

      const batchSize = 100;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        await supabase
          .from('price_table')
          .insert(batch);
      }

      setIsCloudSynced(true);
      toast({
        title: "✅ Import réussi",
        description: `${entries.length} articles importés et synchronisés.`,
      });
    } catch (e) {
      console.error('Failed to sync import to cloud:', e);
      setIsCloudSynced(false);
    }
  }, [prices, getAuthenticatedUser]);

  return {
    prices,
    loading,
    error,
    updatePrice,
    addPrice,
    deletePrice,
    syncToCloud,
    importPrices,
    isCloudSynced
  };
}

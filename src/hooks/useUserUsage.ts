import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UserUsage {
  csv_imports_count: number;
  max_imports: number;
  plan: string;
  remaining: number;
}

export const useUserUsage = () => {
  const [usage, setUsage] = useState<UserUsage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsage = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setUsage(null);
        setIsLoading(false);
        return;
      }

      const { data, error: rpcError } = await supabase.rpc('get_user_usage', {
        p_user_id: user.id
      });

      if (rpcError) throw rpcError;
      
      setUsage(data as unknown as UserUsage);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching user usage:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const incrementImport = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'non_authenticated' };
      }

      const { data, error: rpcError } = await supabase.rpc('increment_csv_import', {
        p_user_id: user.id
      });

      if (rpcError) throw rpcError;

      const result = data as unknown as { success: boolean; error?: string; current_count: number; max_imports: number; plan: string };
      
      if (result.success) {
        // Update local state
        setUsage(prev => prev ? {
          ...prev,
          csv_imports_count: result.current_count,
          remaining: Math.max(0, result.max_imports - result.current_count)
        } : null);
        return { success: true };
      } else {
        return { success: false, error: result.error };
      }
    } catch (err: any) {
      console.error('Error incrementing import:', err);
      return { success: false, error: err.message };
    }
  }, []);

  useEffect(() => {
    fetchUsage();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      fetchUsage();
    });

    return () => subscription.unsubscribe();
  }, [fetchUsage]);

  // SECURITY: canImport is false when not authenticated (usage is null)
  const canImport = usage ? usage.remaining > 0 : false;
  const isFreePlan = usage?.plan === 'free';

  return {
    usage,
    isLoading,
    error,
    canImport,
    isFreePlan,
    incrementImport,
    refreshUsage: fetchUsage
  };
};

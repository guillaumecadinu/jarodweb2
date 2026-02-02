import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FileText, Clock, CheckCircle2, FileSpreadsheet, ChevronRight, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';

interface ImportRecord {
  id: string;
  file_name: string;
  created_at: string;
  interventions_count: number;
  total_ht: number;
  status: 'pending' | 'validated';
  summary_data: any;
}

interface ImportHistoryProps {
  onReloadImport?: (data: { fileName: string; summaryData: any }) => void;
  maxItems?: number;
}

export const ImportHistory = ({ onReloadImport, maxItems = 5 }: ImportHistoryProps) => {
  const [imports, setImports] = useState<ImportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    fetchImportHistory();
  }, []);

  const fetchImportHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch from both pending_invoices and invoice_history
      const [pendingResult, historyResult] = await Promise.all([
        supabase
          .from('pending_invoices')
          .select('id, file_name, created_at, interventions_count, total_ht, summary_data')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(maxItems),
        supabase
          .from('invoice_history')
          .select('id, file_name, created_at, interventions_count, total_ht, summary_data')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(maxItems)
      ]);

      const pendingImports: ImportRecord[] = (pendingResult.data || []).map(item => ({
        ...item,
        status: 'pending' as const
      }));

      const validatedImports: ImportRecord[] = (historyResult.data || []).map(item => ({
        ...item,
        status: 'validated' as const
      }));

      // Combine and sort by date
      const allImports = [...pendingImports, ...validatedImports]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, maxItems);

      setImports(allImports);
    } catch (error) {
      console.error('Error fetching import history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReloadImport = async (item: ImportRecord) => {
    if (!onReloadImport) return;
    
    if (!item.summary_data) {
      toast.error('Impossible de recharger cet import', {
        description: 'Les données de cet import ne sont plus disponibles.'
      });
      return;
    }

    setLoadingId(item.id);
    
    // Simulate a small delay for UX feedback
    await new Promise(resolve => setTimeout(resolve, 300));
    
    onReloadImport({
      fileName: item.file_name,
      summaryData: item.summary_data
    });
    
    toast.success('Import rechargé', {
      description: `${item.file_name} a été rechargé avec succès.`
    });
    
    setLoadingId(null);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border">
            <Skeleton className="w-10 h-10 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (imports.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p className="text-sm">Aucun import récent</p>
        <p className="text-xs mt-1">Vos imports apparaîtront ici</p>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-2">
        {imports.map((item, index) => (
          <div
            key={item.id}
            className={`group flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:bg-muted/50 hover:border-primary/30 transition-all cursor-pointer animate-fade-in ${
              loadingId === item.id ? 'opacity-70 pointer-events-none' : ''
            }`}
            style={{ animationDelay: `${index * 50}ms` }}
            onClick={() => handleReloadImport(item)}
          >
            {/* Icon */}
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
              item.status === 'validated' 
                ? 'bg-emerald-100 dark:bg-emerald-900/30' 
                : 'bg-amber-100 dark:bg-amber-900/30'
            }`}>
              {loadingId === item.id ? (
                <RotateCcw className="w-5 h-5 text-primary animate-spin" />
              ) : item.status === 'validated' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {item.file_name}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">
                  {format(new Date(item.created_at), "dd MMM yyyy 'à' HH:mm", { locale: fr })}
                </span>
                <span className="text-xs text-muted-foreground">•</span>
                <span className="text-xs text-muted-foreground">
                  {item.interventions_count} interventions
                </span>
              </div>
            </div>

            {/* Status badge & action */}
            <div className="flex items-center gap-2">
              <Badge 
                variant="outline" 
                className={`text-[10px] ${
                  item.status === 'validated'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800'
                }`}
              >
                {item.status === 'validated' ? 'Validé' : 'En attente'}
              </Badge>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <RotateCcw className="w-3.5 h-3.5 text-primary" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Recharger cet import</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        ))}
      </div>
    </TooltipProvider>
  );
};

export default ImportHistory;

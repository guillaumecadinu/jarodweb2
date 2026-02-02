import React, { useState, useMemo } from 'react';
import { BarChart3, TrendingUp, Calendar, Users, ChevronDown, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { StatisticsChart } from '@/components/StatisticsChart';
import { useInvoiceHistory } from '@/hooks/useInvoiceHistory';
import { useOrganisation } from '@/hooks/useOrganisation';
import { useSubscription } from '@/hooks/useSubscription';
import { generateStatisticsExcel, generateStatisticsPDF } from '@/lib/statisticsExportGenerator';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type PeriodType = 'week' | 'month' | 'year';
type ChartType = 'area' | 'bar';

export const StatisticsView: React.FC = () => {
  const { invoices, isLoading } = useInvoiceHistory();
  const { technicians, organisation } = useOrganisation();
  const { plan } = useSubscription();
  const { toast } = useToast();
  const [period, setPeriod] = useState<PeriodType>('month');
  const [chartType, setChartType] = useState<ChartType>('area');
  const [selectedTechnicianId, setSelectedTechnicianId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const isEvolutionPlan = plan === 'evolution' || organisation?.plan === 'evolution';

  // Filter invoices by selected technician
  const filteredInvoices = useMemo(() => {
    if (!selectedTechnicianId || !isEvolutionPlan) return invoices;
    return invoices.filter(inv => inv.technician_name === technicians.find(t => t.id === selectedTechnicianId)?.name);
  }, [invoices, selectedTechnicianId, technicians, isEvolutionPlan]);

  // Get technician stats for comparison (with cuivre/fibre breakdown)
  const technicianStats = useMemo(() => {
    if (!isEvolutionPlan || technicians.length === 0) return [];

    return technicians
      .filter(tech => tech.active)
      .map(tech => {
        const techInvoices = invoices.filter(inv => inv.technician_name === tech.name);
        const total = techInvoices.reduce((sum, inv) => sum + inv.net_amount, 0);
        const count = techInvoices.length;
        const average = count > 0 ? total / count : 0;
        
        // Calculate cuivre/fibre totals
        let cuivreTotal = 0;
        let fibreTotal = 0;
        techInvoices.forEach(inv => {
          const summary = inv.summary_data as any;
          if (summary?.lots) {
            cuivreTotal += summary.lots.cuivre || 0;
            fibreTotal += summary.lots.fibre || 0;
          }
        });
        
        return {
          id: tech.id,
          name: tech.name,
          total,
          count,
          average,
          cuivreTotal,
          fibreTotal,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [invoices, technicians, isEvolutionPlan]);

  const selectedTechnician = technicians.find(t => t.id === selectedTechnicianId);

  // Export handlers
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      await generateStatisticsExcel({
        invoices: filteredInvoices,
        period,
        technicianStats: isEvolutionPlan ? technicianStats : undefined,
        organisationName: organisation?.name,
      });
      toast({
        title: "✅ Export Excel réussi",
        description: "Le fichier a été téléchargé.",
      });
    } catch (error) {
      console.error('Excel export error:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'exporter les statistiques.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPDF = () => {
    try {
      generateStatisticsPDF({
        invoices: filteredInvoices,
        period,
        technicianStats: isEvolutionPlan ? technicianStats : undefined,
        organisationName: organisation?.name,
      });
      toast({
        title: "✅ Export PDF ouvert",
        description: "Utilisez Ctrl+P pour imprimer ou enregistrer.",
      });
    } catch (error) {
      console.error('PDF export error:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'exporter les statistiques.",
        variant: "destructive",
      });
    }
  };

  const periodOptions: { value: PeriodType; label: string }[] = [
    { value: 'week', label: '7 jours' },
    { value: 'month', label: '30 jours' },
    { value: 'year', label: '12 mois' },
  ];

  const chartOptions: { value: ChartType; label: string }[] = [
    { value: 'area', label: 'Courbe' },
    { value: 'bar', label: 'Barres' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Statistiques</h1>
            <p className="text-muted-foreground mt-1">Chargement...</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card rounded-xl p-4 animate-pulse">
              <div className="h-4 bg-muted rounded w-1/2 mb-2" />
              <div className="h-8 bg-muted rounded w-3/4" />
            </div>
          ))}
        </div>
        <div className="bg-card rounded-2xl border border-border p-6 h-80 animate-pulse">
          <div className="h-full bg-muted rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Statistiques</h1>
              <p className="text-muted-foreground mt-0.5">
                Analysez vos performances et revenus
              </p>
            </div>
          </div>
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Export Dropdown */}
          {filteredInvoices.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  disabled={isExporting}
                  className="gap-2"
                >
                  <Download className="w-4 h-4" />
                  Exporter
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExportExcel} disabled={isExporting}>
                  <FileSpreadsheet className="w-4 h-4 mr-2 text-success" />
                  Export Excel (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleExportPDF}>
                  <FileText className="w-4 h-4 mr-2 text-destructive" />
                  Export PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {/* Technician Selector (Evolution plan only) */}
          {isEvolutionPlan && technicians.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-xl bg-accent/50 hover:bg-accent transition-colors">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="max-w-[120px] truncate">
                    {selectedTechnician?.name || 'Tous les techniciens'}
                  </span>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem 
                  onClick={() => setSelectedTechnicianId(null)}
                  className={!selectedTechnicianId ? 'bg-accent' : ''}
                >
                  <Users className="w-4 h-4 mr-2" />
                  Tous les techniciens
                </DropdownMenuItem>
                {technicians.filter(t => t.active).map(tech => (
                  <DropdownMenuItem 
                    key={tech.id}
                    onClick={() => setSelectedTechnicianId(tech.id)}
                    className={selectedTechnicianId === tech.id ? 'bg-accent' : ''}
                  >
                    {tech.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Period Selector */}
          <div className="flex items-center gap-1 bg-accent/50 rounded-xl p-1">
            {periodOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setPeriod(option.value)}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                  period === option.value
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {/* Chart Type Selector */}
          <div className="flex items-center gap-1 bg-accent/50 rounded-xl p-1">
            {chartOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setChartType(option.value)}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                  chartType === option.value
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Statistics Content */}
      <StatisticsChart 
        invoices={filteredInvoices} 
        type={chartType}
        period={period}
      />

      {/* Technician Performance Comparison (Evolution plan only) */}
      {isEvolutionPlan && technicianStats.length > 1 && !selectedTechnicianId && (
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Comparaison des techniciens
          </h3>
          <div className="space-y-3">
            {technicianStats.map((tech, index) => {
              const maxTotal = technicianStats[0]?.total || 1;
              const percentage = (tech.total / maxTotal) * 100;
              
              return (
                <div 
                  key={tech.id}
                  className="flex items-center gap-4 p-3 bg-accent/30 rounded-xl hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedTechnicianId(tech.id)}
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {tech.name}
                      </p>
                      <p className="text-sm font-semibold text-primary">
                        {tech.total.toFixed(2)} €
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {tech.count} facture{tech.count > 1 ? 's' : ''}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Additional Insights */}
      {filteredInvoices.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Recent Activity */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Activité récente
              {selectedTechnician && (
                <Badge variant="outline" className="ml-2 text-xs">
                  {selectedTechnician.name}
                </Badge>
              )}
            </h3>
            <div className="space-y-3">
              {filteredInvoices.slice(0, 5).map((invoice) => (
                <div 
                  key={invoice.id}
                  className="flex items-center justify-between p-3 bg-accent/30 rounded-xl hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {invoice.invoice_number}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(invoice.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-primary">
                    {invoice.net_amount.toFixed(2)} €
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Tips */}
          <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent rounded-2xl border border-primary/20 p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Conseils de performance
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-success text-xs font-bold">✓</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Validez vos factures rapidement pour un meilleur suivi de trésorerie
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary text-xs font-bold">→</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Exportez régulièrement vos données pour vos déclarations
                </p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-amber-500 text-xs font-bold">!</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Vérifiez vos grilles tarifaires pour optimiser vos revenus
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatisticsView;

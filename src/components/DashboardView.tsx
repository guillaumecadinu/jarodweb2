import React from 'react';
import { Upload, Settings, FileText, TrendingUp, ChevronRight, Clock, FolderOpen, BarChart3, Archive, Zap, ArrowUpRight, ArrowDownRight, Crown, Sparkles } from 'lucide-react';
import { BillingSummary } from '@/types/billing';
import { useSubscription, STRIPE_PRICES, PLAN_DETAILS } from '@/hooks/useSubscription';
import { Button } from '@/components/ui/button';
interface DashboardViewProps {
  summary: BillingSummary | null;
  priceCount: number;
  onNavigate: (view: 'import' | 'prices' | 'history' | 'statistics') => void;
  fileName: string | null;
}

const DashboardView: React.FC<DashboardViewProps> = ({ 
  summary, 
  priceCount, 
  onNavigate,
  fileName 
}) => {
  const { plan, subscribed, isTrialing, trialDaysRemaining, createCheckout, loading: subscriptionLoading } = useSubscription();
  const isFreePlan = plan === 'free';
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Gérez vos imports Praxedo et traitez vos facturations.
          </p>
        </div>
        <button
          onClick={() => onNavigate('import')}
          className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
        >
          <Upload className="w-4 h-4" />
          Importer un fichier
        </button>
      </div>

      {/* Trial Banner for users in trial period */}
      {isTrialing && trialDaysRemaining !== null && (
        <div className="relative overflow-hidden bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-yellow-500/10 rounded-xl border border-amber-500/20 p-4">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                <div className="text-center">
                  <span className="text-xl font-bold text-amber-600">{trialDaysRemaining}</span>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  {trialDaysRemaining === 0 
                    ? "Dernier jour d'essai" 
                    : trialDaysRemaining === 1 
                      ? "1 jour d'essai restant" 
                      : `${trialDaysRemaining} jours d'essai restants`}
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Profitez de toutes les fonctionnalités premium pendant votre période d'essai gratuit.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-500/10 px-3 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              Essai gratuit actif
            </div>
          </div>
        </div>
      )}

      {/* Upgrade Banner for Free Users (not trialing) */}
      {isFreePlan && !isTrialing && (
        <div className="relative overflow-hidden bg-gradient-to-r from-primary/10 via-primary/5 to-accent/10 rounded-xl border border-primary/20 p-5">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-1/2 w-24 h-24 bg-primary/5 rounded-full translate-y-1/2" />
          
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Crown className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  Essayez gratuitement pendant 30 jours
                  <Sparkles className="w-4 h-4 text-primary" />
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Débloquez les imports illimités, les statistiques avancées et l'envoi par email.
                </p>
                <div className="flex flex-wrap gap-3 mt-2">
                  <span className="text-xs text-foreground/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Imports illimités
                  </span>
                  <span className="text-xs text-foreground/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Statistiques
                  </span>
                  <span className="text-xs text-foreground/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Envoi par email
                  </span>
                </div>
              </div>
            </div>
            <Button
              onClick={() => createCheckout(STRIPE_PRICES.independant)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 whitespace-nowrap"
            >
              <Crown className="w-4 h-4" />
              Essai gratuit 30 jours
            </Button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="stat-card hover:border-sky-500/30 transition-all">
          <div className="stat-card-icon bg-sky-500/10">
            <Upload className="w-4 h-4 text-sky-500" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Imports</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {summary ? 1 : 0}
            </p>
          </div>
        </div>

        <div className="stat-card hover:border-primary/30 transition-all">
          <div className="stat-card-icon bg-primary/10">
            <FileText className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Attachements</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {summary?.interventionsFacturables ?? 0}
            </p>
          </div>
        </div>

        <div className="stat-card hover:border-amber-500/30 transition-all">
          <div className="stat-card-icon bg-amber-500/10">
            <Settings className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Articles</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {priceCount}
            </p>
          </div>
        </div>

        <div className="stat-card hover:border-success/30 transition-all">
          <div className="stat-card-icon bg-success/10">
            <TrendingUp className="w-4 h-4 text-success" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Total HT</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {formatCurrency(summary?.totalWithPercentage ?? 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div 
          className="action-card hover:border-sky-500/30" 
          onClick={() => onNavigate('import')}
        >
          <div className="action-card-icon bg-sky-500/10">
            <Upload className="w-5 h-5 text-sky-500" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm">Importer</h3>
            <p className="text-xs text-muted-foreground">Export Praxedo</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </div>

        <div 
          className="action-card hover:border-amber-500/30" 
          onClick={() => onNavigate('prices')}
        >
          <div className="action-card-icon bg-amber-500/10">
            <Settings className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm">Table des prix</h3>
            <p className="text-xs text-muted-foreground">Gérer les tarifs</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </div>

        <div 
          className="action-card hover:border-primary/30" 
          onClick={() => onNavigate('history')}
        >
          <div className="action-card-icon bg-primary/10">
            <Archive className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm">Archives</h3>
            <p className="text-xs text-muted-foreground">Documents validés</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </div>

        <div 
          className="action-card hover:border-primary/30" 
          onClick={() => onNavigate('statistics')}
        >
          <div className="action-card-icon bg-primary/10">
            <BarChart3 className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm">Statistiques</h3>
            <p className="text-xs text-muted-foreground">Analyser les revenus</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Imports */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-sky-500/10 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5 text-sky-500" />
            </div>
            <h3 className="font-semibold text-foreground text-sm">Imports récents</h3>
          </div>
          
          {fileName ? (
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-2.5 bg-accent/50 rounded-lg border border-border/50">
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-sky-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    {summary?.interventionsFacturables ?? 0} attachements
                  </p>
                </div>
                <div className="flex items-center gap-1 text-success text-xs font-medium">
                  <Zap className="w-3 h-3" />
                  Traité
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm mb-1">Aucun import</p>
              <button
                onClick={() => onNavigate('import')}
                className="text-xs text-sky-500 hover:underline font-medium"
              >
                Importer un fichier →
              </button>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-success/10 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-success" />
            </div>
            <h3 className="font-semibold text-foreground text-sm">Résumé</h3>
          </div>
          
          {summary ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-sky-500" />
                  <span className="text-muted-foreground text-sm">Lot 1 (Fibre)</span>
                </div>
                <span className="font-medium text-sky-600 text-sm">{formatCurrency(summary.totalFibreWithPercentage)}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-muted-foreground text-sm">Lot 2 (Cuivre)</span>
                </div>
                <span className="font-medium text-amber-600 text-sm">{formatCurrency(summary.totalCuivreWithPercentage)}</span>
              </div>
              <div className="flex items-center justify-between py-2 bg-success/5 rounded-lg px-2 -mx-2">
                <span className="font-medium text-foreground text-sm">Total</span>
                <span className="text-xl font-bold text-success">{formatCurrency(summary.totalWithPercentage)}</span>
              </div>
              {summary.hasErrors && (
                <div className="mt-2 p-2 bg-destructive/10 rounded-lg border border-destructive/20">
                  <p className="text-xs text-destructive font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-destructive" />
                    {summary.errorCount} erreur(s) détectée(s)
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center mx-auto mb-3">
                <TrendingUp className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">Aucune donnée</p>
            </div>
          )}
        </div>
      </div>
      {/* Quick Tips */}
      <div className="bg-accent/30 rounded-xl border border-border p-4">
        <h3 className="font-semibold text-foreground text-sm mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-sky-500" />
          Guide rapide
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-start gap-2 p-2 bg-card rounded-lg">
            <div className="w-5 h-5 rounded bg-sky-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-sky-500 font-bold text-xs">1</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Exportez depuis Praxedo</p>
              <p className="text-xs text-muted-foreground">Format CSV</p>
            </div>
          </div>
          <div className="flex items-start gap-2 p-2 bg-card rounded-lg">
            <div className="w-5 h-5 rounded bg-sky-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-sky-500 font-bold text-xs">2</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Vérifiez vos tarifs</p>
              <p className="text-xs text-muted-foreground">Table des prix</p>
            </div>
          </div>
          <div className="flex items-start gap-2 p-2 bg-card rounded-lg">
            <div className="w-5 h-5 rounded bg-sky-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-sky-500 font-bold text-xs">3</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Générez vos factures</p>
              <p className="text-xs text-muted-foreground">PDF ou Excel</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;

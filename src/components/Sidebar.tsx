import React, { useState, useEffect, useRef } from 'react';
import { Upload, Settings, LayoutDashboard, LogOut, User, LogIn, Archive, Clock, BarChart3, Map, Mail, ShieldCheck, Crown, Lock, Sparkles, Users, UsersRound, Building2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { DeleteAccountDialog } from '@/components/DeleteAccountDialog';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useSubscription, PLAN_DETAILS, STRIPE_PRICES } from '@/hooks/useSubscription';
import { useOrganisation } from '@/hooks/useOrganisation';
import { Badge } from '@/components/ui/badge';
import { SubscriptionManagementDialog } from '@/components/SubscriptionManagementDialog';
import { usePendingInvoices } from '@/hooks/usePendingInvoices';
type ViewType = 'landing' | 'auth' | 'dashboard' | 'import' | 'prices' | 'history' | 'pending' | 'statistics' | 'email' | 'technicians' | 'members' | 'organisation';

interface SidebarProps {
  currentView: ViewType;
  onViewChange: (view: Exclude<ViewType, 'landing'>) => void;
  onLogoClick: () => void;
  onAccountDeleted?: () => void;
  user?: SupabaseUser | null;
  onStartTour?: () => void;
}

type NavViewType = Exclude<ViewType, 'landing' | 'auth'>;

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange, onLogoClick, onAccountDeleted, user, onStartTour }) => {
  const [subscriptionDialogOpen, setSubscriptionDialogOpen] = useState(false);
  const { plan, subscribed, isManualOverride, isFreeTrial, trialDaysRemaining, createCheckout, openCustomerPortal, loading: subscriptionLoading } = useSubscription();
  const { isEvolutionPlan, loading: orgLoading } = useOrganisation();
  const { pendingInvoices } = usePendingInvoices();
  
  // Track if user has seen the pending invoices (stops animation after viewing)
  const [hasSeenPending, setHasSeenPending] = useState(false);
  const lastSeenCountRef = useRef(pendingInvoices.length);
  
  // Reset "seen" state when new invoices arrive
  useEffect(() => {
    if (pendingInvoices.length > lastSeenCountRef.current) {
      setHasSeenPending(false);
    }
    lastSeenCountRef.current = pendingInvoices.length;
  }, [pendingInvoices.length]);
  
  // Mark as seen when user views the pending section
  useEffect(() => {
    if (currentView === 'pending') {
      setHasSeenPending(true);
    }
  }, [currentView]);
  
  // Show glow only if there are pending invoices AND user hasn't seen them yet
  const hasPendingInvoices = pendingInvoices.length > 0;
  const showPendingGlow = hasPendingInvoices && !hasSeenPending;
  
  // Only show evolution items when we're sure the plan is evolution (not during loading)
  const showEvolutionItems = !orgLoading && isEvolutionPlan;
  const planDetails = PLAN_DETAILS[plan];
  const isPremium = plan === 'independant' || plan === 'evolution';

  // Define nav item type
  type NavItem = { id: NavViewType; label: string; icon: typeof LayoutDashboard; badge?: string; badgeVariant?: 'new' | 'coming'; premium?: boolean };

  // Base nav items (always visible)
  const baseNavItems: NavItem[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'import', label: 'Importer', icon: Upload },
    { id: 'pending', label: 'En attente', icon: Clock },
    { id: 'history', label: 'Factures archivées', icon: Archive },
    { id: 'email', label: 'Envoyer par email', icon: Mail, premium: true },
    { id: 'statistics', label: 'Statistiques', icon: BarChart3, premium: true },
    { id: 'prices', label: 'Table des prix', icon: Settings },
    { id: 'organisation', label: 'Organisation', icon: Building2 },
  ];

  // Evolution-only nav items (only visible in Evolution plan, and only after loading is complete)
  const evolutionNavItems: NavItem[] = showEvolutionItems ? [
    { id: 'technicians', label: 'Techniciens', icon: Users },
    { id: 'members', label: 'Utilisateurs', icon: UsersRound },
  ] : [];

  const navItems: NavItem[] = [...baseNavItems, ...evolutionNavItems];

  const handleNavClick = (id: NavViewType, isPremiumFeature: boolean) => {
    if (isPremiumFeature && !isPremium) {
      toast({
        title: "Fonctionnalité Premium",
        description: "Cette fonctionnalité est réservée aux abonnés Auto-Entrepreneur Télécom ou Évolution.",
        action: (
          <button 
            onClick={() => createCheckout(STRIPE_PRICES.independant)}
            className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm font-medium hover:bg-primary/90"
          >
            Passer au Premium
          </button>
        ),
      });
      return;
    }
    onViewChange(id);
  };

  const handleSignOut = async () => {
    try {
      // Clear local storage data before signing out
      localStorage.removeItem('price_table');
      localStorage.removeItem('technician_info');
      
      await supabase.auth.signOut();
      toast({
        title: "Déconnexion réussie",
        description: "À bientôt !",
      });
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <aside className="w-60 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen sticky top-0 transition-colors duration-300">
      {/* Header */}
      <div 
        className="p-4 border-b border-slate-200 dark:border-slate-800 cursor-pointer group"
        onClick={onLogoClick}
      >
        <div>
          <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
            JAROD
            <span className="block h-0.5 w-12 bg-cta rounded-full mt-1" />
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">assistant facturation <span className="text-red-500 font-semibold">D3</span></p>
        </div>
      </div>

      {/* Subscription Management Dialog - accessible from settings */}
      <SubscriptionManagementDialog 
        open={subscriptionDialogOpen} 
        onOpenChange={setSubscriptionDialogOpen} 
      />

      {/* Trust Badge */}
      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg dark:bg-emerald-500/10">
          <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-medium text-emerald-400">Données sécurisées</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const isLocked = item.premium && !isPremium;
          const isActive = currentView === item.id;
          const isPendingItem = item.id === 'pending';
          const shouldGlow = isPendingItem && showPendingGlow && !isActive;
          
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id, item.premium || false)}
              data-tour={item.id}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative ${
                isActive 
                  ? 'bg-sky-500/20 text-sky-500 border-l-2 border-sky-500' 
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              } ${isLocked ? 'opacity-70' : ''} ${
                shouldGlow ? 'pending-glow-effect' : ''
              }`}
            >
              {/* Ripple effect for pending items */}
              {shouldGlow && (
                <>
                  <span className="absolute inset-0 rounded-lg bg-amber-500/20 animate-pending-ripple" />
                  <span className="absolute inset-0 rounded-lg bg-amber-500/10 animate-pending-ripple-delayed" />
                </>
              )}
              
              <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 relative z-10 ${
                isActive ? 'text-sky-500' : shouldGlow ? 'text-amber-500 animate-pending-icon' : 'text-slate-400 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
              }`} />
              <span className={`flex-1 text-left relative z-10 ${shouldGlow ? 'text-amber-600 dark:text-amber-400 font-semibold' : ''}`}>
                {item.label}
              </span>
              {isPendingItem && hasPendingInvoices && (
                <span className={`flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-bold rounded-full relative z-10 ${
                  isActive 
                    ? 'bg-sky-500/30 text-sky-500' 
                    : shouldGlow 
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/50 animate-pending-badge'
                      : 'bg-slate-300 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                }`}>
                  {pendingInvoices.length}
                </span>
              )}
              {isLocked ? (
                <Lock className="w-3.5 h-3.5 text-slate-500 relative z-10" />
              ) : item.badge ? (
                <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded relative z-10 ${
                  item.badgeVariant === 'coming' 
                    ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400' 
                    : 'bg-sky-500/20 text-sky-500'
                }`}>
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
        
        {onStartTour && (
          <button
            onClick={onStartTour}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-all duration-200 mt-3 border border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500/30 group"
          >
            <Map className="w-5 h-5 text-slate-500 group-hover:text-sky-500 transition-colors" />
            <span className="flex-1 text-left">Guide</span>
          </button>
        )}
      </nav>

      {/* Theme Toggle */}
      <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Thème</span>
          <ThemeToggle />
        </div>
      </div>

      {/* User Profile / Auth */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center ring-2 ring-sky-500/20">
                {user.user_metadata?.avatar_url ? (
                  <img 
                    src={user.user_metadata.avatar_url} 
                    alt="Avatar" 
                    className="w-9 h-9 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-sky-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {user.user_metadata?.full_name || user.email?.split('@')[0] || 'Utilisateur'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            <div className="space-y-1">
              <button
                onClick={() => setSubscriptionDialogOpen(true)}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-all duration-200 hover:translate-x-1"
              >
                <Crown className="w-4 h-4" />
                <span>Abonnement</span>
              </button>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-all duration-200 hover:translate-x-1"
              >
                <LogOut className="w-4 h-4" />
                <span>Déconnexion</span>
              </button>
              {onAccountDeleted && (
                <DeleteAccountDialog 
                  userEmail={user.email || ''} 
                  onAccountDeleted={onAccountDeleted} 
                />
              )}
            </div>
          </div>
        ) : (
          <button
            onClick={() => onViewChange('auth')}
            className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-medium text-white bg-sky-500 hover:bg-sky-600 rounded-xl transition-all duration-200 shadow-sm hover:shadow"
          >
            <LogIn className="w-4 h-4" />
            <span>Se connecter</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;

import React, { useState, useEffect } from 'react';
import { useOrganisation } from '@/hooks/useOrganisation';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { BillingProfileCard } from './BillingProfileCard';
import { 
  Building2, 
  Users, 
  Crown, 
  Loader2, 
  Check, 
  Sparkles,
  MessageSquare,
  Percent,
  Package,
  CreditCard,
  Settings
} from 'lucide-react';

interface OrganisationSettingsProps {
  onUpgradeClick?: () => void;
}

export function OrganisationSettings({ onUpgradeClick }: OrganisationSettingsProps) {
  const navigate = useNavigate();
  const { 
    organisation, 
    members, 
    technicians,
    isEvolutionPlan, 
    isOwner, 
    updateOrganisationName,
    updateTechnician,
    loading 
  } = useOrganisation();
  
  const [orgName, setOrgName] = useState(organisation?.name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isSavingBilling, setIsSavingBilling] = useState(false);
  
  // Billing settings for independent users (uses default technician)
  const defaultTechnician = technicians.find(t => t.is_default) || technicians[0];
  const [billingSettings, setBillingSettings] = useState({
    distribution_category_cuivre: '1.7',
    distribution_category_fibre: '1.7',
    praxedo_deduction: false,
    praxedo_amount: 80,
    material_deduction: 0
  });

  useEffect(() => {
    if (organisation?.name) {
      setOrgName(organisation.name);
    }
  }, [organisation?.name]);

  useEffect(() => {
    if (defaultTechnician) {
      setBillingSettings({
        distribution_category_cuivre: defaultTechnician.distribution_category_cuivre || '1.7',
        distribution_category_fibre: defaultTechnician.distribution_category_fibre || '1.7',
        praxedo_deduction: defaultTechnician.praxedo_deduction || false,
        praxedo_amount: defaultTechnician.praxedo_amount ?? 80,
        material_deduction: defaultTechnician.material_deduction || 0
      });
    }
  }, [defaultTechnician?.id]);

  const handleSaveName = async () => {
    if (!orgName.trim()) return;

    setIsSaving(true);
    const success = await updateOrganisationName(orgName.trim());
    setIsSaving(false);

    if (success) {
      toast({
        title: "Nom mis à jour",
        description: "Le nom de l'organisation a été modifié."
      });
    } else {
      toast({
        title: "Erreur",
        description: "Impossible de modifier le nom.",
        variant: "destructive"
      });
    }
  };

  const handleSaveBillingSettings = async () => {
    if (!defaultTechnician) return;

    setIsSavingBilling(true);
    const success = await updateTechnician(defaultTechnician.id, {
      distribution_category_cuivre: billingSettings.distribution_category_cuivre,
      distribution_category_fibre: billingSettings.distribution_category_fibre,
      praxedo_deduction: billingSettings.praxedo_deduction,
      praxedo_amount: billingSettings.praxedo_amount,
      material_deduction: billingSettings.material_deduction
    });
    setIsSavingBilling(false);

    if (success) {
      toast({
        title: "Paramètres sauvegardés",
        description: "Vos paramètres de facturation ont été mis à jour."
      });
    } else {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder les paramètres.",
        variant: "destructive"
      });
    }
  };

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { plan: 'evolution' }
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (error) {
      console.error('Upgrade error:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'accéder au paiement. Veuillez réessayer.",
        variant: "destructive"
      });
    } finally {
      setIsUpgrading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const evolutionFeatures = [
    "Gestion multi-techniciens",
    "Jusqu'à 4 utilisateurs",
    "Facturation centralisée",
    "Filtres avancés par technicien"
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
          <Building2 className="w-8 h-8 text-primary" />
          Organisation
        </h1>
        <p className="text-muted-foreground mt-1">
          Configurez vos paramètres de facturation et gérez votre organisation.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Billing Settings Card - For Independent users */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" />
              Paramètres de facturation
            </CardTitle>
            <CardDescription>
              Configurez les paramètres par défaut pour vos imports. Ces valeurs seront appliquées automatiquement lors du contrôle des attachements.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Distribution Categories */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Percent className="w-4 h-4 text-muted-foreground" />
                Catégories de répartition
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="distribution-cuivre">Cuivre (Lot 2)</Label>
                  <Select 
                    value={billingSettings.distribution_category_cuivre} 
                    onValueChange={(value) => setBillingSettings(prev => ({ ...prev, distribution_category_cuivre: value }))}
                  >
                    <SelectTrigger id="distribution-cuivre">
                      <SelectValue placeholder="Catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1.7">1.7 (70% technicien)</SelectItem>
                      <SelectItem value="1.65">1.65 (65% technicien)</SelectItem>
                      <SelectItem value="1.6">1.6 (60% technicien)</SelectItem>
                      <SelectItem value="1.5">1.5 (50% technicien)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="distribution-fibre">Fibre (Lot 1)</Label>
                  <Select 
                    value={billingSettings.distribution_category_fibre} 
                    onValueChange={(value) => setBillingSettings(prev => ({ ...prev, distribution_category_fibre: value }))}
                  >
                    <SelectTrigger id="distribution-fibre">
                      <SelectValue placeholder="Catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1.7">1.7 (70% technicien)</SelectItem>
                      <SelectItem value="1.65">1.65 (65% technicien)</SelectItem>
                      <SelectItem value="1.6">1.6 (60% technicien)</SelectItem>
                      <SelectItem value="1.5">1.5 (50% technicien)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Separator />

            {/* Deductions */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-muted-foreground" />
                Déductions
              </h4>
              <div className="space-y-4">
                <div className="p-3 rounded-lg border bg-muted/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="praxedo" className="font-medium">Déduction Praxedo</Label>
                      <p className="text-sm text-muted-foreground">Déduire un montant pour la licence Praxedo</p>
                    </div>
                    <Switch
                      id="praxedo"
                      checked={billingSettings.praxedo_deduction}
                      onCheckedChange={(checked) => setBillingSettings(prev => ({ ...prev, praxedo_deduction: checked }))}
                    />
                  </div>
                  {billingSettings.praxedo_deduction && (
                    <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                      <Label htmlFor="praxedo-amount" className="text-sm text-muted-foreground whitespace-nowrap">Montant :</Label>
                      <div className="relative max-w-[120px]">
                        <Input
                          id="praxedo-amount"
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="80.00"
                          className="pr-6"
                          value={billingSettings.praxedo_amount || ''}
                          onChange={(e) => setBillingSettings(prev => ({ ...prev, praxedo_amount: parseFloat(e.target.value) || 0 }))}
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">€</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-muted-foreground" />
                    <Label htmlFor="material">Déduction matériel (€)</Label>
                  </div>
                  <Input
                    id="material"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="max-w-xs"
                    value={billingSettings.material_deduction || ''}
                    onChange={(e) => setBillingSettings(prev => ({ ...prev, material_deduction: parseFloat(e.target.value) || 0 }))}
                  />
                  <p className="text-sm text-muted-foreground">Montant à déduire pour le matériel fourni</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button onClick={handleSaveBillingSettings} disabled={isSavingBilling} className="gap-2">
                {isSavingBilling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Sauvegarder les paramètres
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Billing Profile Card */}
        <BillingProfileCard />

        {/* Organisation Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Informations générales</CardTitle>
            <CardDescription>
              Nom et détails de votre organisation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="org-name">Nom de l'organisation</Label>
              <div className="flex gap-2">
                <Input
                  id="org-name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  disabled={!isOwner}
                  placeholder="Mon entreprise"
                />
                {isOwner && (
                  <Button 
                    onClick={handleSaveName} 
                    disabled={isSaving || orgName === organisation?.name}
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </Button>
                )}
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Membres</span>
                <p className="font-medium flex items-center gap-1 mt-1">
                  <Users className="w-4 h-4" />
                  {members.length} / {isEvolutionPlan ? 4 : 1}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Techniciens</span>
                <p className="font-medium flex items-center gap-1 mt-1">
                  <Users className="w-4 h-4" />
                  {technicians.filter(t => t.active).length} actifs
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Plan Card */}
        <Card className={isEvolutionPlan ? 'border-primary/50 bg-primary/5' : ''}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Crown className={`w-5 h-5 ${isEvolutionPlan ? 'text-primary' : 'text-muted-foreground'}`} />
                Abonnement
              </CardTitle>
              <Badge variant={isEvolutionPlan ? "default" : "secondary"}>
                {isEvolutionPlan ? 'Évolution' : 'Auto-Entrepreneur'}
              </Badge>
            </div>
            <CardDescription>
              {isEvolutionPlan 
                ? "Vous bénéficiez de toutes les fonctionnalités avancées."
                : "Passez à l'offre Évolution pour débloquer plus de fonctionnalités."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEvolutionPlan && (
              <>
                <div className="p-4 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <span className="font-medium">Offre Évolution</span>
                    <span className="text-xl font-bold ml-auto">49€<span className="text-sm font-normal text-muted-foreground">/mois</span></span>
                  </div>
                  <ul className="space-y-2">
                    {evolutionFeatures.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <Button 
                  onClick={() => navigate('/contact')} 
                  className="w-full gap-2"
                  variant="outline"
                >
                  <MessageSquare className="w-4 h-4" />
                  Nous contacter
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  Vous gérez plusieurs techniciens ? <span className="text-primary font-medium">Offre personnalisable.</span>
                </p>
              </>
            )}

            {isEvolutionPlan && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Plan actuel</span>
                  <span className="font-medium">49€/mois</span>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={async () => {
                    try {
                      const { data, error } = await supabase.functions.invoke('customer-portal');
                      if (error) throw error;
                      if (data?.url) window.open(data.url, '_blank');
                    } catch (error) {
                      console.error('Portal error:', error);
                      toast({
                        title: "Erreur",
                        description: "Impossible d'accéder au portail de gestion.",
                        variant: "destructive"
                      });
                    }
                  }}
                >
                  Gérer mon abonnement
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useOrganisation, Technician } from '@/hooks/useOrganisation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from '@/hooks/use-toast';
import { Users, Plus, Pencil, Trash2, Phone, Mail, User, Loader2, Percent, Package, CreditCard } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function TechniciansView() {
  const { 
    technicians, 
    isEvolutionPlan, 
    isOwner, 
    addTechnician, 
    updateTechnician, 
    deleteTechnician,
    loading 
  } = useOrganisation();
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingTechnician, setEditingTechnician] = useState<Technician | null>(null);
  const [formData, setFormData] = useState({ 
    name: '', 
    email: '', 
    phone: '',
    distribution_category_cuivre: '1.7',
    distribution_category_fibre: '1.7',
    praxedo_deduction: false,
    praxedo_amount: 80,
    material_deduction: 0
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setFormData({ 
      name: '', 
      email: '', 
      phone: '',
      distribution_category_cuivre: '1.7',
      distribution_category_fibre: '1.7',
      praxedo_deduction: false,
      praxedo_amount: 80,
      material_deduction: 0
    });
    setEditingTechnician(null);
  };

  const handleAddTechnician = async () => {
    if (!formData.name.trim()) {
      toast({
        title: "Erreur",
        description: "Le nom du technicien est obligatoire.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    const result = await addTechnician(
      formData.name.trim(), 
      formData.email.trim(), 
      formData.phone.trim(),
      formData.distribution_category_cuivre,
      formData.distribution_category_fibre,
      formData.praxedo_deduction,
      formData.material_deduction
    );
    setIsSubmitting(false);

    if (result) {
      toast({
        title: "Technicien ajouté",
        description: `${formData.name} a été ajouté avec succès.`
      });
      resetForm();
      setIsAddDialogOpen(false);
    } else {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le technicien.",
        variant: "destructive"
      });
    }
  };

  const handleUpdateTechnician = async () => {
    if (!editingTechnician || !formData.name.trim()) return;

    setIsSubmitting(true);
    const success = await updateTechnician(editingTechnician.id, {
      name: formData.name.trim(),
      email: formData.email.trim() || null,
      phone: formData.phone.trim() || null,
      distribution_category_cuivre: formData.distribution_category_cuivre,
      distribution_category_fibre: formData.distribution_category_fibre,
      praxedo_deduction: formData.praxedo_deduction,
      praxedo_amount: formData.praxedo_amount,
      material_deduction: formData.material_deduction
    });
    setIsSubmitting(false);

    if (success) {
      toast({
        title: "Technicien modifié",
        description: "Les informations ont été mises à jour."
      });
      resetForm();
    } else {
      toast({
        title: "Erreur",
        description: "Impossible de modifier le technicien.",
        variant: "destructive"
      });
    }
  };

  const handleToggleActive = async (technician: Technician) => {
    const success = await updateTechnician(technician.id, { active: !technician.active });
    if (success) {
      toast({
        title: technician.active ? "Technicien désactivé" : "Technicien activé",
        description: `${technician.name} a été ${technician.active ? 'désactivé' : 'activé'}.`
      });
    }
  };

  const handleDelete = async (technician: Technician) => {
    const success = await deleteTechnician(technician.id);
    if (success) {
      toast({
        title: "Technicien supprimé",
        description: `${technician.name} a été supprimé.`
      });
    } else {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer ce technicien.",
        variant: "destructive"
      });
    }
  };

  const openEditDialog = (technician: Technician) => {
    setEditingTechnician(technician);
    setFormData({
      name: technician.name,
      email: technician.email || '',
      phone: technician.phone || '',
      distribution_category_cuivre: technician.distribution_category_cuivre || '1.7',
      distribution_category_fibre: technician.distribution_category_fibre || '1.7',
      praxedo_deduction: technician.praxedo_deduction || false,
      praxedo_amount: technician.praxedo_amount ?? 80,
      material_deduction: technician.material_deduction || 0
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isEvolutionPlan) {
    return null; // Ne rien afficher pour les indépendants
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            Techniciens
          </h2>
          <p className="text-muted-foreground mt-1">
            Gérez les techniciens de votre équipe
          </p>
        </div>
        
        {isOwner && (
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Ajouter un technicien
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nouveau technicien</DialogTitle>
                <DialogDescription>
                  Ajoutez un technicien à votre équipe pour suivre ses interventions.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom *</Label>
                  <Input
                    id="name"
                    placeholder="Ex: Jean Dupont"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="jean.dupont@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Téléphone</Label>
                  <Input
                    id="phone"
                    placeholder="06 12 34 56 78"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>

                {/* Paramètres de facturation */}
                <div className="border-t pt-4 mt-4">
                  <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                    <Percent className="w-4 h-4" />
                    Paramètres de facturation
                  </h4>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="distribution-cuivre" className="text-xs">Cuivre (Lot 2)</Label>
                        <Select 
                          value={formData.distribution_category_cuivre} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, distribution_category_cuivre: value }))}
                        >
                          <SelectTrigger id="distribution-cuivre" className="h-9">
                            <SelectValue placeholder="Catégorie" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1.7">1.7 (70%)</SelectItem>
                            <SelectItem value="1.65">1.65 (65%)</SelectItem>
                            <SelectItem value="1.6">1.6 (60%)</SelectItem>
                            <SelectItem value="1.5">1.5 (50%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="distribution-fibre" className="text-xs">Fibre (Lot 1)</Label>
                        <Select 
                          value={formData.distribution_category_fibre} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, distribution_category_fibre: value }))}
                        >
                          <SelectTrigger id="distribution-fibre" className="h-9">
                            <SelectValue placeholder="Catégorie" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1.7">1.7 (70%)</SelectItem>
                            <SelectItem value="1.65">1.65 (65%)</SelectItem>
                            <SelectItem value="1.6">1.6 (60%)</SelectItem>
                            <SelectItem value="1.5">1.5 (50%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-muted-foreground" />
                          <Label htmlFor="praxedo">Déduction Praxedo</Label>
                        </div>
                        <Switch
                          id="praxedo"
                          checked={formData.praxedo_deduction}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, praxedo_deduction: checked }))}
                        />
                      </div>
                      {formData.praxedo_deduction && (
                        <div className="flex items-center gap-2 pl-6">
                          <Label htmlFor="praxedo-amount" className="text-sm text-muted-foreground whitespace-nowrap">Montant :</Label>
                          <div className="relative max-w-[120px]">
                            <Input
                              id="praxedo-amount"
                              type="number"
                              step="0.01"
                              min="0"
                              placeholder="80.00"
                              className="pr-6"
                              value={formData.praxedo_amount || ''}
                              onChange={(e) => setFormData(prev => ({ ...prev, praxedo_amount: parseFloat(e.target.value) || 0 }))}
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
                        value={formData.material_deduction || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, material_deduction: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleAddTechnician} disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Ajouter
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {technicians.map((technician) => (
          <Card key={technician.id} className={!technician.active ? 'opacity-60' : ''}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{technician.name}</CardTitle>
                    <CardDescription className="text-xs">
                      Technicien
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {!technician.active && (
                    <Badge variant="outline" className="text-xs">Inactif</Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {technician.email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  <span>{technician.email}</span>
                </div>
              )}
              {technician.phone && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="w-4 h-4" />
                  <span>{technician.phone}</span>
                </div>
              )}
              
              {/* Paramètres de facturation */}
              <div className="border-t pt-3 mt-3 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Percent className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Cuivre:</span>
                  <Badge variant="outline" className="text-xs">
                    {technician.distribution_category_cuivre || '1.7'}
                  </Badge>
                  <span className="text-muted-foreground">Fibre:</span>
                  <Badge variant="outline" className="text-xs">
                    {technician.distribution_category_fibre || '1.7'}
                  </Badge>
                </div>
                {technician.praxedo_deduction && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CreditCard className="w-4 h-4" />
                    <span>Praxedo: -80€</span>
                  </div>
                )}
                {(technician.material_deduction ?? 0) > 0 && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Package className="w-4 h-4" />
                    <span>Matériel: -{technician.material_deduction?.toFixed(2)}€</span>
                  </div>
                )}
              </div>
              
              {isOwner && (
                <div className="flex items-center justify-between pt-3 border-t">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={technician.active}
                      onCheckedChange={() => handleToggleActive(technician)}
                      disabled={technician.is_default}
                    />
                    <span className="text-sm text-muted-foreground">Actif</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Dialog open={editingTechnician?.id === technician.id} onOpenChange={(open) => !open && resetForm()}>
                      <DialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => openEditDialog(technician)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Modifier le technicien</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="edit-name">Nom *</Label>
                            <Input
                              id="edit-name"
                              value={formData.name}
                              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-email">Email</Label>
                            <Input
                              id="edit-email"
                              type="email"
                              value={formData.email}
                              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-phone">Téléphone</Label>
                            <Input
                              id="edit-phone"
                              value={formData.phone}
                              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                            />
                          </div>

                          {/* Paramètres de facturation */}
                          <div className="border-t pt-4 mt-4">
                            <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                              <Percent className="w-4 h-4" />
                              Paramètres de facturation
                            </h4>
                            
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                  <Label htmlFor="edit-distribution-cuivre" className="text-xs">Cuivre (Lot 2)</Label>
                                  <Select 
                                    value={formData.distribution_category_cuivre} 
                                    onValueChange={(value) => setFormData(prev => ({ ...prev, distribution_category_cuivre: value }))}
                                  >
                                    <SelectTrigger id="edit-distribution-cuivre" className="h-9">
                                      <SelectValue placeholder="Catégorie" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="1.7">1.7 (70%)</SelectItem>
                                      <SelectItem value="1.65">1.65 (65%)</SelectItem>
                                      <SelectItem value="1.6">1.6 (60%)</SelectItem>
                                      <SelectItem value="1.5">1.5 (50%)</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="edit-distribution-fibre" className="text-xs">Fibre (Lot 1)</Label>
                                  <Select 
                                    value={formData.distribution_category_fibre} 
                                    onValueChange={(value) => setFormData(prev => ({ ...prev, distribution_category_fibre: value }))}
                                  >
                                    <SelectTrigger id="edit-distribution-fibre" className="h-9">
                                      <SelectValue placeholder="Catégorie" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="1.7">1.7 (70%)</SelectItem>
                                      <SelectItem value="1.65">1.65 (65%)</SelectItem>
                                      <SelectItem value="1.6">1.6 (60%)</SelectItem>
                                      <SelectItem value="1.5">1.5 (50%)</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <CreditCard className="w-4 h-4 text-muted-foreground" />
                                  <Label htmlFor="edit-praxedo">Déduction Praxedo (80€)</Label>
                                </div>
                                <Switch
                                  id="edit-praxedo"
                                  checked={formData.praxedo_deduction}
                                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, praxedo_deduction: checked }))}
                                />
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <Package className="w-4 h-4 text-muted-foreground" />
                                  <Label htmlFor="edit-material">Déduction matériel (€)</Label>
                                </div>
                                <Input
                                  id="edit-material"
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  placeholder="0.00"
                                  value={formData.material_deduction || ''}
                                  onChange={(e) => setFormData(prev => ({ ...prev, material_deduction: parseFloat(e.target.value) || 0 }))}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={resetForm}>Annuler</Button>
                          <Button onClick={handleUpdateTechnician} disabled={isSubmitting}>
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            Enregistrer
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    
                    {!technician.is_default && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Supprimer ce technicien ?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Cette action est irréversible. Les interventions associées seront réattribuées au technicien par défaut.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => handleDelete(technician)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Supprimer
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {technicians.length === 0 && (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <Users className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground">Aucun technicien</h3>
            <p className="text-muted-foreground mt-1">
              Ajoutez des techniciens pour suivre leurs interventions.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

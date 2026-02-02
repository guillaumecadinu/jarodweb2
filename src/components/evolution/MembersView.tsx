import React, { useState, useEffect } from 'react';
import { useOrganisation, OrganisationMember } from '@/hooks/useOrganisation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { supabase } from '@/integrations/supabase/client';
import { UsersRound, Plus, Trash2, Mail, Crown, User, Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface MemberWithEmail extends OrganisationMember {
  email?: string;
}

export function MembersView() {
  const { 
    members, 
    isEvolutionPlan, 
    isOwner, 
    removeMember,
    loading 
  } = useOrganisation();
  
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [membersWithEmails, setMembersWithEmails] = useState<MemberWithEmail[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);
    };
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    // For now, we just use members as-is
    // In a full implementation, we'd fetch emails from a profiles table or edge function
    setMembersWithEmails(members as MemberWithEmail[]);
  }, [members]);

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer une adresse email.",
        variant: "destructive"
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      toast({
        title: "Email invalide",
        description: "Veuillez entrer une adresse email valide.",
        variant: "destructive"
      });
      return;
    }

    if (members.length >= 4) {
      toast({
        title: "Limite atteinte",
        description: "Vous avez atteint la limite de 4 membres.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Call edge function to send invitation
      const { data, error } = await supabase.functions.invoke('invite-member', {
        body: { email: inviteEmail.trim() }
      });

      if (error) throw error;

      toast({
        title: "Invitation envoyée",
        description: `Une invitation a été envoyée à ${inviteEmail}.`
      });
      
      setInviteEmail('');
      setIsInviteDialogOpen(false);
    } catch (error) {
      console.error('Invite error:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer l'invitation. Cette fonctionnalité sera disponible prochainement.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveMember = async (member: MemberWithEmail) => {
    const success = await removeMember(member.id);
    if (success) {
      toast({
        title: "Membre supprimé",
        description: "Le membre a été retiré de l'organisation."
      });
    } else {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer ce membre.",
        variant: "destructive"
      });
    }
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

  const canInviteMore = members.length < 4;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <UsersRound className="w-6 h-6 text-primary" />
            Utilisateurs
          </h2>
          <p className="text-muted-foreground mt-1">
            Gérez les membres de votre organisation ({members.length}/4)
          </p>
        </div>
        
        {isOwner && canInviteMore && (
          <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Inviter un membre
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Inviter un membre</DialogTitle>
                <DialogDescription>
                  Envoyez une invitation par email pour ajouter un membre à votre organisation.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Adresse email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="collaborateur@email.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                  />
                </div>
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Le membre recevra un email avec un lien pour rejoindre votre organisation.
                  </AlertDescription>
                </Alert>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsInviteDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleInviteMember} disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Mail className="w-4 h-4 mr-2" />}
                  Envoyer l'invitation
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {membersWithEmails.map((member) => (
          <Card key={member.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    {member.role === 'owner' ? (
                      <Crown className="w-5 h-5 text-primary" />
                    ) : (
                      <User className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {member.email || `Membre #${member.id.slice(0, 8)}`}
                      {member.user_id === currentUserId && (
                        <Badge variant="outline" className="text-xs">Vous</Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="text-xs capitalize">
                      {member.role === 'owner' ? 'Propriétaire' : 'Membre'}
                    </CardDescription>
                  </div>
                </div>
                
                {isOwner && member.role !== 'owner' && member.user_id !== currentUserId && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Retirer ce membre ?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Ce membre n'aura plus accès aux données de l'organisation. Cette action est irréversible.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleRemoveMember(member)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Retirer
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground">
                Membre depuis le {new Date(member.created_at).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!canInviteMore && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Vous avez atteint la limite de 4 membres pour l'offre Évolution.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

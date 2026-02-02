import React, { useState } from 'react';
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
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Trash2, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface DeleteAccountDialogProps {
  userEmail: string;
  onAccountDeleted: () => void;
}

export function DeleteAccountDialog({ userEmail, onAccountDeleted }: DeleteAccountDialogProps) {
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);

  const expectedText = 'SUPPRIMER';
  const isConfirmed = confirmText === expectedText;

  const handleDeleteAccount = async () => {
    if (!isConfirmed) return;

    setIsDeleting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Session invalide');
      }

      const response = await supabase.functions.invoke('delete-account', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Erreur lors de la suppression');
      }

      // Clear local storage
      localStorage.removeItem('price_table');
      localStorage.removeItem('technician_info');
      localStorage.removeItem('data_protection_consent');

      toast({
        title: "Compte supprimé",
        description: "Votre compte et toutes vos données ont été définitivement supprimés.",
      });

      setOpen(false);
      onAccountDeleted();
    } catch (error) {
      console.error('Delete account error:', error);
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de supprimer le compte",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          className="flex items-center gap-2 w-full justify-start px-3 py-2 text-sm text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="w-4 h-4" />
          <span>Supprimer le compte</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <AlertDialogTitle className="text-xl">Supprimer votre compte</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="space-y-3 text-left">
            <p>
              Cette action est <span className="font-semibold text-destructive">irréversible</span>. 
              Toutes vos données seront définitivement supprimées :
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Votre profil technicien</li>
              <li>Votre table de prix personnalisée</li>
              <li>Vos signatures et logos</li>
              <li>Votre compte utilisateur ({userEmail})</li>
            </ul>
            <div className="pt-2">
              <p className="text-sm mb-2">
                Pour confirmer, tapez <span className="font-mono font-bold text-destructive">{expectedText}</span> ci-dessous :
              </p>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                placeholder="Tapez SUPPRIMER"
                className="font-mono"
                disabled={isDeleting}
              />
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Annuler</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDeleteAccount}
            disabled={!isConfirmed || isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Suppression...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer définitivement
              </>
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

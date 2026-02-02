import React from 'react';
import { CheckCircle2, XCircle, Lock, Save, Loader2 } from 'lucide-react';

interface StatusBannerProps {
  hasErrors: boolean;
  canSave: boolean;
  missingOptions?: string[];
  onSaveAsPending: () => void;
  isSavingPending?: boolean;
  isValidated?: boolean;
  invoiceNumber?: string | null;
}

export function StatusBanner({ 
  hasErrors, 
  canSave, 
  missingOptions = [],
  onSaveAsPending,
  isSavingPending = false,
  isValidated = false,
  invoiceNumber,
}: StatusBannerProps) {
  if (hasErrors) {
    return (
      <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center flex-shrink-0">
            <XCircle className="w-6 h-6 text-destructive" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-destructive text-lg">
              Validation impossible – corrections requises
            </h3>
            <p className="text-destructive/80 text-sm mt-1">
              Des erreurs ont été détectées dans les données. Veuillez corriger les lignes en erreur avant de continuer.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Already validated state
  if (isValidated && invoiceNumber) {
    return (
      <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Lock className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-primary text-lg">
              Facture archivée définitivement
            </h3>
            <p className="text-primary/80 text-sm mt-1">
              N° {invoiceNumber} — Document comptable légal, non modifiable.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-success/10 border border-success/20 rounded-xl p-6 animate-fade-in space-y-4 relative">
      
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-6 h-6 text-success" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-success text-lg">
            {canSave 
              ? 'Attachement prêt à être enregistré'
              : 'Données valides – Configurez les options ci-dessous'}
          </h3>
          <p className="text-success/80 text-sm mt-1">
            {canSave 
              ? 'Enregistrez la facture pour pouvoir télécharger vos documents.'
              : 'Sélectionnez le pourcentage et les déductions avant de continuer.'}
          </p>
        </div>
        
        {/* Save button */}
        {canSave && (
          <div className="relative animate-scale-in">
            <button
              onClick={onSaveAsPending}
              disabled={isSavingPending}
              className="group relative flex items-center gap-3 px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {isSavingPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5 group-hover:scale-110 transition-transform duration-300" />
              )}
              <span>{isSavingPending ? 'Enregistrement...' : 'Enregistrer la facture'}</span>
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </button>
          </div>
        )}
      </div>
      
    </div>
  );
}
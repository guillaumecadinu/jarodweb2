import React, { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertTriangle, Lock, FileCheck } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface InvoiceValidationCheckboxProps {
  onValidate: () => Promise<void>;
  disabled?: boolean;
  isValidating?: boolean;
}

export function InvoiceValidationCheckbox({ 
  onValidate, 
  disabled = false,
  isValidating = false 
}: InvoiceValidationCheckboxProps) {
  const [isChecked, setIsChecked] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const handleCheckChange = (checked: boolean) => {
    if (checked) {
      setShowConfirmDialog(true);
    } else {
      setIsChecked(false);
    }
  };

  const handleConfirm = async () => {
    setShowConfirmDialog(false);
    setIsChecked(true);
    await onValidate();
  };

  const handleCancel = () => {
    setShowConfirmDialog(false);
    setIsChecked(false);
  };

  return (
    <>
      <div className={`
        flex items-center gap-3 p-4 rounded-lg border-2 transition-all
        ${isChecked 
          ? 'bg-success/10 border-success/30' 
          : 'bg-muted/50 border-muted hover:border-primary/30'
        }
        ${disabled || isValidating ? 'opacity-50 cursor-not-allowed' : ''}
      `}>
        <Checkbox
          id="validate-invoice"
          checked={isChecked}
          onCheckedChange={handleCheckChange}
          disabled={disabled || isValidating || isChecked}
          className="h-5 w-5"
        />
        <label 
          htmlFor="validate-invoice" 
          className={`flex items-center gap-2 text-sm font-medium cursor-pointer select-none ${
            disabled || isValidating || isChecked ? 'cursor-not-allowed' : ''
          }`}
        >
          {isChecked ? (
            <>
              <Lock className="w-4 h-4 text-success" />
              <span className="text-success">Facture validée et enregistrée</span>
            </>
          ) : isValidating ? (
            <>
              <FileCheck className="w-4 h-4 animate-pulse" />
              <span>Validation en cours...</span>
            </>
          ) : (
            <>
              <FileCheck className="w-4 h-4" />
              <span>Valider et archiver cette facture</span>
            </>
          )}
        </label>
      </div>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Confirmation de validation
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                Vous êtes sur le point de valider définitivement cette facture. 
                Cette action est <strong className="text-foreground">irréversible</strong>.
              </p>
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-amber-800 dark:text-amber-200 text-sm">
                <p className="font-medium mb-1">⚠️ Document comptable légal</p>
                <p>
                  Une fois validée, la facture recevra un numéro unique et sera 
                  archivée conformément aux obligations légales. Elle ne pourra 
                  plus être modifiée ni supprimée.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirm}
              className="bg-success hover:bg-success/90"
            >
              <Lock className="w-4 h-4 mr-2" />
              Valider définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

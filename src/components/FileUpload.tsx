import React, { useCallback, useState, useEffect } from 'react';
import { Upload, FileText, X, CheckCircle2, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';

// Security constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['text/csv', 'application/vnd.ms-excel', 'text/plain', ''];
const ALLOWED_EXTENSIONS = ['.csv'];

interface FileUploadProps {
  onFileLoad: (content: string, fileName: string) => void;
  accept?: string;
  label?: string;
  externalFileName?: string | null;
  importStats?: {
    totalInterventions: number;
    interventionsFacturables: number;
  } | null;
}

// Validate file extension
const hasValidExtension = (fileName: string): boolean => {
  const extension = fileName.toLowerCase().slice(fileName.lastIndexOf('.'));
  return ALLOWED_EXTENSIONS.includes(extension);
};

// Validate CSV content structure
const isValidCsvContent = (content: string): boolean => {
  // Check if content has at least one delimiter (comma or semicolon)
  const hasDelimiter = content.includes(';') || content.includes(',');
  // Check if content has at least one line break (indicating multiple rows)
  const hasMultipleRows = content.includes('\n') || content.includes('\r');
  return hasDelimiter && (hasMultipleRows || content.trim().length > 0);
};

export function FileUpload({ onFileLoad, accept = '.csv', label = 'Fichier CSV', externalFileName, importStats }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingStep, setLoadingStep] = useState(0);

  // Ensure the loading UI is visible long enough to feel intentional.
  const MIN_LOADING_DURATION_MS = 2000;
  
  const loadingSteps = [
    "Lecture du fichier...",
    "Analyse des données...",
    "Validation des interventions...",
    "Finalisation..."
  ];

  // Sync with external fileName (for reset functionality)
  useEffect(() => {
    if (externalFileName === '' || externalFileName === null) {
      setFileName(null);
      setShowSuccess(false);
      setIsLoading(false);
      setLoadingStep(0);
    }
  }, [externalFileName]);

  // Animate progress bar and loading steps - 2 seconds total duration
  useEffect(() => {
    if (isLoading && progress < 90) {
      const timer = setTimeout(() => {
        setProgress(prev => {
          // Increment to reach ~90% in 2 seconds (2000ms / 100ms intervals = 20 steps, 90/20 = 4.5 per step)
          const newProgress = Math.min(prev + 4.5 + Math.random() * 2, 90);
          // Update loading step based on progress
          if (newProgress > 75) setLoadingStep(3);
          else if (newProgress > 50) setLoadingStep(2);
          else if (newProgress > 25) setLoadingStep(1);
          return newProgress;
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isLoading, progress]);

  const handleFile = useCallback((file: File) => {
    // 1. File size validation
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "Fichier trop volumineux",
        description: `Taille maximale autorisée : 10 Mo. Votre fichier fait ${(file.size / (1024 * 1024)).toFixed(1)} Mo.`,
        variant: "destructive",
      });
      return;
    }

    // 2. Extension validation
    if (!hasValidExtension(file.name)) {
      toast({
        title: "Type de fichier invalide",
        description: "Seuls les fichiers CSV sont acceptés.",
        variant: "destructive",
      });
      return;
    }

    // 3. MIME type validation (with fallback for empty MIME)
    if (file.type && !ALLOWED_MIME_TYPES.includes(file.type)) {
      toast({
        title: "Type de fichier non reconnu",
        description: "Le fichier ne semble pas être un CSV valide.",
        variant: "destructive",
      });
      return;
    }

    const startedAt = Date.now();

    setIsLoading(true);
    setProgress(0);
    setFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      
      // 4. Content structure validation
      if (!isValidCsvContent(content)) {
        setIsLoading(false);
        setFileName(null);
        toast({
          title: "Format CSV invalide",
          description: "Le fichier ne contient pas de données CSV valides (séparateurs manquants).",
          variant: "destructive",
        });
        return;
      }

      // Finish with a minimum loading duration (so the animation isn't instantaneous)
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, MIN_LOADING_DURATION_MS - elapsed);

      setTimeout(() => {
        // Complete the progress bar
        setProgress(100);

        // Small delay to show 100% before transitioning
        setTimeout(() => {
          setIsLoading(false);
          setShowSuccess(true);
          onFileLoad(content, file.name);

          setTimeout(() => setShowSuccess(false), 2500);
        }, 300);
      }, remaining);
    };

    reader.onerror = () => {
      setIsLoading(false);
      setFileName(null);
      toast({
        title: "Erreur de lecture",
        description: "Impossible de lire le fichier.",
        variant: "destructive",
      });
    };

    reader.readAsText(file, 'UTF-8');
  }, [onFileLoad]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const clearFile = useCallback(() => {
    setFileName(null);
    setShowSuccess(false);
    setIsLoading(false);
    setProgress(0);
  }, []);

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-foreground mb-2">
        {label}
      </label>
      
      {/* Loading state with circular progress indicator */}
      {isLoading && fileName && (
        <div className="rounded-xl p-6 bg-gradient-to-br from-primary/5 to-blue-500/5 border border-primary/20 animate-fade-in">
          <div className="flex items-center gap-6">
            {/* Circular progress indicator */}
            <div className="relative w-20 h-20 flex-shrink-0">
              {/* Background circle */}
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="currentColor"
                  strokeWidth="6"
                  fill="none"
                  className="text-muted"
                />
                {/* Progress circle */}
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="url(#uploadProgressGradient)"
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 34}`}
                  strokeDashoffset={`${2 * Math.PI * 34 * (1 - progress / 100)}`}
                  className="transition-all duration-150 ease-out"
                />
                <defs>
                  <linearGradient id="uploadProgressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(220 60% 50%)" />
                  </linearGradient>
                </defs>
              </svg>
              {/* Percentage text */}
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-foreground">
                  {Math.round(progress)}%
                </span>
              </div>
              {/* Pulsing ring */}
              <div className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping opacity-20" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground truncate">{fileName}</p>
              <p className="text-sm text-primary font-medium flex items-center gap-2 mt-1">
                <span className="inline-block w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
                {loadingSteps[loadingStep]}
              </p>
              
              {/* Step indicators */}
              <div className="flex gap-1 mt-3">
                {loadingSteps.map((step, idx) => (
                  <div 
                    key={idx} 
                    className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                      idx <= loadingStep 
                        ? 'bg-primary' 
                        : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success state - Professional effect */}
      {fileName && !isLoading ? (
        <div className="relative overflow-hidden">
          {/* Professional success glow effect */}
          {showSuccess && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 via-green-400/10 to-emerald-500/20 animate-pulse rounded-xl" />
              <div 
                className="absolute inset-0 rounded-xl"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.15), transparent)',
                  animation: 'shimmer 1.5s ease-in-out infinite',
                }}
              />
            </div>
          )}
          
          <div className={`relative flex items-center justify-between rounded-xl p-4 transition-all duration-500 ${
            showSuccess 
              ? 'bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/30 border-2 border-emerald-400/50 shadow-lg shadow-emerald-500/10' 
              : 'bg-primary/5 border border-primary/20'
          }`}>
            <div className="flex items-center gap-4">
              {/* Animated checkmark icon */}
              <div className={`relative w-14 h-14 rounded-xl flex items-center justify-center transition-all duration-500 ${
                showSuccess 
                  ? 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-lg shadow-emerald-500/30' 
                  : 'bg-primary/10'
              }`}>
                {showSuccess ? (
                  <>
                    <CheckCircle2 className="w-7 h-7 text-white animate-scale-in" />
                    {/* Ripple effect */}
                    <div className="absolute inset-0 rounded-xl border-2 border-emerald-400 animate-ping opacity-30" />
                  </>
                ) : (
                  <FileText className="w-6 h-6 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className={`font-semibold transition-colors duration-300 ${
                    showSuccess ? 'text-emerald-700 dark:text-emerald-300' : 'text-foreground'
                  }`}>{fileName}</p>
                </div>
                {showSuccess && importStats ? (
                  <div className="flex items-center gap-3 mt-1">
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold">
                      ✓ {importStats.interventionsFacturables} OT conformes et facturables
                    </p>
                    {importStats.totalInterventions > importStats.interventionsFacturables && (
                      <span className="text-xs text-muted-foreground">
                        / {importStats.totalInterventions} total
                      </span>
                    )}
                  </div>
                ) : (
                  <p className={`text-sm transition-all duration-300 ${
                    showSuccess ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted-foreground'
                  }`}>
                    {showSuccess ? '✓ Importation réussie' : 'Fichier chargé'}
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={clearFile}
              className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-muted-foreground hover:text-destructive" />
            </button>
          </div>
          
          {/* CSS for shimmer animation */}
          {showSuccess && (
            <style>{`
              @keyframes shimmer {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(100%); }
              }
            `}</style>
          )}
        </div>
      ) : !isLoading && (
        <div
          id="upload-drop-zone"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`upload-zone ${isDragging ? 'upload-zone-active' : ''} animate-fade-in`}
        >
          <input
            type="file"
            accept={accept}
            onChange={handleInputChange}
            className="hidden"
            id="praxedo-file-upload"
          />
          <label htmlFor="praxedo-file-upload" className="cursor-pointer">
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center animate-[pulse_2s_ease-in-out_infinite] hover:scale-110 transition-transform duration-300">
                <Upload className="w-6 h-6 text-primary animate-[bounce_1.5s_ease-in-out_infinite]" />
              </div>
              <div className="text-center">
                <p className="font-medium text-foreground animate-fade-in" style={{ animationDelay: '0.1s' }}>
                  Glissez votre fichier ici
                </p>
                <p className="text-sm text-muted-foreground mt-1 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                  ou <span className="text-primary underline hover:text-primary/80 transition-colors">parcourez</span> vos fichiers
                </p>
              </div>
              <p className="text-xs text-muted-foreground animate-fade-in" style={{ animationDelay: '0.3s' }}>
                Format accepté : CSV
              </p>
            </div>
          </label>
        </div>
      )}
    </div>
  );
}
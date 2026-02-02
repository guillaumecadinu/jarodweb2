import React, { useState, useEffect } from 'react';
import { Upload, FileText, HelpCircle } from 'lucide-react';

const EXAMPLE_FORMATS = [
  {
    title: "Format complet",
    content: `code,description,prix_coef,lot\nSAVC1,SAV cuivre,90.14,Lot 2`,
    description: "Code,Description,Prix,Lot"
  },
  {
    title: "Format simple",
    content: `SAVC1;90.14;cuivre\nFTTHM1;85.00;fibre`,
    description: "Article;Prix;Secteur"
  },
  {
    title: "Format liste",
    content: `SAVC1\nSAVC2\nRAC1`,
    description: "Un article par ligne"
  }
];

interface ImportTutorialZoneProps {
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function ImportTutorialZone({ onInputChange }: ImportTutorialZoneProps) {
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentFormatIndex, setCurrentFormatIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [displayedText, setDisplayedText] = useState('');

  // Cycle through formats when tutorial is shown
  useEffect(() => {
    if (!showTutorial) return;

    const interval = setInterval(() => {
      setCurrentFormatIndex((prev) => (prev + 1) % EXAMPLE_FORMATS.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [showTutorial]);

  // Typing animation effect
  useEffect(() => {
    if (!showTutorial) {
      setDisplayedText('');
      return;
    }

    const currentFormat = EXAMPLE_FORMATS[currentFormatIndex];
    const fullText = currentFormat.content;
    let index = 0;
    setDisplayedText('');
    setIsTyping(true);

    const typingInterval = setInterval(() => {
      if (index <= fullText.length) {
        setDisplayedText(fullText.slice(0, index));
        index++;
      } else {
        setIsTyping(false);
        clearInterval(typingInterval);
      }
    }, 50);

    return () => clearInterval(typingInterval);
  }, [showTutorial, currentFormatIndex]);

  return (
    <div className="relative">
      {/* Tutorial toggle button */}
      <button
        type="button"
        onClick={() => setShowTutorial(!showTutorial)}
        className={`absolute top-2 right-2 z-10 p-1.5 rounded-full transition-all ${
          showTutorial 
            ? 'bg-primary text-primary-foreground' 
            : 'bg-muted text-muted-foreground hover:bg-primary/20 hover:text-primary'
        }`}
        title={showTutorial ? "Masquer le tutoriel" : "Comment ça marche ?"}
      >
        <HelpCircle className="w-4 h-4" />
      </button>

      <div className="border-2 border-dashed rounded-lg transition-all duration-200 overflow-hidden border-border hover:border-primary/50 hover:bg-muted/30">
        <input
          type="file"
          accept=".csv,.txt,.tsv"
          onChange={onInputChange}
          className="hidden"
          id="price-file-upload"
        />
        
        {/* Tutorial expanded view */}
        <div className={`transition-all duration-300 ease-in-out overflow-hidden ${
          showTutorial ? 'max-h-[400px] opacity-100' : 'max-h-0 opacity-0'
        }`}>
          <div className="p-4 bg-gradient-to-b from-primary/5 to-transparent border-b border-primary/20">
            <div className="flex items-start gap-4">
              {/* File icon (static, no bounce) */}
              <div className="relative">
                <div className="w-16 h-20 bg-white border border-border rounded-lg shadow-sm flex flex-col items-center justify-center overflow-hidden">
                  <FileText className="w-6 h-6 text-primary mb-1" />
                  <span className="text-[8px] font-medium text-muted-foreground">.txt</span>
                </div>
                {/* Static upload indicator */}
                <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                  <Upload className="w-3 h-3 text-primary-foreground" />
                </div>
              </div>

              {/* Format examples */}
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  Formats supportés
                  <span className="text-xs text-muted-foreground font-normal">
                    ({currentFormatIndex + 1}/{EXAMPLE_FORMATS.length})
                  </span>
                </h4>

                {/* Format tabs */}
                <div className="flex gap-1 mb-3">
                  {EXAMPLE_FORMATS.map((format, idx) => (
                    <button
                      key={format.title}
                      onClick={() => setCurrentFormatIndex(idx)}
                      className={`px-2 py-1 text-xs rounded transition-all ${
                        idx === currentFormatIndex
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {format.title}
                    </button>
                  ))}
                </div>

                {/* Animated code block */}
                <div className="relative bg-slate-900 rounded-lg p-3 font-mono text-xs overflow-hidden">
                  <div className="absolute top-2 left-2 flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-red-500/80" />
                    <div className="w-2 h-2 rounded-full bg-yellow-500/80" />
                    <div className="w-2 h-2 rounded-full bg-green-500/80" />
                  </div>
                  <pre className="text-green-400 mt-3 whitespace-pre-wrap min-h-[60px]">
                    {displayedText}
                    {isTyping && <span className="opacity-75">|</span>}
                  </pre>
                </div>

                {/* Format description */}
                <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                  {EXAMPLE_FORMATS[currentFormatIndex].description}
                </p>
              </div>
            </div>

            {/* Tips */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1.5">
                <div className="w-4 h-4 rounded bg-sector-copper/20 flex items-center justify-center">
                  <span className="text-sector-copper text-[10px] font-bold">Cu</span>
                </div>
                <span>Fichier avec "cuivre" → secteur Cuivre</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1.5">
                <div className="w-4 h-4 rounded bg-sector-fiber/20 flex items-center justify-center">
                  <span className="text-sector-fiber text-[10px] font-bold">Fi</span>
                </div>
                <span>Fichier avec "fibre" → secteur Fibre</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main upload zone (click only) */}
        <label htmlFor="price-file-upload" className="cursor-pointer flex flex-col items-center justify-center gap-2 p-6">
          <div className="p-3 rounded-full bg-muted">
            <Upload className="w-5 h-5 text-muted-foreground" />
          </div>
          <span className="text-sm text-muted-foreground">
            Cliquez pour <span className="text-primary underline">parcourir</span>
          </span>
          {!showTutorial && (
            <span className="text-xs text-muted-foreground/60 flex items-center gap-1">
              <HelpCircle className="w-3 h-3" />
              Cliquez sur ? pour voir les formats
            </span>
          )}
        </label>
      </div>
    </div>
  );
}

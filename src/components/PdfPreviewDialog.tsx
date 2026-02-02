import React, { useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, X, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';

interface PdfPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  htmlContent: string;
  onPrint: () => void;
}

export function PdfPreviewDialog({ open, onOpenChange, htmlContent, onPrint }: PdfPreviewDialogProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [zoom, setZoom] = useState(0.7);

  useEffect(() => {
    if (open && iframeRef.current && htmlContent) {
      const iframe = iframeRef.current;
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(htmlContent);
        doc.close();
      }
    }
  }, [open, htmlContent]);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 1.2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.4));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Aperçu de la facture
            </DialogTitle>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                <button
                  onClick={handleZoomOut}
                  className="p-1.5 rounded hover:bg-background transition-colors"
                  title="Zoom arrière"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium px-2 min-w-[50px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  className="p-1.5 rounded hover:bg-background transition-colors"
                  title="Zoom avant"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto bg-muted/50 p-4">
          <div 
            className="mx-auto transition-transform duration-200 origin-top"
            style={{ 
              transform: `scale(${zoom})`,
              width: `${100 / zoom}%`,
              maxWidth: '210mm'
            }}
          >
            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              <iframe
                ref={iframeRef}
                className="w-full border-0"
                style={{ height: '297mm', minHeight: '1200px' }}
                title="Aperçu PDF"
              />
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-border flex justify-end gap-3 flex-shrink-0 bg-card">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="gap-2">
            <X className="w-4 h-4" />
            Fermer
          </Button>
          <Button onClick={onPrint} className="gap-2 btn-success">
            <Printer className="w-4 h-4" />
            Imprimer / Télécharger PDF
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

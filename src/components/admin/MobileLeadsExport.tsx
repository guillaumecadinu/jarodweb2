import { useState } from 'react';
import { Download, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const MobileLeadsExport = () => {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('export-mobile-leads');
      
      if (error) throw error;
      
      // Check if it's an error response
      if (data?.error) {
        throw new Error(data.error);
      }
      
      // If we got CSV content directly, download it
      // The response is text/csv, so data will be the CSV string
      if (typeof data === 'string' && data.includes('email')) {
        const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `jarod-mobile-leads-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        toast({
          title: "Export réussi",
          description: "Le fichier CSV a été téléchargé.",
        });
      } else {
        throw new Error("Format de réponse inattendu");
      }
      
    } catch (err: any) {
      console.error('Export error:', err);
      toast({
        title: "Erreur d'export",
        description: err.message || "Impossible d'exporter les leads.",
        variant: "destructive"
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          Leads Mobile
        </CardTitle>
        <CardDescription>
          Exporte les emails capturés sur mobile pour Facebook Ads ou Mailchimp
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button 
          onClick={handleExport} 
          disabled={exporting}
          className="w-full"
        >
          {exporting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Export en cours...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Télécharger CSV
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default MobileLeadsExport;

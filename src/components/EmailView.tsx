import React, { useState, useEffect, useMemo } from 'react';
import { Mail, Send, AlertCircle, Paperclip, Clock, Archive } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface InvoiceItem {
  id: string;
  type: 'pending' | 'archived';
  created_at: string;
  file_name: string;
  technician_name: string;
  total_ht: number;
  net_amount: number;
  interventions_count: number;
  invoice_number?: string;
}

export const EmailView: React.FC = () => {
  // Feature is under development - show coming soon state
  const isFeatureEnabled = false;

  // Coming Soon View
  if (!isFeatureEnabled) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Envoyer par mail</h1>
          <p className="text-muted-foreground mt-1">
            Envoyez vos factures directement par email.
          </p>
        </div>

        <Card className="border-border/50 shadow-sm max-w-2xl">
          <CardContent className="py-12">
            <div className="text-center space-y-6">
              {/* Animated icon */}
              <div className="relative inline-flex">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mail className="w-10 h-10 text-primary" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center animate-pulse">
                  <Clock className="w-3.5 h-3.5 text-white" />
                </div>
              </div>

              {/* Title and description */}
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-foreground">
                  Fonctionnalité en cours de développement
                </h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  L'envoi de factures par email sera bientôt disponible. Cette fonctionnalité nécessite la configuration d'un domaine vérifié.
                </p>
              </div>

              {/* Status badge */}
              <Badge variant="secondary" className="px-4 py-2 text-sm gap-2">
                <Clock className="w-4 h-4" />
                Bientôt disponible
              </Badge>

            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Facture - ');
  const [message, setMessage] = useState(`Bonjour,

Veuillez trouver ci-joint ma facture.

Cordialement,`);
  const [isSending, setIsSending] = useState(false);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);

  // Fetch both pending and archived invoices
  useEffect(() => {
    const fetchInvoices = async () => {
      setIsLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setInvoices([]);
          setIsLoading(false);
          return;
        }

        // Fetch pending invoices
        const { data: pendingData, error: pendingError } = await supabase
          .from('pending_invoices')
          .select('id, created_at, file_name, technician_name, total_ht, net_amount, interventions_count')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (pendingError) throw pendingError;

        // Fetch archived invoices
        const { data: archivedData, error: archivedError } = await supabase
          .from('invoice_history')
          .select('id, created_at, file_name, technician_name, total_ht, net_amount, interventions_count, invoice_number')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (archivedError) throw archivedError;

        // Combine and format
        const pendingInvoices: InvoiceItem[] = (pendingData || []).map(inv => ({
          ...inv,
          type: 'pending' as const,
        }));

        const archivedInvoices: InvoiceItem[] = (archivedData || []).map(inv => ({
          ...inv,
          type: 'archived' as const,
        }));

        setInvoices([...pendingInvoices, ...archivedInvoices]);
      } catch (error) {
        console.error('Error fetching invoices:', error);
        toast({
          title: "Erreur",
          description: "Impossible de charger les factures.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchInvoices();
  }, []);

  // Separate pending and archived invoices
  const pendingInvoices = useMemo(() => invoices.filter(inv => inv.type === 'pending'), [invoices]);
  const archivedInvoices = useMemo(() => invoices.filter(inv => inv.type === 'archived'), [invoices]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  const handleSelectInvoice = (value: string) => {
    const [type, id] = value.split('::');
    const invoice = invoices.find(inv => inv.id === id && inv.type === type);
    if (invoice) {
      setSelectedInvoice(invoice);
      // Update subject with invoice info
      const invoiceRef = invoice.invoice_number || `Brouillon du ${format(new Date(invoice.created_at), 'dd/MM/yyyy', { locale: fr })}`;
      setSubject(`Facture - ${invoiceRef}`);
    }
  };

  const handleSendEmail = async () => {
    if (!email) {
      toast({
        title: "Email requis",
        description: "Veuillez saisir une adresse email",
        variant: "destructive",
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Email invalide",
        description: "Veuillez saisir une adresse email valide",
        variant: "destructive",
      });
      return;
    }

    if (!selectedInvoice) {
      toast({
        title: "Aucune facture sélectionnée",
        description: "Veuillez sélectionner une facture à envoyer",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Session expirée");
      }

      const response = await supabase.functions.invoke('send-invoice-email', {
        body: {
          recipientEmail: email,
          subject: subject,
          message: message,
          invoiceId: selectedInvoice.id,
          invoiceType: selectedInvoice.type,
          senderName: selectedInvoice.technician_name,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || "Échec de l'envoi");
      }

      toast({
        title: "✅ Email envoyé",
        description: `Facture envoyée avec succès à ${email}`,
      });

      // Reset form
      setEmail('');
      setSelectedInvoice(null);
      setSubject('Facture - ');
    } catch (error: any) {
      console.error('Error sending email:', error);
      toast({
        title: "Erreur d'envoi",
        description: error.message || "Impossible d'envoyer l'email. Veuillez réessayer.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  const getInvoiceLabel = (invoice: InvoiceItem) => {
    const date = format(new Date(invoice.created_at), 'dd/MM/yy', { locale: fr });
    if (invoice.invoice_number) {
      return `${invoice.invoice_number} — ${formatCurrency(invoice.net_amount)}`;
    }
    return `${date} — ${invoice.file_name.slice(0, 20)}${invoice.file_name.length > 20 ? '...' : ''} — ${formatCurrency(invoice.net_amount)}`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Envoyer par mail</h1>
        <p className="text-muted-foreground mt-1">
          Sélectionnez une facture et envoyez-la directement par email.
        </p>
      </div>

      <Card className="border-border/50 shadow-sm max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            Composer l'email
          </CardTitle>
          <CardDescription>
            Saisissez les informations pour envoyer votre facture
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Invoice Selector Dropdown */}
          <div className="space-y-2">
            <Label>Sélectionner une facture</Label>
            <Select
              value={selectedInvoice ? `${selectedInvoice.type}::${selectedInvoice.id}` : undefined}
              onValueChange={handleSelectInvoice}
              disabled={isLoading}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={isLoading ? "Chargement..." : "Choisir une facture..."} />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {pendingInvoices.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" />
                      En attente
                    </SelectLabel>
                    {pendingInvoices.map((invoice) => (
                      <SelectItem 
                        key={`pending-${invoice.id}`} 
                        value={`pending::${invoice.id}`}
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-[10px] px-1 py-0 shrink-0">
                            Brouillon
                          </Badge>
                          <span className="truncate">{getInvoiceLabel(invoice)}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
                
                {archivedInvoices.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="flex items-center gap-2">
                      <Archive className="w-3.5 h-3.5" />
                      Archivées
                    </SelectLabel>
                    {archivedInvoices.map((invoice) => (
                      <SelectItem 
                        key={`archived-${invoice.id}`} 
                        value={`archived::${invoice.id}`}
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="default" className="text-[10px] px-1 py-0 shrink-0">
                            Validée
                          </Badge>
                          <span className="truncate">{getInvoiceLabel(invoice)}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}

                {invoices.length === 0 && !isLoading && (
                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                    Aucune facture disponible
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Selected Invoice Display */}
          {selectedInvoice && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
              <Paperclip className="w-4 h-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {selectedInvoice.invoice_number || 'Brouillon'}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {selectedInvoice.file_name} • {formatCurrency(selectedInvoice.net_amount)}
                </p>
              </div>
              <Badge variant={selectedInvoice.type === 'archived' ? 'default' : 'secondary'}>
                {selectedInvoice.type === 'archived' ? 'Archivée' : 'En attente'}
              </Badge>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Adresse email du destinataire</Label>
            <Input
              id="email"
              type="email"
              placeholder="exemple@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject">Objet</Label>
            <Input
              id="subject"
              type="text"
              placeholder="Facture N°..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              placeholder="Votre message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
            />
          </div>

          <Button 
            onClick={handleSendEmail} 
            disabled={isSending || !selectedInvoice}
            className="w-full gap-2"
          >
            {isSending ? (
              <>
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Envoi en cours...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Envoyer la facture
              </>
            )}
          </Button>

          {/* Info Card */}
          <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Envoi par email
                </p>
                <p className="text-xs text-muted-foreground">
                  Sélectionnez une facture et envoyez-la directement au destinataire. Les factures archivées incluent un lien de téléchargement du PDF.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

import { useState } from 'react';
import { Mail, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { trackMobileEmailFocus, trackMobileEmailSubmit, trackMobileEmailSuccess } from '@/lib/analytics';

interface MobileEmailCaptureProps {
  variant?: 'hero' | 'cta' | 'inline';
  className?: string;
}

const MobileEmailCapture = ({ variant = 'cta', className = '' }: MobileEmailCaptureProps) => {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [hasFocused, setHasFocused] = useState(false);

  const handleFocus = () => {
    if (!hasFocused) {
      setHasFocused(true);
      trackMobileEmailFocus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !email.includes('@')) {
      toast({
        title: "Email invalide",
        description: "Merci d'entrer une adresse email valide.",
        variant: "destructive"
      });
      trackMobileEmailSubmit(false, email);
      return;
    }
    
    setSending(true);
    
    try {
      const { data, error: fnError } = await supabase.functions.invoke('send-desktop-reminder', {
        body: { email }
      });
      
      if (fnError) throw fnError;
      
      if (!data?.success) {
        throw new Error(data?.error || 'Erreur lors de l\'envoi');
      }
      
      // Store email in localStorage for analytics
      localStorage.setItem('jarod-reminder-email', email);
      
      // Track successful conversion
      trackMobileEmailSubmit(true, email);
      trackMobileEmailSuccess();
      
      setSent(true);
      
    } catch (err: any) {
      console.error('Error sending reminder email:', err);
      trackMobileEmailSubmit(false, email);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer l'email. Réessaie.",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`text-center ${variant === 'hero' ? 'py-6' : 'py-4'} ${className}`}
      >
        <div className="flex justify-center mb-3">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </div>
        </div>
        <h3 className={`font-bold text-foreground mb-1 ${variant === 'hero' ? 'text-xl' : 'text-lg'}`}>
          ✅ C'est envoyé !
        </h3>
        <p className="text-sm text-muted-foreground">
          Ouvre le lien depuis ton ordinateur pour tester JAROD.
        </p>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={`space-y-3 ${className}`}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="email"
            placeholder="Ton email pro"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={handleFocus}
            className="pl-10 h-12 text-base"
            disabled={sending}
          />
        </div>
        <Button
          type="submit"
          disabled={sending || !email.includes('@')}
          className="h-12 px-5 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-semibold shadow-lg shadow-red-500/25"
        >
          {sending ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Envoyer</span>
            </>
          )}
        </Button>
      </div>
      
      {/* Reassurance text */}
      <p className="text-xs text-muted-foreground text-center">
        Aucun spam • Accès gratuit • Sans engagement
      </p>
    </form>
  );
};

export default MobileEmailCapture;

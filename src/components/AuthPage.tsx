import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { toast } from '@/hooks/use-toast';
import { Mail, Loader2, ArrowLeft, CheckCircle2, KeyRound, Lock, Shield, AlertTriangle, Upload, FileText, Calculator, ArrowRight, Sparkles, Clock, CreditCard, X } from 'lucide-react';
import logoJarod from '@/assets/logo.png';
import { PasswordStrengthIndicator, isPasswordStrong } from '@/components/PasswordStrengthIndicator';
import { PasswordInput } from '@/components/PasswordInput';
import { motion } from 'framer-motion';
import { trackSignupStarted, trackSignupCompleted } from '@/lib/analytics';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

// Default to signup for new visitors (Facebook ads traffic)
const DEFAULT_MODE: AuthMode = 'signup';

interface AuthPageProps {
  onAuthSuccess: () => void;
  onBack: () => void;
}

export function AuthPage({ onAuthSuccess, onBack }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>(DEFAULT_MODE);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [recoveryLinkInvalid, setRecoveryLinkInvalid] = useState(false);

  useEffect(() => {
    const applyRecoveryFromHash = () => {
      const hash = window.location.hash;
      const hashParams = new URLSearchParams(hash.replace(/^#/, ''));

      const type = hashParams.get('type');
      const isRecovery = type === 'recovery' || hash.includes('type=recovery');
      const hasTokens = !!hashParams.get('access_token') && !!hashParams.get('refresh_token');

      // If we have tokens, we're in a valid recovery flow
      if (isRecovery && hasTokens) {
        setRecoveryLinkInvalid(false);
        setMode('reset');
        return;
      }

      // If we only have type=recovery without tokens, it usually means the email link was already used/expired
      if (isRecovery && !hasTokens) {
        setRecoveryLinkInvalid(true);
        setMode('forgot');
      }
    };

    applyRecoveryFromHash();
    window.addEventListener('hashchange', applyRecoveryFromHash);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryLinkInvalid(false);
        setMode('reset');
      }
    });

    return () => {
      window.removeEventListener('hashchange', applyRecoveryFromHash);
      subscription.unsubscribe();
    };
  }, []);

  // Track signup page view
  useEffect(() => {
    if (mode === 'signup') {
      trackSignupStarted();
    }
  }, [mode]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        
        toast({
          title: "Connexion réussie",
          description: "Bienvenue dans Jarod !",
        });
        onAuthSuccess();
      } else if (mode === 'signup') {
        if (!isPasswordStrong(password)) {
          toast({
            title: "Mot de passe trop faible",
            description: "Votre mot de passe doit respecter au moins 4 critères de sécurité.",
            variant: "destructive",
          });
          return;
        }

        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        
        if (error) {
          if (error.message.includes('already registered') || error.message.includes('already exists')) {
            toast({
              title: "Email déjà utilisé",
              description: "Ce compte existe déjà. Essayez de vous connecter ou utilisez 'Mot de passe oublié'.",
              variant: "destructive",
            });
            setMode('login');
            return;
          }
          throw error;
        }
        
        // Track signup completion and mark lead as converted
        trackSignupCompleted('email');
        
        // Mark mobile lead as converted (non-blocking)
        supabase.functions.invoke('mark-lead-converted', {
          body: { email: email.toLowerCase().trim() }
        }).catch(err => console.warn('Lead conversion tracking failed:', err));
        
        // Onboarding is now handled in Index.tsx after sign in
        toast({
          title: "Inscription réussie",
          description: "Bienvenue sur JAROD !",
        });
        onAuthSuccess();
      }
    } catch (error: unknown) {
      console.error('Auth error:', error);
      toast({
        title: mode === 'login' ? "Erreur de connexion" : "Erreur d'inscription",
        description: error instanceof Error ? error.message : "Une erreur est survenue",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        // Important: don't include a hash here, otherwise the auth tokens may not be appended to the URL.
        // The backend will redirect back with something like: /auth#access_token=...&type=recovery
        redirectTo: `${window.location.origin}/auth`,
      });

      if (error) throw error;

      setResetEmailSent(true);
      toast({
        title: "Email envoyé",
        description: "Consultez votre boîte mail pour réinitialiser votre mot de passe.",
      });
    } catch (error: unknown) {
      console.error('Reset password error:', error);
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible d'envoyer l'email de réinitialisation",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast({
        title: "Erreur",
        description: "Les mots de passe ne correspondent pas.",
        variant: "destructive",
      });
      return;
    }

    if (!isPasswordStrong(password)) {
      toast({
        title: "Mot de passe trop faible",
        description: "Votre mot de passe doit respecter au moins 4 critères de sécurité.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Ensure the recovery session is available (tokens are returned in the URL after clicking the email link)
      let { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const access_token = hashParams.get('access_token');
        const refresh_token = hashParams.get('refresh_token');

        if (access_token && refresh_token) {
          const { error: setSessionError } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (setSessionError) throw setSessionError;
        }

        // Re-check after attempting to set session
        ({ data: { session } } = await supabase.auth.getSession());
        if (!session) {
          throw new Error('Auth session missing');
        }
      }

      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      toast({
        title: "Mot de passe modifié",
        description: "Votre nouveau mot de passe a été enregistré.",
      });
      
      window.location.hash = '';
      onAuthSuccess();
    } catch (error: unknown) {
      console.error('Update password error:', error);

      const rawMessage = error instanceof Error ? error.message : "Impossible de modifier le mot de passe";
      const friendlyMessage = rawMessage.toLowerCase().includes('auth session missing')
        ? "Le lien de réinitialisation est invalide ou expiré. Redemandez un nouveau lien via « Mot de passe oublié » puis réessayez."
        : rawMessage;

      toast({
        title: "Erreur",
        description: friendlyMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (mode) {
      case 'login': return 'Content de te revoir';
      case 'signup': return 'Première fois sur JAROD ?';
      case 'forgot': return 'Mot de passe oublié';
      case 'reset': return 'Nouveau mot de passe';
    }
  };

  const getSubtitle = () => {
    switch (mode) {
      case 'login': return 'Connecte-toi pour accéder à ton espace';
      case 'signup': return 'Crée ton compte en 30 secondes et teste JAROD gratuitement.\nAucun paiement demandé. Sans engagement.';
      case 'forgot': return 'Entre ton email pour recevoir un lien de réinitialisation';
      case 'reset': return 'Choisis un nouveau mot de passe sécurisé';
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Left Panel - Harmonized with Landing Page (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] relative overflow-hidden bg-gradient-to-b from-primary/5 to-background">
        {/* Subtle background accents */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-cta/5 rounded-full translate-y-1/2 -translate-x-1/3 blur-3xl" />
        
        <div className="relative z-10 flex flex-col justify-center w-full px-12 xl:px-16 2xl:px-24 py-16">
          {/* Brand Header - matching landing page style */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3 mb-12"
          >
            <div className="flex flex-col">
              <h1 className="text-xl font-bold text-foreground tracking-tight underline decoration-red-500 decoration-2 underline-offset-4">JAROD</h1>
              <span className="text-xs text-muted-foreground">assistant facturation <span className="text-cta font-semibold">D3</span></span>
            </div>
          </motion.div>
          
          {/* Main headline - matching landing page */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mb-10"
          >
            <h2 className="text-3xl xl:text-4xl 2xl:text-5xl font-bold text-foreground leading-tight mb-4">
              Facturez vos interventions
              <br />
              <span className="text-cta">en quelques clics</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-md">
              De Praxedo à la facture PDF, automatiquement.
            </p>
          </motion.div>
          
          {/* Workflow 3 clics - matching landing page */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mb-10"
          >
            <p className="text-sm text-muted-foreground mb-4">De Praxedo à la facture en 3 clics</p>
            <div className="flex items-center gap-3">
              {/* Praxedo */}
              <div className="flex flex-col items-center p-4 bg-card rounded-xl border border-border">
                <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-2">
                  <Upload className="w-6 h-6 text-muted-foreground" />
                </div>
                <span className="text-sm font-semibold text-foreground">Praxedo</span>
                <span className="text-xs text-muted-foreground">Export CSV</span>
              </div>
              
              {/* Flèche animée 1 */}
              <div className="flex items-center animate-[bounce-right_1.5s_ease-in-out_infinite]">
                <ArrowRight className="w-5 h-5 text-cta flex-shrink-0" />
              </div>
              
              {/* JAROD */}
              <div className="relative flex flex-col items-center p-4 bg-card rounded-xl border-2 border-cta">
                <div className="absolute inset-0 rounded-xl bg-cta/20 animate-ping" style={{ animationDuration: '2s' }} />
                <div className="relative w-12 h-12 rounded-lg bg-cta/10 flex items-center justify-center mb-2">
                  <Calculator className="w-6 h-6 text-cta" />
                </div>
                <span className="relative text-sm font-semibold text-foreground">JAROD</span>
                <span className="relative text-xs text-muted-foreground">Calcul auto</span>
              </div>
              
              {/* Flèche animée 2 */}
              <div className="flex items-center animate-[bounce-right_1.5s_ease-in-out_infinite_0.5s]">
                <ArrowRight className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              </div>
              
              {/* Facture */}
              <div className="flex flex-col items-center p-4 bg-card rounded-xl border border-border">
                <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-2">
                  <FileText className="w-6 h-6 text-emerald-600" />
                </div>
                <span className="text-sm font-semibold text-foreground">Facture</span>
                <span className="text-xs text-muted-foreground">PDF & Excel</span>
              </div>
            </div>
          </motion.div>

          {/* Value prop + Price - clean card */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-card rounded-2xl p-6 border border-border max-w-sm"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="bg-cta text-white text-xs font-semibold px-2.5 py-1 rounded-full">
                30 jours gratuits
              </span>
              <span className="text-xs text-muted-foreground">Sans engagement</span>
            </div>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="text-3xl font-bold text-foreground">19.99€</span>
              <span className="text-muted-foreground">/mois</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>1 OT D3 sauvé = abonnement rentabilisé</span>
            </div>
          </motion.div>
          
          {/* Trust indicators - matching landing page */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="flex items-center gap-6 mt-8 pt-6 border-t border-border/50"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="w-4 h-4 text-emerald-500" />
              <span>RGPD</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="w-4 h-4 text-blue-500" />
              <span>AES-256</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>France</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 lg:p-12 xl:p-16 min-h-screen">
        <div className="w-full max-w-md">
          {/* Back button */}
          <button
            onClick={mode === 'forgot' ? () => {
              setResetEmailSent(false);
              setRecoveryLinkInvalid(false);
              setMode('login');
            } : onBack}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {mode === 'forgot' ? 'Retour à la connexion' : 'Retour'}
          </button>


          {/* Title */}
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold text-foreground">
              {getTitle()}
            </h1>
            <p className="text-muted-foreground mt-2">
              {getSubtitle()}
            </p>
          </div>

          {/* Auth Card */}
          <div className="bg-card rounded-2xl border border-border p-6 shadow-lg">
            
            {/* Reset Password Mode */}
            {mode === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">Nouveau mot de passe</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                    <PasswordInput
                      id="new-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                  <PasswordStrengthIndicator password={password} className="mt-3" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                    <PasswordInput
                      id="confirm-password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 text-base font-medium"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    'Enregistrer le nouveau mot de passe'
                  )}
                </Button>
              </form>
            )}

            {/* Forgot Password Mode */}
            {mode === 'forgot' && (
              <>
                {recoveryLinkInvalid && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Lien invalide ou expiré</AlertTitle>
                    <AlertDescription>
                      Le lien de récupération a déjà été utilisé ou a expiré. Demandez un nouveau lien ci-dessous (et utilisez le dernier email reçu).
                    </AlertDescription>
                  </Alert>
                )}

                {resetEmailSent ? (
                  <div className="text-center py-4">
                    <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8 text-green-500" />
                    </div>
                    <h3 className="font-medium text-foreground mb-2">Email envoyé !</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Consultez votre boîte mail <span className="font-medium text-foreground">{email}</span> et cliquez sur le lien pour réinitialiser votre mot de passe.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setResetEmailSent(false);
                        setRecoveryLinkInvalid(false);
                        setMode('login');
                      }}
                      className="w-full"
                    >
                      Retour à la connexion
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reset-email">Adresse email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="reset-email"
                          type="email"
                          placeholder="vous@exemple.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 text-base font-medium"
                      disabled={loading}
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        'Envoyer le lien de réinitialisation'
                      )}
                    </Button>
                  </form>
                )}
              </>
            )}

            {/* Login/Signup Mode */}
            {(mode === 'login' || mode === 'signup') && (
              <>
                {/* Google Sign In Button */}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 text-base font-medium mb-4"
                  onClick={async () => {
                    setLoading(true);
                    try {
                      const { error } = await lovable.auth.signInWithOAuth("google", {
                        redirect_uri: window.location.origin,
                      });
                      if (error) {
                        toast({
                          title: "Erreur de connexion Google",
                          description: error.message,
                          variant: "destructive",
                        });
                      }
                    } catch (err) {
                      console.error('Google auth error:', err);
                      toast({
                        title: "Erreur",
                        description: "Impossible de se connecter avec Google",
                        variant: "destructive",
                      });
                    } finally {
                      setLoading(false);
                    }
                  }}
                  disabled={loading}
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  {mode === 'signup' ? "S'inscrire avec Google" : "Se connecter avec Google"}
                </Button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">ou</span>
                  </div>
                </div>

                <form onSubmit={handleEmailAuth} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="ton@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Mot de passe</Label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setResetEmailSent(false);
                            setRecoveryLinkInvalid(false);
                            setMode('forgot');
                          }}
                          className="text-xs text-primary hover:underline"
                        >
                          Mot de passe oublié ?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                      <PasswordInput
                        id="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                    {mode === 'signup' && (
                      <PasswordStrengthIndicator password={password} className="mt-3" />
                    )}
                  </div>

                  <Button
                    type="submit"
                    className={`w-full h-12 text-base font-semibold ${mode === 'signup' ? 'bg-cta hover:bg-cta/90' : ''}`}
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : mode === 'signup' ? (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Créer mon compte gratuitement
                      </>
                    ) : (
                      'Se connecter'
                    )}
                  </Button>
                </form>

                {/* Trust indicators under signup button */}
                {mode === 'signup' && (
                  <div className="flex flex-wrap items-center justify-center gap-3 mt-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Essai gratuit 30 jours</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Sans carte bancaire</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <X className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Résiliation en 1 clic</span>
                    </div>
                  </div>
                )}

                {/* Switch mode link */}
                <div className={`text-center text-sm text-muted-foreground ${mode === 'signup' ? 'mt-6 pt-4 border-t border-border' : 'mt-6'}`}>
                  {mode === 'signup' ? (
                    <>
                      Déjà un compte ?{' '}
                      <button
                        type="button"
                        onClick={() => setMode('login')}
                        className="text-primary hover:underline font-medium"
                      >
                        Se connecter
                      </button>
                    </>
                  ) : (
                    <>
                      Pas encore de compte ?{' '}
                      <button
                        type="button"
                        onClick={() => setMode('signup')}
                        className="text-cta hover:underline font-semibold"
                      >
                        Créer un compte gratuitement
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Target audience reminder */}
          {(mode === 'login' || mode === 'signup') && (
            <p className="text-center text-xs text-muted-foreground mt-6">
              Pensé pour les <span className="font-medium text-foreground">techniciens fibre D3</span> utilisant Praxedo
            </p>
          )}
        </div>
      </div>

    </div>
  );
}
import { ArrowRight, Upload, Calculator, FileText, Table, LogIn, User, Shield, Lock, CheckCircle2, Check, AlertTriangle, Zap, FileX, Clock, Ban, ChevronRight, Rocket, HelpCircle, CreditCard, TrendingUp, Users, FileCheck, Timer, Play, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useSubscription, STRIPE_PRICES } from '@/hooks/useSubscription';
import { toast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { ScrollAnimation } from '@/hooks/useScrollAnimation';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import EmbeddedDemo from '@/components/EmbeddedDemo';
import { motion, AnimatePresence } from 'framer-motion';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { MobileHero, MobileCTA, MobileEmailCapture, MobileLanding } from '@/components/mobile';

// Import assets
import heroTechnician from '@/assets/hero-technician.jpg';
import jarodPromo from '@/assets/jarod-promo-real.png';
import jarodDemoVideo from '@/assets/jarod-demo-workflow.mp4';
import demoScreenDashboard from '@/assets/demo-screen-dashboard.png';
import demoScreenExcel from '@/assets/demo-screen-excel.png';
import demoScreenImportReady from '@/assets/demo-screen-import-ready.png';
import demoScreenImportEmpty from '@/assets/demo-screen-import-empty.png';
import officeJarodDashboard from '@/assets/office-jarod-dashboard.jpg';
import technicianFrustrated from '@/assets/technician-frustrated.jpg';
import previewFacturePdf from '@/assets/preview-facture-pdf.jpg';

interface LandingPageProps {
  onGetStarted: () => void;
  onLearnMore: () => void;
  onLogoClick?: () => void;
  isLoggedIn?: boolean;
}

const LandingPage = ({ onGetStarted, onLearnMore, isLoggedIn = false }: LandingPageProps) => {
  const { subscribed, plan, createCheckout, openCustomerPortal } = useSubscription();
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor;
      const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
      const isSmallScreen = window.innerWidth < 768;
      setIsMobile(isMobileDevice || isSmallScreen);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    setTimeout(() => {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const navigationLinks = [
    { id: 'fonctionnalites', label: 'Fonctionnalités', icon: Zap },
    { id: 'demo', label: 'Démo', icon: Play },
    { id: 'tarifs', label: 'Tarifs', icon: CreditCard },
    { id: 'faq', label: 'FAQ', icon: HelpCircle },
  ];

  const handleSubscribe = async (priceId: string, planName: string) => {
    if (!isLoggedIn) {
      toast({
        title: "Connexion requise",
        description: "Veuillez vous connecter pour souscrire à une offre",
        variant: "destructive",
      });
      onGetStarted();
      return;
    }

    setCheckoutLoading(planName);
    try {
      await createCheckout(priceId);
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'ouvrir la page de paiement",
        variant: "destructive",
      });
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      await openCustomerPortal();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'ouvrir le portail de gestion",
        variant: "destructive",
      });
    }
  };

  const features = [
    {
      icon: Upload,
      title: "Import Praxedo",
      description: "Importez vos exports CSV Praxedo et lancez le traitement instantanément."
    },
    {
      icon: Calculator,
      title: "Calcul automatique des actes",
      description: "Application automatique de vos grilles Fibre & Cuivre."
    },
    {
      icon: Table,
      title: "Grilles tarifaires",
      description: "Configurez vos prix par secteur, lot ou donneur d'ordre."
    },
    {
      icon: FileText,
      title: "Export PDF & Excel",
      description: "Factures propres, lisibles, prêtes à envoyer."
    }
  ];

  const painPoints = [
    {
      icon: FileX,
      text: "Exports Praxedo compliqués, erreurs, OT oubliés"
    },
    {
      icon: AlertTriangle,
      text: "Actes mal comptés = argent perdu"
    },
    {
      icon: Ban,
      text: "Factures refusées ou payées en retard"
    },
    {
      icon: Clock,
      text: "Temps perdu le soir à vérifier"
    }
  ];

  // Mobile: Show ultra-simplified full-screen landing
  // Rule: 1 screen, 1 message, 1 action - No scroll required
  if (isMobile) {
    return <MobileLanding />;
  }

  return (
    <div className="min-h-screen bg-background overflow-x-hidden passive-scroll">
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex flex-col">
              <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight underline decoration-red-500 decoration-2 underline-offset-4">JAROD</h1>
              <span className="text-[10px] sm:text-xs text-muted-foreground">assistant facturation <span className="text-cta font-semibold">D3</span></span>
            </div>
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-destructive/10 to-primary/10 rounded-full border border-destructive/20">
              <Rocket className="w-3.5 h-3.5 text-destructive animate-[rocket-launch_2s_ease-in-out_infinite]" />
              <span className="text-xs font-medium bg-gradient-to-r from-destructive to-primary bg-clip-text text-transparent">
                Propulsé par l'IA
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {navigationLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => scrollToSection(link.id)}
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="w-5 h-5" />
                  <span className="sr-only">Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[320px] p-0">
                <div className="flex flex-col h-full">
                  {/* Mobile Menu Header */}
                  <div className="p-4 border-b border-border">
                    <div className="flex flex-col">
                      <span className="text-xl font-bold text-foreground underline decoration-red-500 decoration-2 underline-offset-4">JAROD</span>
                      <span className="text-xs text-muted-foreground">assistant facturation <span className="text-cta font-semibold">D3</span></span>
                    </div>
                  </div>

                  {/* Mobile Menu Navigation */}
                  <nav className="flex-1 p-4">
                    <ul className="space-y-1">
                      {navigationLinks.map((link) => (
                        <li key={link.id}>
                          <button
                            onClick={() => scrollToSection(link.id)}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-foreground hover:bg-muted transition-colors"
                          >
                            <link.icon className="w-5 h-5 text-cta" />
                            <span className="font-medium">{link.label}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </nav>

                  {/* Mobile Menu Footer */}
                  <div className="p-4 border-t border-border space-y-3">
                    <Button 
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onLearnMore();
                      }}
                      variant="outline"
                      className="w-full gap-2"
                    >
                      <Play className="w-4 h-4" />
                      Voir la démo
                    </Button>
                    {/* Hide registration CTA for mobile - use email capture instead */}
                    {!isMobile && (
                      <Button 
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onGetStarted();
                        }}
                        className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white gap-2"
                      >
                        {isLoggedIn ? (
                          <>
                            <User className="w-4 h-4" />
                            Mon compte
                          </>
                        ) : (
                          <>
                            <User className="w-4 h-4" />
                            Créer mon compte
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            {/* Hide header login button on mobile - focus on email capture */}
            {!isMobile && (
              <Button 
                onClick={onGetStarted}
                size="sm"
                className="bg-slate-900 hover:bg-slate-800 text-white gap-2"
              >
                {isLoggedIn ? (
                  <>
                    <User className="w-4 h-4" strokeWidth={2.5} />
                    <span className="hidden sm:inline">Mon compte</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" strokeWidth={2.5} />
                    <span className="hidden sm:inline">Connexion</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </header>


      {/* 🚀 HERO Section - Mobile vs Desktop */}
      {isMobile ? (
        <MobileHero />
      ) : (
        <section className="pt-16 sm:pt-20 relative overflow-hidden bg-gradient-to-b from-primary/5 to-background">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-0 items-stretch min-h-[auto] lg:min-h-[85vh]">
              {/* Left - Text Content */}
              <div className="relative z-10 px-4 py-6 sm:p-8 lg:p-12 xl:p-16 flex flex-col justify-center">
              <motion.h1 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight mb-4 sm:mb-6 text-foreground"
              >
                Fini les <span className="text-cta">OT oubliés</span> sur tes factures.
              </motion.h1>
                
                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
                  className="text-lg sm:text-xl md:text-2xl text-muted-foreground font-medium mb-6 sm:mb-8"
                >
                  JAROD transforme ton export CSV Praxedo en factures PDF et Excel, <span className="text-foreground font-semibold">automatiquement.</span>
                </motion.p>

                {/* Proof element */}
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.25, ease: "easeOut" }}
                  className="flex items-center gap-2 mb-6 sm:mb-8"
                >
                  <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                    <TrendingUp className="w-5 h-5 text-emerald-500" />
                    <span className="text-base sm:text-lg font-semibold text-emerald-600 dark:text-emerald-400">1 OT sauvé = abonnement rentabilisé</span>
                  </div>
                </motion.div>

                {/* Single CTA */}
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.35, ease: "easeOut" }}
                  className="flex flex-col gap-3 mb-6 sm:mb-8"
                >
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full sm:w-auto"
                  >
                    <Button 
                      onClick={onGetStarted}
                      size="lg"
                      className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white gap-2 px-8 sm:px-10 py-6 sm:py-7 text-lg sm:text-xl rounded-xl shadow-lg shadow-red-500/25 hover:shadow-xl hover:shadow-red-500/30 transition-all font-semibold"
                    >
                      Tester JAROD gratuitement
                      <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" />
                    </Button>
                  </motion.div>
                  
                  {/* Reassurance text */}
                  <p className="text-sm text-muted-foreground">
                    Sans engagement • Pensé pour les techniciens terrain
                  </p>
                </motion.div>

                {/* Trust indicators - compact horizontal */}
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.45, ease: "easeOut" }}
                  className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 sm:gap-x-6 gap-y-2 sm:gap-y-3 pt-4 sm:pt-6 border-t border-border/50"
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground">
                    <Shield className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-emerald-500" />
                    <span>Conforme RGPD</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground">
                    <Lock className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-blue-500" />
                    <span>Hébergé en France</span>
                  </div>
                </motion.div>
              </div>

              {/* Right - Interactive Demo */}
              <motion.div 
                id="demo"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.3, ease: "easeOut" }}
                className="relative hidden lg:flex items-center justify-center bg-primary/5 p-8"
              >
                <div className="relative w-full max-w-[600px] mx-auto">
                  <EmbeddedDemo onStartDemo={onLearnMore} />
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      )}

      {/* 🔄 COMMENT ÇA MARCHE Section - Ultra simple */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-4xl mx-auto">
          <ScrollAnimation animation="fade-up" className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
              Comment ça marche ?
            </h2>
          </ScrollAnimation>

          {/* 3 étapes simples */}
          <div className="grid sm:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            <ScrollAnimation animation="fade-up" delay={100}>
              <div className="flex flex-col items-center text-center p-4 sm:p-6">
                <div className="text-3xl sm:text-4xl mb-3">1️⃣</div>
                <h3 className="text-base sm:text-lg font-bold text-foreground mb-1">Export CSV Praxedo</h3>
                <p className="text-sm text-muted-foreground">Télécharge ton fichier</p>
              </div>
            </ScrollAnimation>
            
            <ScrollAnimation animation="fade-up" delay={200}>
              <div className="flex flex-col items-center text-center p-4 sm:p-6">
                <div className="text-3xl sm:text-4xl mb-3">2️⃣</div>
                <h3 className="text-base sm:text-lg font-bold text-foreground mb-1">Import dans JAROD</h3>
                <p className="text-sm text-muted-foreground">Glisse-dépose en 1 clic</p>
              </div>
            </ScrollAnimation>
            
            <ScrollAnimation animation="fade-up" delay={300}>
              <div className="flex flex-col items-center text-center p-4 sm:p-6">
                <div className="text-3xl sm:text-4xl mb-3">3️⃣</div>
                <h3 className="text-base sm:text-lg font-bold text-foreground mb-1">Factures prêtes</h3>
                <p className="text-sm text-muted-foreground">PDF & Excel instantanés</p>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </section>

      {/* ✅ BÉNÉFICES Section - Liste courte avec icônes */}
      <section id="fonctionnalites" className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 scroll-mt-16">
        <div className="max-w-4xl mx-auto">
          <ScrollAnimation animation="fade-up" className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground">
              Ce que JAROD fait pour toi
            </h2>
          </ScrollAnimation>

          {/* Bénéfices en grille */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-8 sm:mb-12">
            {[
              { icon: Upload, text: "Import CSV Praxedo" },
              { icon: Calculator, text: "Calcul automatique des actes" },
              { icon: FileText, text: "Facturation PDF & Excel" },
              { icon: Users, text: "Gestion multi-techniciens" },
              { icon: Shield, text: "Conforme RGPD" },
              { icon: Lock, text: "Hébergé en France" },
            ].map((item, index) => (
              <ScrollAnimation key={index} animation="fade-up" delay={index * 50}>
                <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-card rounded-xl border border-border">
                  <item.icon className="w-5 h-5 text-cta flex-shrink-0" />
                  <span className="text-sm sm:text-base font-medium text-foreground">{item.text}</span>
                </div>
              </ScrollAnimation>
            ))}
          </div>

          {/* CTA de rappel */}
          <ScrollAnimation animation="scale" className="text-center">
            {isMobile ? (
              <MobileCTA showIcon={false} />
            ) : (
              <>
                <Button 
                  onClick={onGetStarted}
                  size="lg"
                  className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white gap-2 px-8 sm:px-10 py-6 text-lg rounded-xl shadow-lg shadow-red-500/25 font-semibold"
                >
                  Tester JAROD gratuitement
                  <ArrowRight className="w-5 h-5" />
                </Button>
                <p className="text-sm text-muted-foreground mt-3">
                  Sans engagement • Pensé pour les techniciens terrain
                </p>
              </>
            )}
          </ScrollAnimation>
        </div>
      </section>

      {/* 📱 APP SHOWCASE Section - Carrousel de téléphones */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-gradient-to-b from-muted/50 to-background overflow-hidden">
        <div className="max-w-6xl mx-auto">
          {/* Header avec image */}
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center mb-10 sm:mb-16">
            <ScrollAnimation animation="fade-right">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-3 sm:mb-4">
                  Toutes vos données <span className="text-cta">en un coup d'œil</span>
                </h2>
                <p className="text-muted-foreground text-base sm:text-lg mb-4 sm:mb-6">
                  Visualisez vos imports, gérez vos factures et suivez vos performances en temps réel.
                </p>
                <ul className="space-y-2 sm:space-y-3">
                  <li className="flex items-center gap-2 sm:gap-3 text-foreground text-sm sm:text-base">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span>Interface intuitive et épurée</span>
                  </li>
                  <li className="flex items-center gap-2 sm:gap-3 text-foreground text-sm sm:text-base">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span>Accès depuis n'importe quel appareil</span>
                  </li>
                  <li className="flex items-center gap-2 sm:gap-3 text-foreground text-sm sm:text-base">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span>Données synchronisées en temps réel</span>
                  </li>
                </ul>
              </div>
            </ScrollAnimation>
            <ScrollAnimation animation="fade-left" delay={200}>
              <img 
                src={officeJarodDashboard} 
                alt="Technicien utilisant le dashboard JAROD" 
                className="rounded-xl sm:rounded-2xl shadow-xl sm:shadow-2xl w-full h-auto"
              />
            </ScrollAnimation>
          </div>

          {/* CTA */}
          <ScrollAnimation animation="fade-up" delay={300} className="text-center mt-6 sm:mt-8">
            {isMobile ? (
              <MobileCTA showIcon={false} />
            ) : (
              <Button 
                onClick={onGetStarted}
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white gap-2 px-8 sm:px-10 py-6 text-lg rounded-xl shadow-lg shadow-red-500/25 font-semibold"
              >
                Tester JAROD gratuitement
                <ArrowRight className="w-5 h-5" />
              </Button>
            )}
          </ScrollAnimation>
        </div>
      </section>

      {/* 🎯 3 AVANTAGES CLÉS Section - Style harmonisé */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left - Content */}
            <ScrollAnimation animation="fade-right">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-4 sm:mb-6">
                  Le meilleur logiciel de facturation pour les techniciens <span className="text-cta">D3</span>
                </h2>
                <ul className="space-y-3 sm:space-y-4">
                  <li className="flex items-start gap-3 sm:gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm sm:text-base">Gagnez du temps</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Fini les soirées passées à vérifier les actes. Calcul automatique instantané.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 sm:gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                      <Calculator className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm sm:text-base">Simplifiez votre gestion</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Imports Praxedo, grilles tarifaires Fibre & Cuivre, factures au même endroit.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 sm:gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-cta" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm sm:text-base">Factures professionnelles</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Documents structurés, clairs et prêts à envoyer en PDF et Excel.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </ScrollAnimation>
            
            {/* Right - Real document previews with 3D flip effect */}
            <ScrollAnimation animation="fade-left" delay={200}>
              <div className="bg-muted/30 rounded-2xl p-6 border border-border">
                <h3 className="text-lg font-semibold text-foreground mb-4 text-center">Documents générés par JAROD</h3>
                
                {/* Document stack with 3D carousel effect */}
                <div className="relative flex justify-center items-end gap-6 min-h-[320px]" style={{ perspective: '1200px' }}>
                  {/* PDF Preview - 3D Carousel Card */}
                  <div 
                    className="group relative z-10 [&:hover_.doc-card]:animate-[doc-rotate-pdf_3s_ease-in-out_infinite]"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div 
                      className="doc-card relative w-[180px] transition-all duration-500 ease-out transform -rotate-3 group-hover:rotate-0"
                      style={{ 
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      {/* Front face - Document preview */}
                      <div 
                        className="bg-white rounded-lg shadow-2xl border border-border/50 overflow-hidden transition-all duration-700 group-hover:shadow-[0_25px_50px_-12px_rgba(239,68,68,0.5)]"
                        style={{ 
                          backfaceVisibility: 'hidden',
                        }}
                      >
                        {/* PDF Header bar */}
                        <div className="bg-gradient-to-r from-red-500 to-red-600 px-3 py-1.5 flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-white" />
                          <span className="text-[10px] text-white font-medium">Facture PDF</span>
                          <span className="ml-auto text-[8px] text-white/80">Signé ✓</span>
                        </div>
                        {/* PDF Content - Fake invoice with fictional name */}
                        <div className="bg-white p-2">
                          <div className="border-b border-slate-200 pb-1 mb-1">
                            <p className="text-[6px] font-bold text-slate-800">FACTURE FAC-2026-01-1856</p>
                            <p className="text-[5px] text-slate-500">Date: 25/01/2026</p>
                          </div>
                          <div className="mb-2">
                            <p className="text-[5px] font-semibold text-slate-700">Pierre MARTIN</p>
                            <p className="text-[4px] text-slate-500">MARTIN TELECOM</p>
                            <p className="text-[4px] text-slate-500">15 rue des Lilas, 75011 Paris</p>
                            <p className="text-[4px] text-slate-500">SIRET: 123 456 789 00012</p>
                          </div>
                          {/* Mini table */}
                          <div className="border border-slate-200 rounded text-[4px] mb-2">
                            <div className="grid grid-cols-3 bg-slate-100 font-semibold">
                              <div className="px-1 py-0.5 border-r border-slate-200">Description</div>
                              <div className="px-1 py-0.5 border-r border-slate-200 text-center">Qté</div>
                              <div className="px-1 py-0.5 text-right">Montant</div>
                            </div>
                            <div className="grid grid-cols-3">
                              <div className="px-1 py-0.5 border-r border-slate-200">Interventions Fibre</div>
                              <div className="px-1 py-0.5 border-r border-slate-200 text-center">32</div>
                              <div className="px-1 py-0.5 text-right">1 847,52 €</div>
                            </div>
                            <div className="grid grid-cols-3 bg-slate-50">
                              <div className="px-1 py-0.5 border-r border-slate-200">Interventions Cuivre</div>
                              <div className="px-1 py-0.5 border-r border-slate-200 text-center">14</div>
                              <div className="px-1 py-0.5 text-right">763,55 €</div>
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <div className="text-right">
                              <p className="text-[5px] text-slate-600">Total HT: <span className="font-bold">2 611,07 €</span></p>
                            </div>
                          </div>
                          {/* Signature zone */}
                          <div className="mt-2 pt-1 border-t border-dashed border-slate-300">
                            <p className="text-[4px] text-slate-400 mb-0.5">Signature:</p>
                            <svg className="w-12 h-4" viewBox="0 0 60 20">
                              <path 
                                d="M5,15 Q10,5 20,12 T35,8 Q45,5 55,10" 
                                fill="none" 
                                stroke="#3b82f6" 
                                strokeWidth="1.5"
                                strokeLinecap="round"
                              />
                            </svg>
                          </div>
                        </div>
                      </div>
                      
                      {/* 3D effect layers - enhanced for carousel */}
                      <div className="absolute inset-0 bg-gradient-to-br from-red-400/30 to-red-600/30 rounded-lg -z-10 transform translate-x-1 translate-y-1 transition-all duration-500 group-hover:translate-x-3 group-hover:translate-y-3 group-hover:blur-sm" />
                      <div className="absolute inset-0 bg-gradient-to-br from-red-300/20 to-red-500/20 rounded-lg -z-20 transform translate-x-2 translate-y-2 transition-all duration-500 group-hover:translate-x-5 group-hover:translate-y-5 group-hover:blur-md" />
                    </div>
                  </div>

                  {/* Excel Preview - 3D Carousel Card */}
                  <div 
                    className="group relative z-20 [&:hover_.doc-card]:animate-[doc-rotate-excel_3s_ease-in-out_infinite]"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div 
                      className="doc-card relative w-[180px] transition-all duration-500 ease-out transform rotate-3 group-hover:rotate-0"
                      style={{ 
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      {/* Front face - Excel preview */}
                      <div 
                        className="bg-white rounded-lg shadow-2xl border border-border/50 overflow-hidden transition-all duration-700 group-hover:shadow-[0_25px_50px_-12px_rgba(16,185,129,0.5)]"
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        {/* Excel Header bar */}
                        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-3 py-1.5 flex items-center gap-2">
                          <Table className="w-3.5 h-3.5 text-white" />
                          <span className="text-[10px] text-white font-medium">Attachement Excel</span>
                        </div>
                        {/* Excel preview - realistic spreadsheet look */}
                        <div className="bg-white p-1.5">
                          {/* Excel ribbon simulation */}
                          <div className="flex items-center gap-1 mb-1 pb-1 border-b border-slate-200">
                            <div className="w-3 h-3 rounded bg-emerald-100" />
                            <div className="text-[5px] text-slate-600 font-medium">Pierre MARTIN</div>
                            <div className="ml-auto text-[4px] text-slate-400">Nov. 2025</div>
                          </div>
                          {/* Spreadsheet grid */}
                          <div className="border border-slate-300 rounded overflow-hidden">
                            {/* Header row */}
                            <div className="grid grid-cols-4 bg-emerald-600 text-white">
                              <div className="text-[5px] font-bold px-1 py-0.5 border-r border-emerald-500">ND</div>
                              <div className="text-[5px] font-bold px-1 py-0.5 border-r border-emerald-500">OT</div>
                              <div className="text-[5px] font-bold px-1 py-0.5 border-r border-emerald-500">Article</div>
                              <div className="text-[5px] font-bold px-1 py-0.5">Montant</div>
                            </div>
                            {/* Data rows - realistic data */}
                            {[
                              { nd: '0495371980', ot: '3435232', art: 'SAVC2', mt: '56.78€' },
                              { nd: '0495333863', ot: '3435456', art: 'SAVC2', mt: '56.78€' },
                              { nd: '0495615535', ot: '3436149', art: 'SAVC1', mt: '63.10€' },
                              { nd: '0495321622', ot: '3436496', art: 'SAVC1', mt: '63.10€' },
                              { nd: '0495474577', ot: '3436905', art: 'SAVC2', mt: '56.78€' },
                              { nd: '0495553509', ot: '3437502', art: 'SAVC1', mt: '63.10€' },
                              { nd: '0495323420', ot: '3437483', art: 'SAVC1', mt: '63.10€' },
                              { nd: '0495344369', ot: '3437338', art: 'SAVC2', mt: '56.78€' },
                            ].map((row, i) => (
                              <div key={i} className={`grid grid-cols-4 ${i % 2 === 0 ? 'bg-white' : 'bg-emerald-50/50'}`}>
                                <div className="text-[4px] text-slate-600 px-1 py-0.5 border-r border-slate-200 truncate">{row.nd}</div>
                                <div className="text-[4px] text-slate-600 px-1 py-0.5 border-r border-slate-200 truncate">{row.ot}</div>
                                <div className="text-[4px] text-slate-700 font-medium px-1 py-0.5 border-r border-slate-200">{row.art}</div>
                                <div className="text-[4px] text-slate-800 font-medium px-1 py-0.5 text-right">{row.mt}</div>
                              </div>
                            ))}
                            {/* More rows indicator */}
                            <div className="bg-slate-50 text-center py-0.5">
                              <span className="text-[5px] text-slate-400">+ 38 lignes...</span>
                            </div>
                          </div>
                          {/* Footer with totals */}
                          <div className="mt-1 pt-1 border-t border-slate-200 flex justify-between items-center">
                            <span className="text-[5px] text-slate-500">46 interventions</span>
                            <span className="text-[6px] font-bold text-emerald-700">2 611,07 €</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* 3D effect layers - enhanced for carousel */}
                      <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/30 to-emerald-600/30 rounded-lg -z-10 transform translate-x-1 translate-y-1 transition-all duration-500 group-hover:translate-x-3 group-hover:translate-y-3 group-hover:blur-sm" />
                      <div className="absolute inset-0 bg-gradient-to-br from-emerald-300/20 to-emerald-500/20 rounded-lg -z-20 transform translate-x-2 translate-y-2 transition-all duration-500 group-hover:translate-x-5 group-hover:translate-y-5 group-hover:blur-md" />
                    </div>
                  </div>
                </div>

                <p className="text-center text-sm text-muted-foreground mt-6">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-cta" />
                    Prêts en 1 clic, envoyés en 1 minute
                  </span>
                </p>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </section>

      {/* 📊 STATISTIQUES Section - Style harmonisé */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-gradient-to-b from-muted/50 to-background">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left - Stats */}
            <ScrollAnimation animation="fade-right">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-3 sm:mb-4">
                  JAROD <span className="text-cta">en chiffres</span>
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base lg:text-lg mb-6 sm:mb-8">
                  Des résultats concrets pour les techniciens D3 qui nous font confiance.
                </p>
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <div className="bg-card rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border">
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">15 000+</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">OT traités</p>
                  </div>
                  <div className="bg-card rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border">
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-success">100%</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">Taux de précision</p>
                  </div>
                  <div className="bg-card rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border">
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">45 min</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">gagné / attachement</p>
                  </div>
                  <div className="bg-card rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border">
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">250+</p>
                    <p className="text-xs sm:text-sm text-muted-foreground">Techniciens actifs</p>
                  </div>
                </div>
              </div>
            </ScrollAnimation>
            
            {/* Right - Visual badge */}
            <ScrollAnimation animation="fade-left" delay={200}>
              <div className="bg-card rounded-xl sm:rounded-2xl p-5 sm:p-8 border border-border text-center">
                <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-xl shadow-red-500/25">
                  <TrendingUp className="w-8 h-8 sm:w-12 sm:h-12 text-white" />
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground mb-2">Rentabilisé dès le 1er OT</h3>
                <p className="text-sm sm:text-base text-muted-foreground">
                  1 OT D3 sauvé = abonnement rentabilisé pour le mois
                </p>
                <div className="mt-4 sm:mt-6 flex justify-center gap-2 sm:gap-3">
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success" />
                  <span className="text-xs sm:text-sm text-foreground">ROI immédiat garanti</span>
                </div>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </section>

      {/* ⚙️ FONCTIONNALITÉS Section - Style harmonisé */}
      <section id="fonctionnalites" className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-muted/30 scroll-mt-16">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left - Features list */}
            <ScrollAnimation animation="fade-right">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-4 sm:mb-6">
                  L'essentiel. <span className="text-cta">Rien de plus.</span>
                </h2>
                <ul className="space-y-3 sm:space-y-4">
                  {features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3 sm:gap-4">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                        <feature.icon className="w-4 h-4 sm:w-5 sm:h-5 text-cta" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground text-sm sm:text-base">{feature.title}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">{feature.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollAnimation>
            
            {/* Right - Visual */}
            <ScrollAnimation animation="fade-left" delay={200}>
              <div className="relative">
                <div className="bg-slate-800 rounded-lg sm:rounded-xl p-1 sm:p-1.5 shadow-2xl">
                  <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-slate-700 rounded-t-lg">
                    <div className="flex gap-1 sm:gap-1.5">
                      <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-red-400" />
                      <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-yellow-400" />
                      <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-green-400" />
                    </div>
                    <div className="flex-1 mx-2 sm:mx-3">
                      <div className="bg-slate-600 rounded-md px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs text-slate-300 text-center max-w-[160px] sm:max-w-[200px] mx-auto truncate">
                        app.jarod-facturation.fr
                      </div>
                    </div>
                  </div>
                  <div className="rounded-b-lg overflow-hidden">
                    <img 
                      src={jarodPromo} 
                      alt="Interface JAROD" 
                      className="w-full h-auto"
                    />
                  </div>
                </div>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </section>

      {/* 🔁 3 ÉTAPES Section - Style harmonisé */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left - Steps */}
            <ScrollAnimation animation="fade-right">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-5 sm:mb-8">
                  <span className="text-cta">3 étapes</span> simples
                </h2>
                <div className="space-y-3 sm:space-y-4">
                  {[
                    { step: "01", title: "Exportez depuis Praxedo", description: "Téléchargez le fichier CSV de vos interventions." },
                    { step: "02", title: "Importez et calculez", description: "Glissez-déposez → calcul instantané." },
                    { step: "03", title: "Générez vos documents", description: "Export PDF ou Excel en 1 clic." }
                  ].map((item, index) => (
                    <div key={index} className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 bg-card rounded-lg sm:rounded-xl border border-border">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-cta text-white text-xs sm:text-sm font-bold flex items-center justify-center flex-shrink-0">
                        {item.step}
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground text-sm sm:text-base">{item.title}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollAnimation>
            
            {/* Right - Visual */}
            <ScrollAnimation animation="fade-left" delay={200}>
              <div className="bg-muted/30 rounded-xl sm:rounded-2xl p-5 sm:p-8 border border-border text-center">
                <div className="flex items-center justify-center gap-2 sm:gap-4 mb-4 sm:mb-6">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg sm:rounded-xl bg-muted flex items-center justify-center">
                    <Upload className="w-6 h-6 sm:w-8 sm:h-8 text-muted-foreground" />
                  </div>
                  <ArrowRight className="w-4 h-4 sm:w-6 sm:h-6 text-cta" />
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg sm:rounded-xl bg-cta/10 flex items-center justify-center">
                    <Calculator className="w-6 h-6 sm:w-8 sm:h-8 text-cta" />
                  </div>
                  <ArrowRight className="w-4 h-4 sm:w-6 sm:h-6 text-cta" />
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg sm:rounded-xl bg-success/10 flex items-center justify-center">
                    <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-success" />
                  </div>
                </div>
                <p className="text-base sm:text-lg font-semibold text-foreground mb-1 sm:mb-2">Praxedo → JAROD → Facture</p>
                <p className="text-xs sm:text-sm text-muted-foreground">En moins de 5 minutes</p>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </section>

      {/* 🎁 CTA Section */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-gradient-to-br from-slate-900 to-slate-800">
        <ScrollAnimation animation="scale" className="max-w-2xl mx-auto text-center">
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-4 sm:mb-6">
            Prêt à simplifier ta facturation ?
          </h2>
          <p className="text-base sm:text-lg text-white/80 mb-6 sm:mb-8">
            💡 1 OT sauvé = abonnement rentabilisé
          </p>
          
          {isMobile ? (
            <div className="bg-white/10 rounded-xl p-5 border border-white/20">
              <MobileEmailCapture variant="cta" />
            </div>
          ) : (
            <>
              <Button 
                onClick={onGetStarted}
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold shadow-xl shadow-red-500/30 hover:shadow-2xl hover:shadow-red-500/40 transition-all px-8 sm:px-10 py-6 sm:py-7 text-lg sm:text-xl rounded-xl mb-4"
              >
                Tester JAROD gratuitement
                <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 ml-2" />
              </Button>

              <p className="text-sm text-white/50">
                Sans engagement • Pensé pour les techniciens terrain
              </p>
            </>
          )}
        </ScrollAnimation>
      </section>

      {/* 💳 TARIFICATION Section */}
      <section id="tarifs" className="py-12 sm:py-16 lg:py-24 px-4 sm:px-6 scroll-mt-16">
        <div className="max-w-4xl mx-auto">
          <ScrollAnimation animation="fade-up" className="text-center mb-8 sm:mb-12">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">
              Une offre simple, sans surprise
            </h2>
          </ScrollAnimation>

          {/* Offre Auto-Entrepreneur Télécom */}
          <ScrollAnimation animation="scale" delay={200} className="bg-card rounded-xl sm:rounded-2xl p-5 sm:p-8 border-2 border-slate-200 dark:border-slate-700 relative hover:shadow-xl transition-all max-w-lg mx-auto">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] sm:text-xs font-semibold px-3 sm:px-4 py-1 sm:py-1.5 rounded-full whitespace-nowrap">
                Offre Auto-Entrepreneur Télécom
              </span>
            </div>
            
            <p className="text-xs sm:text-sm text-muted-foreground text-center mt-3 sm:mt-4 mb-4 sm:mb-6">
              Facturation automatique des interventions Praxedo
            </p>

            <div className="text-center mb-3 sm:mb-4">
              <span className="text-4xl sm:text-5xl font-bold text-foreground">19.99€</span>
              <span className="text-base sm:text-lg text-muted-foreground"> /mois</span>
            </div>
            
            <p className="text-xs sm:text-sm text-red-600 dark:text-red-500 font-semibold text-center mb-4 sm:mb-6">
              1 OT sauvé = JAROD est rentabilisé.
            </p>

            <ul className="space-y-2 sm:space-y-3 mb-6 sm:mb-8">
              {[
                "Import CSV Praxedo illimités",
                "Vérification automatique des actes / OT",
                "Factures PDF & Excel instantanées",
                "Zéro saisie manuelle",
                "Suivi payé / en attente",
                "Résiliable à tout moment"
              ].map((feature, i) => (
                <li key={i} className="flex items-start gap-2 sm:gap-3 text-xs sm:text-sm text-foreground">
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            {plan === 'independant' || plan === 'evolution' ? (
              <Button 
                onClick={handleManageSubscription}
                variant="outline"
                className="w-full border-slate-300 dark:border-slate-600 text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 h-12 sm:h-14 text-sm sm:text-base font-semibold"
              >
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-success" />
                Abonnement actif
              </Button>
            ) : isMobile ? (
              <MobileEmailCapture variant="cta" />
            ) : (
              <Button 
                onClick={onGetStarted}
                className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white h-14 text-base font-semibold shadow-lg shadow-red-500/20 hover:shadow-xl hover:shadow-red-500/30 transition-all"
              >
                Tester JAROD gratuitement
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            )}

            {/* Rassurance */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-[10px] sm:text-xs text-muted-foreground mt-4 sm:mt-6">
              <span className="flex items-center gap-1">🔓 Sans engagement</span>
              <span className="flex items-center gap-1">✨ Accès complet 30 jours</span>
            </div>
          </ScrollAnimation>

          <p className="text-[10px] sm:text-xs text-muted-foreground text-center mt-6 sm:mt-8">
            TVA applicable selon la législation en vigueur.
          </p>
        </div>
      </section>

      {/* 🏆 POURQUOI JAROD Section - Style harmonisé */}
      <section className="py-12 sm:py-16 lg:py-20 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left - Title and description */}
            <ScrollAnimation animation="fade-right">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-4 sm:mb-6">
                  Pourquoi utiliser <span className="text-cta">JAROD</span> ?
                </h2>
                <ul className="space-y-3 sm:space-y-4">
                  <li className="flex items-start gap-3 sm:gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                      <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm sm:text-base">La simplicité</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Import Praxedo, calcul automatique, export en 1 clic.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 sm:gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                      <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm sm:text-base">La fiabilité</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Disponible sur PC, Mac, tablette et smartphone. Données synchronisées.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3 sm:gap-4">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0">
                      <Users className="w-4 h-4 sm:w-5 sm:h-5 text-cta" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm sm:text-base">Le support</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">Support réactif par email pour vous accompagner.</p>
                    </div>
                  </li>
                </ul>
              </div>
            </ScrollAnimation>
            
            {/* Right - Trust badges */}
            <ScrollAnimation animation="fade-left" delay={200}>
              <div className="bg-card rounded-xl sm:rounded-2xl p-5 sm:p-8 border border-border">
                <h3 className="text-base sm:text-lg font-semibold text-foreground mb-4 sm:mb-6 text-center">Garanties</h3>
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/50 rounded-lg sm:rounded-xl">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span className="text-xs sm:text-sm text-foreground">Sans engagement</span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/50 rounded-lg sm:rounded-xl">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span className="text-xs sm:text-sm text-foreground">30 jours gratuits</span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/50 rounded-lg sm:rounded-xl">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span className="text-xs sm:text-sm text-foreground">Conforme RGPD</span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/50 rounded-lg sm:rounded-xl">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-success flex-shrink-0" />
                    <span className="text-xs sm:text-sm text-foreground">Hébergé en France</span>
                  </div>
                </div>
              </div>
            </ScrollAnimation>
          </div>
        </div>
      </section>

      {/* ❓ FAQ Section - Redesign moderne */}
      <section id="faq" className="py-12 sm:py-16 lg:py-24 px-4 sm:px-6 bg-gradient-to-b from-background to-accent/20 scroll-mt-16">
        <div className="max-w-4xl mx-auto">
          <ScrollAnimation animation="fade-up" className="text-center mb-8 sm:mb-14">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-primary/10 border border-primary/20 rounded-full mb-4 sm:mb-6">
              <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
              <span className="text-xs sm:text-sm font-medium text-primary">FAQ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
              Tout ce que vous devez savoir
            </h2>
          </ScrollAnimation>

          <Accordion type="single" collapsible className="grid gap-2 sm:gap-4">
            {[
              {
                question: "Puis-je essayer avant de payer ?",
                answer: "Oui. 30 jours d'essai gratuit, sans engagement.",
                icon: CreditCard
              },
              {
                question: "Mes données sont-elles sécurisées ?",
                answer: "Oui. Traitement sécurisé, conforme RGPD, hébergement France.",
                icon: Shield
              },
              {
                question: "Est-ce adapté aux indépendants ?",
                answer: "Oui. JAROD est conçu spécifiquement pour les auto-entrepreneurs télécom.",
                icon: User
              },
              {
                question: "Quels formats d'export ?",
                answer: "PDF et Excel, prêts à envoyer.",
                icon: FileText
              }
            ].map((faq, index) => (
              <ScrollAnimation key={index} animation="fade-up" delay={index * 80}>
                <AccordionItem 
                  value={`faq-${index}`}
                  className="group bg-card rounded-xl sm:rounded-2xl border-2 border-border px-4 sm:px-6 data-[state=open]:border-red-300 dark:data-[state=open]:border-red-800/50 data-[state=open]:shadow-lg data-[state=open]:shadow-red-500/5 transition-all duration-300 hover:border-red-200 dark:hover:border-red-900/40"
                >
                  <AccordionTrigger className="text-left hover:no-underline py-4 sm:py-6 gap-3 sm:gap-4">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center flex-shrink-0 shadow-sm group-hover:from-red-100 group-hover:to-red-50 dark:group-hover:from-red-900/40 dark:group-hover:to-red-800/20 group-hover:shadow-md group-hover:shadow-red-500/10 transition-all duration-300">
                        <faq.icon className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 dark:text-slate-400 group-hover:text-red-500 dark:group-hover:text-red-400 transition-colors" />
                      </div>
                      <span className="text-sm sm:text-base md:text-lg font-semibold text-foreground">{faq.question}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-sm sm:text-base text-muted-foreground pb-4 sm:pb-6 pl-11 sm:pl-14 leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              </ScrollAnimation>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Footer - Redesign moderne */}
      <footer className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col items-center gap-5 sm:gap-8 md:flex-row md:justify-between">
            {/* Branding */}
            <div className="flex flex-col items-center md:items-start gap-1">
              <span className="text-xl sm:text-2xl font-bold text-white underline decoration-red-500 decoration-2 underline-offset-4">JAROD</span>
              <span className="text-xs sm:text-sm text-white/60">assistant facturation <span className="text-red-400 font-semibold">D3</span></span>
            </div>

            {/* Badge IA */}
            <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-white/10 rounded-full border border-white/20">
              <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-destructive" />
              <span className="text-xs sm:text-sm font-medium text-white/80">Propulsé par l'IA</span>
            </div>

            {/* Copyright */}
            <div className="text-xs sm:text-sm text-white/50 text-center md:text-right">
              <p>© 2026 JAROD D3 — Tous droits réservés</p>
              <p className="text-[10px] sm:text-xs mt-1">Hébergé en France 🇫🇷 • Conforme RGPD</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
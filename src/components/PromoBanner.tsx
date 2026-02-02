import { Sparkles, Gift, ArrowRight, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PromoBannerProps {
  onCtaClick: () => void;
}

export function PromoBanner({ onCtaClick }: PromoBannerProps) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-primary via-primary/90 to-primary rounded-2xl p-6 md:p-8 shadow-xl">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-4 -left-4 w-24 h-24 bg-white/10 rounded-full blur-2xl animate-[pulse_3s_ease-in-out_infinite]" />
        <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-white/10 rounded-full blur-2xl animate-[pulse_4s_ease-in-out_infinite_0.5s]" />
        <div className="absolute top-1/2 left-1/3 w-16 h-16 bg-white/5 rounded-full blur-xl animate-[pulse_5s_ease-in-out_infinite_1s]" />
      </div>

      {/* Floating sparkles */}
      <Sparkles className="absolute top-4 right-8 w-5 h-5 text-white/40 animate-[pulse_2s_ease-in-out_infinite]" />
      <Sparkles className="absolute bottom-6 left-12 w-4 h-4 text-white/30 animate-[pulse_2.5s_ease-in-out_infinite_0.3s]" />
      <Sparkles className="absolute top-1/2 right-1/4 w-3 h-3 text-white/20 animate-[pulse_3s_ease-in-out_infinite_0.7s]" />

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left: Icon + Text */}
        <div className="flex items-center gap-4 md:gap-6">
          <div className="relative">
            <div className="absolute inset-0 bg-white/20 rounded-full blur-md animate-[pulse_2s_ease-in-out_infinite]" />
            <div className="relative bg-white/20 backdrop-blur-sm rounded-full p-4 border border-white/30">
              <Gift className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <div className="text-center md:text-left">
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-white/20 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm border border-white/30 animate-[pulse_3s_ease-in-out_infinite]">
                OFFRE LIMITÉE
              </span>
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-white mb-1">
              30 jours d'essai gratuits
            </h3>
            <p className="text-white/80 text-sm md:text-base flex items-center gap-2 justify-center md:justify-start">
              <Clock className="w-4 h-4" />
              Accès complet sans engagement
            </p>
          </div>
        </div>

        {/* Right: CTA */}
        <div className="flex flex-col items-center md:items-end gap-2">
          <Button 
            onClick={onCtaClick}
            size="lg"
            className="bg-white text-primary hover:bg-white/90 font-semibold shadow-lg hover:shadow-xl transition-all duration-300 group px-6"
          >
            Commencer gratuitement
            <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Button>
          <span className="text-white/60 text-xs">
            Puis 19.99€/mois • Sans engagement
          </span>
        </div>
      </div>

      {/* Bottom highlight bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
    </div>
  );
}

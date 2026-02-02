import { useState, useRef, useCallback, useEffect } from 'react';

type DemoStep = 'welcome' | 'priceTable' | 'import' | 'export' | 'final';

interface UseWebSpeechNarrationOptions {
  enabled?: boolean;
  rate?: number;
  pitch?: number;
  volume?: number;
  lang?: string;
  onNarrationEnd?: (step: DemoStep) => void;
}

interface UseWebSpeechNarrationReturn {
  isPlaying: boolean;
  isMuted: boolean;
  currentStep: DemoStep | null;
  isSupported: boolean;
  isSpeaking: boolean;
  playStep: (step: DemoStep) => void;
  stop: () => void;
  toggleMute: () => void;
}

// Scripts de narration pour chaque étape (synchronisés avec demoSteps dans WelcomeDialog)
const NARRATION_SCRIPTS: Record<DemoStep, string> = {
  import: "Glissez votre export Praxedo, et laissez JAROD faire le reste. Analyse du fichier, calcul des montants, vérification des articles. Votre attachement est prêt en quelques secondes.",
  welcome: "JAROD applique automatiquement vos règles de facturation. Calcul des coefficients, répartition Fibre et Cuivre, tout est vérifié instantanément.",
  export: "Générez instantanément vos documents professionnels. Une facture PDF conforme, un attachement Excel détaillé. Prêts en un clic, envoyés en une minute.",
  priceTable: "Configurez votre catalogue d'articles. Ajoutez vos tarifs manuellement, ou importez directement votre grille tarifaire. JAROD reconnaît automatiquement la structure de votre fichier.",
  final: "Vous êtes prêt à facturer comme un pro. 30 jours d'essai gratuit. Aucun engagement. Commencez maintenant."
};

export function useWebSpeechNarration(options: UseWebSpeechNarrationOptions = {}): UseWebSpeechNarrationReturn {
  const { 
    enabled = true, 
    rate = 0.95,
    pitch = 1.15,
    volume = 1.0,
    lang = 'fr-FR',
    onNarrationEnd
  } = options;
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentStep, setCurrentStep] = useState<DemoStep | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const onNarrationEndRef = useRef(onNarrationEnd);
  const currentStepRef = useRef<DemoStep | null>(null);

  // Keep callback ref updated
  useEffect(() => {
    onNarrationEndRef.current = onNarrationEnd;
  }, [onNarrationEnd]);

  // Check browser support
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
      setIsSupported(true);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const getFrenchVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (!synthRef.current) return null;
    
    const voices = synthRef.current.getVoices();
    
    // Priorité aux voix masculines commerciales/professionnelles
    const preferredVoices = [
      'Microsoft Paul - French (France)',
      'Microsoft Claude - French (France)',
      'Google français',
      'Thomas',
      'Microsoft Henri - French (France)',
      'Daniel',
      'fr-FR',
      'fr_FR'
    ];
    
    for (const preferred of preferredVoices) {
      const voice = voices.find(v => 
        v.name.includes(preferred) || v.lang.includes(preferred)
      );
      if (voice) return voice;
    }
    
    // Fallback: préférer les voix masculines françaises
    const frenchVoices = voices.filter(v => v.lang.startsWith('fr'));
    const maleVoice = frenchVoices.find(v => 
      v.name.toLowerCase().includes('male') || 
      v.name.includes('Paul') || 
      v.name.includes('Thomas') ||
      v.name.includes('Henri') ||
      v.name.includes('Daniel')
    );
    
    return maleVoice || frenchVoices[0] || null;
  }, []);

  const playStep = useCallback((step: DemoStep) => {
    if (!enabled || !isSupported || !synthRef.current || isMuted) return;

    const text = NARRATION_SCRIPTS[step];
    if (!text) return;

    setCurrentStep(step);
    currentStepRef.current = step;
    setIsSpeaking(true);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    utterance.lang = lang;

    const frenchVoice = getFrenchVoice();
    if (frenchVoice) {
      utterance.voice = frenchVoice;
    }

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsSpeaking(false);
      const finishedStep = currentStepRef.current;
      setCurrentStep(null);
      currentStepRef.current = null;
      
      // Appeler le callback quand la narration est terminée
      if (finishedStep && onNarrationEndRef.current) {
        onNarrationEndRef.current(finishedStep);
      }
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsSpeaking(false);
      setCurrentStep(null);
      currentStepRef.current = null;
    };

    utteranceRef.current = utterance;
    
    if (synthRef.current) {
      synthRef.current.speak(utterance);
    }
  }, [enabled, isSupported, isMuted, rate, pitch, volume, lang, getFrenchVoice]);

  const stop = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsPlaying(false);
    setIsSpeaking(false);
    setCurrentStep(null);
    currentStepRef.current = null;
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      if (!prev && synthRef.current) {
        synthRef.current.cancel();
        setIsPlaying(false);
        setIsSpeaking(false);
        setCurrentStep(null);
        currentStepRef.current = null;
      }
      return !prev;
    });
  }, []);

  return {
    isPlaying,
    isMuted,
    currentStep,
    isSupported,
    isSpeaking,
    playStep,
    stop,
    toggleMute,
  };
}

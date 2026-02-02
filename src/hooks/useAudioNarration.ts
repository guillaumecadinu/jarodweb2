import { useState, useRef, useCallback, useEffect } from 'react';

type DemoStep = 'welcome' | 'priceTable' | 'import' | 'export' | 'final';

interface UseAudioNarrationOptions {
  enabled?: boolean;
  volume?: number;
  onNarrationEnd?: (step: DemoStep) => void;
}

interface UseAudioNarrationReturn {
  isPlaying: boolean;
  isMuted: boolean;
  currentStep: DemoStep | null;
  isSupported: boolean;
  isSpeaking: boolean;
  playStep: (step: DemoStep) => void;
  stop: () => void;
  toggleMute: () => void;
}

// Timestamps des segments audio dans le fichier MP4 (en secondes)
// Basés sur la transcription du fichier audio (durée totale: 47.78s)
const AUDIO_SEGMENTS: Record<DemoStep, { start: number; end: number }> = {
  import: { start: 0, end: 11 },        // 0s-11s: Import CSV
  welcome: { start: 11, end: 20 },      // 11s-20s: Calculs automatiques
  export: { start: 20, end: 30 },       // 20s-30s: Documents PDF/Excel
  priceTable: { start: 30, end: 41 },   // 30s-41s: Table des prix
  final: { start: 41, end: 49 }         // 41s-49s: CTA final complet (marge de sécurité)
};

const AUDIO_FILE_PATH = '/audio/demo-narration-complete.mp4';

export function useAudioNarration(options: UseAudioNarrationOptions = {}): UseAudioNarrationReturn {
  const { 
    enabled = true, 
    volume = 1.0,
    onNarrationEnd
  } = options;
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentStep, setCurrentStep] = useState<DemoStep | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onNarrationEndRef = useRef(onNarrationEnd);
  const currentStepRef = useRef<DemoStep | null>(null);
  const timeUpdateHandlerRef = useRef<((e: Event) => void) | null>(null);

  // Keep callback ref updated
  useEffect(() => {
    onNarrationEndRef.current = onNarrationEnd;
  }, [onNarrationEnd]);

  // Initialize audio element
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const audio = new Audio(AUDIO_FILE_PATH);
      audio.preload = 'auto';
      audio.volume = volume;
      
      // Handle audio ended event
      audio.addEventListener('ended', () => {
        setIsPlaying(false);
        setIsSpeaking(false);
        const finishedStep = currentStepRef.current;
        setCurrentStep(null);
        currentStepRef.current = null;
        
        if (finishedStep && onNarrationEndRef.current) {
          onNarrationEndRef.current(finishedStep);
        }
      });
      
      audioRef.current = audio;

      // Cleanup on unmount
      return () => {
        if (timeUpdateHandlerRef.current) {
          audio.removeEventListener('timeupdate', timeUpdateHandlerRef.current);
        }
        audio.pause();
        audio.src = '';
      };
    }
  }, []);

  // Update volume when it changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const playStep = useCallback((step: DemoStep) => {
    if (!enabled || isMuted || !audioRef.current) return;

    const segment = AUDIO_SEGMENTS[step];
    if (!segment) return;

    const audio = audioRef.current;

    // Stop current playback first
    audio.pause();
    
    // Remove previous timeupdate handler
    if (timeUpdateHandlerRef.current) {
      audio.removeEventListener('timeupdate', timeUpdateHandlerRef.current);
      timeUpdateHandlerRef.current = null;
    }

    // Prevent playing the same step twice
    if (currentStepRef.current === step && audio.currentTime >= segment.start && audio.currentTime < segment.end) {
      // Already playing this step, just resume
      audio.play().catch(console.warn);
      setIsPlaying(true);
      setIsSpeaking(true);
      return;
    }

    setCurrentStep(step);
    currentStepRef.current = step;
    setIsSpeaking(true);
    setIsPlaying(true);

    // Set position and play
    audio.currentTime = segment.start;
    
    // Create timeupdate handler to stop at segment end
    const handleTimeUpdate = () => {
      const currentSegment = AUDIO_SEGMENTS[currentStepRef.current || step];
      if (!currentSegment) return;
      
      // Use a small buffer (0.1s) to prevent timing issues
      if (audio.currentTime >= currentSegment.end - 0.1) {
        audio.pause();
        
        // Remove handler immediately to prevent multiple calls
        if (timeUpdateHandlerRef.current) {
          audio.removeEventListener('timeupdate', timeUpdateHandlerRef.current);
          timeUpdateHandlerRef.current = null;
        }
        
        setIsPlaying(false);
        setIsSpeaking(false);
        const finishedStep = currentStepRef.current;
        setCurrentStep(null);
        currentStepRef.current = null;
        
        // Call callback when narration ends
        if (finishedStep && onNarrationEndRef.current) {
          onNarrationEndRef.current(finishedStep);
        }
      }
    };

    timeUpdateHandlerRef.current = handleTimeUpdate;
    audio.addEventListener('timeupdate', handleTimeUpdate);

    audio.play().catch((error) => {
      console.warn('Audio playback failed:', error);
      setIsPlaying(false);
      setIsSpeaking(false);
      setCurrentStep(null);
      currentStepRef.current = null;
      
      // Clean up handler on error
      if (timeUpdateHandlerRef.current) {
        audio.removeEventListener('timeupdate', timeUpdateHandlerRef.current);
        timeUpdateHandlerRef.current = null;
      }
    });
  }, [enabled, isMuted]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      if (timeUpdateHandlerRef.current) {
        audioRef.current.removeEventListener('timeupdate', timeUpdateHandlerRef.current);
        timeUpdateHandlerRef.current = null;
      }
    }
    setIsPlaying(false);
    setIsSpeaking(false);
    setCurrentStep(null);
    currentStepRef.current = null;
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      if (!prev && audioRef.current) {
        audioRef.current.pause();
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
    isSupported: true, // Audio is always supported in modern browsers
    isSpeaking,
    playStep,
    stop,
    toggleMute,
  };
}

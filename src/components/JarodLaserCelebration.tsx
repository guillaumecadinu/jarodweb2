import React, { useEffect, useState } from 'react';

interface JarodLaserCelebrationProps {
  show: boolean;
  onComplete?: () => void;
  message?: string;
}

export function JarodLaserCelebration({ show, onComplete, message = "Parfait !" }: JarodLaserCelebrationProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (show) {
      // Start flash
      setIsVisible(true);
      
      // Show success message
      const messageTimer = setTimeout(() => {
        setShowMessage(true);
      }, 100);

      // Complete animation
      const completeTimer = setTimeout(() => {
        setIsVisible(false);
        setShowMessage(false);
        onComplete?.();
      }, 1200);

      return () => {
        clearTimeout(messageTimer);
        clearTimeout(completeTimer);
      };
    } else {
      setIsVisible(false);
      setShowMessage(false);
    }
  }, [show, onComplete]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {/* Quick light flash */}
      <div 
        className={`absolute inset-0 bg-gradient-radial from-primary/30 via-transparent to-transparent transition-opacity duration-200 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: 'radial-gradient(circle at center, hsl(var(--primary) / 0.25) 0%, transparent 60%)',
        }}
      />

      {/* Edge glow effect */}
      <div 
        className={`absolute inset-0 transition-opacity duration-300 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          boxShadow: 'inset 0 0 100px hsl(var(--primary) / 0.15)',
        }}
      />

      {/* Success checkmark with message */}
      <div 
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out ${
          showMessage ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
        }`}
      >
        <div className="flex items-center gap-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-xl shadow-lg shadow-green-500/30 font-semibold text-lg">
          <span className="flex items-center justify-center w-7 h-7 bg-white/20 rounded-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </span>
          {message}
        </div>
      </div>

      {/* Small sparkles */}
      {isVisible && [...Array(6)].map((_, i) => (
        <div
          key={i}
          className="absolute w-1.5 h-1.5 bg-primary rounded-full animate-sparkle-fast"
          style={{
            left: `${35 + Math.random() * 30}%`,
            top: `${40 + Math.random() * 20}%`,
            animationDelay: `${i * 0.05}s`,
          }}
        />
      ))}

      <style>{`
        @keyframes sparkle-fast {
          0% { opacity: 0; transform: scale(0); }
          30% { opacity: 1; transform: scale(1.5); }
          100% { opacity: 0; transform: scale(0); }
        }
        
        .animate-sparkle-fast {
          animation: sparkle-fast 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

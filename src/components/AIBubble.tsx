import { useEffect, useState, useRef } from 'react';

interface AIBubbleProps {
  isSpeaking?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const AIBubble = ({ 
  isSpeaking = false, 
  size = 'md', 
  className = '' 
}: AIBubbleProps) => {
  const [morphPath, setMorphPath] = useState({ rx: 50, ry: 50, rotation: 0 });
  const [hue, setHue] = useState(200); // Bleu cyan de base
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);
  
  // Animation organique continue avec morphing naturel
  useEffect(() => {
    const animate = () => {
      timeRef.current += isSpeaking ? 0.08 : 0.02;
      const t = timeRef.current;
      
      // Mouvement organique type blob/eau
      const baseSpeed = isSpeaking ? 1 : 0.3;
      const intensity = isSpeaking ? 8 : 3;
      
      setMorphPath({
        rx: 50 + Math.sin(t * baseSpeed) * intensity + Math.sin(t * 1.7 * baseSpeed) * (intensity * 0.5),
        ry: 50 + Math.cos(t * 1.3 * baseSpeed) * intensity + Math.cos(t * 2.1 * baseSpeed) * (intensity * 0.4),
        rotation: Math.sin(t * 0.5 * baseSpeed) * (isSpeaking ? 5 : 2),
      });
      
      // Changement de couleur quand parle (cycle entre cyan, bleu, violet, retour)
      if (isSpeaking) {
        setHue(200 + Math.sin(t * 0.8) * 40 + Math.sin(t * 1.5) * 20);
      } else {
        // Retour progressif vers le bleu cyan
        setHue(prev => prev + (200 - prev) * 0.05);
      }
      
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animationRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationRef.current);
  }, [isSpeaking]);

  const sizeClasses = {
    sm: 'w-16 h-16',
    md: 'w-28 h-28',
    lg: 'w-48 h-48',
  };

  const svgSizes = {
    sm: 64,
    md: 112,
    lg: 192,
  };

  // Couleurs dynamiques basées sur la teinte
  const mainColor = `hsl(${hue}, 85%, 55%)`;
  const lightColor = `hsl(${hue}, 90%, 70%)`;
  const darkColor = `hsl(${hue}, 80%, 40%)`;
  const glowColor = `hsla(${hue}, 85%, 55%, 0.4)`;

  const svgSize = svgSizes[size];

  return (
    <div className={`relative ${sizeClasses[size]} ${className}`}>
      {/* Halo lumineux externe */}
      <div 
        className="absolute inset-0 rounded-full blur-xl transition-all duration-500"
        style={{ 
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
          transform: `scale(${isSpeaking ? 1.3 : 1.1})`,
          opacity: isSpeaking ? 0.8 : 0.4,
        }}
      />
      
      {/* SVG avec forme morphing */}
      <svg 
        viewBox="0 0 100 100" 
        className="absolute inset-0 w-full h-full"
        style={{
          filter: `drop-shadow(0 8px 24px ${glowColor})`,
        }}
      >
        <defs>
          {/* Gradient principal */}
          <radialGradient id={`bubbleGrad-${size}`} cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor={lightColor} />
            <stop offset="50%" stopColor={mainColor} />
            <stop offset="100%" stopColor={darkColor} />
          </radialGradient>
          
          {/* Reflet supérieur */}
          <radialGradient id={`highlight-${size}`} cx="40%" cy="25%" r="50%">
            <stop offset="0%" stopColor="white" stopOpacity="0.6" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
        </defs>
        
        {/* Forme principale morphing */}
        <ellipse
          cx="50"
          cy="50"
          rx={morphPath.rx}
          ry={morphPath.ry}
          fill={`url(#bubbleGrad-${size})`}
          transform={`rotate(${morphPath.rotation} 50 50)`}
        />
        
        {/* Reflet principal */}
        <ellipse
          cx="42"
          cy="38"
          rx={morphPath.rx * 0.5}
          ry={morphPath.ry * 0.3}
          fill={`url(#highlight-${size})`}
          transform={`rotate(${morphPath.rotation - 10} 50 50)`}
        />
      </svg>
    </div>
  );
};

export default AIBubble;

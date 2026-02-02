import { useEffect, useRef, useState } from 'react';

interface UseScrollAnimationOptions {
  threshold?: number;
  rootMargin?: string;
  triggerOnce?: boolean;
}

export const useScrollAnimation = (options: UseScrollAnimationOptions = {}) => {
  const { threshold = 0.1, rootMargin = '0px', triggerOnce = true } = options;
  const ref = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (triggerOnce) {
            observer.unobserve(element);
          }
        } else if (!triggerOnce) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [threshold, rootMargin, triggerOnce]);

  return { ref, isVisible };
};

// Component wrapper for scroll animations
import React from 'react';

interface ScrollAnimationProps {
  children: React.ReactNode;
  className?: string;
  animation?: 'fade-up' | 'fade-left' | 'fade-right' | 'scale' | 'fade';
  delay?: number;
  duration?: number;
  as?: keyof JSX.IntrinsicElements;
}

export const ScrollAnimation: React.FC<ScrollAnimationProps> = ({
  children,
  className = '',
  animation = 'fade-up',
  delay = 0,
  duration = 600,
  as: Component = 'div',
}) => {
  const { ref, isVisible } = useScrollAnimation({ threshold: 0.1 });

  const baseStyles: React.CSSProperties = {
    opacity: isVisible ? 1 : 0,
    transition: `opacity ${duration}ms ease-out, transform ${duration}ms ease-out`,
    transitionDelay: `${delay}ms`,
  };

  const animationStyles: Record<string, React.CSSProperties> = {
    'fade-up': {
      ...baseStyles,
      transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
    },
    'fade-left': {
      ...baseStyles,
      transform: isVisible ? 'translateX(0)' : 'translateX(-30px)',
    },
    'fade-right': {
      ...baseStyles,
      transform: isVisible ? 'translateX(0)' : 'translateX(30px)',
    },
    'scale': {
      ...baseStyles,
      transform: isVisible ? 'scale(1)' : 'scale(0.95)',
    },
    'fade': baseStyles,
  };

  return React.createElement(
    Component,
    {
      ref,
      className,
      style: animationStyles[animation],
    },
    children
  );
};

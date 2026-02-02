import { useEffect } from 'react';
import { Monitor } from 'lucide-react';
import { motion } from 'framer-motion';
import MobileEmailCapture from './MobileEmailCapture';
import { trackMobileCTAView } from '@/lib/analytics';

interface MobileCTAProps {
  className?: string;
  showIcon?: boolean;
  location?: string;
}

const MobileCTA = ({ className = '', showIcon = true, location = 'page' }: MobileCTAProps) => {
  // Track CTA view on mount
  useEffect(() => {
    trackMobileCTAView(location);
  }, [location]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`bg-card rounded-xl border border-border p-5 ${className}`}
    >
      {showIcon && (
        <div className="flex justify-center mb-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Monitor className="w-6 h-6 text-primary" />
          </div>
        </div>
      )}
      
      <p className="text-sm text-muted-foreground text-center mb-4">
        Reçois le lien JAROD par email pour tester sur PC
      </p>

      <MobileEmailCapture variant="cta" />
    </motion.div>
  );
};

export default MobileCTA;

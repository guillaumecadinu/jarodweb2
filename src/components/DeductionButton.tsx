import React, { useState, useRef, useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';

interface DeductionButtonProps {
  label: string;
  amount: number | null;
  onAmountChange: (amount: number | null) => void;
  isActive: boolean;
  onActiveChange: (active: boolean) => void;
  defaultAmount?: number;
  placeholder?: string;
}

export const DeductionButton: React.FC<DeductionButtonProps> = ({
  label,
  amount,
  onAmountChange,
  isActive,
  onActiveChange,
  defaultAmount,
  placeholder = "0"
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isValidated = isActive && amount !== null;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleClick = () => {
    if (isValidated) {
      // If already validated, clicking resets
      onActiveChange(false);
      onAmountChange(null);
      setIsEditing(false);
      setInputValue('');
    } else {
      // Start editing mode
      setIsEditing(true);
      setInputValue(defaultAmount !== undefined ? String(defaultAmount) : '');
    }
  };

  const handleValidate = () => {
    const parsedValue = parseFloat(inputValue);
    if (inputValue !== '' && !isNaN(parsedValue)) {
      onAmountChange(parsedValue);
      onActiveChange(true);
      setIsEditing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleValidate();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setInputValue('');
    }
  };

  const handleBlur = () => {
    // Small delay to allow click events to process
    setTimeout(() => {
      if (isEditing) {
        const parsedValue = parseFloat(inputValue);
        if (inputValue !== '' && !isNaN(parsedValue)) {
          handleValidate();
        } else {
          setIsEditing(false);
          setInputValue('');
        }
      }
    }, 150);
  };

  return (
    <div className="border-l border-border pl-4 flex items-center gap-2">
      <div className={`relative transition-all duration-300 ${
        isValidated 
          ? 'shadow-[0_0_10px_rgba(34,197,94,0.1)]' 
          : 'animate-pulse-attention rounded-xl'
      }`}>
        {isValidated && (
          <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-emerald-400 flex items-center justify-center animate-scale-in z-10">
            <CheckCircle2 className="w-3 h-3 text-white" />
          </div>
        )}
        
        <div className="relative overflow-hidden rounded-xl">
          {/* Input mode */}
          <div 
            className={`flex items-center gap-1 px-3 py-2 border-2 border-primary bg-background transition-all duration-300 ease-out ${
              isEditing 
                ? 'opacity-100 scale-100 translate-y-0' 
                : 'opacity-0 scale-95 translate-y-2 absolute inset-0 pointer-events-none'
            }`}
          >
            <span className="text-sm text-muted-foreground">−</span>
            <input
              ref={inputRef}
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              className="w-16 bg-transparent text-foreground text-sm font-medium outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              placeholder={placeholder}
              min="0"
              step="0.01"
            />
            <span className="text-sm text-muted-foreground whitespace-nowrap">€ {label}</span>
          </div>
          
          {/* Button mode */}
          <button
            onClick={handleClick}
            className={`px-4 py-2 font-medium transition-all duration-300 ease-out ${
              isValidated 
                ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-700' 
                : 'bg-destructive/10 text-destructive border-2 border-destructive/50 hover:bg-destructive/20'
            } ${
              isEditing 
                ? 'opacity-0 scale-95 -translate-y-2 absolute inset-0 pointer-events-none' 
                : 'opacity-100 scale-100 translate-y-0'
            }`}
          >
            {isValidated ? `✓ −${amount}€ ${label}` : `Déduire ${label.toLowerCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
};

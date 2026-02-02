import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, X, AlertCircle } from 'lucide-react';
import { CATEGORIES, CategoryEntry, DISABLED_CATEGORY, CUSTOM_CATEGORY_ID } from '@/lib/categories';

interface CategorySelectorProps {
  label: string;
  value: CategoryEntry | null;
  onChange: (cat: CategoryEntry | null) => void;
  colorScheme: 'sky' | 'amber';
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  label,
  value,
  onChange,
  colorScheme
}) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customPercentage, setCustomPercentage] = useState<string>('');
  
  const isValidated = value !== null;
  const isDisabled = value?.id === 'N/A';
  const isCustom = value?.id === 'custom';
  
  const colors = colorScheme === 'sky' 
    ? {
        bg: 'bg-sky-500/10',
        bgInactive: 'bg-sky-500/5',
        bgDisabled: 'bg-gray-200',
        border: 'border-sky-500',
        borderInactive: 'border-sky-500/50',
        borderDisabled: 'border-gray-400',
        shadow: 'shadow-[0_0_10px_rgba(14,165,233,0.3)]',
        text: 'text-sky-600',
        textDark: 'text-sky-700',
        textDisabled: 'text-gray-500',
        badge: 'bg-sky-500',
        badgeDisabled: 'bg-gray-500',
        ring: 'focus:ring-sky-500',
        ringInactive: 'focus:ring-sky-400',
        borderSelect: 'border-sky-500',
        borderSelectInactive: 'border-sky-400'
      }
    : {
        bg: 'bg-amber-500/10',
        bgInactive: 'bg-amber-500/5',
        bgDisabled: 'bg-gray-200',
        border: 'border-amber-500',
        borderInactive: 'border-amber-500/50',
        borderDisabled: 'border-gray-400',
        shadow: 'shadow-[0_0_10px_rgba(245,158,11,0.3)]',
        text: 'text-amber-600',
        textDark: 'text-amber-700',
        textDisabled: 'text-gray-500',
        badge: 'bg-amber-500',
        badgeDisabled: 'bg-gray-500',
        ring: 'focus:ring-amber-500',
        ringInactive: 'focus:ring-amber-400',
        borderSelect: 'border-amber-500',
        borderSelectInactive: 'border-amber-400'
      };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValue = e.target.value;
    
    if (selectedValue === '') {
      onChange(null);
      setShowCustomInput(false);
      return;
    }
    
    if (selectedValue === 'N/A') {
      onChange(DISABLED_CATEGORY);
      setShowCustomInput(false);
      return;
    }
    
    if (selectedValue === CUSTOM_CATEGORY_ID) {
      setShowCustomInput(true);
      return;
    }
    
    const cat = CATEGORIES.find(c => c.id === selectedValue) || null;
    onChange(cat);
    setShowCustomInput(false);
  };

  const handleCustomSubmit = () => {
    const pct = parseFloat(customPercentage);
    if (!isNaN(pct) && pct >= 0 && pct <= 100) {
      const customCategory: CategoryEntry = {
        id: 'custom',
        label: 'Personnalisé',
        partSousTraitant: pct / 100,
        partDonneurOrdre: (100 - pct) / 100
      };
      onChange(customCategory);
      setShowCustomInput(false);
    }
  };

  const handleCustomKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCustomSubmit();
    } else if (e.key === 'Escape') {
      setShowCustomInput(false);
      setCustomPercentage('');
    }
  };

  const getDisplayValue = () => {
    if (!value) return '';
    if (value.id === 'N/A') return 'N/A';
    if (value.id === 'custom') return 'custom';
    return value.id;
  };

  return (
    <div className="border-l border-border pl-4 flex items-center gap-2">
      <div className={`relative flex flex-col items-start gap-0.5 px-2 py-1 rounded-lg transition-all duration-300 ${
        isDisabled 
          ? `${colors.bgDisabled} border ${colors.borderDisabled}`
          : isValidated 
            ? `${colors.bg} border ${colors.border} ${colors.shadow}` 
            : `${colors.bgInactive} border ${colors.borderInactive} animate-pulse-attention`
      }`}>
        {/* Validation badge - green when validated, red when not */}
        <div className={`absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center animate-scale-in z-10 ${
          isValidated 
            ? isDisabled ? 'bg-gray-500' : 'bg-green-500' 
            : 'bg-red-500'
        }`}>
          {isValidated ? (
            <CheckCircle2 className="w-2.5 h-2.5 text-white" />
          ) : (
            <AlertCircle className="w-2.5 h-2.5 text-white" />
          )}
        </div>
        
        {/* Category ID above the selector */}
        <div className="flex items-center gap-1.5">
          <span className={`text-xs font-medium ${isDisabled ? colors.textDisabled : colors.text} whitespace-nowrap`}>{label}</span>
          {value && (
            <span className={`text-xs font-bold ${isDisabled ? colors.textDisabled : colors.textDark}`}>
              {isDisabled ? 'N/A' : isCustom ? 'Perso.' : value.id}
            </span>
          )}
        </div>
        
        {/* Custom percentage input */}
        {showCustomInput ? (
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={customPercentage}
              onChange={(e) => setCustomPercentage(e.target.value)}
              onKeyDown={handleCustomKeyDown}
              placeholder="Ex: 75"
              autoFocus
              className={`w-16 pl-2 pr-1 py-0.5 text-xs rounded-md font-medium bg-background ${colors.textDark} border ${colors.borderSelect} focus:outline-none focus:ring-2 ${colors.ring}`}
            />
            <span className="text-xs text-muted-foreground">%</span>
            <button
              onClick={handleCustomSubmit}
              className={`p-0.5 rounded ${colors.bg} ${colors.text} hover:opacity-80`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setShowCustomInput(false);
                setCustomPercentage('');
              }}
              className="p-0.5 rounded bg-gray-100 text-gray-500 hover:opacity-80"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          /* Selector with percentages only */
          <div className="relative">
            <select
              value={getDisplayValue()}
              onChange={handleSelectChange}
              className={`appearance-none pl-2 pr-6 py-0.5 text-xs rounded-md font-medium bg-background ${isDisabled ? colors.textDisabled : colors.textDark} border transition-all cursor-pointer ${
                isValidated ? `${isDisabled ? colors.borderDisabled : colors.borderSelect} ${colors.ring}` : `${colors.borderSelectInactive} ${colors.ringInactive}`
              } focus:outline-none focus:ring-2`}
            >
              <option value="">Choisir...</option>
              {CATEGORIES.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {Math.round(cat.partSousTraitant * 100)}% / {Math.round(cat.partDonneurOrdre * 100)}%
                </option>
              ))}
              <option value={CUSTOM_CATEGORY_ID}>Personnalisé...</option>
              <option value="N/A">Désactivé</option>
            </select>
            <ChevronDown className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 ${isDisabled ? colors.textDisabled : colors.text} pointer-events-none`} />
          </div>
        )}
        
        {/* Show custom percentage if selected */}
        {isCustom && !showCustomInput && value && (
          <span className={`text-[10px] ${colors.text}`}>
            {Math.round(value.partSousTraitant * 100)}% / {Math.round(value.partDonneurOrdre * 100)}%
          </span>
        )}
      </div>
    </div>
  );
};

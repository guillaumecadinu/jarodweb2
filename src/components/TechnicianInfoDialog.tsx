import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { User, Building2, Mail, FileText, Pen, X, Check, Calendar as CalendarIcon, Save, ImageIcon, MapPin, Phone, ChevronLeft, ChevronRight, Trash2, Cloud, CloudOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { useTechnicianProfile } from '@/hooks/useTechnicianProfile';

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export interface TechnicianInfo {
  firstName: string;
  lastName: string;
  name: string; // Combined name for backward compatibility
  companyName: string;
  address: string;
  postalCode: string;
  city: string;
  phone: string;
  email: string;
  siret: string;
  signature: string | null;
  logo: string | null;
  workPeriod: string;
  billedTo: string;
  billedToCompany: string;
  billedToAddress: string;
  billedToPostalCity: string;
  billedToPhone: string;
}

interface TechnicianInfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (info: TechnicianInfo) => void;
}

// Month/Year Picker Component
function MonthYearPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(() => {
    if (value) {
      const parts = value.split(' ');
      if (parts.length === 2) {
        const year = parseInt(parts[1]);
        if (!isNaN(year)) return year;
      }
    }
    return currentDate.getFullYear();
  });

  const handleMonthSelect = (monthIndex: number) => {
    const monthName = MONTHS_FR[monthIndex];
    onChange(`${monthName} ${selectedYear}`);
  };

  const selectedMonth = value ? MONTHS_FR.findIndex(m => value.startsWith(m)) : -1;

  return (
    <div className="p-3 pointer-events-auto">
      {/* Year navigation */}
      <div className="flex items-center justify-between mb-3">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => setSelectedYear(y => y - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-semibold text-sm">{selectedYear}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => setSelectedYear(y => y + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      
      {/* Months grid */}
      <div className="grid grid-cols-3 gap-2">
        {MONTHS_FR.map((month, index) => (
          <Button
            key={month}
            variant={selectedMonth === index && value?.includes(String(selectedYear)) ? "default" : "outline"}
            size="sm"
            className="h-8 text-xs"
            onClick={() => handleMonthSelect(index)}
          >
            {month.slice(0, 4)}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function TechnicianInfoDialog({ open, onOpenChange, onConfirm }: TechnicianInfoDialogProps) {
  const { profile, loading: profileLoading, saving, isCloudSynced, saveProfile, deleteProfile } = useTechnicianProfile();
  const [profileId, setProfileId] = useState<string | undefined>();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [siret, setSiret] = useState('');
  const [workPeriod, setWorkPeriod] = useState('');
  const [billedTo, setBilledTo] = useState('');
  const [billedToCompany, setBilledToCompany] = useState('');
  const [billedToAddress, setBilledToAddress] = useState('');
  const [billedToPostalCity, setBilledToPostalCity] = useState('');
  const [billedToPhone, setBilledToPhone] = useState('');
  const [signature, setSignature] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [invoiceNumberOffset, setInvoiceNumberOffset] = useState<number>(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load saved info when dialog opens (from cloud profile)
  useEffect(() => {
    if (open && !isLoaded && profile) {
      setProfileId(profile.id);
      if (profile.firstName) setFirstName(profile.firstName);
      if (profile.lastName) setLastName(profile.lastName);
      if (profile.companyName) setCompanyName(profile.companyName);
      if (profile.address) setAddress(profile.address);
      if (profile.postalCode) setPostalCode(profile.postalCode);
      if (profile.city) setCity(profile.city);
      if (profile.phone) setPhone(profile.phone);
      if (profile.email) setEmail(profile.email);
      if (profile.siret) setSiret(profile.siret);
      if (profile.billedTo) setBilledTo(profile.billedTo);
      // Parse legacy billedTo field into separate fields if they're empty
      if (profile.billedTo && !billedToCompany) {
        const lines = profile.billedTo.split('\n');
        if (lines[0]) setBilledToCompany(lines[0]);
        if (lines[1]) setBilledToAddress(lines[1]);
        if (lines[2]) setBilledToPostalCity(lines[2]);
        if (lines[3]) setBilledToPhone(lines[3]);
      }
      if (profile.logoUrl) setLogo(profile.logoUrl);
      if (profile.invoiceNumberOffset !== undefined) setInvoiceNumberOffset(profile.invoiceNumberOffset);
      if (profile.signatureUrl) {
        setSignature(profile.signatureUrl);
        // Redraw signature on canvas if it's a URL
        const canvas = canvasRef.current;
        if (canvas && profile.signatureUrl) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = profile.signatureUrl;
          }
        }
      }
      setIsLoaded(true);
    }
    if (!open) {
      setIsLoaded(false);
    }
  }, [open, isLoaded, profile]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x, y;
    
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    let x, y;
    
    if ('touches' in e) {
      e.preventDefault();
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }
    
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      setSignature(canvas.toDataURL('image/png'));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setSignature(null);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setLogo(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearLogo = () => {
    setLogo(null);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!lastName.trim()) {
      newErrors.lastName = 'Le nom est requis';
    }
    
    if (!firstName.trim()) {
      newErrors.firstName = 'Le prénom est requis';
    }
    
    if (!companyName.trim()) {
      newErrors.companyName = "Le nom de l'entreprise est requis";
    }
    
    if (!email.trim()) {
      newErrors.email = "L'adresse email est requise";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "L'adresse email est invalide";
    }
    
    if (!siret.trim()) {
      newErrors.siret = 'Le numéro SIRET est requis';
    } else if (!/^\d{14}$/.test(siret.replace(/\s/g, ''))) {
      newErrors.siret = 'Le SIRET doit contenir 14 chiffres';
    }

    if (!workPeriod.trim()) {
      newErrors.workPeriod = 'Le mois des travaux est requis';
    }

    if (!signature) {
      newErrors.signature = 'La signature est obligatoire pour générer les documents';
    }

    if (!billedToCompany.trim()) {
      newErrors.billedToCompany = 'La société est obligatoire';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (validateForm()) {
      // Build combined billedTo for backward compatibility
      const combinedBilledTo = [billedToCompany.trim(), billedToAddress.trim(), billedToPostalCity.trim(), billedToPhone.trim()].filter(Boolean).join('\n');
      
      const techInfo: TechnicianInfo = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        companyName: companyName.trim(),
        address: address.trim(),
        postalCode: postalCode.trim(),
        city: city.trim(),
        phone: phone.trim(),
        email: email.trim(),
        siret: siret.replace(/\s/g, ''),
        signature,
        logo,
        workPeriod: workPeriod.trim(),
        billedTo: combinedBilledTo,
        billedToCompany: billedToCompany.trim(),
        billedToAddress: billedToAddress.trim(),
        billedToPostalCity: billedToPostalCity.trim(),
        billedToPhone: billedToPhone.trim()
      };
      
      // Save to cloud (excluding workPeriod as it changes each time)
      await saveProfile({
        id: profileId,
        firstName: techInfo.firstName,
        lastName: techInfo.lastName,
        companyName: techInfo.companyName,
        address: techInfo.address,
        postalCode: techInfo.postalCode,
        city: techInfo.city,
        phone: techInfo.phone,
        email: techInfo.email,
        siret: techInfo.siret,
        signatureUrl: techInfo.signature,
        logoUrl: techInfo.logo,
        billedTo: techInfo.billedTo,
        invoiceNumberOffset,
      });
      
      onConfirm(techInfo);
      // Only reset workPeriod for next invoice
      setWorkPeriod('');
      setErrors({});
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
    setWorkPeriod('');
    setErrors({});
  };

  const handleClearAllData = async () => {
    // Delete from cloud
    await deleteProfile();
    
    // Reset all form fields
    setProfileId(undefined);
    setFirstName('');
    setLastName('');
    setCompanyName('');
    setAddress('');
    setPostalCode('');
    setCity('');
    setPhone('');
    setEmail('');
    setSiret('');
    setWorkPeriod('');
    setBilledTo('');
    setInvoiceNumberOffset(0);
    setSignature(null);
    setLogo(null);
    setErrors({});
    
    // Clear canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    
    // Clear logo input
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="flex items-center gap-2 text-base">
            {profileLoading ? (
              <span className="inline-flex items-center gap-1 text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full animate-pulse">
                Chargement...
              </span>
            ) : isCloudSynced ? (
              <span className="inline-flex items-center gap-1 text-xs bg-success/10 text-success px-2 py-0.5 rounded-full">
                <Cloud className="w-3 h-3" />
                Cloud
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full">
                <CloudOff className="w-3 h-3" />
                Local
              </span>
            )}
            <FileText className="w-4 h-4 text-primary" />
            Informations de facturation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Row 1: First Name + Last Name */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="tech-firstname" className="text-xs flex items-center gap-1">
                <User className="w-3 h-3" />
                Prénom *
              </Label>
              <Input
                id="tech-firstname"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Jean"
                className={`h-8 text-sm ${errors.firstName ? 'border-destructive' : ''}`}
              />
              {errors.firstName && <p className="text-xs text-destructive">{errors.firstName}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="tech-lastname" className="text-xs flex items-center gap-1">
                <User className="w-3 h-3" />
                Nom *
              </Label>
              <Input
                id="tech-lastname"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Dupont"
                className={`h-8 text-sm ${errors.lastName ? 'border-destructive' : ''}`}
              />
              {errors.lastName && <p className="text-xs text-destructive">{errors.lastName}</p>}
            </div>
          </div>

          {/* Row 2: Company */}
          <div className="space-y-1">
            <Label htmlFor="company-name" className="text-xs flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              Entreprise *
            </Label>
            <Input
              id="company-name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ma Société SARL"
              className={`h-8 text-sm ${errors.companyName ? 'border-destructive' : ''}`}
            />
            {errors.companyName && <p className="text-xs text-destructive">{errors.companyName}</p>}
          </div>

          {/* Row 3: Address */}
          <div className="space-y-1">
            <Label htmlFor="address" className="text-xs flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              Adresse
            </Label>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 rue de la Paix"
              className="h-8 text-sm"
            />
          </div>

          {/* Row 4: Postal + City + Phone */}
          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label htmlFor="postal-code" className="text-xs">CP</Label>
              <Input
                id="postal-code"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="75001"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="city" className="text-xs">Ville</Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Paris"
                className="h-8 text-sm"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label htmlFor="phone" className="text-xs flex items-center gap-1">
                <Phone className="w-3 h-3" />
                Téléphone
              </Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01 23 45 67 89"
                className="h-8 text-sm"
              />
            </div>
          </div>

          {/* Row 5: Email + SIRET */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="email" className="text-xs flex items-center gap-1">
                <Mail className="w-3 h-3" />
                Email *
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@entreprise.fr"
                className={`h-8 text-sm ${errors.email ? 'border-destructive' : ''}`}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="siret" className="text-xs flex items-center gap-1">
                <FileText className="w-3 h-3" />
                SIRET *
              </Label>
              <Input
                id="siret"
                value={siret}
                onChange={(e) => setSiret(e.target.value)}
                placeholder="12345678901234"
                maxLength={17}
                className={`h-8 text-sm ${errors.siret ? 'border-destructive' : ''}`}
              />
              {errors.siret && <p className="text-xs text-destructive">{errors.siret}</p>}
            </div>
          </div>

          {/* Row 6 removed - Invoice offset is now asked at first invoice archival */}

          {/* Row 7: Work Period - Month/Year Picker */}
          <div className="space-y-1">
            <Label className="text-xs flex items-center gap-1">
              <CalendarIcon className="w-3 h-3" />
              Travaux mois de *
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full h-8 justify-start text-left font-normal text-sm",
                    !workPeriod && "text-muted-foreground",
                    errors.workPeriod && "border-destructive"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {workPeriod || "Sélectionner un mois"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                <MonthYearPicker
                  value={workPeriod}
                  onChange={(value) => setWorkPeriod(value)}
                />
              </PopoverContent>
            </Popover>
            {errors.workPeriod && <p className="text-xs text-destructive">{errors.workPeriod}</p>}
          </div>

          {/* Row 7: Billed To - Separate Fields */}
          <div className="space-y-2">
            <Label className="text-xs flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              Facturé à <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <Input
                  id="billed-to-company"
                  value={billedToCompany}
                  onChange={(e) => setBilledToCompany(e.target.value)}
                  placeholder="Société"
                  className={cn("text-sm", errors.billedToCompany && "border-destructive")}
                />
                {errors.billedToCompany && <p className="text-xs text-destructive mt-1">{errors.billedToCompany}</p>}
              </div>
              <div className="col-span-2">
                <Input
                  id="billed-to-address"
                  value={billedToAddress}
                  onChange={(e) => setBilledToAddress(e.target.value)}
                  placeholder="Adresse"
                  className="text-sm"
                />
              </div>
              <Input
                id="billed-to-postal-city"
                value={billedToPostalCity}
                onChange={(e) => setBilledToPostalCity(e.target.value)}
                placeholder="Code postal, Ville"
                className="text-sm"
              />
              <Input
                id="billed-to-phone"
                value={billedToPhone}
                onChange={(e) => setBilledToPhone(e.target.value)}
                placeholder="Téléphone"
                className="text-sm"
              />
            </div>
          </div>

          {/* Logo + Signature side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <ImageIcon className="w-3 h-3" />
                Logo (optionnel)
              </Label>
              <div className="relative border border-border rounded-md bg-muted/30 p-2 h-16 flex items-center">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  id="logo-upload"
                />
                {logo ? (
                  <div className="flex items-center gap-2">
                    <img src={logo} alt="Logo" className="h-10 max-w-[80px] object-contain" />
                    <button
                      onClick={clearLogo}
                      className="p-1 bg-destructive/10 hover:bg-destructive/20 rounded transition-colors"
                    >
                      <X className="w-3 h-3 text-destructive" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="logo-upload"
                    className="flex items-center gap-1 cursor-pointer text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Ajouter logo
                  </label>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <Pen className="w-3 h-3" />
                Signature *
              </Label>
              <div className={cn(
                "relative border rounded-md bg-white overflow-hidden h-16",
                errors.signature ? "border-destructive" : "border-border"
              )}>
                <canvas
                  ref={canvasRef}
                  width={300}
                  height={60}
                  className="w-full h-full cursor-crosshair touch-none"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
                {signature && (
                  <button
                    onClick={clearSignature}
                    className="absolute top-1 right-1 p-0.5 bg-destructive/10 hover:bg-destructive/20 rounded transition-colors"
                  >
                    <X className="w-3 h-3 text-destructive" />
                  </button>
                )}
                {!signature && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <p className="text-xs text-muted-foreground">Signez ici</p>
                  </div>
                )}
              </div>
              {errors.signature && <p className="text-xs text-destructive">{errors.signature}</p>}
            </div>
          </div>
        </div>

        <div className="flex justify-between pt-3 border-t">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleClearAllData}
            disabled={saving}
            className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
          >
            <Trash2 className="w-3 h-3" />
            Effacer tout
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCancel} disabled={saving}>
              Annuler
            </Button>
            <Button size="sm" onClick={handleSubmit} disabled={saving} className="gap-1">
              {saving ? (
                <>
                  <Cloud className="w-3 h-3 animate-pulse" />
                  Sauvegarde...
                </>
              ) : (
                <>
                  <Check className="w-3 h-3" />
                  Valider
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

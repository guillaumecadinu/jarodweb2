import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useTechnicianProfile, TechnicianProfileData } from '@/hooks/useTechnicianProfile';
import { toast } from '@/hooks/use-toast';
import { 
  User, 
  Building2, 
  Mail, 
  MapPin, 
  FileText, 
  Pen, 
  ImageIcon, 
  Loader2, 
  Check, 
  Cloud, 
  CloudOff,
  Trash2,
  X
} from 'lucide-react';

export function BillingProfileCard() {
  const { profile, loading, saving, isCloudSynced, saveProfile } = useTechnicianProfile();
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [siret, setSiret] = useState('');
  const [billedTo, setBilledTo] = useState('');
  const [invoiceNumberOffset, setInvoiceNumberOffset] = useState(0);
  const [signature, setSignature] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Load profile data
  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName || '');
      setLastName(profile.lastName || '');
      setCompanyName(profile.companyName || '');
      setAddress(profile.address || '');
      setPostalCode(profile.postalCode || '');
      setCity(profile.city || '');
      setPhone(profile.phone || '');
      setEmail(profile.email || '');
      setSiret(profile.siret || '');
      setBilledTo(profile.billedTo || '');
      setInvoiceNumberOffset(profile.invoiceNumberOffset || 0);
      setSignature(profile.signatureUrl || null);
      setLogo(profile.logoUrl || null);
      
      // Draw signature on canvas if exists
      if (profile.signatureUrl) {
        const canvas = canvasRef.current;
        if (canvas) {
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
    }
  }, [profile]);

  // Track changes
  useEffect(() => {
    if (!profile) return;
    const changed = 
      firstName !== (profile.firstName || '') ||
      lastName !== (profile.lastName || '') ||
      companyName !== (profile.companyName || '') ||
      address !== (profile.address || '') ||
      postalCode !== (profile.postalCode || '') ||
      city !== (profile.city || '') ||
      phone !== (profile.phone || '') ||
      email !== (profile.email || '') ||
      siret !== (profile.siret || '') ||
      billedTo !== (profile.billedTo || '') ||
      invoiceNumberOffset !== (profile.invoiceNumberOffset || 0);
    setHasChanges(changed);
  }, [profile, firstName, lastName, companyName, address, postalCode, city, phone, email, siret, billedTo, invoiceNumberOffset]);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim() || !companyName.trim() || !email.trim() || !siret.trim()) {
      toast({
        title: "Champs requis",
        description: "Veuillez remplir tous les champs obligatoires (Prénom, Nom, Entreprise, Email, SIRET).",
        variant: "destructive"
      });
      return;
    }

    const profileData: TechnicianProfileData = {
      id: profile?.id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      companyName: companyName.trim(),
      address: address.trim(),
      postalCode: postalCode.trim(),
      city: city.trim(),
      phone: phone.trim(),
      email: email.trim(),
      siret: siret.replace(/\s/g, ''),
      signatureUrl: signature,
      logoUrl: logo,
      billedTo: billedTo.trim(),
      invoiceNumberOffset
    };

    await saveProfile(profileData);
    setHasChanges(false);
    toast({
      title: "Profil sauvegardé",
      description: "Vos informations de facturation ont été mises à jour."
    });
  };

  // Signature drawing handlers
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
    ctx.strokeStyle = 'hsl(var(--foreground))';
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
      setHasChanges(true);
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
    setHasChanges(true);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: "Fichier trop volumineux",
          description: "Le logo ne doit pas dépasser 2 Mo.",
          variant: "destructive"
        });
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        setLogo(event.target?.result as string);
        setHasChanges(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    setLogo(null);
    setHasChanges(true);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Profil de facturation
            </CardTitle>
            <CardDescription>
              Informations utilisées sur vos factures et documents
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {isCloudSynced ? (
              <span className="flex items-center gap-1 text-xs text-emerald-600">
                <Cloud className="w-4 h-4" />
                Synchronisé
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CloudOff className="w-4 h-4" />
                Local
              </span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Identity */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            Identité
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">Prénom *</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Jean"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Nom *</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Dupont"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Company */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            Entreprise
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">Raison sociale *</Label>
              <Input
                id="companyName"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Mon Entreprise SARL"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="siret">SIRET *</Label>
              <Input
                id="siret"
                value={siret}
                onChange={(e) => setSiret(e.target.value)}
                placeholder="123 456 789 00012"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Contact */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Mail className="w-4 h-4 text-muted-foreground" />
            Coordonnées
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@entreprise.fr"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="06 12 34 56 78"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Address */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            Adresse
          </h4>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address">Rue</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 rue de la Paix"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="postalCode">Code postal</Label>
                <Input
                  id="postalCode"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="75000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">Ville</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Paris"
                />
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Logo & Signature */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Pen className="w-4 h-4 text-muted-foreground" />
            Logo & Signature
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Logo */}
            <div className="space-y-2">
              <Label>Logo de l'entreprise</Label>
              <div className="border-2 border-dashed border-border rounded-lg p-4 flex flex-col items-center justify-center min-h-[120px] bg-muted/30">
                {logo ? (
                  <div className="relative">
                    <img src={logo} alt="Logo" className="max-h-20 max-w-full object-contain" />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-6 w-6"
                      onClick={removeLogo}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <ImageIcon className="w-8 h-8 text-muted-foreground mb-2" />
                    <Button variant="outline" size="sm" onClick={() => logoInputRef.current?.click()}>
                      Télécharger un logo
                    </Button>
                  </>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </div>
            </div>

            {/* Signature */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Signature</Label>
                {signature && (
                  <Button variant="ghost" size="sm" onClick={clearSignature} className="h-6 text-xs">
                    <Trash2 className="w-3 h-3 mr-1" />
                    Effacer
                  </Button>
                )}
              </div>
              <div className="border-2 border-dashed border-border rounded-lg overflow-hidden bg-card">
                <canvas
                  ref={canvasRef}
                  width={280}
                  height={100}
                  className="touch-none cursor-crosshair w-full"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
              </div>
              <p className="text-xs text-muted-foreground">Dessinez votre signature avec la souris ou le doigt</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Invoice Settings */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            Paramètres de facturation
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="billedTo">Facturé à (client par défaut)</Label>
              <Input
                id="billedTo"
                value={billedTo}
                onChange={(e) => setBilledTo(e.target.value)}
                placeholder="Nom du client / donneur d'ordre"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="invoiceOffset">Décalage numérotation factures</Label>
              <Input
                id="invoiceOffset"
                type="number"
                min="0"
                value={invoiceNumberOffset}
                onChange={(e) => setInvoiceNumberOffset(parseInt(e.target.value) || 0)}
                placeholder="0"
              />
              <p className="text-xs text-muted-foreground">Si vous migrez depuis un autre logiciel</p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <Button 
            onClick={handleSave} 
            disabled={saving || (!hasChanges && !!profile)}
            className="gap-2"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            {hasChanges ? 'Sauvegarder les modifications' : 'Profil à jour'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

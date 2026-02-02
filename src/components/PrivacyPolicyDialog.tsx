import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, Database, Lock, Eye, Trash2, Mail } from 'lucide-react';

interface PrivacyPolicyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PrivacyPolicyDialog = ({ open, onOpenChange }: PrivacyPolicyDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="w-5 h-5 text-primary" />
            Politique de confidentialité
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 text-sm">
            {/* Introduction */}
            <section>
              <p className="text-muted-foreground leading-relaxed">
                Dernière mise à jour : Janvier 2026
              </p>
              <p className="mt-3 text-foreground leading-relaxed">
                Jarod ("nous", "notre", "l'application") s'engage à protéger la confidentialité de vos données. 
                Cette politique explique quelles données nous collectons, comment nous les utilisons et les mesures 
                de sécurité mises en place.
              </p>
            </section>

            {/* Données collectées */}
            <section>
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Database className="w-4 h-4 text-primary" />
                Données collectées et stockées
              </h3>
              
              <div className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-medium text-foreground mb-2">☁️ Stockage cloud sécurisé</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• <strong>Profil technicien</strong> : nom, prénom, entreprise, SIRET, coordonnées</li>
                    <li>• <strong>Signature et logo</strong> : images stockées dans un bucket privé chiffré</li>
                    <li>• <strong>Table des prix</strong> : articles, descriptions et tarifs personnalisés</li>
                    <li>• <strong>Historique des factures</strong> : factures validées (numéro, montants, interventions)</li>
                    <li>• <strong>Factures en attente</strong> : brouillons non encore validés</li>
                  </ul>
                </div>
                
                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-medium text-foreground mb-2">💻 Stockage local (navigateur)</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• <strong>Consentement RGPD</strong> : votre choix d'acceptation</li>
                    <li>• <strong>Préférences d'affichage</strong> : thème clair/sombre</li>
                    <li>• <strong>Cache des prix</strong> : copie locale pour le mode hors-ligne</li>
                  </ul>
                </div>
                
                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-medium text-foreground mb-2">🔄 Données temporaires (non conservées)</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• <strong>Fichiers CSV Praxedo</strong> : traités localement dans votre navigateur, jamais envoyés sur nos serveurs</li>
                    <li>• <strong>Documents générés</strong> : PDF et Excel créés côté client</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Sécurité */}
            <section>
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Lock className="w-4 h-4 text-primary" />
                Mesures de sécurité
              </h3>
              
              <div className="space-y-3 text-muted-foreground">
                <div className="flex items-start gap-3">
                  <span className="text-success mt-0.5">✓</span>
                  <div>
                    <strong className="text-foreground">Chiffrement TLS</strong>
                    <p>Toutes les communications sont chiffrées en transit (HTTPS).</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="text-success mt-0.5">✓</span>
                  <div>
                    <strong className="text-foreground">Isolation des données (RLS)</strong>
                    <p>Chaque utilisateur accède uniquement à ses propres données grâce aux politiques Row-Level Security.</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="text-success mt-0.5">✓</span>
                  <div>
                    <strong className="text-foreground">Authentification sécurisée</strong>
                    <p>Connexion via email/mot de passe ou Google OAuth avec tokens JWT.</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <span className="text-success mt-0.5">✓</span>
                  <div>
                    <strong className="text-foreground">URLs signées pour les fichiers</strong>
                    <p>Les signatures et logos sont accessibles uniquement via des URLs temporaires sécurisées.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Partage */}
            <section>
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Eye className="w-4 h-4 text-primary" />
                Partage des données
              </h3>
              
              <p className="text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Nous ne vendons jamais vos données.</strong> Vos informations ne sont 
                partagées avec aucun tiers à des fins commerciales ou publicitaires.
              </p>
              
              <p className="text-muted-foreground mt-2 leading-relaxed">
                Les seuls accès sont :
              </p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>• <strong>Vous-même</strong> via votre compte authentifié</li>
                <li>• <strong>Infrastructure cloud</strong> pour le stockage technique (serveurs sécurisés en Europe)</li>
              </ul>
            </section>

            {/* Droits */}
            <section>
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Trash2 className="w-4 h-4 text-primary" />
                Vos droits (RGPD)
              </h3>
              
              <p className="text-muted-foreground leading-relaxed mb-3">
                Conformément au Règlement Général sur la Protection des Données, vous disposez des droits suivants :
              </p>
              
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span><strong>Accès</strong> : consulter toutes vos données depuis l'application</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span><strong>Rectification</strong> : modifier vos informations à tout moment</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span><strong>Suppression</strong> : supprimer votre compte et toutes vos données</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span><strong>Portabilité</strong> : exporter vos factures au format PDF</span>
                </li>
              </ul>
              
              <p className="text-muted-foreground mt-3 leading-relaxed">
                Pour exercer ces droits, utilisez les fonctionnalités de l'application ou contactez-nous.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h3 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                <Mail className="w-4 h-4 text-primary" />
                Contact
              </h3>
              
              <p className="text-muted-foreground leading-relaxed">
                Pour toute question concernant cette politique ou vos données personnelles, 
                vous pouvez nous contacter via les paramètres de l'application.
              </p>
            </section>

            {/* Conservation */}
            <section className="pb-4">
              <h3 className="font-semibold text-foreground mb-3">
                Durée de conservation
              </h3>
              
              <ul className="space-y-1 text-muted-foreground">
                <li>• <strong>Données de profil</strong> : conservées jusqu'à suppression du compte</li>
                <li>• <strong>Factures archivées</strong> : conservées 10 ans (obligation légale)</li>
                <li>• <strong>Factures en attente</strong> : supprimables à tout moment</li>
              </ul>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

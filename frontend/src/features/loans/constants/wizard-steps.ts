import { Briefcase, Eye, ShieldCheck } from 'lucide-react';

export type WizardStep = {
  id: number;
  title: string;
  description: string;
  // lucide icon component type is implicit in usage site to avoid tight coupling
  icon: React.ComponentType<{ className?: string }>;
};

export const WIZARD_STEPS: WizardStep[] = [
  { id: 1, title: 'Dossier & Emprunteur', description: 'Informations du prêt et de l\'emprunteur', icon: Briefcase },
  { id: 2, title: 'Garant', description: 'Informations du garant', icon: ShieldCheck },
  { id: 3, title: 'Revue', description: 'Récapitulatif final', icon: Eye },
];

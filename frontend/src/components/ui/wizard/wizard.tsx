import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWizardContext } from './context';

export type WizardStep = {
  id: number;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
};

type WizardStepperProps = {
  steps: WizardStep[];
};

export function WizardStepper({ steps }: WizardStepperProps) {
  const { currentStep } = useWizardContext();
  const progress = ((currentStep - 1) / (steps.length - 1)) * 100;

  return (
    <div className="mb-12 px-4">
      <div className="relative flex justify-between">
        <div className="absolute top-1/2 left-0 w-full h-0.5 bg-muted -translate-y-1/2 z-0" />
        <div
          className="absolute top-1/2 left-0 h-0.5 bg-primary -translate-y-1/2 z-0 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />

        {steps.map((step) => {
          const Icon = step.icon;
          const isCompleted = currentStep > step.id;
          const isActive = currentStep === step.id;

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center">
              <div
                className={cn(
                  'w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300',
                  'border-2 shadow-sm',
                  isCompleted && 'bg-primary border-primary text-primary-foreground',
                  isActive && 'bg-background border-primary text-primary ring-4 ring-primary/20 scale-110',
                  !isCompleted && !isActive && 'bg-background border-muted-foreground/25 text-muted-foreground'
                )}
              >
                {isCompleted ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>
              <div className="mt-3 text-center">
                <p
                  className={cn(
                    'text-sm font-semibold transition-colors',
                    isActive && 'text-primary',
                    isCompleted && 'text-foreground',
                    !isCompleted && !isActive && 'text-muted-foreground'
                  )}
                >
                  {step.title}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type WizardStepPanelProps = {
  children: ReactNode;
  stepId: number;
};

export function WizardStepPanel({ children, stepId }: WizardStepPanelProps) {
  const { currentStep } = useWizardContext();

  if (currentStep !== stepId) return null;

  return (
    <div className="animate-in fade-in-0 slide-in-from-right-4 duration-300">
      {children}
    </div>
  );
}

type WizardNavigationProps = {
  onPrevious?: () => void;
  onNext?: () => Promise<boolean> | boolean;
  onSubmit?: () => Promise<void>;
  isSubmitting?: boolean;
  nextLabel?: string;
  submitLabel?: string;
  previousLabel?: string;
  onSaveDraft?: () => Promise<void>;
  isSavingDraft?: boolean;
  saveDraftLabel?: string;
};

export function WizardNavigation({
  onPrevious,
  onNext,
  onSubmit,
  isSubmitting = false,
  nextLabel = 'Suivant',
  submitLabel = 'Valider',
  previousLabel = 'Précédent',
  onSaveDraft,
  isSavingDraft = false,
  saveDraftLabel = 'Enregistrer le brouillon',
}: WizardNavigationProps) {
  const { isFirstStep, isLastStep, goToNext, goToPrevious } = useWizardContext();

  const handleNext = async () => {
    if (onNext) {
      const canProceed = await onNext();
      if (canProceed) {
        goToNext();
      }
    } else {
      goToNext();
    }
  };

  const handlePrevious = () => {
    onPrevious?.();
    goToPrevious();
  };

  return (
    <div className="flex justify-between items-center pt-6 border-t">
      <div className="flex gap-2">
        {!isFirstStep && (
          <button
            type="button"
            onClick={handlePrevious}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            {previousLabel}
          </button>
        )}

        {onSaveDraft && (
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSavingDraft || isSubmitting}
            className="px-4 py-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
          >
            {isSavingDraft ? 'Enregistrement...' : saveDraftLabel}
          </button>
        )}
      </div>

      <div className="flex gap-3">
        {!isLastStep ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
          >
            {nextLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="px-6 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {isSubmitting ? 'Traitement...' : submitLabel}
          </button>
        )}
      </div>
    </div>
  );
}

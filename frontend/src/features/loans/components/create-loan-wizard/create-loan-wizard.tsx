import { useState, useCallback } from 'react';
import { FormProvider } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
} from '@/components/ui/frame';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import {
  WizardProvider,
  WizardStepper,
  WizardStepPanel,
  WizardNavigation,
  useWizard,
  type WizardStep,
} from '@/components/ui/wizard';
import { LoanInfoStep } from './loan-info-step';
import { GuarantorStep } from './guarantor-step';
import { ReviewStep } from './review-step';
import { useLoanFormData } from '../../hooks/use-loan-form-data';
import { useLoanFolderForm } from '../../hooks/use-loan-folder-form';
import { useLoanFolder } from '../../hooks/use-loan-folder';

const WIZARD_STEPS: WizardStep[] = [
  {
    id: 1,
    title: 'Dossier & Emprunteur',
    description: 'Informations du prêt',
    icon: ({ className }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    ),
  },
  {
    id: 2,
    title: 'Garant',
    description: 'Informations du garant',
    icon: ({ className }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    id: 3,
    title: 'Revue',
    description: 'Récapitulatif',
    icon: ({ className }) => (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
];

type CreateLoanWizardContentProps = {
  folderId?: string;
};

function CreateLoanWizardContent({ folderId }: CreateLoanWizardContentProps) {
  const { currentStep } = useWizard();
  const { countries, loanTypes } = useLoanFormData();
  const { data: existingFolder } = useLoanFolder(folderId || null);

  const {
    form,
    isSubmitting,
    isSavingDraft,
    handleSubmit,
    handleSaveDraft,
    validateStep,
    searchGuarantor,
    isSearchingGuarantor,
  } = useLoanFolderForm({
    folderId,
    existingFolder,
    countries,
  });

  const [showDraftErrors, setShowDraftErrors] = useState(false);

  const handleNext = useCallback(async () => {
    const isValid = await validateStep(currentStep);
    return isValid;
  }, [currentStep, validateStep]);

  const handleSaveDraftClick = useCallback(async () => {
    setShowDraftErrors(true);
    await handleSaveDraft();
  }, [handleSaveDraft]);

  const currentStepConfig = WIZARD_STEPS[currentStep - 1];
  const formErrors = form.formState.errors;
  const hasDraftErrors =
    formErrors.loan_type_id || formErrors.country_id || formErrors.amount_requested;

  return (
    <FormProvider {...form}>
      <div className="max-w-4xl mx-auto pb-12">
        <WizardStepper steps={WIZARD_STEPS} />

        <Frame className="w-full">
          <FrameHeader>
            <div className="flex justify-between items-start">
              <div>
                <FrameTitle className="text-xl">{currentStepConfig.title}</FrameTitle>
                <FrameDescription>{currentStepConfig.description}</FrameDescription>
              </div>
              <Badge variant="outline" className="px-3 py-1 text-xs">
                Étape {currentStep} sur {WIZARD_STEPS.length}
              </Badge>
            </div>
          </FrameHeader>

          <FramePanel>
            <div className="py-4">
              {showDraftErrors && hasDraftErrors && (
                <Alert variant="destructive" className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Champs requis manquants</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc pl-4 mt-2 space-y-1 text-sm">
                      {formErrors.loan_type_id && <li>{formErrors.loan_type_id.message}</li>}
                      {formErrors.country_id && <li>{formErrors.country_id.message}</li>}
                      {formErrors.amount_requested && <li>{formErrors.amount_requested.message}</li>}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              <WizardStepPanel stepId={1}>
                <LoanInfoStep countries={countries} loanTypes={loanTypes} />
              </WizardStepPanel>

              <WizardStepPanel stepId={2}>
                <GuarantorStep
                  onSearchGuarantor={searchGuarantor}
                  isSearching={isSearchingGuarantor}
                />
              </WizardStepPanel>

              <WizardStepPanel stepId={3}>
                <ReviewStep
                  countries={countries}
                  loanTypes={loanTypes}
                  existingFolder={existingFolder}
                />
              </WizardStepPanel>
            </div>
          </FramePanel>

          <div className="border-t px-6 py-4 bg-muted/5 rounded-b-2xl">
            <WizardNavigation
              onNext={handleNext}
              onSubmit={handleSubmit}
              onSaveDraft={handleSaveDraftClick}
              isSubmitting={isSubmitting}
              isSavingDraft={isSavingDraft}
              nextLabel="Suivant"
              submitLabel="Valider le dossier"
              saveDraftLabel="Enregistrer et continuer plus tard"
            />
          </div>
        </Frame>
      </div>
    </FormProvider>
  );
}

type CreateLoanWizardProps = {
  folderId?: string;
};

export function CreateLoanWizard({ folderId }: CreateLoanWizardProps) {
  return (
    <WizardProvider initialData={null} totalSteps={WIZARD_STEPS.length}>
      <CreateLoanWizardContent folderId={folderId} />
    </WizardProvider>
  );
}

export { CreateLoanWizard as CreateLoanFolderWizard };

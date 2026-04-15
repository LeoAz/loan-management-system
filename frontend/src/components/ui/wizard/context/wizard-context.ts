import { createContext, useContext } from 'react';

type WizardContextValue<T> = {
  currentStep: number;
  totalSteps: number;
  isFirstStep: boolean;
  isLastStep: boolean;
  goToNext: () => void;
  goToPrevious: () => void;
  goToStep: (step: number) => void;
  data: T;
  setData: (data: T) => void;
};

export const WizardContext = createContext<WizardContextValue<unknown> | null>(null);

export function useWizardContext<T>(): WizardContextValue<T> {
  const context = useContext(WizardContext);
  if (!context) {
    throw new Error('useWizard must be used within a WizardProvider');
  }
  return context as WizardContextValue<T>;
}

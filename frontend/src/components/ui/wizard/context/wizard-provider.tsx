import { useState, useCallback, type ReactNode } from 'react';
import { WizardContext } from './wizard-context';

type WizardProviderProps<T> = {
  children: ReactNode;
  initialData: T;
  totalSteps: number;
};

export function WizardProvider<T>({
  children,
  initialData,
  totalSteps,
}: WizardProviderProps<T>) {
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<T>(initialData);

  const goToNext = useCallback(() => {
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps));
  }, [totalSteps]);

  const goToPrevious = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  }, []);

  const goToStep = useCallback((step: number) => {
    setCurrentStep(Math.max(1, Math.min(step, totalSteps)));
  }, [totalSteps]);

  return (
    <WizardContext.Provider
      value={{
        currentStep,
        totalSteps,
        isFirstStep: currentStep === 1,
        isLastStep: currentStep === totalSteps,
        goToNext,
        goToPrevious,
        goToStep,
        data,
        setData,
      }}
    >
      {children}
    </WizardContext.Provider>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { loanService } from '../api/loan-service';
import type { Country, LoanType } from '../types';

type LoanFormDataState = {
  countries: Country[];
  loanTypes: LoanType[];
  isLoading: boolean;
  error: string | null;
};

export function useLoanFormData() {
  const [state, setState] = useState<LoanFormDataState>({
    countries: [],
    loanTypes: [],
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [countriesData, typesData] = await Promise.all([
          loanService.getCountries(),
          loanService.getLoanTypes(),
        ]);

        setState({
          countries: countriesData,
          loanTypes: typesData,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        console.error('Error loading loan data:', error);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: 'Erreur lors du chargement des données',
        }));
      }
    };

    loadData();
  }, []);

  const getCountryById = useCallback(
    (id: string | undefined) => {
      if (!id) return undefined;
      return state.countries.find((c) => String(c.id) === String(id));
    },
    [state.countries]
  );

  const getLoanTypeById = useCallback(
    (id: string | undefined) => {
      if (!id) return undefined;
      return state.loanTypes.find((t) => String(t.id) === String(id));
    },
    [state.loanTypes]
  );

  return {
    ...state,
    getCountryById,
    getLoanTypeById,
  };
}

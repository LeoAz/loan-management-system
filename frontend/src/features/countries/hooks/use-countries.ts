import { useQuery, useQueryClient } from '@tanstack/react-query';
import { countryService } from '@/api/countries';
import { useEffect } from 'react';

export const useCountries = (params?: { page?: number; per_page?: number; query?: string }) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['countries', params],
    queryFn: () => countryService.getCountries(params),
    placeholderData: (previousData) => previousData,
  });

  // Prefetch de la page suivante
  useEffect(() => {
    if (query.data?.meta && query.data.meta.current_page < query.data.meta.total_pages) {
      const nextPage = query.data.meta.current_page + 1;
      queryClient.prefetchQuery({
        queryKey: ['countries', { ...params, page: nextPage }],
        queryFn: () => countryService.getCountries({ ...params, page: nextPage }),
      });
    }
  }, [query.data, params, queryClient]);

  return query;
};

export const useAvailableCountries = () => {
  return useQuery({
    queryKey: ['available_countries'],
    queryFn: () => countryService.getAvailableCountries(),
  });
};

export const useCountry = (id: string | null) => {
  return useQuery({
    queryKey: ['countries', id],
    queryFn: () => countryService.getCountries({ query: id as string }),
    enabled: !!id,
  });
};

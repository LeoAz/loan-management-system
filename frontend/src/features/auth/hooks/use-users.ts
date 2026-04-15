import { useQuery, useQueryClient } from '@tanstack/react-query';
import { userService } from '@/api/users';
import { useEffect } from 'react';

export const useUsers = (params?: { page?: number; per_page?: number; query?: string }) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['users', params],
    queryFn: () => userService.getUsers(params),
    placeholderData: (previousData) => previousData,
  });

  // Prefetch de la page suivante
  useEffect(() => {
    if (query.data?.meta && query.data.meta.current_page < query.data.meta.total_pages) {
      const nextPage = query.data.meta.current_page + 1;
      queryClient.prefetchQuery({
        queryKey: ['users', { ...params, page: nextPage }],
        queryFn: () => userService.getUsers({ ...params, page: nextPage }),
      });
    }
  }, [query.data, params, queryClient]);

  return query;
};

export const useUser = (id: string | null) => {
  return useQuery({
    queryKey: ['users', id],
    queryFn: () => userService.getUsers({ query: id as string }), // Ou un endpoint spécifique si disponible
    enabled: !!id,
  });
};

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { complaintService } from '../api/complaint-service';
import type { GetComplaintsParams } from '../types';
import { useEffect } from 'react';

export const useComplaints = (params?: GetComplaintsParams) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['complaints', params],
    queryFn: () => complaintService.getComplaints(params),
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    if (query.data?.meta && query.data.meta.page < query.data.meta.pages) {
      const nextPage = query.data.meta.page + 1;
      queryClient.prefetchQuery({
        queryKey: ['complaints', { ...params, page: nextPage }],
        queryFn: () => complaintService.getComplaints({ ...params, page: nextPage }),
      });
    }
  }, [query.data, params, queryClient]);

  return query;
};

export const useComplaint = (id: string | null) => {
  return useQuery({
    queryKey: ['complaints', id],
    queryFn: () => complaintService.getComplaint(id!),
    enabled: !!id,
  });
};

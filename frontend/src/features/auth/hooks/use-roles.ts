import { useQuery } from '@tanstack/react-query';
import { roleService } from '@/api/roles';

export const useRoles = () => {
  return useQuery({
    queryKey: ['roles'],
    queryFn: () => roleService.getRoles(),
  });
};

export const usePermissions = () => {
  return useQuery({
    queryKey: ['auth_permissions'],
    queryFn: () => roleService.getPermissions(),
  });
};

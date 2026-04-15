import { useGetMe } from '../api/get-me';
import { useQueryClient } from '@tanstack/react-query';

export const useAuth = () => {
  const { data: user, isLoading, isError } = useGetMe();
  const queryClient = useQueryClient();

  const logout = () => {
      localStorage.removeItem('token');
      queryClient.setQueryData(['me'], null);
      queryClient.clear();
      window.location.href = '/login';
  };

  const role = user?.role ?? null;
  const permissions = (user?.permissions ?? []) as string[];

  const hasRole = (targetRole: string) => (role ?? '').toLowerCase() === targetRole.toLowerCase();
  const hasAnyRole = (roles: string[]) => roles.some((r) => hasRole(r));
  const hasPermission = (perm: string) => permissions.map((p) => p.toLowerCase()).includes(perm.toLowerCase());

  return {
    user,
    isAuthenticated: !!user,
    role,
    permissions,
    hasRole,
    hasAnyRole,
    hasPermission,
    isLoading,
    isError,
    logout
  };
};

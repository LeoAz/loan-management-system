import { useAuth } from '../hooks/use-auth';
import type { Role } from '../types';

interface RoleGateProps {
  children: React.ReactNode;
  allowedRoles: Role[];
}

export const RoleGate = ({ children, allowedRoles }: RoleGateProps) => {
  const { role, isLoading } = useAuth();

  if (isLoading) {
      return null; 
  }

  if (!role || !allowedRoles.includes(role as Role)) {
    return null; 
  }

  return <>{children}</>;
};

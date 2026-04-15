import { createFileRoute } from '@tanstack/react-router'
import { AuthPermissions } from '../../features/auth/components/auth-permissions'

export const Route = createFileRoute('/admin/permissions')({
  component: AuthPermissions,
})

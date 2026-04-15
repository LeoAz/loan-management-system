import { createFileRoute } from '@tanstack/react-router'
import { RolesManager } from '../../features/auth/components/roles-manager'

export const Route = createFileRoute('/admin/roles')({
  component: RolesManager,
})

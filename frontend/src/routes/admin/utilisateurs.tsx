import { createFileRoute } from '@tanstack/react-router'
import { UsersManager } from '../../features/auth/components/users-manager'

export const Route = createFileRoute('/admin/utilisateurs')({
  component: UsersManager,
})

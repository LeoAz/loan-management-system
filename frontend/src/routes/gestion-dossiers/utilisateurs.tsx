import { createFileRoute } from '@tanstack/react-router'
import { UsersManager } from '@/features/auth/components/users-manager'
import { GestionDossiersLayout } from './-components/gestion-dossiers-layout'

export const Route = createFileRoute('/gestion-dossiers/utilisateurs')({
  component: () => (
    <GestionDossiersLayout>
      <UsersManager />
    </GestionDossiersLayout>
  ),
})

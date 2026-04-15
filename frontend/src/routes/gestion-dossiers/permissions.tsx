import { createFileRoute } from '@tanstack/react-router'
import { CorePermissions } from '@/features/auth/components/core-permissions'
import { GestionDossiersLayout } from './-components/gestion-dossiers-layout'

export const Route = createFileRoute('/gestion-dossiers/permissions')({
  component: () => (
    <GestionDossiersLayout>
      <CorePermissions />
    </GestionDossiersLayout>
  ),
})

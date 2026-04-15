import { createFileRoute, redirect } from '@tanstack/react-router'
import AppLayout from '@/components/layout/app-layout'

const allowedRoles = ["super_admin", "administrator"] as const

function decodeJwtRole(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1] || ''))
    return typeof payload?.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

export const Route = createFileRoute('/admin')({
  beforeLoad: () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw redirect({ to: '/login' })
    }

    const role = decodeJwtRole(token)
    if (!role || !(allowedRoles as readonly string[]).includes(role)) {
      // Utilisateur authentifié mais non autorisé → rediriger vers le tableau de bord
      throw redirect({ to: '/dashboard' })
    }
  },
  component: AppLayout,
})

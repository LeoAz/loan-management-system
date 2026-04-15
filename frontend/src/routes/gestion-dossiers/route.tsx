import { createFileRoute, redirect } from '@tanstack/react-router'
import AppLayout from '@/components/layout/app-layout'

export const Route = createFileRoute('/gestion-dossiers')({
  beforeLoad: () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw redirect({
        to: '/login',
      })
    }
  },
  component: AppLayout,
})

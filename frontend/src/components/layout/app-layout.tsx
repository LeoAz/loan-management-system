import { Outlet } from '@tanstack/react-router'
import AppNavbar from './app-navbar'
import { AppBreadcrumb } from './app-breadcrumb'

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppNavbar />
      <AppBreadcrumb />
      <main className="container mx-auto flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}

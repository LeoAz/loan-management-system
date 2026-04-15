import { Link, useLocation } from "@tanstack/react-router"
import type { FileRouteTypes } from "@tanstack/react-router"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { Globe, Users, ShieldCheck, Activity, History, Lock } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useAuth } from "@/features/auth/hooks/use-auth"

const navItems: {
  title: string
  href: FileRouteTypes["to"]
  icon: LucideIcon
}[] = [
  {
    title: "Pays",
    href: "/admin/pays",
    icon: Globe,
  },
  {
    title: "Utilisateurs",
    href: "/admin/utilisateurs",
    icon: Users,
  },
  {
    title: "Rôles",
    href: "/admin/roles",
    icon: ShieldCheck,
  },
  {
    title: "Permissions",
    href: "/admin/permissions",
    icon: Lock,
  },
]

const upcomingItems: {
  title: string
  href: "#"
  icon: LucideIcon
}[] = [
  {
    title: "Activité",
    href: "#",
    icon: Activity,
  },
  {
    title: "Historique connexion",
    href: "#",
    icon: History,
  },
]

interface SettingsLayoutProps {
  title: string
  description?: string
  children: ReactNode
  actions?: ReactNode
}

export function SettingsLayout({ title, description, children, actions }: SettingsLayoutProps) {
  const location = useLocation()
  const { hasAnyRole } = useAuth()
  const canSeeAdmin = hasAnyRole(["super_admin", "administrator"])

  return (
    <div className="container max-w-screen-2xl py-6 space-y-8">
      <div className="flex flex-col space-y-8 lg:flex-row lg:space-x-16 lg:space-y-0">
        {canSeeAdmin && (
        <aside className="lg:w-64">
          <div className="space-y-0.5 mb-4 px-2">
            <h1 className="text-xl font-bold tracking-tight">Administration</h1>
          </div>
          <nav className="flex space-x-2 lg:flex-col lg:space-x-0 lg:space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                  location.pathname === item.href || 
                  (item.href === "/admin/utilisateurs" && location.pathname === "/admin") ||
                  (item.href === "/admin/utilisateurs" && location.pathname === "/admin/")
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.title}
              </Link>
            ))}
            
            <div className="py-2">
              <div className="h-px bg-border mx-2 my-2" />
            </div>

            {upcomingItems.map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground/50 cursor-not-allowed"
              >
                <item.icon className="h-4 w-4" />
                {item.title}
              </div>
            ))}
          </nav>
        </aside>
        )}
        <div className="flex-1 lg:max-w-7xl">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight">{title}</h2>
                {description && (
                  <p className="text-sm text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>
              {actions && (
                <div className="flex items-center gap-4">
                  {actions}
                </div>
              )}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

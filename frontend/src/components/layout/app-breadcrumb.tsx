import { Link, useLocation, useSearch } from '@tanstack/react-router'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { useMemo, Fragment } from 'react'

export function AppBreadcrumb() {
  const location = useLocation()
  const search = useSearch({ from: '__root__' }) as { id?: string }

  const breadcrumbs = useMemo(() => {
    const path = location.pathname
    const parts = path.split('/').filter(Boolean)
    
    const items = [
      { label: 'Accueil', href: '/' }
    ]

    if (parts.includes('admin')) {
      items.push({ label: 'Administration', href: '/admin' })
      
      if (parts.includes('utilisateurs')) {
        items.push({ label: 'Utilisateurs', href: '/admin/utilisateurs' })
      } else if (parts.includes('roles')) {
        items.push({ label: 'Rôles', href: '/admin/roles' })
      } else if (parts.includes('pays')) {
        items.push({ label: 'Pays', href: '/admin/pays' })
      }
    } else if (parts.includes('dashboard')) {
      items.push({ label: 'Tableau de bord', href: '/dashboard' })
    } else if (parts.includes('gestion-dossiers')) {
      items.push({ label: 'Dossiers de prêt', href: '/gestion-dossiers' })
      
      if (parts.includes('nouveau')) {
        if (search.id) {
          items.push({ label: 'Reprendre le dossier', href: `/gestion-dossiers/nouveau?id=${search.id}` })
        } else {
          items.push({ label: 'Nouveau Dossier', href: '/gestion-dossiers/nouveau' })
        }
      } else if (parts.length > 1 && parts[0] === 'gestion-dossiers') {
        // C'est probablement l'ID ($id)
        items.push({ label: 'Détails du dossier', href: path })
      }
    } else if (parts.includes('resiliation')) {
      items.push({ label: 'Demandes de résiliation', href: '/resiliation' })
    } else if (parts.includes('gestion-remboursements')) {
      items.push({ label: 'Remboursements', href: '/gestion-remboursements' })
      
      const searchParams = new URLSearchParams(location.search)
      const status = searchParams.get('status')
      const view = searchParams.get('view')

      if (status === 'recorded') {
        items.push({ label: 'Enregistrés', href: '/gestion-remboursements?view=all&status=recorded' })
      } else if (status === 'validated') {
        items.push({ label: 'Validés', href: '/gestion-remboursements?view=all&status=validated' })
      } else if (view === 'pending') {
        items.push({ label: 'Échéances en attente', href: '/gestion-remboursements?view=pending' })
      }
    }

    return items
  }, [location.pathname, search.id])

  return (
    <div className="sticky top-[65px] z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:top-[105px]">
      <Breadcrumb className="container mx-auto px-6 py-3">
        <BreadcrumbList>
          {breadcrumbs.map((crumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <Fragment key={crumb.href}>
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage className="font-semibold text-primary">{crumb.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink 
                      className="hover:text-primary transition-colors"
                      render={(props) => <Link to={crumb.href} {...props} />}
                    >
                      {crumb.label}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  )
}

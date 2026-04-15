import { DataTable, type ColumnDef } from '@/components/shared/data-table'
import { useQuery } from '@tanstack/react-query'
import { loanService } from '@/features/loans/api/loan-service'
import type { PermissionResource, PermissionAttributes } from '@/features/loans/types'
import { Check, X, MoreHorizontal, Pencil, Plus, Trash } from 'lucide-react'
import { useState, useEffect } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetHeader,
  SheetPopup,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogClose,
} from "@/components/ui/alert-dialog"
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { CorePermissionFormFields } from './core-permission-form'
import { useCorePermissionForm } from '../hooks/use-core-permission-form'
import { useCorePermissionActions } from '../hooks/use-core-permission-actions'
import type { CorePermissionFormInput } from '../schema'

// Gestion des permissions du Core Service (Dossiers de prêt)
export function CorePermissions() {
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedPermission, setSelectedPermission] = useState<(PermissionAttributes & { id: string }) | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['core_permissions'],
    queryFn: () => loanService.getPermissions(),
  })

  const { createPermission, updatePermission, deletePermission, isCreating, isUpdating, isDeleting } = useCorePermissionActions()
  const permissionForm = useCorePermissionForm(selectedPermission || undefined)

  useEffect(() => {
    if (isSheetOpen) {
      permissionForm.reset({
        user_id: selectedPermission?.user_id || "",
        loan_type_id: selectedPermission?.loan_type_id || "",
        can_read: selectedPermission?.can_read || false,
        can_create: selectedPermission?.can_create || false,
        can_update: selectedPermission?.can_update || false,
        can_delete: selectedPermission?.can_delete || false,
        can_validate: selectedPermission?.can_validate || false,
        description: selectedPermission?.description || "",
      })
    }
  }, [selectedPermission, isSheetOpen, permissionForm])

  const handleCreateOrUpdate = async (values: CorePermissionFormInput) => {
    try {
      if (selectedPermission) {
        await updatePermission({ id: selectedPermission.id, permissionData: values })
      } else {
        await createPermission(values)
      }
      setIsSheetOpen(false)
      setSelectedPermission(null)
    } catch {
      // Erreur gérée dans le hook
    }
  }

  const handleDelete = async () => {
    if (selectedPermission) {
      try {
        await deletePermission(selectedPermission.id)
        setIsDeleteDialogOpen(false)
        setSelectedPermission(null)
      } catch {
        // Erreur gérée dans le hook
      }
    }
  }

  const openEditSheet = (permission: PermissionAttributes & { id: string }) => {
    setSelectedPermission(permission)
    setIsSheetOpen(true)
  }

  const openDeleteDialog = (permission: PermissionAttributes & { id: string }) => {
    setSelectedPermission(permission)
    setIsDeleteDialogOpen(true)
  }
  
  const columns: ColumnDef<PermissionAttributes & { id: string }>[] = [
    { accessorKey: 'description', header: 'Description', cell: (p) => p.description || '-' },
    { accessorKey: 'can_read', header: 'Lecture', cell: (p) => p.can_read ? <Check className="h-4 w-4 text-green-500" /> : <X className="h-4 w-4 text-red-500" /> },
    { accessorKey: 'can_create', header: 'Création', cell: (p) => p.can_create ? <Check className="h-4 w-4 text-green-500" /> : <X className="h-4 w-4 text-red-500" /> },
    { accessorKey: 'can_update', header: 'Modification', cell: (p) => p.can_update ? <Check className="h-4 w-4 text-green-500" /> : <X className="h-4 w-4 text-red-500" /> },
    { accessorKey: 'can_delete', header: 'Suppression', cell: (p) => p.can_delete ? <Check className="h-4 w-4 text-green-500" /> : <X className="h-4 w-4 text-red-500" /> },
    { accessorKey: 'can_validate', header: 'Validation', cell: (p) => p.can_validate ? <Check className="h-4 w-4 text-green-500" /> : <X className="h-4 w-4 text-red-500" /> },
    {
      header: 'Actions',
      accessorKey: 'actions',
      cell: (permission) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Ouvrir le menu</span>
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => openEditSheet(permission)}>
              <Pencil className="mr-2 h-4 w-4" />
              Modifier
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive"
              onClick={() => openDeleteDialog(permission)}
            >
              <Trash className="mr-2 h-4 w-4" />
              Supprimer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }
  ]

  // Normalisation des données en objets plats { id, ...attributes }
  const permissions = Array.isArray(data) 
    ? data.map((item: PermissionResource) => ({ ...item.attributes, id: item.id }))
    : (data as { data: PermissionResource[] })?.data?.map((item) => ({ ...item.attributes, id: item.id })) || []

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Permissions (Core)</h2>
          <p className="text-muted-foreground">Liste des permissions d'accès aux types de prêts.</p>
        </div>
        <DataTable 
          columns={columns} 
          data={permissions} 
          isLoading={isLoading} 
          actions={
            <SheetTrigger 
              render={
                <Button onClick={() => setSelectedPermission(null)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouvelle Permission
                </Button>
              }
            />
          }
        />
      </div>

      <SheetPopup variant="inset">
        <Form className="h-full gap-0" onSubmit={permissionForm.handleSubmit(handleCreateOrUpdate)}>
          <SheetHeader>
            <SheetTitle>
              {selectedPermission ? "Modifier la permission Core" : "Nouvelle permission Core"}
            </SheetTitle>
            <SheetDescription>
              {selectedPermission 
                ? "Modifiez les droits d'accès pour cet utilisateur sur ce type de prêt." 
                : "Attribuez de nouveaux droits d'accès à un utilisateur."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6">
            <CorePermissionFormFields form={permissionForm} />
          </div>

          <div className="mt-auto border-t p-6">
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsSheetOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" isLoading={isCreating || isUpdating}>
                {selectedPermission ? "Mettre à jour" : "Créer"}
              </Button>
            </div>
          </div>
        </Form>
      </SheetPopup>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la permission Core</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cette permission ? L'utilisateur perdra ses accès spécifiques sur ce type de prêt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              isLoading={isDeleting}
            >
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  )
}

import { DataTable, type ColumnDef } from '@/components/shared/data-table'
import type { Country } from '../types'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Pencil, Plus, Trash } from "lucide-react"
import { useState, useEffect } from 'react'
import {
  Sheet,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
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
import { CountryFormFields } from './country-form'
import { useCountryForm } from '../hooks/use-country-form'
import { Form } from '@/components/ui/form'
import { type CountryFormInput } from '../schema'
import { useCountryActions } from '../hooks/use-country-actions'
import { useCountries } from '../hooks/use-countries'
import { SettingsLayout } from '@/routes/admin/-components/settings-layout'
import { useAuth } from '@/features/auth/hooks/use-auth'

export function CountriesManager() {
  const [page, setPage] = useState(1)
  const [perPage] = useState(20)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  const { data, isLoading } = useCountries({ 
    page, 
    per_page: perPage,
    query: searchQuery
  })

  const { role } = useAuth()
  const canAct = !!role

  const { createCountry, updateCountry, deleteCountry, isCreating, isUpdating, isDeleting } = useCountryActions()

  const countryForm = useCountryForm(selectedCountry || undefined)

  useEffect(() => {
    if (isSheetOpen) {
      countryForm.reset({
        name: selectedCountry?.name || "",
        code: selectedCountry?.code || "",
      })
    }
  }, [selectedCountry, isSheetOpen, countryForm])

  const handleCreateOrUpdate = async (values: CountryFormInput) => {
    try {
      if (selectedCountry) {
        await updateCountry({ id: selectedCountry.id, countryData: values })
      } else {
        await createCountry(values)
      }
      setIsSheetOpen(false)
      setSelectedCountry(null)
    } catch {
      // Erreur gérée dans le hook par toast
    }
  }

  const handleDelete = async () => {
    if (selectedCountry) {
      try {
        await deleteCountry(selectedCountry.id)
        setIsDeleteDialogOpen(false)
        setSelectedCountry(null)
      } catch {
        // Erreur gérée dans le hook
      }
    }
  }

  const openEditSheet = (country: Country) => {
    setSelectedCountry(country)
    setIsSheetOpen(true)
  }

  const openDeleteDialog = (country: Country) => {
    setSelectedCountry(country)
    setIsDeleteDialogOpen(true)
  }

  const countries = data?.data?.map((item: { id: string; attributes: Country }) => ({
    ...item.attributes,
    id: item.id,
  })) || []

  const meta = data?.meta || { current_page: 1, total_pages: 1, total_count: 0 }

  const columns: ColumnDef<Country>[] = [
    {
      header: 'NOM',
      accessorKey: 'name',
      sortable: true,
    },
    {
      header: 'CODE (ISO)',
      accessorKey: 'code',
      sortable: true,
      cell: (country) => <span className="font-mono text-xs">{country.code}</span>,
    },
    {
      header: 'Actions',
      accessorKey: 'actions',
      cell: (country) => (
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
            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(country.id)}>
              Copier l'ID
            </DropdownMenuItem>
            {canAct && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => openEditSheet(country)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Modifier
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-destructive focus:text-destructive"
                  onClick={() => openDeleteDialog(country)}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  Supprimer
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <SettingsLayout
        title="Gestion des pays"
        description="Gérez la liste des pays disponibles dans le système."
      >
        <div className="flex flex-col gap-8">
          <DataTable 
            columns={columns} 
            data={countries} 
            isLoading={isLoading} 
            enableSelection={true}
            searchPlaceholder="Rechercher par nom..."
            onSearch={(query) => {
              setSearchQuery(query)
              setPage(1)
            }}
            pagination={{
              currentPage: meta.current_page,
              totalPages: meta.total_pages,
              totalCount: meta.total_count,
              onPageChange: (newPage) => setPage(newPage),
              perPage: perPage,
            }}
            actions={
              canAct ? (
                <SheetTrigger 
                  render={
                    <Button onClick={() => {
                      setSelectedCountry(null)
                    }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Ajouter un pays
                    </Button>
                  }
                />
              ) : undefined
            }
          />
        </div>

        <SheetPopup variant="inset">
          <Form className="h-full gap-0" onSubmit={countryForm.handleSubmit(handleCreateOrUpdate)}>
            <SheetHeader>
              <SheetTitle>{selectedCountry ? "Modifier le pays" : "Ajouter un pays"}</SheetTitle>
              <SheetDescription>
                {selectedCountry 
                  ? "Modifiez les informations du pays ci-dessous." 
                  : "Remplissez les informations pour créer un nouveau pays."}
              </SheetDescription>
            </SheetHeader>
            <SheetPanel>
              <CountryFormFields form={countryForm} />
            </SheetPanel>
            <SheetFooter>
              <SheetClose 
                render={
                  <Button variant="ghost" type="button">
                    Annuler
                  </Button>
                }
              />
              <Button type="submit" isLoading={isCreating || isUpdating}>
                {selectedCountry ? "Enregistrer" : "Créer"}
              </Button>
            </SheetFooter>
          </Form>
        </SheetPopup>

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
              <AlertDialogDescription>
                Cette action est irréversible. Cela supprimera définitivement le pays
                <span className="font-semibold mx-1">"{selectedCountry?.name}"</span>
                et toutes les données associées.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose 
                render={
                  <Button variant="outline" type="button">
                    Annuler
                  </Button>
                }
              />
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
      </SettingsLayout>
    </Sheet>
  )
}

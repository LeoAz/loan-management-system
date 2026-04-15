import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { loginSchema, type LoginInput } from "../schema"
import { useLogin } from "../api/login"
import { useAvailableCountries } from "@/features/countries/hooks/use-countries"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Combobox,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, ChevronsUpDownIcon } from "lucide-react"
import { toast } from "sonner"
import { useNavigate } from "@tanstack/react-router"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const { data: countries, isLoading: isLoadingCountries } = useAvailableCountries()
  const [searchValue, setSearchValue] = React.useState("")
  
  const filteredCountries = React.useMemo(() => {
    if (!searchValue) return countries;
    return countries?.filter(country => 
      country.name.toLowerCase().includes(searchValue.toLowerCase())
    );
  }, [countries, searchValue]);
  
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      country_code: undefined,
    } as unknown as LoginInput,
  })

  const { mutate, isPending, isError } = useLogin()

  function onSubmit(values: LoginInput) {
    mutate(values, {
      onSuccess: (data) => {
        if (data.token) {
          localStorage.setItem('token', data.token)
          // Persiste le pays sélectionné pour contextualiser les requêtes backend
          const selectedCode = values.country_code || ''
          localStorage.setItem('country_code', selectedCode)
          const selected = countries?.find(c => c.code === selectedCode)
          if (selected?.id) {
            localStorage.setItem('country_id', selected.id)
          }

          toast.success("Authentification reussie", {
            description: "Connexion reussie avec succès",
          })
          navigate({ to: '/' })
        } else {
          toast.error("Erreur: Token manquant")
        }
      },
      onError: (error) => {
        console.error("Login failed:", error)
      }
    })
  }

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      onSubmit={form.handleSubmit(onSubmit)}
      {...props}
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-bold">Connexion à votre compte</h1>
        <p className="text-sm text-muted-foreground">
          Entrez votre email ci-dessous pour vous connecter
        </p>
        {isError && (
          <Alert variant="error" className="text-left">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Erreur</AlertTitle>
            <AlertDescription>
              Email ou mot de passe incorrect
            </AlertDescription>
          </Alert>
        )}
      </div>
      <div className="grid gap-6">
        <Field invalid={!!form.formState.errors.country_code}>
          <FieldLabel htmlFor="country_code">Pays</FieldLabel>
          <Controller
            control={form.control}
            name="country_code"
            render={({ field }) => (
              <Combobox
                value={field.value}
                onValueChange={field.onChange}
                disabled={isLoadingCountries}
              >
                <ComboboxTrigger
                  render={
                    <Button
                      id="country_code"
                      className="w-full justify-between font-normal"
                      variant="outline"
                    >
                      <ComboboxValue placeholder="Sélectionnez un pays" />
                      <ChevronsUpDownIcon className="-me-1!" />
                    </Button>
                  }
                />
                <ComboboxPopup>
                  <div className="border-b p-2">
                    <Input
                      placeholder="Rechercher un pays..."
                      value={searchValue}
                      onChange={(e) => setSearchValue(e.target.value)}
                      autoFocus
                      onKeyDown={(e) => {
                        if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab'].includes(e.key)) {
                          return;
                        }
                        e.stopPropagation();
                      }}
                    />
                  </div>
                  <ComboboxEmpty hidden={searchValue === "" || (filteredCountries && filteredCountries.length > 0)}>Aucun pays trouvé.</ComboboxEmpty>
                  <ComboboxList>
                    {filteredCountries?.map((country) => (
                      <ComboboxItem key={country.id} value={country.code}>
                        {country.name}
                      </ComboboxItem>
                    ))}
                  </ComboboxList>
                </ComboboxPopup>
              </Combobox>
            )}
          />
          <FieldError>{form.formState.errors.country_code?.message}</FieldError>
        </Field>
        <Field invalid={!!form.formState.errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="m@example.com"
            {...form.register("email")}
          />
          <FieldError>{form.formState.errors.email?.message}</FieldError>
        </Field>
        <Field invalid={!!form.formState.errors.password}>
          <div className="flex w-full items-center justify-between">
            <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
            <a
              href="#"
              className="text-sm underline-offset-4 hover:underline"
            >
              Mot de passe oublié ?
            </a>
          </div>
          <Input
            id="password"
            type="password"
            {...form.register("password")}
          />
          <FieldError>{form.formState.errors.password?.message}</FieldError>
        </Field>
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Connexion..." : "Se connecter"}
        </Button>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <Separator className="w-full" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Ou continuer avec</span>
          </div>
        </div>
        <Button variant="outline" type="button" className="w-full" onClick={() => {/* TODO: Implement Google Login */}}>
          <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
            <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
          </svg>
          Se connecter avec Google
        </Button>
      </div>
    </form>
  )
}

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { registerSchema, type RegisterInput } from "../schema"
import { useRegister } from "../api/register"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { useNavigate } from "@tanstack/react-router"

export function RegisterForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const navigate = useNavigate()
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      password_confirmation: "",
      first_name: "",
      last_name: "",
      username: "",
    },
  })

  const { mutate, isError } = useRegister()

  function onSubmit(values: RegisterInput) {
    const submitValues = {
      ...values,
      password: values.password || "",
      password_confirmation: values.password_confirmation || "",
    }
    mutate(submitValues, {
      onSuccess: (data) => {
        if (data.token) {
          localStorage.setItem('token', data.token)
          toast.success("Inscription réussie")
          navigate({ to: '/' })
        } else {
          toast.success("Inscription réussie. Veuillez vous connecter.")
          navigate({ to: '/admin' })
        }
      },
      onError: (error) => {
        console.error("Registration failed:", error)
        toast.error("Échec de l'inscription")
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
        <h1 className="text-2xl font-bold">Créer un compte</h1>
        <p className="text-sm text-muted-foreground">
          Remplissez les informations ci-dessous
        </p>
        {isError && (
          <Alert variant="warning" className="text-left">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Erreur</AlertTitle>
            <AlertDescription>
              Une erreur est survenue lors de l'inscription
            </AlertDescription>
          </Alert>
        )}
      </div>
      <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-4">
            <Field invalid={!!form.formState.errors.first_name}>
            <FieldLabel htmlFor="first_name">Prénom</FieldLabel>
            <Input id="first_name" {...form.register("first_name")} />
            <FieldError>{form.formState.errors.first_name?.message}</FieldError>
            </Field>

            <Field invalid={!!form.formState.errors.last_name}>
            <FieldLabel htmlFor="last_name">Nom</FieldLabel>
            <Input id="last_name" {...form.register("last_name")} />
            <FieldError>{form.formState.errors.last_name?.message}</FieldError>
            </Field>
          </div>

        <Field invalid={!!form.formState.errors.username}>
          <FieldLabel htmlFor="username">Nom d'utilisateur</FieldLabel>
          <Input id="username" {...form.register("username")} />
          <FieldError>{form.formState.errors.username?.message}</FieldError>
        </Field>

        <Field invalid={!!form.formState.errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" placeholder="m@example.com" {...form.register("email")} />
          <FieldError>{form.formState.errors.email?.message}</FieldError>
        </Field>

        <Field invalid={!!form.formState.errors.password}>
          <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
          <Input id="password" type="password" {...form.register("password")} />
          <FieldError>{form.formState.errors.password?.message}</FieldError>
        </Field>
        
        <Field invalid={!!form.formState.errors.password_confirmation}>
          <FieldLabel htmlFor="password_confirmation">Confirmer le mot de passe</FieldLabel>
          <Input id="password_confirmation" type="password" {...form.register("password_confirmation")} />
          <FieldError>{form.formState.errors.password_confirmation?.message}</FieldError>
        </Field>

        <Button type="submit" className="w-full">
          S'inscrire
        </Button>
      </div>
    </form>
  )
}

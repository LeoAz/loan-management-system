import { Controller, type UseFormReturn } from "react-hook-form";
import { type UserFormInput } from "../schema";
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { User } from "../types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface UserFormFieldsProps {
  form: UseFormReturn<UserFormInput>;
  user?: User;
}

export function UserFormFields({ form, user }: UserFormFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field invalid={!!form.formState.errors.first_name}>
          <FieldLabel>Prénom</FieldLabel>
          <Input placeholder="Jean" {...form.register("first_name")} />
          <FieldError>{form.formState.errors.first_name?.message}</FieldError>
        </Field>
        <Field invalid={!!form.formState.errors.last_name}>
          <FieldLabel>Nom</FieldLabel>
          <Input placeholder="Dupont" {...form.register("last_name")} />
          <FieldError>{form.formState.errors.last_name?.message}</FieldError>
        </Field>
      </div>

      <Field invalid={!!form.formState.errors.email}>
        <FieldLabel>Email</FieldLabel>
        <Input placeholder="jean.dupont@example.com" {...form.register("email")} />
        <FieldError>{form.formState.errors.email?.message}</FieldError>
      </Field>

      <Field invalid={!!form.formState.errors.username}>
        <FieldLabel>Nom d'utilisateur</FieldLabel>
        <Input placeholder="jdupont" {...form.register("username")} />
        <FieldError>{form.formState.errors.username?.message}</FieldError>
      </Field>

      <Field invalid={!!form.formState.errors.job_title}>
        <FieldLabel>Poste / Titre</FieldLabel>
        <Input placeholder="Analyste Crédit" {...form.register("job_title")} />
        <FieldError>{form.formState.errors.job_title?.message}</FieldError>
      </Field>

      <Controller
        control={form.control}
        name="role_id"
        render={({ field }) => (
          <Field invalid={!!form.formState.errors.role_id}>
            <FieldLabel>Rôle</FieldLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrateur</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="student">Étudiant / Utilisateur</SelectItem>
              </SelectContent>
            </Select>
            <FieldError>{form.formState.errors.role_id?.message}</FieldError>
          </Field>
        )}
      />

      <Field invalid={!!form.formState.errors.password}>
        <FieldLabel>{user ? "Nouveau mot de passe (optionnel)" : "Mot de passe"}</FieldLabel>
        <Input type="password" {...form.register("password")} />
        <FieldError>{form.formState.errors.password?.message}</FieldError>
      </Field>
    </div>
  );
}

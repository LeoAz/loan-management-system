import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { permissionFormSchema, type PermissionFormInput } from '../schema';
import type { Permission } from "../types";

export function usePermissionForm(permission?: Permission) {
  return useForm<PermissionFormInput>({
    resolver: zodResolver(permissionFormSchema),
    defaultValues: {
      name: permission?.name || "",
      description: permission?.description || "",
    },
  });
}

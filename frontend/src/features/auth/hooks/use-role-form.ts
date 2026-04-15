import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { roleFormSchema, type RoleFormInput } from '../schema';
import type { Role } from "../types";

export function useRoleForm(role?: Role) {
  return useForm<RoleFormInput>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      name: role?.name || "",
      permission_ids: role?.permissions?.map(p => p.id) || [],
    },
  });
}

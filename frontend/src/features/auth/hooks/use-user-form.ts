import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userFormSchema, type UserFormInput } from '../schema';
import type { User } from "../types";

export function useUserForm(user?: User) {
  return useForm<UserFormInput>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      email: user?.email || "",
      username: user?.username || "",
      first_name: user?.first_name || "",
      last_name: user?.last_name || "",
      job_title: user?.job_title || "",
      password: "",
      role_id: user?.role || "student",
    },
  });
}

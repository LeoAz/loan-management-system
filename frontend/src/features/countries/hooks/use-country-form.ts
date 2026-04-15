import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { countryFormSchema, type CountryFormInput } from '../schema';
import type { Country } from "../types";

export function useCountryForm(country?: Country) {
  return useForm<CountryFormInput>({
    resolver: zodResolver(countryFormSchema),
    defaultValues: {
      name: country?.name || "",
      code: country?.code || "",
    },
  });
}

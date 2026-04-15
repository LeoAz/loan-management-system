import { client } from './client';
import type { Country } from '@/features/countries/types';
import type { ApiResponse } from '@/types/user';

export const countryService = {
  getAvailableCountries: async () => {
    const response = await client.get<{ countries: { id: string; name: string; code: string }[] }>('/auth/available_countries');
    return response.data.countries;
  },

  getCountries: async (params?: { page?: number; per_page?: number; query?: string }) => {
    const response = await client.get<ApiResponse<{ id: string; attributes: Country }>>('/admin/countries', { params });
    return response.data;
  },

  createCountry: async (countryData: Partial<Country>) => {
    const response = await client.post('/admin/countries', { country: countryData });
    return response.data;
  },

  updateCountry: async (id: string, countryData: Partial<Country>) => {
    const response = await client.patch(`/admin/countries/${id}`, { country: countryData });
    return response.data;
  },

  deleteCountry: async (id: string) => {
    const response = await client.delete(`/admin/countries/${id}`);
    return response.data;
  },
};

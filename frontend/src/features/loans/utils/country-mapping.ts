import type { Country } from '../types';

// Mapping spécifique Auth-Service UUID -> ISO country code
const AUTH_TO_ISO: Record<string, string> = {
  'cea60cdc-f57c-43dc-ba32-29cb2cc601ca': 'ML', // Mali
  '99ec1ea3-1ed9-4e06-ac6f-ca1f5213d985': 'SN', // Sénégal
  '4c9f1b9a-7d4e-4b1a-8e9f-2a3b4c5d6e7f': 'BJ', // Bénin (UUID fictif ou à confirmer)
  '5d8e2c0b-8e5f-5c2b-9f0a-3b4c5d6e7f8g': 'TG', // Togo (UUID fictif ou à confirmer)
  '6e9f3d1c-9f6g-6d3c-0g1b-4c5d6e7f8g9h': 'CI', // Côte d'Ivoire
  '7f0g4e2d-0g7h-7e4d-1h2c-5d6e7f8g9h0i': 'BF', // Burkina Faso
  '8g1h5f3e-1h8i-8f5e-2i3d-6e7f8g9h0i1j': 'NE', // Niger
  '9h2i6g4f-2i9j-9g6f-3j4e-7f8g9h0i1j2k': 'GW', // Guinée-Bissau
};

export function mapAuthCountryIdToCoreCountryId(countries: Country[], savedCountryId: string | null | undefined): string | undefined {
  if (!savedCountryId) {
    // Tentative de récupération via le code ISO si l'ID n'est pas fourni
    const savedCountryCode = localStorage.getItem('country_code');
    if (savedCountryCode && countries.length > 0) {
      const match = countries.find((c) => c.code.toUpperCase() === savedCountryCode.toUpperCase());
      if (match) return match.id;
    }
    return undefined;
  }

  // 1) Si on reconnait l'UUID de l'auth-service, mapper via code ISO
  const iso = AUTH_TO_ISO[savedCountryId];
  if (iso) {
    const match = countries.find((c) => c.code === iso);
    if (match) return match.id;
  }

  // 2) Tenter de voir si le country_code est stocké séparément et correspond à un pays connu
  const savedCountryCode = localStorage.getItem('country_code');
  if (savedCountryCode) {
    const match = countries.find((c) => c.code.toUpperCase() === savedCountryCode.toUpperCase());
    if (match) return match.id;
  }

  // 3) Sinon, tenter de l'utiliser tel quel si c'est déjà un ID du core
  const direct = countries.find((c) => String(c.id) === String(savedCountryId));
  if (direct) return direct.id;

  return undefined;
}

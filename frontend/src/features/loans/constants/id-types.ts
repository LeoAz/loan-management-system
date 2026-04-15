export type IdTypeOption = {
  value: 'CNI' | 'PASSPORT' | 'DRIVER_LICENSE';
  label: string;
};

export const ID_TYPES: IdTypeOption[] = [
  { value: 'CNI', label: 'CNI' },
  { value: 'PASSPORT', label: 'Passeport' },
  { value: 'DRIVER_LICENSE', label: 'Permis de conduire' },
];

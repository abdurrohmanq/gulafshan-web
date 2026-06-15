import { PillOption } from '@shared/ui/form/radio-pills';

// Parvarish qo'llanmasi pill variantlari (backend enum qiymatlari bilan mos).
// Mahsulot wizardi va tahrirlash sahifasi shu manbadan foydalanadi.

export const WATERING_OPTIONS: PillOption[] = [
  { value: 1, label: 'Har kuni' },
  { value: 2, label: 'Haftada 2' },
  { value: 3, label: 'Haftada 1' },
  { value: 4, label: '2 haftada' },
  { value: 5, label: 'Oyda 1' },
];

export const LIGHT_OPTIONS: PillOption[] = [
  { value: 1, label: "To'g'ri quyosh" },
  { value: 2, label: 'Yarim soya' },
  { value: 3, label: 'Tarqoq' },
  { value: 4, label: 'Soya' },
];

export const HUMIDITY_OPTIONS: PillOption[] = [
  { value: 1, label: 'Past' },
  { value: 2, label: "O'rta" },
  { value: 3, label: 'Yuqori' },
];

export const DIFFICULTY_OPTIONS: PillOption[] = [
  { value: 1, label: "Boshlang'ich" },
  { value: 2, label: "O'rta" },
  { value: 3, label: 'Tajribali' },
];

export const TOXICITY_OPTIONS: PillOption[] = [
  { value: 1, label: 'Xavfsiz' },
  { value: 2, label: 'Biroz' },
  { value: 3, label: 'Zaharli' },
];

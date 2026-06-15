import { PillOption } from '@shared/ui/form/radio-pills';

// Parvarish qo'llanmasi pill variantlari (backend enum qiymatlari bilan mos).
// Mahsulot wizardi va tahrirlash sahifasi shu manbadan foydalanadi.

// label maydoni — tarjima kaliti (UiRadioPills | translate orqali ko'rsatadi).
export const WATERING_OPTIONS: PillOption[] = [
  { value: 1, label: 'care.watering.daily' },
  { value: 2, label: 'care.watering.twiceWeek' },
  { value: 3, label: 'care.watering.weekly' },
  { value: 4, label: 'care.watering.biweekly' },
  { value: 5, label: 'care.watering.monthly' },
];

export const LIGHT_OPTIONS: PillOption[] = [
  { value: 1, label: 'care.light.direct' },
  { value: 2, label: 'care.light.partial' },
  { value: 3, label: 'care.light.diffuse' },
  { value: 4, label: 'care.light.shade' },
];

export const HUMIDITY_OPTIONS: PillOption[] = [
  { value: 1, label: 'care.humidity.low' },
  { value: 2, label: 'care.humidity.medium' },
  { value: 3, label: 'care.humidity.high' },
];

export const DIFFICULTY_OPTIONS: PillOption[] = [
  { value: 1, label: 'care.difficulty.beginner' },
  { value: 2, label: 'care.difficulty.medium' },
  { value: 3, label: 'care.difficulty.experienced' },
];

export const TOXICITY_OPTIONS: PillOption[] = [
  { value: 1, label: 'care.toxicity.safe' },
  { value: 2, label: 'care.toxicity.mild' },
  { value: 3, label: 'care.toxicity.toxic' },
];

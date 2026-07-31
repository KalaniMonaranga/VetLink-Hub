export const SERVICE_CATEGORY_OPTIONS = [
  { value: 'grooming', label: 'Grooming' },
  { value: 'boarding', label: 'Boarding' },
  { value: 'daycare', label: 'Daycare' },
  { value: 'training', label: 'Training' },
  { value: 'pet_sitting', label: 'Pet Sitting' },
  { value: 'caretaker', label: 'Caretaker' },
  { value: 'pet_transport', label: 'Pet Transport' },
  { value: 'pet_store', label: 'Pet Store' },
  { value: 'adoption_support', label: 'Adoption Support' },
  { value: 'other', label: 'Other' },
];

export const SERVICE_CATEGORY_LABELS = Object.fromEntries(
  SERVICE_CATEGORY_OPTIONS.map((option) => [option.value, option.label])
);

export const SUPPORTED_SPECIES_OPTIONS = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'other', label: 'Other' },
];

export const SUPPORTED_SPECIES_LABELS = Object.fromEntries(
  SUPPORTED_SPECIES_OPTIONS.map((option) => [option.value, option.label])
);

export const PRICING_UNIT_OPTIONS = [
  { value: 'fixed', label: 'Fixed price' },
  { value: 'hourly', label: 'Per hour' },
  { value: 'daily', label: 'Per day' },
  { value: 'session', label: 'Per session' },
  { value: 'starting_from', label: 'Starting from' },
];

export const PRICING_UNIT_LABELS = Object.fromEntries(
  PRICING_UNIT_OPTIONS.map((option) => [option.value, option.label])
);

export const ADOPTION_SEX_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'unknown', label: 'Unknown' },
];

export const DAY_OF_WEEK_OPTIONS = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
];

export const ROLES = Object.freeze({
  OWNER: 'owner',
  VETERINARIAN: 'veterinarian',
  SERVICE_PROVIDER: 'service_provider',
  ADMIN: 'admin',
});

export const PUBLIC_REGISTERABLE_ROLES = [ROLES.OWNER, ROLES.VETERINARIAN, ROLES.SERVICE_PROVIDER];

export const ROLE_LABELS = {
  [ROLES.OWNER]: 'Pet Owner',
  [ROLES.VETERINARIAN]: 'Veterinarian',
  [ROLES.SERVICE_PROVIDER]: 'Service Provider',
  [ROLES.ADMIN]: 'Administrator',
};

export const ROLE_HOME_PATH = {
  [ROLES.OWNER]: '/owner',
  [ROLES.VETERINARIAN]: '/veterinarian',
  [ROLES.SERVICE_PROVIDER]: '/provider',
  [ROLES.ADMIN]: '/admin',
};

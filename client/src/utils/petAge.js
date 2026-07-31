export function calculatePetAge(dateOfBirth) {
  if (!dateOfBirth) {
    return 'Unknown age';
  }

  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) {
    return 'Unknown age';
  }

  const now = new Date();
  if (birthDate > now) {
    return 'Unknown age';
  }

  let years = now.getFullYear() - birthDate.getFullYear();
  let months = now.getMonth() - birthDate.getMonth();

  if (now.getDate() < birthDate.getDate()) {
    months -= 1;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years <= 0 && months <= 0) {
    return 'Less than a month';
  }

  if (years === 0) {
    return months === 1 ? '1 month' : `${months} months`;
  }

  if (months === 0) {
    return years === 1 ? '1 year' : `${years} years`;
  }

  const yearLabel = years === 1 ? '1 year' : `${years} years`;
  const monthLabel = months === 1 ? '1 month' : `${months} months`;
  return `${yearLabel}, ${monthLabel}`;
}

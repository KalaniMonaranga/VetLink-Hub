const COLOMBO_OFFSET_MINUTES = 5 * 60 + 30;

const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export const parseTimeToMinutes = (timeString) => {
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
};

export const formatColomboDisplay = (utcDate) => {
  const colomboMs = utcDate.getTime() + COLOMBO_OFFSET_MINUTES * 60 * 1000;
  const colombo = new Date(colomboMs);

  const year = colombo.getUTCFullYear();
  const month = String(colombo.getUTCMonth() + 1).padStart(2, '0');
  const day = String(colombo.getUTCDate()).padStart(2, '0');
  const hours = String(colombo.getUTCHours()).padStart(2, '0');
  const minutes = String(colombo.getUTCMinutes()).padStart(2, '0');

  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

const dayNameForDate = (date) => DAY_NAMES[date.getUTCDay()];

export const generateSlotsForDateRange = ({
  rules,
  startDate,
  endDate,
  now = new Date(),
}) => {
  const slots = [];

  const cursor = new Date(
    Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate())
  );
  const rangeEnd = new Date(
    Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate())
  );

  while (cursor <= rangeEnd) {
    const dayName = dayNameForDate(cursor);

    const rulesForDay = rules.filter((rule) => rule.dayOfWeek === dayName);

    rulesForDay.forEach((rule) => {
      const startMinutes = parseTimeToMinutes(rule.startTime);
      const endMinutes = parseTimeToMinutes(rule.endTime);
      const slotDuration = rule.slotDurationMinutes;
      const buffer = rule.bufferMinutes || 0;

      let slotStartMinutes = startMinutes;

      while (slotStartMinutes + slotDuration <= endMinutes) {
        const slotStart = new Date(cursor.getTime());
        slotStart.setUTCMinutes(slotStart.getUTCMinutes() + slotStartMinutes - COLOMBO_OFFSET_MINUTES);

        const slotEnd = new Date(slotStart.getTime() + slotDuration * 60 * 1000);

        if (slotStart > now) {
          slots.push({
            startAt: slotStart,
            endAt: slotEnd,
            displayStart: formatColomboDisplay(slotStart),
            displayEnd: formatColomboDisplay(slotEnd),
            veterinarianId: rule.veterinarianBusinessId || null,
            ruleId: rule.availabilityRuleId,
          });
        }

        slotStartMinutes += slotDuration + buffer;
      }
    });

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  slots.sort((a, b) => a.startAt - b.startAt);

  return slots;
};

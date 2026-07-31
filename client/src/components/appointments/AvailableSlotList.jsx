export function AvailableSlotList({ slots, selectedSlot, onSelect }) {
  if (slots.length === 0) {
    return <p>No appointment times are available for the selected date.</p>;
  }

  return (
    <div className="available-slot-list" role="group" aria-label="Available appointment times">
      {slots.map((slot) => {
        const isSelected = selectedSlot?.startAt === slot.startAt;
        return (
          <button
            key={slot.startAt}
            type="button"
            className={`available-slot${isSelected ? ' available-slot--selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(slot)}
          >
            <span>{slot.displayStart?.slice(11, 16) || slot.startAt}</span>
            {slot.veterinarianId && (
              <span className="available-slot__vet">Vet: {slot.veterinarianId}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

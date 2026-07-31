export function EmergencyPetSelector({ pets, selectedPetId, onSelect }) {
  return (
    <fieldset className="appointment-booking-step">
      <legend>Select Pet</legend>

      <div className="pet-select-list">
        {pets.map((pet) => (
          <label
            key={pet.petId}
            className={`pet-select-card${selectedPetId === pet.petId ? ' pet-select-card--selected' : ''}`}
          >
            <input
              type="radio"
              name="emergency-pet"
              value={pet.petId}
              checked={selectedPetId === pet.petId}
              onChange={() => onSelect(pet.petId)}
            />
            <span className="pet-select-card__name">{pet.name}</span>
            <span className="pet-select-card__meta">
              {pet.species} {pet.breed ? `• ${pet.breed}` : ''}
            </span>
            <span className="pet-select-card__id">{pet.petId}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

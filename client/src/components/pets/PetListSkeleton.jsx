export function PetListSkeleton({ count = 3 }) {
  return (
    <div className="pet-list-skeleton">
      <p role="status" className="sr-only">
        Loading your pets...
      </p>
      {Array.from({ length: count }).map((_, index) => (
        <div className="pet-list-skeleton__card" aria-hidden="true" key={index}>
          <div className="pet-list-skeleton__line pet-list-skeleton__line--title" />
          <div className="pet-list-skeleton__line" />
          <div className="pet-list-skeleton__line" />
          <div className="pet-list-skeleton__line pet-list-skeleton__line--short" />
        </div>
      ))}
    </div>
  );
}

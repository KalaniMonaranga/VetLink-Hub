import { Link } from 'react-router-dom';

const SPECIES_LABELS = {
  dog: 'Dog',
  cat: 'Cat',
  bird: 'Bird',
  rabbit: 'Rabbit',
  other: 'Other',
};

export function AdoptionListingCard({ listing, to }) {
  const imageUrl = listing.images?.[0]?.url;

  return (
    <article className="marketplace-card">
      <div className="marketplace-card__image-wrapper">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="marketplace-card__image"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="marketplace-card__image-placeholder" aria-hidden="true">
            No Image
          </div>
        )}
      </div>

      <div className="marketplace-card__body">
        <h3 className="marketplace-card__title">{listing.petName || 'Unnamed pet'}</h3>
        <p className="marketplace-card__category">
          {SPECIES_LABELS[listing.species] || listing.species}
          {listing.breed ? ` • ${listing.breed}` : ''}
        </p>
        {listing.location?.city && (
          <p className="marketplace-card__location">
            {listing.location.city}
            {listing.location.district ? `, ${listing.location.district}` : ''}
          </p>
        )}
      </div>

      <div className="marketplace-card__footer">
        <Link to={to} className="btn btn--secondary">
          View Details
        </Link>
      </div>
    </article>
  );
}

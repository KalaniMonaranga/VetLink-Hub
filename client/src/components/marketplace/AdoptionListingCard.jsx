import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SPECIES_FALLBACK_IMAGES } from '../../config/marketplaceImages';

const SPECIES_LABELS = {
  dog: 'Dog',
  cat: 'Cat',
  bird: 'Bird',
  rabbit: 'Rabbit',
  other: 'Other',
};

export function AdoptionListingCard({ listing, to }) {
  const [realPhotoFailed, setRealPhotoFailed] = useState(false);
  const hasRealPhotoUrl = Boolean(listing.images?.[0]?.url);
  const isShowingRealPhoto = hasRealPhotoUrl && !realPhotoFailed;
  const imageUrl = isShowingRealPhoto
    ? listing.images[0].url
    : SPECIES_FALLBACK_IMAGES[listing.species] || SPECIES_FALLBACK_IMAGES.other;

  return (
    <article className="marketplace-card">
      <div className="marketplace-card__image-wrapper">
        <img
          src={imageUrl}
          alt=""
          className="marketplace-card__image"
          loading="lazy"
          onError={() => setRealPhotoFailed(true)}
        />
        {!isShowingRealPhoto && (
          <span className="marketplace-card__image-tag">
            Photo not yet provided — illustrative only
          </span>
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

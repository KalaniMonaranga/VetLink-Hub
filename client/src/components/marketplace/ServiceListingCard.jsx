import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SERVICE_CATEGORY_FALLBACK_IMAGES } from '../../config/marketplaceImages';

const CATEGORY_LABELS = {
  grooming: 'Grooming',
  boarding: 'Boarding',
  daycare: 'Daycare',
  training: 'Training',
  pet_sitting: 'Pet Sitting',
  caretaker: 'Caretaker',
  pet_transport: 'Pet Transport',
  pet_store: 'Pet Store',
  adoption_support: 'Adoption Support',
  other: 'Other',
};

function formatPrice(price) {
  if (!price || typeof price.amount !== 'number') return 'Price not listed';
  const unitLabel = {
    fixed: '',
    hourly: '/hour',
    daily: '/day',
    session: '/session',
    starting_from: '+',
  }[price.pricingUnit] || '';
  return `${price.currency || ''} ${price.amount}${unitLabel}`.trim();
}

export function ServiceListingCard({ listing, to }) {
  const [realPhotoFailed, setRealPhotoFailed] = useState(false);
  const hasRealPhotoUrl = Boolean(listing.images?.[0]?.url);
  const isShowingRealPhoto = hasRealPhotoUrl && !realPhotoFailed;
  const imageUrl = isShowingRealPhoto
    ? listing.images[0].url
    : SERVICE_CATEGORY_FALLBACK_IMAGES[listing.category] || SERVICE_CATEGORY_FALLBACK_IMAGES.other;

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
        {!isShowingRealPhoto && <span className="marketplace-card__image-tag">Sample photo</span>}
      </div>

      <div className="marketplace-card__body">
        <h3 className="marketplace-card__title">{listing.title}</h3>
        <p className="marketplace-card__category">
          {CATEGORY_LABELS[listing.category] || listing.category}
        </p>
        <p className="marketplace-card__price">{formatPrice(listing.price)}</p>
        {listing.address?.city && (
          <p className="marketplace-card__location">
            {listing.address.city}
            {listing.address.district ? `, ${listing.address.district}` : ''}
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

import { Link } from 'react-router-dom';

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

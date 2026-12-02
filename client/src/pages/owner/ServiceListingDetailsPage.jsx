import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { serviceListingService } from '../../services/serviceListingService';
import { reviewService } from '../../services/reviewService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ReviewCard } from '../../components/marketplace/ReviewCard';
import {
  SERVICE_CATEGORY_LABELS,
  SUPPORTED_SPECIES_LABELS,
  PRICING_UNIT_LABELS,
} from '../../config/marketplaceConstants';
import { SERVICE_CATEGORY_FALLBACK_IMAGES } from '../../config/marketplaceImages';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    404: 'This service listing was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this listing right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatPrice(price) {
  if (!price || typeof price.amount !== 'number') return 'Not set';
  return `${price.currency || ''} ${price.amount} (${PRICING_UNIT_LABELS[price.pricingUnit] || price.pricingUnit})`;
}

export function ServiceListingDetailsPage() {
  const { serviceListingId } = useParams();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [realPhotoFailed, setRealPhotoFailed] = useState(false);

  const [reviewData, setReviewData] = useState(null);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = await serviceListingService.getPublicListing(serviceListingId);
        if (isMounted) setListing(result);
      } catch (error) {
        if (isMounted) setLoadError(friendlyErrorFor(error));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [serviceListingId]);

  useEffect(() => {
    let isMounted = true;
    const loadReviews = async () => {
      setIsLoadingReviews(true);
      try {
        const result = await reviewService.listPublicReviewsForServiceListing(serviceListingId);
        if (isMounted) setReviewData(result);
      } catch {
        if (isMounted) setReviewData(null);
      } finally {
        if (isMounted) setIsLoadingReviews(false);
      }
    };
    loadReviews();
    return () => {
      isMounted = false;
    };
  }, [serviceListingId]);

  if (isLoading) {
    return <AppLoader label="Loading service details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage message={loadError.message} details={loadError.details} requestId={loadError.requestId} />
    );
  }

  const hasRealPhotoUrl = Boolean(listing.images?.[0]?.url);
  const isShowingRealPhoto = hasRealPhotoUrl && !realPhotoFailed;
  const heroImageUrl = isShowingRealPhoto
    ? listing.images[0].url
    : SERVICE_CATEGORY_FALLBACK_IMAGES[listing.category] || SERVICE_CATEGORY_FALLBACK_IMAGES.other;

  return (
    <div className="service-details-page">
      <Link to="/owner/marketplace" className="pet-form__back-link">
        Back to Marketplace
      </Link>

      <div className="listing-details-hero">
        <img
          src={heroImageUrl}
          alt=""
          className="listing-details-hero__image"
          onError={() => setRealPhotoFailed(true)}
        />
        {!isShowingRealPhoto && <span className="listing-details-hero__tag">Sample photo</span>}
      </div>

      <header className="provider-listing-details-page__header">
        <div>
          <h2>{listing.title}</h2>
          <p>{listing.providerProfile?.businessName || 'Service Provider'}</p>
        </div>
      </header>

      <dl className="appointment-details-grid">
        <div>
          <dt>Category</dt>
          <dd>{SERVICE_CATEGORY_LABELS[listing.category] || listing.category}</dd>
        </div>
        <div>
          <dt>Price</dt>
          <dd>{formatPrice(listing.price)}</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{listing.durationMinutes} minutes</dd>
        </div>
        <div>
          <dt>Supported species</dt>
          <dd>
            {(listing.supportedSpecies || [])
              .map((species) => SUPPORTED_SPECIES_LABELS[species] || species)
              .join(', ') || 'Not specified'}
          </dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>
            {listing.address?.city}
            {listing.address?.district ? `, ${listing.address.district}` : ''}
          </dd>
        </div>
      </dl>

      <div className="provider-listing-details-page__description">
        <h3>Description</h3>
        <p>{listing.description}</p>
      </div>

      {listing.availabilityNotes && (
        <div className="provider-listing-details-page__description">
          <h3>Availability notes</h3>
          <p>{listing.availabilityNotes}</p>
        </div>
      )}

      <div className="pet-form__actions">
        <Link to={`/owner/marketplace/services/${listing.serviceListingId}/book`} className="btn btn--primary">
          Book This Service
        </Link>
      </div>

      <section className="service-details-page__reviews">
        <h3>Reviews</h3>
        {isLoadingReviews ? (
          <AppLoader label="Loading reviews..." />
        ) : reviewData?.reviews?.length > 0 ? (
          <>
            {typeof reviewData.averageRating === 'number' && (
              <p className="provider-reviews-page__average">
                Average rating: <strong>{reviewData.averageRating.toFixed(1)} / 5</strong> (
                {reviewData.totalReviews || reviewData.reviews.length} review
                {(reviewData.totalReviews || reviewData.reviews.length) === 1 ? '' : 's'})
              </p>
            )}
            <div className="review-list">
              {reviewData.reviews.map((review) => (
                <ReviewCard key={review.reviewId} review={review} />
              ))}
            </div>
          </>
        ) : (
          <p className="pet-form__notice">No reviews yet for this service.</p>
        )}
      </section>
    </div>
  );
}

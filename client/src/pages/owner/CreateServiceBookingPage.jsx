import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { serviceListingService } from '../../services/serviceListingService';
import { serviceBookingService } from '../../services/serviceBookingService';
import { petService } from '../../services/petService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { PRICING_UNIT_LABELS } from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to book this service.',
    404: 'Service listing or pet information was not found.',
    409: 'This time slot overlaps with an existing booking, or is outside the provider\'s available hours. Please choose another time.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to create the booking right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function addMinutes(dateTimeLocal, minutes) {
  if (!dateTimeLocal) return null;
  const parsed = new Date(dateTimeLocal);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getTime() + minutes * 60 * 1000);
}

export function CreateServiceBookingPage() {
  const { serviceListingId } = useParams();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [isLoadingListing, setIsLoadingListing] = useState(true);
  const [listingError, setListingError] = useState(null);

  const [pets, setPets] = useState([]);
  const [isLoadingPets, setIsLoadingPets] = useState(true);
  const [petsError, setPetsError] = useState(null);

  const [selectedPetId, setSelectedPetId] = useState('');
  const [requestedStart, setRequestedStart] = useState('');
  const [ownerNotes, setOwnerNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submissionInFlight = useRef(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIsLoadingListing(true);
      setListingError(null);
      try {
        const result = await serviceListingService.getPublicListing(serviceListingId);
        if (isMounted) setListing(result);
      } catch (error) {
        if (isMounted) setListingError(friendlyErrorFor(error));
      } finally {
        if (isMounted) setIsLoadingListing(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [serviceListingId]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIsLoadingPets(true);
      setPetsError(null);
      try {
        const result = await petService.getPets();
        if (isMounted) setPets(Array.isArray(result) ? result : []);
      } catch (error) {
        if (isMounted) setPetsError(friendlyErrorFor(error));
      } finally {
        if (isMounted) setIsLoadingPets(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current) return;

    const errors = {};
    if (!selectedPetId) errors.petId = 'Select a pet';
    if (!requestedStart) errors.requestedStart = 'Select a date and time';
    else if (new Date(requestedStart) <= new Date()) errors.requestedStart = 'Select a future date and time';

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        serviceListingId,
        requestedStart: new Date(requestedStart).toISOString(),
      };
      if (ownerNotes.trim()) payload.ownerNotes = ownerNotes.trim();

      const created = await serviceBookingService.createBooking(selectedPetId, payload);
      navigate(`/owner/service-bookings/${created.serviceBookingId}`, {
        state: { bookingCreated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoadingListing || isLoadingPets) {
    return <AppLoader label="Loading booking information..." />;
  }

  if (listingError) {
    return (
      <ErrorMessage message={listingError.message} details={listingError.details} requestId={listingError.requestId} />
    );
  }

  if (petsError) {
    return <ErrorMessage message={petsError.message} details={petsError.details} requestId={petsError.requestId} />;
  }

  const estimatedEnd = addMinutes(requestedStart, listing?.durationMinutes || 0);

  return (
    <div className="book-appointment-page">
      <Link to={`/owner/marketplace/services/${serviceListingId}`} className="pet-form__back-link">
        Back to Service Details
      </Link>

      <div className="book-appointment-page__header">
        <h2>Book {listing.title}</h2>
        <p>Request this service for one of your pets.</p>
      </div>

      {pets.length === 0 ? (
        <EmptyState
          title="No pets added yet"
          message="Add a pet before booking a service."
          actionLabel="Add Pet"
          actionTo="/owner/pets/new"
        />
      ) : (
        <form className="pet-form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <ErrorMessage message={submitError.message} details={submitError.details} requestId={submitError.requestId} />
          )}

          <div className="form-field">
            <label htmlFor="booking-pet">Pet</label>
            <select
              id="booking-pet"
              value={selectedPetId}
              onChange={(e) => setSelectedPetId(e.target.value)}
              aria-invalid={Boolean(fieldErrors.petId)}
              required
            >
              <option value="" disabled>
                Select a pet
              </option>
              {pets.map((pet) => (
                <option key={pet.petId} value={pet.petId}>
                  {pet.name}
                </option>
              ))}
            </select>
            {fieldErrors.petId && <span className="form-field__error">{fieldErrors.petId}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="booking-datetime">Requested date and time</label>
            <input
              id="booking-datetime"
              type="datetime-local"
              value={requestedStart}
              onChange={(e) => setRequestedStart(e.target.value)}
              aria-invalid={Boolean(fieldErrors.requestedStart)}
              required
            />
            {fieldErrors.requestedStart && (
              <span className="form-field__error">{fieldErrors.requestedStart}</span>
            )}
          </div>

          <dl className="appointment-details-grid">
            <div>
              <dt>Duration</dt>
              <dd>{listing.durationMinutes} minutes</dd>
            </div>
            <div>
              <dt>Estimated end time</dt>
              <dd>{estimatedEnd ? estimatedEnd.toLocaleString() : 'Select a start time'}</dd>
            </div>
            <div>
              <dt>Price</dt>
              <dd>
                {listing.price?.currency} {listing.price?.amount} (
                {PRICING_UNIT_LABELS[listing.price?.pricingUnit] || listing.price?.pricingUnit})
              </dd>
            </div>
          </dl>

          <div className="form-field">
            <label htmlFor="booking-notes">Notes (optional)</label>
            <textarea
              id="booking-notes"
              rows={3}
              value={ownerNotes}
              onChange={(e) => setOwnerNotes(e.target.value)}
              maxLength={500}
            />
          </div>

          <div className="pet-form__actions">
            <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

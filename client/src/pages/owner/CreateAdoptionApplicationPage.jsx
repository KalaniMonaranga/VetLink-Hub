import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adoptionListingService } from '../../services/adoptionListingService';
import { adoptionApplicationService } from '../../services/adoptionApplicationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to apply for this listing.',
    404: 'This adoption listing was not found.',
    409: 'You already have an active application for this pet.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to submit your application right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

const MAX_TEXT_LENGTH = 1000;

export function CreateAdoptionApplicationPage() {
  const { adoptionListingId } = useParams();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [isLoadingListing, setIsLoadingListing] = useState(true);
  const [listingError, setListingError] = useState(null);

  const [livingSituation, setLivingSituation] = useState('');
  const [hasOtherPets, setHasOtherPets] = useState(false);
  const [otherPetsDetails, setOtherPetsDetails] = useState('');
  const [experienceWithPets, setExperienceWithPets] = useState('');
  const [reasonForAdoption, setReasonForAdoption] = useState('');
  const [carePlan, setCarePlan] = useState('');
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
        const result = await adoptionListingService.getPublicListing(adoptionListingId);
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
  }, [adoptionListingId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current) return;

    const errors = {};
    if (!livingSituation.trim()) errors.livingSituation = 'This field is required';
    if (!reasonForAdoption.trim()) errors.reasonForAdoption = 'This field is required';
    if (!carePlan.trim()) errors.carePlan = 'This field is required';

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        answers: {
          livingSituation: livingSituation.trim(),
          hasOtherPets,
          otherPetsDetails: otherPetsDetails.trim(),
          experienceWithPets: experienceWithPets.trim(),
          reasonForAdoption: reasonForAdoption.trim(),
          carePlan: carePlan.trim(),
        },
      };
      const created = await adoptionApplicationService.createApplication(adoptionListingId, payload);
      navigate(`/owner/adoption-applications/${created.adoptionApplicationId}`, {
        state: { applicationCreated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoadingListing) {
    return <AppLoader label="Loading adoption listing..." />;
  }

  if (listingError) {
    return (
      <ErrorMessage message={listingError.message} details={listingError.details} requestId={listingError.requestId} />
    );
  }

  return (
    <div className="add-pet-page">
      <div className="add-pet-page__header">
        <Link to={`/owner/adoptions/${adoptionListingId}`} className="pet-form__back-link">
          Back to Listing
        </Link>
        <h2>Apply to Adopt {listing.petName}</h2>
        <p>Tell the provider a little about yourself and your home.</p>
      </div>

      <form className="pet-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <ErrorMessage message={submitError.message} details={submitError.details} requestId={submitError.requestId} />
        )}

        <div className="form-field">
          <label htmlFor="living-situation">Living situation</label>
          <textarea
            id="living-situation"
            rows={2}
            value={livingSituation}
            onChange={(e) => setLivingSituation(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            aria-invalid={Boolean(fieldErrors.livingSituation)}
            required
          />
          {fieldErrors.livingSituation && (
            <span className="form-field__error">{fieldErrors.livingSituation}</span>
          )}
        </div>

        <div className="form-field">
          <label className="checkbox-group__item">
            <input type="checkbox" checked={hasOtherPets} onChange={(e) => setHasOtherPets(e.target.checked)} />
            I have other pets
          </label>
        </div>

        {hasOtherPets && (
          <div className="form-field">
            <label htmlFor="other-pets-details">Other pets details</label>
            <textarea
              id="other-pets-details"
              rows={2}
              value={otherPetsDetails}
              onChange={(e) => setOtherPetsDetails(e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
            />
          </div>
        )}

        <div className="form-field">
          <label htmlFor="experience">Experience with pets (optional)</label>
          <textarea
            id="experience"
            rows={2}
            value={experienceWithPets}
            onChange={(e) => setExperienceWithPets(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
          />
        </div>

        <div className="form-field">
          <label htmlFor="reason">Reason for adoption</label>
          <textarea
            id="reason"
            rows={2}
            value={reasonForAdoption}
            onChange={(e) => setReasonForAdoption(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            aria-invalid={Boolean(fieldErrors.reasonForAdoption)}
            required
          />
          {fieldErrors.reasonForAdoption && (
            <span className="form-field__error">{fieldErrors.reasonForAdoption}</span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="care-plan">Care plan</label>
          <textarea
            id="care-plan"
            rows={2}
            value={carePlan}
            onChange={(e) => setCarePlan(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            aria-invalid={Boolean(fieldErrors.carePlan)}
            required
          />
          {fieldErrors.carePlan && <span className="form-field__error">{fieldErrors.carePlan}</span>}
        </div>

        <div className="pet-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </div>
  );
}

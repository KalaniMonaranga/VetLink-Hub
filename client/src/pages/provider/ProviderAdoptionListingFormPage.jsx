import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adoptionListingService } from '../../services/adoptionListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { AdoptionListingForm } from '../../components/marketplace/AdoptionListingForm';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this listing.',
    404: 'This adoption listing was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Something went wrong on our end. Please try again.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function ProviderAdoptionListingFormPage() {
  const { adoptionListingId } = useParams();
  const isEditMode = Boolean(adoptionListingId);
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (!isEditMode) return;
    let isMounted = true;
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = await adoptionListingService.getMyListing(adoptionListingId);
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
  }, [isEditMode, adoptionListingId]);

  const handleSubmit = async (payload) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      if (isEditMode) {
        const updated = await adoptionListingService.updateListing(adoptionListingId, payload);
        navigate(`/provider/adoptions/${updated.adoptionListingId}`, { state: { listingUpdated: true } });
      } else {
        const created = await adoptionListingService.createListing(payload);
        navigate(`/provider/adoptions/${created.adoptionListingId}`, { state: { listingCreated: true } });
      }
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/provider/adoptions');
  };

  if (isLoading) {
    return <AppLoader label="Loading adoption listing..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage message={loadError.message} details={loadError.details} requestId={loadError.requestId} />
    );
  }

  return (
    <div className="add-pet-page">
      <div className="add-pet-page__header">
        <Link to="/provider/adoptions" className="pet-form__back-link">
          Back to Adoption Listings
        </Link>
        <h2>{isEditMode ? 'Edit Adoption Listing' : 'Add Adoption Listing'}</h2>
        <p>
          {isEditMode
            ? 'Update the details of this adoption listing.'
            : 'List a pet that is available for adoption.'}
        </p>
      </div>

      <AdoptionListingForm
        initialValues={listing}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitLabel={isEditMode ? 'Save Changes' : 'Create Listing'}
        error={submitError}
        onCancel={handleCancel}
      />
    </div>
  );
}

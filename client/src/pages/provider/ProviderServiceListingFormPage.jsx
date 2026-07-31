import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { serviceListingService } from '../../services/serviceListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ServiceListingForm } from '../../components/marketplace/ServiceListingForm';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this listing.',
    404: 'This service listing was not found.',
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

export function ProviderServiceListingFormPage() {
  const { serviceListingId } = useParams();
  const isEditMode = Boolean(serviceListingId);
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
        const result = await serviceListingService.getMyListing(serviceListingId);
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
  }, [isEditMode, serviceListingId]);

  const handleSubmit = async (payload) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      if (isEditMode) {
        const updated = await serviceListingService.updateListing(serviceListingId, payload);
        navigate(`/provider/services/${updated.serviceListingId}`, {
          state: { listingUpdated: true },
        });
      } else {
        const created = await serviceListingService.createListing(payload);
        navigate(`/provider/services/${created.serviceListingId}`, {
          state: { listingCreated: true },
        });
      }
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/provider/services');
  };

  if (isLoading) {
    return <AppLoader label="Loading service listing..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
      />
    );
  }

  return (
    <div className="add-pet-page">
      <div className="add-pet-page__header">
        <Link to="/provider/services" className="pet-form__back-link">
          Back to My Services
        </Link>
        <h2>{isEditMode ? 'Edit Service Listing' : 'Add Service Listing'}</h2>
        <p>
          {isEditMode
            ? 'Update the details of this service listing.'
            : 'Create a new service listing for pet owners to discover.'}
        </p>
      </div>

      <ServiceListingForm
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

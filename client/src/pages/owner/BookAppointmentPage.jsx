import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { appointmentService } from '../../services/appointmentService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { AppointmentBookingForm } from '../../components/appointments/AppointmentBookingForm';
import { APPOINTMENT_SERVICE_LABELS } from '../../utils/appointmentLabels';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the appointment information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this appointment.',
    404: 'Appointment, clinic or availability information was not found.',
    409: 'The selected appointment time is no longer available. Please choose another time.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process the appointment right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function BookAppointmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedClinicId = searchParams.get('clinicId');

  const [pets, setPets] = useState([]);
  const [isLoadingPets, setIsLoadingPets] = useState(true);
  const [petsError, setPetsError] = useState(null);

  const [selectedPetId, setSelectedPetId] = useState('');

  const [clinic, setClinic] = useState(null);
  const [isClinicLoading, setIsClinicLoading] = useState(false);
  const [clinicError, setClinicError] = useState(null);

  const [selectedService, setSelectedService] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  const [slots, setSlots] = useState([]);
  const [isSlotsLoading, setIsSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submissionInFlight = useRef(false);

  const loadPets = async () => {
    setIsLoadingPets(true);
    setPetsError(null);
    try {
      const result = await petService.getPets();
      setPets(Array.isArray(result) ? result : []);
    } catch (error) {
      setPetsError(friendlyErrorFor(error));
    } finally {
      setIsLoadingPets(false);
    }
  };

  useEffect(() => {
    loadPets();
  }, []);

  useEffect(() => {
    if (!selectedPetId && pets.length === 1) {
      setSelectedPetId(pets[0].petId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pets]);

  useEffect(() => {
    if (preselectedClinicId) {
      handleLookupClinic(preselectedClinicId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedClinicId]);

  const handleLookupClinic = async (clinicId) => {
    setIsClinicLoading(true);
    setClinicError(null);
    setClinic(null);
    setSelectedService('');
    setSelectedDate('');
    setSlots([]);
    setSelectedSlot(null);
    try {
      const result = await appointmentService.getClinic(clinicId);
      setClinic(result);
    } catch (error) {
      setClinicError(friendlyErrorFor(error));
    } finally {
      setIsClinicLoading(false);
    }
  };

  const handleSelectService = (service) => {
    setSelectedService(service);
    setSelectedDate('');
    setSlots([]);
    setSelectedSlot(null);
  };

  const handleSelectDate = async (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setSlots([]);
    setSlotsError(null);

    if (!date || !clinic || !selectedService) return;

    setIsSlotsLoading(true);
    try {
      const result = await appointmentService.getClinicAvailability(clinic.clinicId, {
        startDate: date,
        endDate: date,
        service: selectedService,
      });
      setSlots(Array.isArray(result?.slots) ? result.slots : []);
    } catch (error) {
      setSlotsError(friendlyErrorFor(error));
    } finally {
      setIsSlotsLoading(false);
    }
  };

  const refreshAvailability = async () => {
    if (!selectedDate || !clinic || !selectedService) return;
    await handleSelectDate(selectedDate);
  };

  const handleSubmit = async ({ reason }) => {
    if (submissionInFlight.current || !selectedPetId || !clinic || !selectedService || !selectedSlot) {
      return;
    }

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        clinicId: clinic.clinicId,
        service: selectedService,
        scheduledStart: selectedSlot.startAt,
      };

      if (selectedSlot.veterinarianId) {
        payload.veterinarianId = selectedSlot.veterinarianId;
      }

      if (reason) {
        payload.ownerMessage = reason;
      }

      const created = await appointmentService.createAppointment(selectedPetId, payload);
      navigate(`/owner/appointments/${created.appointmentId}`, {
        state: { appointmentCreated: true },
      });
    } catch (error) {
      const normalized = friendlyErrorFor(error);
      setSubmitError(normalized);

      if (error.status === 409) {
        setSelectedSlot(null);
        await refreshAvailability();
      }
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoadingPets) {
    return <AppLoader label="Loading your pets..." />;
  }

  if (petsError) {
    return (
      <ErrorMessage
        message={petsError.message}
        details={petsError.details}
        requestId={petsError.requestId}
        onRetry={loadPets}
      />
    );
  }

  const availableServices = clinic
    ? clinic.services.filter((service) => APPOINTMENT_SERVICE_LABELS[service])
    : [];

  return (
    <div className="book-appointment-page">
      <Link to="/owner/appointments" className="pet-form__back-link">
        Back to Appointments
      </Link>

      <div className="book-appointment-page__header">
        <h2>Book Appointment</h2>
        <p>Request an appointment for one of your pets at a veterinary clinic.</p>
      </div>

      {pets.length === 0 ? (
        <EmptyState
          title="No pets added yet"
          message="Add a pet before booking an appointment."
          actionLabel="Add Pet"
          actionTo="/owner/pets/new"
        />
      ) : (
        <AppointmentBookingForm
          pets={pets}
          selectedPetId={selectedPetId}
          onSelectPet={setSelectedPetId}
          clinic={clinic}
          isClinicLoading={isClinicLoading}
          clinicError={clinicError}
          onLookupClinic={handleLookupClinic}
          availableServices={availableServices}
          selectedService={selectedService}
          onSelectService={handleSelectService}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          slots={slots}
          isSlotsLoading={isSlotsLoading}
          slotsError={slotsError}
          selectedSlot={selectedSlot}
          onSelectSlot={setSelectedSlot}
          isSubmitting={isSubmitting}
          submitError={submitError}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

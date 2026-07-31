import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { prescriptionService } from '../../services/prescriptionService';
import { medicalConflictService } from '../../services/medicalConflictService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PrescriptionStatusBadge } from '../../components/prescriptions/PrescriptionStatusBadge';
import { ConflictAlertPanel } from '../../components/prescriptions/ConflictAlertPanel';
import { CONFLICT_DISCLAIMER } from '../../config/prescriptionConstants';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the prescription information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this prescription or patient.',
    404: 'Prescription, patient or medical-record information was not found.',
    409: 'The prescription conflicts with an existing medication or prescription state.',
    422: 'The prescription information could not be processed.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process the prescription right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

function formatDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

export function PrescriptionDetailsPage() {
  const { prescriptionId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [prescription, setPrescription] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [signError, setSignError] = useState(null);
  const [isSigning, setIsSigning] = useState(false);
  const [acknowledgementNote, setAcknowledgementNote] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [requiresOverride, setRequiresOverride] = useState(false);

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [cancelError, setCancelError] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadPrescription = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await prescriptionService.getPrescription(prescriptionId);
      setPrescription(result);

      if (result?.petSnapshot?.petId) {
        const petAlerts = await medicalConflictService
          .getPetConflictAlerts(result.petSnapshot.petId)
          .catch(() => []);
        setAlerts(
          (Array.isArray(petAlerts) ? petAlerts : []).filter(
            (alert) => String(alert.prescription) === String(result._id)
          )
        );
      }
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrescription();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prescriptionId]);

  const handleSign = async () => {
    setIsSigning(true);
    setSignError(null);
    try {
      const payload =
        requiresOverride && (acknowledgementNote.trim() || overrideReason.trim())
          ? { acknowledgementNote: acknowledgementNote.trim(), overrideReason: overrideReason.trim() }
          : undefined;
      const signed = await prescriptionService.signPrescription(prescriptionId, payload);
      setPrescription(signed);
      setRequiresOverride(false);
    } catch (error) {
      const normalized = friendlyErrorFor(error);
      setSignError(normalized);
      if (Array.isArray(error.details) && error.details.length > 0) {
        setRequiresOverride(true);
      }
    } finally {
      setIsSigning(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancellationReason.trim()) {
      setCancelError({ message: 'A cancellation reason is required.' });
      return;
    }
    setIsCancelling(true);
    setCancelError(null);
    try {
      const cancelled = await prescriptionService.cancelPrescription(prescriptionId, cancellationReason.trim());
      setPrescription(cancelled);
      setIsCancelDialogOpen(false);
      setCancellationReason('');
    } catch (error) {
      setCancelError(friendlyErrorFor(error));
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading prescription..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadPrescription}
      />
    );
  }

  if (!prescription) {
    return null;
  }

  const isAuthor = user?.id && prescription.veterinarian && String(prescription.veterinarian) === String(user.id);
  const isDraft = prescription.status === 'draft';
  const isSigned = prescription.status === 'signed';
  const vetName = [prescription.veterinarianSnapshot?.firstName, prescription.veterinarianSnapshot?.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="prescription-details-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Prescription</h2>
          <p>Prescription ID: {prescription.prescriptionId}</p>
        </div>
        <PrescriptionStatusBadge status={prescription.status} />
      </div>

      {location.state?.prescriptionCreated && (
        <p className="form-success" role="status">
          Prescription created successfully.
        </p>
      )}

      <section aria-labelledby="prescription-patient-heading">
        <h3 id="prescription-patient-heading">Patient</h3>
        <dl className="prescription-details-grid">
          <div>
            <dt>Name</dt>
            <dd>{prescription.petSnapshot?.name || 'Unknown'}</dd>
          </div>
          <div>
            <dt>Pet ID</dt>
            <dd>{prescription.petSnapshot?.petId}</dd>
          </div>
          {prescription.petSnapshot?.species && (
            <div>
              <dt>Species</dt>
              <dd>{prescription.petSnapshot.species}</dd>
            </div>
          )}
        </dl>
      </section>

      <section aria-labelledby="prescription-dates-heading">
        <h3 id="prescription-dates-heading">Dates</h3>
        <dl className="prescription-details-grid">
          <div>
            <dt>Prescribed date</dt>
            <dd>{formatDate(prescription.prescribedDate) || 'Unknown'}</dd>
          </div>
          {prescription.startDate && (
            <div>
              <dt>Start date</dt>
              <dd>{formatDate(prescription.startDate)}</dd>
            </div>
          )}
          {prescription.endDate && (
            <div>
              <dt>End date</dt>
              <dd>{formatDate(prescription.endDate)}</dd>
            </div>
          )}
        </dl>
        {prescription.clinicalReason && (
          <p>
            <strong>Clinical reason:</strong> {prescription.clinicalReason}
          </p>
        )}
      </section>

      {Array.isArray(prescription.items) && prescription.items.length > 0 && (
        <section aria-labelledby="prescription-medications-heading">
          <h3 id="prescription-medications-heading">Medication Items</h3>
          <ul className="medication-list">
            {prescription.items.map((item, index) => (
              <li key={`${item.medicationName}-${index}`} className="medication-item">
                <h4>{item.medicationName}</h4>
                <dl className="prescription-details-grid">
                  {item.genericName && (
                    <div>
                      <dt>Generic name</dt>
                      <dd>{item.genericName}</dd>
                    </div>
                  )}
                  {item.doseText && (
                    <div>
                      <dt>Dose</dt>
                      <dd>{item.doseText}</dd>
                    </div>
                  )}
                  {item.unit && (
                    <div>
                      <dt>Unit</dt>
                      <dd>{item.unit}</dd>
                    </div>
                  )}
                  {item.route && (
                    <div>
                      <dt>Route</dt>
                      <dd>{item.route}</dd>
                    </div>
                  )}
                  {item.frequency && (
                    <div>
                      <dt>Frequency</dt>
                      <dd>{item.frequency}</dd>
                    </div>
                  )}
                  {item.duration && (
                    <div>
                      <dt>Duration</dt>
                      <dd>{item.duration}</dd>
                    </div>
                  )}
                  {item.quantity && (
                    <div>
                      <dt>Quantity</dt>
                      <dd>{item.quantity}</dd>
                    </div>
                  )}
                </dl>
                {item.instructions && <p>{item.instructions}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {prescription.veterinarianNotes && (
        <section aria-labelledby="prescription-notes-heading">
          <h3 id="prescription-notes-heading">Veterinarian Notes</h3>
          <p>{prescription.veterinarianNotes}</p>
        </section>
      )}

      <ConflictAlertPanel
        summary={prescription.conflictCheck}
        alerts={alerts}
        disclaimer={CONFLICT_DISCLAIMER}
      />
      {prescription.conflictCheck?.totalAlerts > 0 && alerts.length === 0 && (
        <p className="conflict-alert-list__empty">
          {prescription.conflictCheck.totalAlerts} conflict(s) were recorded at last check (highest severity:{' '}
          {prescription.conflictCheck.highestSeverity}). Alert details could not be loaded.
        </p>
      )}

      {prescription.overrideReason && (
        <section aria-labelledby="prescription-override-heading">
          <h3 id="prescription-override-heading">Override Reason</h3>
          <p>{prescription.overrideReason}</p>
        </section>
      )}

      <section aria-labelledby="prescription-authorship-heading">
        <h3 id="prescription-authorship-heading">Veterinarian</h3>
        <dl className="prescription-details-grid">
          {vetName && (
            <div>
              <dt>Veterinarian</dt>
              <dd>{vetName}</dd>
            </div>
          )}
          {prescription.veterinarianSnapshot?.clinicName && (
            <div>
              <dt>Clinic</dt>
              <dd>{prescription.veterinarianSnapshot.clinicName}</dd>
            </div>
          )}
          {prescription.signedAt && (
            <div>
              <dt>Signed at</dt>
              <dd>{formatDateTime(prescription.signedAt)}</dd>
            </div>
          )}
          {prescription.cancelledAt && (
            <div>
              <dt>Cancelled at</dt>
              <dd>{formatDateTime(prescription.cancelledAt)}</dd>
            </div>
          )}
          {prescription.cancellationReason && (
            <div>
              <dt>Cancellation reason</dt>
              <dd>{prescription.cancellationReason}</dd>
            </div>
          )}
          {prescription.createdAt && (
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(prescription.createdAt)}</dd>
            </div>
          )}
          {prescription.updatedAt && (
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(prescription.updatedAt)}</dd>
            </div>
          )}
        </dl>
      </section>

      {isAuthor && isDraft && (
        <div className="prescription-form__section">
          {signError && (
            <ErrorMessage message={signError.message} details={signError.details} requestId={signError.requestId} />
          )}

          {requiresOverride && (
            <fieldset>
              <legend>Critical conflict acknowledgement required</legend>
              <p>
                This prescription has critical-severity conflict alerts. Signing requires an acknowledgement note
                and an override reason.
              </p>
              <div className="form-field">
                <label htmlFor="acknowledgementNote">Acknowledgement note</label>
                <textarea
                  id="acknowledgementNote"
                  value={acknowledgementNote}
                  onChange={(event) => setAcknowledgementNote(event.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="overrideReason">Override reason</label>
                <textarea
                  id="overrideReason"
                  value={overrideReason}
                  onChange={(event) => setOverrideReason(event.target.value)}
                />
              </div>
            </fieldset>
          )}

          <div className="prescription-form__actions">
            <Link
              to={`/veterinarian/prescriptions/${prescription.prescriptionId}/edit`}
              className="btn btn--secondary"
            >
              Edit Prescription
            </Link>
            <button type="button" className="btn btn--primary" onClick={handleSign} disabled={isSigning}>
              {isSigning ? 'Signing...' : 'Sign Prescription'}
            </button>
          </div>
        </div>
      )}

      {isAuthor && isSigned && (
        <div className="prescription-form__actions">
          <button type="button" className="btn btn--danger" onClick={() => setIsCancelDialogOpen(true)}>
            Cancel Prescription
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        title="Cancel prescription"
        message="This will mark the prescription as cancelled. This action cannot be undone. A cancellation reason is required."
        confirmLabel="Cancel Prescription"
        processingLabel="Cancelling..."
        isProcessing={isCancelling}
        error={cancelError}
        onConfirm={handleCancelConfirm}
        onCancel={() => {
          if (!isCancelling) {
            setIsCancelDialogOpen(false);
            setCancelError(null);
          }
        }}
      >
        <div className="form-field">
          <label htmlFor="cancellationReason">Cancellation reason</label>
          <textarea
            id="cancellationReason"
            value={cancellationReason}
            onChange={(event) => setCancellationReason(event.target.value)}
          />
        </div>
      </ConfirmDialog>

      {prescription.petSnapshot?.petId && (
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => navigate(`/veterinarian/patients/${prescription.petSnapshot.petId}/prescriptions`)}
        >
          Back to prescriptions
        </button>
      )}
    </div>
  );
}

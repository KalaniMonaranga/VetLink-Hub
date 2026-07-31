export function TriageProgress({ currentStep, totalSteps, stepLabel }) {
  const percent = Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="triage-progress" role="group" aria-label="Triage questionnaire progress">
      <div className="triage-progress__bar-track">
        <div className="triage-progress__bar-fill" style={{ width: `${percent}%` }} />
      </div>
      <p className="triage-progress__label">
        Step {currentStep} of {totalSteps}
        {stepLabel ? `: ${stepLabel}` : ''}
      </p>
    </div>
  );
}

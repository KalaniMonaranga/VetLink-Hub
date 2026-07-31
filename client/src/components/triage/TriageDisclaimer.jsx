export function TriageDisclaimer({ text }) {
  return (
    <p className="triage-disclaimer" role="note">
      {text || 'This is a rule-based urgency assessment and not a veterinary diagnosis. Contact a qualified veterinarian when you are concerned about your pet.'}
    </p>
  );
}

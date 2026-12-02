type StepperProps = {
  steps: readonly string[];
  current: number;
};

export function Stepper({ steps, current }: StepperProps) {
  return (
    <nav className="stepper" aria-label="Tahapan pendaftaran">
      {steps.map((label, index) => {
        const state = index === current ? 'active' : index < current ? 'complete' : '';
        return (
          <div className={`step ${state}`.trim()} key={label} aria-current={index === current ? 'step' : undefined}>
            <span className="step-number">{index < current ? '✓' : `0${index + 1}`}</span>
            <span>{label}</span>
          </div>
        );
      })}
    </nav>
  );
}

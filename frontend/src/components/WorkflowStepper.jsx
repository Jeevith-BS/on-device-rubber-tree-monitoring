import { Check } from 'lucide-react';

const STEPS = [
  { code: 'SCAN_TREE', num: 1, title: 'RFID Tree Scan', sub: 'Scan registered RC522 tag' },
  { code: 'WAIT_LATEX', num: 2, title: 'Latex Weight (HX711)', sub: 'Place cup & press Confirm' },
  { code: 'WAIT_SOIL', num: 3, title: 'Soil Moisture (GPIO 34)', sub: 'Insert probe & press Confirm' },
  { code: 'SHOW_RESULT', num: 4, title: 'Result & Log', sub: 'OLED updated & ESP32 saved' }
];

const ORDER = {
  SCAN_TREE: 1,
  WAIT_LATEX: 2,
  WAIT_SOIL: 3,
  SHOW_RESULT: 4
};

export default function WorkflowStepper({ stageCode }) {
  const activeStep = ORDER[stageCode] || 0;

  return (
    <div className="workflow-grid">
      {STEPS.map((step) => {
        const isCurrent = stageCode === step.code;
        const isDone = activeStep > step.num;
        return (
          <div
            key={step.code}
            className={`workflow-step ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''}`}
          >
            <div className="step-badge">
              {isDone ? <Check size={16} /> : step.num}
            </div>
            <div>
              <strong>{step.title}</strong>
              <small>{step.sub}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

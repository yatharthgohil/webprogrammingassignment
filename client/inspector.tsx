import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import {
  bezels,
  calendars,
  cases,
  crowns,
  finishes,
  hands,
  limits,
  markers,
  movements,
  straps,
  type CatalogOption,
  type WatchConfig,
} from "../shared/watch";
import { ChoiceGroup, ColorControl, DetailLine, DimensionSlider } from "./controls";
import {
  BezelSilhouette,
  CaseSilhouette,
  CrownSilhouette,
  HandSilhouette,
  StrapSilhouette,
} from "./silhouettes";

export type StudioStep =
  | "movement"
  | "case"
  | "dial"
  | "crown"
  | "strap"
  | "review";

export const steps: { id: StudioStep; label: string; shortLabel: string; index: string }[] = [
  { id: "movement", label: "Movement", shortLabel: "Movement", index: "01" },
  { id: "case", label: "Case & bezel", shortLabel: "Case", index: "02" },
  { id: "dial", label: "Dial & hands", shortLabel: "Dial", index: "03" },
  { id: "crown", label: "Crown & lugs", shortLabel: "Details", index: "04" },
  { id: "strap", label: "Strap", shortLabel: "Strap", index: "05" },
  { id: "review", label: "Review", shortLabel: "Review", index: "06" },
];

const secondsOptions = [
  { value: "tick", label: "Tick" },
  { value: "sweep", label: "Sweep" },
] as const satisfies readonly CatalogOption[];

function labelOf(options: readonly CatalogOption[], value: string): string {
  const found = options.find((option) => option.value === value);
  return found === undefined ? value : found.label;
}

function optionCards<T extends string>({
  options,
  value,
  onChange,
  render,
  className = "silhouettes",
}: {
  options: readonly { value: T; label: string; description?: string }[];
  value: T;
  onChange: (value: T) => void;
  render: (value: T) => ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="silhouette"
          aria-pressed={option.value === value}
          onClick={() => {
            onChange(option.value);
          }}
        >
          {render(option.value)}
          <span>{option.label}</span>
          {option.description !== undefined ? <small>{option.description}</small> : null}
        </button>
      ))}
    </div>
  );
}

export function Inspector({
  step,
  onStepChange,
  config,
  onChange,
  onNext,
  onOpenFullscreen,
  onSave,
  saveEnabled,
  saveLabel,
  onBackToGallery,
}: {
  step: StudioStep;
  onStepChange: (step: StudioStep) => void;
  config: WatchConfig;
  onChange: (config: WatchConfig) => void;
  onNext: () => void;
  onOpenFullscreen: () => void;
  onSave: () => void;
  saveEnabled: boolean;
  saveLabel: string;
  onBackToGallery: () => void;
}) {
  const stepIndex = steps.findIndex((entry) => entry.id === step);
  const stepMeta = steps[stepIndex === -1 ? 0 : stepIndex];
  const next = steps[Math.min(stepIndex + 1, steps.length - 1)];

  return (
    <aside className="inspector" aria-label="Design controls">
      <nav className="steps" aria-label="Assembly steps">
        {steps.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={entry.id === step ? "step active" : "step"}
            aria-label={`${entry.index} ${entry.label}`}
            aria-current={entry.id === step ? "step" : undefined}
            onClick={() => onStepChange(entry.id)}
          >
            {entry.shortLabel}
          </button>
        ))}
      </nav>
      <div className="inspector-body" key={step}>
        <div className="section-title">
          <h2>{stepMeta.label}</h2>
          <small>{stepMeta.index} / 0{steps.length}</small>
        </div>
        <p className="inspector-intro">{stepIntroductions[step]}</p>
        <StepControls step={step} config={config} onChange={onChange} />
      </div>
      <div className="inspector-actions">
        {step === "review" ? (
          <div className="review-buttons">
            <button type="button" className="btn btn--primary" onClick={onSave} disabled={!saveEnabled}>
              {saveLabel}
            </button>
            <button type="button" className="btn btn--quiet" onClick={onBackToGallery}>
              Back to gallery
            </button>
            <button type="button" className="btn btn--quiet" onClick={onOpenFullscreen}>
              Fullscreen view
            </button>
          </div>
        ) : (
          <button type="button" className="next" onClick={onNext}>
            Next: {next.label}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
}

const stepIntroductions: Record<StudioStep, string> = {
  movement: "Start with what makes it tick.",
  case: "Give your watch its shape.",
  dial: "Make a face that feels like you.",
  crown: "The small details make it yours.",
  strap: "Find the right finishing touch.",
  review: "Every detail, just as you chose it.",
};

function StepControls({
  step,
  config,
  onChange,
}: {
  step: StudioStep;
  config: WatchConfig;
  onChange: (config: WatchConfig) => void;
}) {
  switch (step) {
    case "movement":
      return (
        <>
          <ChoiceGroup
            legend="Caliber"
            options={movements}
            value={config.movement.kind}
            onChange={(kind) => {
              onChange({
                ...config,
                movement: { kind, seconds: kind === "quartz" ? "tick" : "sweep" },
              });
            }}
            columns="cards"
          />
          <ChoiceGroup
            legend="Seconds style"
            options={secondsOptions}
            value={config.movement.seconds}
            onChange={(seconds) => {
              onChange({ ...config, movement: { ...config.movement, seconds } });
            }}
          />
          <p className="step-message">
            {config.movement.kind === "quartz"
              ? "Quartz keeps time from a battery cell."
              : config.movement.kind === "automatic"
                ? "Automatic winds from wrist motion while worn."
                : "Manual wind needs a daily turn of the crown."}
          </p>
          <p className="step-message">The preview stays at 10:10.</p>
        </>
      );
    case "case":
      return (
        <>
          <fieldset className="choice-group">
            <legend className="label">Case shape</legend>
            {optionCards({
              options: cases,
              value: config.case.shape,
              onChange: (shape) => {
                onChange({ ...config, case: { ...config.case, shape } });
              },
              render: (shape) => <CaseSilhouette shape={shape} />,
            })}
          </fieldset>
          <ChoiceGroup
            legend="Finish"
            options={finishes}
            value={config.case.finish}
            onChange={(finish) => {
              onChange({ ...config, case: { ...config.case, finish } });
            }}
          />
          <ColorControl
            id="case-color"
            label="Case color"
            value={config.case.color}
            palette={limits.palette}
            onChange={(color) => {
              onChange({ ...config, case: { ...config.case, color } });
            }}
          />
          <fieldset className="choice-group">
            <legend className="label">Bezel</legend>
            {optionCards({
              options: bezels,
              value: config.bezel.style,
              onChange: (style) => {
                onChange({ ...config, bezel: { ...config.bezel, style } });
              },
              render: (style) => <BezelSilhouette style={style} />,
            })}
          </fieldset>
          <ColorControl
            id="bezel-color"
            label="Bezel color"
            value={config.bezel.color}
            palette={limits.palette}
            onChange={(color) => {
              onChange({ ...config, bezel: { ...config.bezel, color } });
            }}
          />
          <details className="disclosure">
            <summary>Advanced dimensions</summary>
            <DimensionSlider
              id="diameter"
              label="Case diameter"
              value={config.case.diameterMm}
              min={limits.caseDiameterMm.min}
              max={limits.caseDiameterMm.max}
              onChange={(diameterMm) => {
                onChange({ ...config, case: { ...config.case, diameterMm } });
              }}
            />
            <DimensionSlider
              id="thickness"
              label="Case thickness"
              value={config.case.thicknessMm}
              min={limits.caseThicknessMm.min}
              max={limits.caseThicknessMm.max}
              onChange={(thicknessMm) => {
                onChange({ ...config, case: { ...config.case, thicknessMm } });
              }}
            />
          </details>
          <div className="detail-block">
            <DetailLine label="Finish" value={labelOf(finishes, config.case.finish)} />
            <DetailLine label="Diameter" value={`${config.case.diameterMm} mm`} />
            <DetailLine label="Thickness" value={`${config.case.thicknessMm} mm`} />
          </div>
        </>
      );
    case "dial":
      return (
        <>
          <ChoiceGroup
            legend="Markers"
            options={markers}
            value={config.dial.markers}
            onChange={(markerStyle) => {
              onChange({ ...config, dial: { ...config.dial, markers: markerStyle } });
            }}
            columns="cards"
          />
          <ChoiceGroup
            legend="Calendar"
            options={calendars}
            value={config.dial.calendar}
            onChange={(calendar) => {
              onChange({ ...config, dial: { ...config.dial, calendar } });
            }}
          />
          <ColorControl
            id="dial-color"
            label="Dial color"
            value={config.dial.color}
            palette={limits.palette}
            onChange={(color) => {
              onChange({ ...config, dial: { ...config.dial, color } });
            }}
          />
          <ColorControl
            id="marker-color"
            label="Marker color"
            value={config.dial.markerColor}
            palette={limits.palette}
            onChange={(markerColor) => {
              onChange({ ...config, dial: { ...config.dial, markerColor } });
            }}
          />
          <fieldset className="choice-group">
            <legend className="label">Hand style</legend>
            {optionCards({
              options: hands,
              value: config.hands.style,
              onChange: (style) => {
                onChange({ ...config, hands: { ...config.hands, style } });
              },
              render: (style) => <HandSilhouette style={style} />,
            })}
          </fieldset>
          <ColorControl
            id="hand-color"
            label="Hand color"
            value={config.hands.color}
            palette={limits.palette}
            onChange={(color) => {
              onChange({ ...config, hands: { ...config.hands, color } });
            }}
          />
          <ColorControl
            id="seconds-color"
            label="Seconds hand"
            value={config.hands.secondsColor}
            palette={limits.palette}
            onChange={(secondsColor) => {
              onChange({ ...config, hands: { ...config.hands, secondsColor } });
            }}
          />
        </>
      );
    case "crown":
      return (
        <>
          <fieldset className="choice-group">
            <legend className="label">Crown style</legend>
            {optionCards({
              options: crowns,
              value: config.crown.style,
              onChange: (style) => {
                onChange({ ...config, crown: { style } });
              },
              render: (style) => <CrownSilhouette style={style} />,
            })}
          </fieldset>
          <DimensionSlider
            id="lug-width"
            label="Lug width"
            value={config.lugs.widthMm}
            min={limits.lugWidthMm.min}
            max={limits.lugWidthMm.max}
            onChange={(widthMm) => {
              onChange({ ...config, lugs: { ...config.lugs, widthMm } });
            }}
          />
          <DimensionSlider
            id="lug-length"
            label="Lug length"
            value={config.lugs.lengthMm}
            min={limits.lugLengthMm.min}
            max={limits.lugLengthMm.max}
            onChange={(lengthMm) => {
              onChange({ ...config, lugs: { ...config.lugs, lengthMm } });
            }}
          />
          <div className="detail-block">
            <DetailLine label="Crown" value={labelOf(crowns, config.crown.style)} />
            <DetailLine label="Lug width" value={`${config.lugs.widthMm} mm`} />
            <DetailLine label="Lug length" value={`${config.lugs.lengthMm} mm`} />
          </div>
          <p className="step-message">Lug width sets the strap size at the case.</p>
        </>
      );
    case "strap":
      return (
        <>
          <fieldset className="choice-group">
            <legend className="label">Strap</legend>
            {optionCards({
              className: "silhouettes silhouettes--strap",
              options: straps,
              value: config.strap.style,
              onChange: (style) => {
                onChange({ ...config, strap: { ...config.strap, style } });
              },
              render: (style) => <StrapSilhouette style={style} />,
            })}
          </fieldset>
          <ColorControl
            id="strap-color"
            label="Strap color"
            value={config.strap.color}
            palette={limits.palette}
            onChange={(color) => {
              onChange({ ...config, strap: { ...config.strap, color } });
            }}
          />
          <div className="detail-block">
            <DetailLine label="Material" value={labelOf(straps, config.strap.style)} />
            <DetailLine label="Lug width" value={`${config.lugs.widthMm} mm`} />
          </div>
        </>
      );
    case "review":
      return <ReviewSummary config={config} />;
    default: {
      const _exhaustive: never = step;
      return _exhaustive;
    }
  }
}

function ReviewSummary({ config }: { config: WatchConfig }) {
  const rows: { label: string; value: string }[] = [
    { label: "Movement", value: labelOf(movements, config.movement.kind) },
    { label: "Seconds", value: config.movement.seconds === "tick" ? "Tick" : "Sweep" },
    { label: "Case", value: labelOf(cases, config.case.shape) },
    { label: "Finish", value: labelOf(finishes, config.case.finish) },
    { label: "Diameter", value: `${config.case.diameterMm} mm` },
    { label: "Thickness", value: `${config.case.thicknessMm} mm` },
    { label: "Bezel", value: labelOf(bezels, config.bezel.style) },
    { label: "Markers", value: labelOf(markers, config.dial.markers) },
    { label: "Calendar", value: labelOf(calendars, config.dial.calendar) },
    { label: "Hands", value: labelOf(hands, config.hands.style) },
    { label: "Crown", value: labelOf(crowns, config.crown.style) },
    { label: "Lugs", value: `${config.lugs.widthMm} × ${config.lugs.lengthMm} mm` },
    { label: "Strap", value: labelOf(straps, config.strap.style) },
    { label: "Case color", value: config.case.color.toUpperCase() },
    { label: "Dial color", value: config.dial.color.toUpperCase() },
    { label: "Strap color", value: config.strap.color.toUpperCase() },
  ];

  return (
    <div className="review">
      <p className="step-message">Your configuration, ready to save.</p>
      <dl className="review-list">
        {rows.map((row) => (
          <div key={row.label} className="detail-line">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

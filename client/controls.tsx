export function ChoiceGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
  columns,
}: {
  legend: string;
  options: readonly { value: T; label: string; description?: string }[];
  value: T;
  onChange: (value: T) => void;
  columns?: "cards" | "inline";
}) {
  return (
    <fieldset className="choice-group">
      <legend className="label">{legend}</legend>
      <div className={columns === "cards" ? "choice-cards" : "choice-inline"}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={columns === "cards" ? "choice-card" : "choice-chip"}
            aria-pressed={option.value === value}
            onClick={() => {
              onChange(option.value);
            }}
          >
            <span>{option.label}</span>
            {option.description !== undefined && columns === "cards" ? (
              <small>{option.description}</small>
            ) : null}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ColorControl({
  id,
  label,
  value,
  onChange,
  palette,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  palette: readonly string[];
}) {
  const active = value.toLowerCase();
  return (
    <div className="choice-group">
      <div className="label" id={`${id}-label`}>
        {label}
        <small>{value.toUpperCase()}</small>
      </div>
      <div className="swatches" role="group" aria-labelledby={`${id}-label`}>
        {palette.map((hex) => (
          <button
            key={hex}
            type="button"
            className="swatch"
            style={{ backgroundColor: hex }}
            aria-label={`${label} ${hex}`}
            aria-pressed={hex.toLowerCase() === active}
            onClick={() => {
              onChange(hex);
            }}
          />
        ))}
        <label className="custom-color">
          <span className="custom-color__label">Custom</span>
          <input
            type="color"
            value={active.startsWith("#") && active.length === 7 ? active : "#000000"}
            aria-label={`${label} custom color`}
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
        </label>
      </div>
    </div>
  );
}

export function DimensionSlider({
  id,
  label,
  value,
  min,
  max,
  onChange,
  step = 1,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  step?: number;
}) {
  return (
    <div className="dimension">
      <label htmlFor={id}>
        {label}
        <output htmlFor={id}>{value} mm</output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
      />
      <div className="limits" aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

export function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-line">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

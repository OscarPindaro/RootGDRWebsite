import { useId } from "react";
import styles from "./field.module.css";

type Option = { value: string; label: string };

type FieldVariant = "outlined" | "filled";

export type FieldProps = {
  /** Visible label; it floats to the notch (outlined) or the top (filled). */
  label: string;
  /** The form field's name and, by default, the control's DOM id. */
  name: string;
  type?: "text" | "email" | "password" | "textarea" | "select";
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  minLength?: number;
  /** Uncontrolled initial value (mirrors the Jinja `value` attribute). */
  value?: string;
  maxLength?: number;
  options?: Option[];
  variant?: FieldVariant;
  error?: string;
  helper?: string;
  disabled?: boolean;
  /** A different DOM id when two controls share a name on one page (the two
   * email fields of the login page). */
  id?: string;
  onChange?: React.ChangeEventHandler<HTMLSelectElement | HTMLTextAreaElement | HTMLInputElement>;
};

/** The M3 text field in the atlas skin, ported from common/Field. The visible
 * label is a real <label for>; the notch legend is aria-hidden decoration, like
 * the Jinja component. */
export function Field({
  label,
  name,
  type = "text",
  placeholder,
  required,
  autoComplete,
  minLength,
  maxLength,
  value,
  options,
  variant = "outlined",
  error,
  helper,
  disabled,
  id,
  onChange,
}: FieldProps) {
  const control_id = id ?? useId();
  const described_by = error
    ? `${control_id}-error`
    : helper
      ? `${control_id}-helper`
      : undefined;
  const is_select = options !== undefined;
  const is_textarea = type === "textarea";

  const root = [
    styles.root,
    styles[variant],
    error ? styles.error : "",
    disabled ? styles.disabled : "",
    is_select ? styles.select : "",
    is_textarea ? styles.textarea : "",
  ]
    .filter(Boolean)
    .join(" ");

  const aria = {
    "aria-describedby": described_by,
    "aria-invalid": error ? true : undefined,
  } as const;

  return (
    <div className={root}>
      <div className={styles.box}>
        {is_select ? (
          <select
            className={styles.input}
            id={control_id}
            name={name}
            required={required}
            disabled={disabled}
            onChange={onChange}
            {...aria}
          >
            {options?.map((option) => (
              <option key={option.value} value={option.value} selected={option.value === value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : is_textarea ? (
          <textarea
            className={styles.input}
            id={control_id}
            name={name}
            placeholder={placeholder ?? " "}
            required={required}
            disabled={disabled}
            onChange={onChange}
            defaultValue={value}
            {...aria}
          />
        ) : (
          <input
            className={styles.input}
            id={control_id}
            name={name}
            type={type}
            placeholder={placeholder ?? " "}
            required={required}
            disabled={disabled}
            autoComplete={autoComplete}
            minLength={minLength}
            maxLength={maxLength}
            defaultValue={value}
            onChange={onChange}
            {...aria}
          />
        )}
        <label className={styles.label} htmlFor={control_id}>
          {label}
        </label>
        {variant === "outlined" ? (
          <fieldset className={styles.outline} aria-hidden="true">
            <legend className={styles.notch}>
              <span>{label}</span>
            </legend>
          </fieldset>
        ) : null}
      </div>
      {error ? (
        <span className={styles.supporting} id={`${control_id}-error`}>
          {error}
        </span>
      ) : helper ? (
        <span className={styles.supporting} id={`${control_id}-helper`}>
          {helper}
        </span>
      ) : null}
    </div>
  );
}

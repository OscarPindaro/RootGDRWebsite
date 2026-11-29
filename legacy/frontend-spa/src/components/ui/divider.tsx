import styles from "./divider.module.css";

export type DividerProps = {
  /** With a label, a line with centered text; without, a bare rule. */
  label?: string;
};

export function Divider({ label }: DividerProps) {
  if (label) {
    return (
      <div className={styles.labeled}>
        <span className={styles.label}>{label}</span>
      </div>
    );
  }
  return <hr className={styles.divider} />;
}

import { Icon, type IconName } from "./icon";

/** The dashed empty surface: an optional icon, serif title, muted
 * description. Ported from common/EmptyState. */
export function EmptyState({
  title,
  description,
  icon,
  compact,
}: {
  title: string;
  description?: string;
  icon?: IconName;
  compact?: boolean;
}) {
  return (
    <div className={`emptyState${compact ? " emptyStateCompact" : ""}`}>
      {icon ? (
        <span className="emptyStateMark" aria-hidden="true">
          <Icon name={icon} size={24} />
        </span>
      ) : null}
      <p className="emptyStateTitle">{title}</p>
      {description ? <p className="emptyStateDescription">{description}</p> : null}
    </div>
  );
}

import * as lucide from "lucide-react";
import styles from "./icon.module.css";

/* The icon names the interface uses today, mapped to the same lucide@1.31
   glyphs the backend's generated registry serves (src/backend/icons.py). An
   unknown name raises: a typo is a bug, like UnknownIcon on the backend. */
const NAMES = {
  "arrow-left": lucide.ArrowLeft,
  "arrow-right": lucide.ArrowRight,
  "book-open": lucide.BookOpen,
  calendar: lucide.Calendar,
  check: lucide.Check,
  "chevron-down": lucide.ChevronDown,
  "chevron-up": lucide.ChevronUp,
  circle: lucide.Circle,
  "circle-dot": lucide.CircleDot,
  "cloud-fog": lucide.CloudFog,
  copy: lucide.Copy,
  download: lucide.Download,
  "ellipsis-vertical": lucide.EllipsisVertical,
  eye: lucide.Eye,
  "eye-off": lucide.EyeOff,
  "file-text": lucide.FileText,
  "grid-2x2": lucide.Grid2X2,
  history: lucide.History,
  home: lucide.House,
  list: lucide.List,
  lock: lucide.Lock,
  "lock-open": lucide.LockOpen,
  "log-out": lucide.LogOut,
  mail: lucide.Mail,
  map: lucide.Map,
  "map-pin": lucide.MapPin,
  "map-pin-off": lucide.MapPinOff,
  menu: lucide.Menu,
  "move-up-right": lucide.MoveUpRight,
  "mouse-pointer-2": lucide.MousePointer2,
  "panel-left-close": lucide.PanelLeftClose,
  "pen-tool": lucide.PenTool,
  pencil: lucide.Pencil,
  pentagon: lucide.Pentagon,
  plus: lucide.Plus,
  "redo-2": lucide.Redo2,
  save: lucide.Save,
  scissors: lucide.Scissors,
  settings: lucide.Settings,
  shield: lucide.Shield,
  spline: lucide.Spline,
  square: lucide.Square,
  star: lucide.Star,
  "trash-2": lucide.Trash2,
  triangle: lucide.Triangle,
  type: lucide.Type,
  "undo-2": lucide.Undo2,
  upload: lucide.Upload,
  user: lucide.User,
  "user-plus": lucide.UserPlus,
  users: lucide.Users,
  x: lucide.X,
} as const;

export type IconName = keyof typeof NAMES;
export type IconSize = 16 | 18 | 20 | 24 | 32 | 40 | 48;

const SIZE_CLASS = {
  16: styles.xs,
  18: styles.sm,
  20: styles.md,
  24: styles.lg,
  32: styles.xl,
  40: styles.xl2,
  48: styles.xl3,
} as const;

export type IconProps = {
  name: IconName;
  size?: IconSize;
  className?: string;
};

/** A lucide glyph: strokes inherit currentColor, like the server-rendered
 * common/Icon. */
export function Icon({ name, size = 20, className }: IconProps) {
  const Glyph = NAMES[name];
  if (!Glyph) {
    throw new Error(`unknown icon ${name}; add it here like tools/build_icons.mjs does`);
  }
  return <Glyph className={[styles.icon, SIZE_CLASS[size], className].filter(Boolean).join(" ")} />;
}

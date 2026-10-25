import styles from "./avatar.module.css";

// Ported from src/backend/jinja.py:zlib.crc32(strip(lower(name))) % 8 — the
// deterministic category fill must match the JinjaX rendering of the same
// name until one of the two stacks retires.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});

const enc = new TextEncoder();

function crc32(value: string): number {
  let crc = 0xffffffff;
  for (const byte of enc.encode(value)) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function catIndex(name: string): number {
  return crc32((name || "").trim().toLowerCase()) % 8;
}

// Ported from common/Avatar.jinja: first two + last letter, uppercase; "???"
// for an empty name.
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "???";
  const first = words[0] ?? "";
  if (words.length >= 2) {
    const last = words[words.length - 1] ?? "";
    return (first.slice(0, 2) + last[0]).toUpperCase();
  }
  return first.slice(0, 3).toUpperCase();
}

export type AvatarProps = {
  name: string;
  size?: number;
  colorIndex?: number | null;
  avatarUrl?: string | null;
};

/** The avatar: a photo on a hairline when one exists, else initials on a
 * deterministic categorical fill. All fills keep a 4.5:1 foreground; the two
 * light ones switch ink, ported as-is. */
export function Avatar({ name, size = 32, colorIndex, avatarUrl }: AvatarProps) {
  if (avatarUrl) {
    return (
      <img
        className={styles.photo}
        src={avatarUrl}
        alt={name}
        style={{ width: size, height: size }}
        referrerPolicy="no-referrer"
      />
    );
  }
  const idx = colorIndex ?? catIndex(name);
  const lightFills: Record<number, string | undefined> = {
    4: styles.inkDarkOn4,
    5: styles.inkBlackOn5,
  };
  return (
    <span
      className={[styles.avatar, styles[`cat${idx}`], lightFills[idx]]
        .filter(Boolean)
        .join(" ")}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
      }}
    >
      {initials(name)}
    </span>
  );
}

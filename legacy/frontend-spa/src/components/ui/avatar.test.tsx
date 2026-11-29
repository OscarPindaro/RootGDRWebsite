import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import styles from "./avatar.module.css";
import { Avatar, catIndex } from "./avatar";

describe("Avatar", () => {
  it("derives initials like the JinjaX filter: first two + last letter", () => {
    render(<Avatar name="Jane Doe" size={32} />);
    expect(screen.getByText("JAD")).toBeInTheDocument();
  });

  it("a single word takes three letters", () => {
    render(<Avatar name="Alice" size={32} />);
    expect(screen.getByText("ALI")).toBeInTheDocument();
  });

  it("the category index is byte-compatible with the backend crc32 filter", () => {
    // The expected values are computed by the backend:
    // zlib.crc32(name.lower()) % 8 — 'e2e-admin@example.com' -> 0,
    // 'jane doe' -> 1.
    expect(catIndex("e2e-admin@example.com")).toBe(0);
    expect(catIndex("Jane Doe")).toBe(1);
  });

  it("the fill follows the category, with the ink exceptions for the two light fills", () => {
    render(<Avatar name="e2e-admin@example.com" size={32} />);
    expect(screen.getByText("E2E")).toHaveClass(styles.cat0);

    // "gesso" maps to category 4, whose light fill switches to dark ink.
    render(<Avatar name="Gesso" size={32} />);
    expect(screen.getByText("GES")).toHaveClass(styles.inkDarkOn4);
  });

  it("a photo replaces the initials", () => {
    render(<Avatar name="Jane" size={32} avatarUrl="https://example.com/j.png" />);
    const photo = screen.getByRole("img", { name: "Jane" });
    expect(photo).toHaveAttribute("src", "https://example.com/j.png");
  });
});

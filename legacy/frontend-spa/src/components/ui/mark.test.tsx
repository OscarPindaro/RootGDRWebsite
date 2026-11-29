import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Mark } from "./mark";

describe("Mark", () => {
  it("ships both presentations in the markup, with the active one chosen by class", () => {
    const { container } = render(<Mark role="personaggi" />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(2);
    // Linear icon: stroke; solid shape: fill.
    expect(svgs[0]).toHaveAttribute("fill", "none");
    expect(svgs[1]).toHaveAttribute("fill", "currentColor");
    const mark = container.querySelector("span");
    expect(mark).toHaveClass("mark--icons");
    expect(mark).toHaveAttribute("data-mark-style", "icons");
  });

  it("an unknown role falls back to the page mark, never an empty square", () => {
    const { container } = render(<Mark role="inventato" />);
    expect(container.querySelector("svg")).toBeTruthy();
  });
});

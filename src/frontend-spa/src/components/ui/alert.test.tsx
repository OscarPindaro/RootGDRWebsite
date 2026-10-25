import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Alert } from "./alert";

describe("Alert", () => {
  it("danger announces assertively", () => {
    render(<Alert variant="danger">Credenziali errate</Alert>);
    expect(screen.getByRole("alert")).toHaveTextContent("Credenziali errate");
  });

  it("other variants announce politely", () => {
    render(<Alert variant="success">Salvato</Alert>);
    expect(screen.getByRole("status")).toHaveTextContent("Salvato");
  });

  it("a caller can silence the role (announcer lives elsewhere)", () => {
    const { container } = render(<Alert variant="info" role="none">info</Alert>);
    expect(container.querySelector("div")).not.toHaveAttribute("role");
  });
});

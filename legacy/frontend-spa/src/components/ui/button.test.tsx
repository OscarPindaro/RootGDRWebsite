import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import styles from "./button.module.css";
import { Button, ButtonLink } from "./button";

describe("Button", () => {
  it("renders a command with its label", () => {
    render(<Button>Accedi</Button>);
    expect(screen.getByRole("button", { name: "Accedi" })).toBeInTheDocument();
  });

  it("marks busy commands with the busy class and keeps the label", () => {
    render(
      <Button busy>
        Accedi
      </Button>,
    );
    // The busy rule is a class, not disabled: callers pair it with their own
    // disabled while a request is in flight.
    const button = screen.getByRole("button", { name: "Accedi" });
    expect(button).toHaveClass(styles.busy);
    expect(button).not.toBeDisabled();
  });

  it("keeps geometry flags via classes", () => {
    render(
      <Button block size="sm" variant="secondary">
        Vai
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Vai" })).toHaveClass(
      styles.block,
      styles.sm,
      styles.secondary,
    );
  });

  it("does not fire clicks while disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        No
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("an anchor command keeps the same skin through ButtonLink", () => {
    render(
      <ButtonLink href="/auth/google" variant="secondary">
        Continua con Google
      </ButtonLink>,
    );
    expect(screen.getByRole("link", { name: "Continua con Google" })).toHaveAttribute(
      "href",
      "/auth/google",
    );
    expect(screen.getByRole("link")).toHaveClass(styles.secondary);
  });
});

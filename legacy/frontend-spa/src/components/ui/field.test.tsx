import type { FormEvent } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Field } from "./field";

describe("Field", () => {
  it("associates the visible label with the control", () => {
    render(<Field label="Email" name="email" type="email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("name", "email");
  });

  it("a distinct id keeps two same-name controls separate (the two email fields of the login page)", () => {
    render(
      <>
        <Field label="Email" name="email" />
        <Field label="Email" name="email" id="dev-login-email" />
      </>,
    );
    const ids = screen.getAllByLabelText("Email").map((el) => el.getAttribute("id"));
    expect(ids[0]).not.toBe(ids[1]);
    expect(ids[1]).toBe("dev-login-email");
  });

  it("helpers and errors are described explicitly", () => {
    const { rerender } = render(<Field label="Nome" name="name" helper="Max 255 caratteri" />);
    const helper = screen.getByText("Max 255 caratteri");
    expect(screen.getByLabelText("Nome")).toHaveAttribute("aria-describedby", helper.id);

    rerender(<Field label="Nome" name="name" error="Campo obbligatorio" />);
    expect(screen.getByLabelText("Nome")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Campo obbligatorio")).toBeInTheDocument();
  });

  it("selects render options with the given value", () => {
    render(
      <Field
        label="Ruolo"
        name="role"
        type="select"
        options={[
          { value: "master", label: "Master" },
          { value: "player", label: "Giocatore" },
        ]}
        value="player"
      />,
    );
    expect(screen.getByRole("combobox")).toHaveValue("player");
  });

  it("required fields are enforced by the browser on submit", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Field label="Email" name="email" type="email" required />
        <button type="submit">Invia</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

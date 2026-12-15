import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "./form";

describe("a password field", () => {
  it("shows what was typed when the eye is pressed, and hides it again", () => {
    render(<Field name="password" label="Password" type="password" state={{}} />);
    const box = screen.getByLabelText("Password");
    fireEvent.change(box, { target: { value: "open sesame" } });
    expect(box).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(box).toHaveAttribute("type", "text");
    expect(box).toHaveValue("open sesame");

    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(box).toHaveAttribute("type", "password");
  });

  it("hides the password as the form is sent, and the eye does not send it", () => {
    let sent = 0;
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent += 1;
        }}
      >
        <Field name="password" label="Password" type="password" state={{}} />
      </form>,
    );
    const box = screen.getByLabelText<HTMLInputElement>("Password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(sent).toBe(0);

    fireEvent.submit(box.form!);
    expect(sent).toBe(1);
    expect(box).toHaveAttribute("type", "password");
  });

  it("leaves other fields without an eye", () => {
    render(<Field name="email" label="Email" type="email" state={{}} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

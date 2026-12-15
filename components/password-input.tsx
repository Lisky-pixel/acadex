"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A password box with an eye that shows what has been typed.
 *
 * It hides the password again as the form is sent, so it is never left on
 * screen and the browser still recognises the box as a password to save.
 */
export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type" | "ref">) {
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<[number | null, number | null] | null>(null);

  useEffect(() => {
    const form = input.current?.form;
    const hide = () => setShown(false);
    form?.addEventListener("submit", hide);
    return () => form?.removeEventListener("submit", hide);
  }, []);

  // Changing an input's type moves its caret, so it is put back.
  useLayoutEffect(() => {
    if (!caret.current) return;
    input.current?.setSelectionRange(...caret.current);
    caret.current = null;
  }, [shown]);

  function toggle() {
    const box = input.current;
    if (box && document.activeElement === box) {
      caret.current = [box.selectionStart, box.selectionEnd];
    }
    setShown((now) => !now);
  }

  return (
    <div className="relative">
      <Input
        {...props}
        ref={input}
        type={shown ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn("pr-11", className)}
      />
      <button
        type="button"
        onClick={toggle}
        // Pressing the eye with a mouse or finger keeps the typing position.
        onMouseDown={(event) => event.preventDefault()}
        disabled={props.disabled}
        aria-controls={props.id}
        aria-label={shown ? "Hide password" : "Show password"}
        title={shown ? "Hide password" : "Show password"}
        data-shown={shown}
        className="password-eye text-muted-foreground hover:text-mark focus-visible:ring-ring/50 data-[shown=true]:text-mark absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50"
      >
        <Eye />
      </button>
    </div>
  );
}

/**
 * An eye whose lid opens and closes, and whose pupil grows as it opens. The
 * movement is in globals.css (`password-eye`), keyed on data-shown.
 */
function Eye() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-[18px] overflow-visible"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path className="eye-lid" d="M2.5 12C5 7.4 8.2 5 12 5s7 2.4 9.5 7" />
      <path d="M2.5 12c2.5 4.6 5.7 7 9.5 7s7-2.4 9.5-7" />
      <g className="eye-lashes">
        <path d="M5.2 15.8 3.4 17.8" />
        <path d="M9.4 18.6 8.6 21.2" />
        <path d="M14.6 18.6 15.4 21.2" />
        <path d="M18.8 15.8 20.6 17.8" />
      </g>
      <circle className="eye-pupil" cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * The soft backdrop behind every page: two faint pools of blue under a dot
 * grid. Its parent needs `relative isolate` so that it sits
 * behind that page's content and nothing else.
 */
export function Backdrop() {
  return (
    <div aria-hidden className="app-backdrop">
      <span
        className="backdrop-pool top-[-8rem] left-[-6rem] size-[34rem]"
        style={{ background: "var(--backdrop-a)" }}
      />
      <span
        className="backdrop-pool top-[4rem] right-[-10rem] size-[32rem]"
        style={{ background: "var(--backdrop-b)" }}
      />
    </div>
  );
}

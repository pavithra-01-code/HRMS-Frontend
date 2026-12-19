/** Slim bar across the top of the window while a page's code loads. */
export function RouteProgress() {
  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden bg-primary/15"
    >
      <span
        data-slot="route-progress"
        className="block h-full w-2/5 rounded-full bg-brand-gradient"
      />
    </div>
  );
}

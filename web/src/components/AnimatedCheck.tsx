// A circle and check mark that draw themselves. Inherits colour from the parent via currentColor.
export default function AnimatedCheck({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" className="draw-circle" />
      <path d="M7 12.5l3.2 3.2L17 9" className="draw-check" />
    </svg>
  );
}
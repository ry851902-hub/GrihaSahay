export function AnimatedSuccessCheck() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex h-16 w-16 items-center justify-center bg-[#EDF6F2]"
    >
      <svg
        viewBox="0 0 56 56"
        className="h-14 w-14 text-[#155740]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          className="check-circle-draw"
          cx="28"
          cy="28"
          r="25"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path
          className="check-tick-draw"
          d="M17.5 29L24.5 36L39 20.5"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
    </div>
  );
}

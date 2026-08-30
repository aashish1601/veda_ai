export function LoadingSpinner({
  title = "Extracting...",
  subtitle = "This may take a while",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-transparent">
      <div className="relative h-32 w-32">
        <svg viewBox="0 0 100 100" className="h-full w-full animate-pulse text-orange-500">
          <path
            fill="currentColor"
            d="M58 8c2.6 14.8 10.2 24 24 27.5-13.8 3.4-21.4 12.6-24 27.5-2.6-14.9-10.2-24.1-24-27.5C47.8 32 55.4 22.8 58 8Z"
          />
          <path
            fill="currentColor"
            opacity="0.9"
            d="M34 52c1.6 9 6.2 14.6 14.6 16.7C40.2 70.8 35.6 76.4 34 85.4c-1.6-9-6.2-14.6-14.6-16.7C27.8 66.6 32.4 61 34 52Z"
          />
          <circle cx="26" cy="30" r="4" fill="currentColor" opacity="0.75" />
          <circle cx="70" cy="72" r="3" fill="currentColor" opacity="0.6" />
        </svg>
      </div>
      <h2 className="mt-4 text-xl font-bold tracking-tight text-black">{title}</h2>
      <p className="mt-1 text-sm font-bold text-black">{subtitle}</p>
    </div>
  );
}

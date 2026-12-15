'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f4ee] px-4 text-[#1c1b18] dark:bg-[#141311] dark:text-[#f2efe9]">
      <div className="max-w-md rounded-2xl border border-[#e3dfd4] bg-white p-6 shadow-sm dark:border-[#332f29] dark:bg-[#1d1b18]">
        <h2 className="font-editorial text-xl">Something went wrong loading Aether</h2>
        <p className="mt-2 text-xs leading-relaxed text-[#5f5a52] dark:text-[#b9b2a6]">
          {error.message || 'An unexpected client error occurred.'}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-4 rounded-full bg-[#2b6a53] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#225442] dark:bg-[#5ca98b] dark:text-[#141311]"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

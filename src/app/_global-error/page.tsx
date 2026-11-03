// This file provides a minimal global error page to satisfy Next.js prerendering.
// It is marked as dynamic to avoid static generation issues on Windows sandbox.

export const dynamic = 'force-dynamic';

export default function GlobalErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  // Simple fallback UI
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <div className="p-8 text-center">
        <h1 className="mb-4 text-2xl font-bold text-gray-800">Something went wrong</h1>
        <p className="mb-4 text-gray-600">{error?.message ?? 'An unexpected error occurred.'}</p>
        <button
          onClick={reset}
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Try again
        </button>
      </div>
    </div>
  );
}


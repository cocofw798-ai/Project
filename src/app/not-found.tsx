import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="label">404</p>
      <h1 className="h-page mt-2">This page wandered off</h1>
      <p className="mt-2 text-muted">The page you’re looking for doesn’t exist, or the link is out of date.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg">Back to the dashboard</Link>
    </div>
  );
}

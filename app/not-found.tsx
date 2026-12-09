import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-forest-900 px-6 text-center text-cream-50">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-gold-300">404</p>
        <h1 className="mt-3 font-serif text-5xl">This path leads into the fields.</h1>
        <p className="mt-3 text-cream-100/70">The page you were looking for doesn’t exist.</p>
        <Link href="/" className="btn-gold mt-8">Back to Srushti</Link>
      </div>
    </main>
  );
}

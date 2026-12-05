import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-screen flex items-center justify-center p-6 text-center">
            <div className="glass-card p-8 max-w-md w-full space-y-4">
                <div className="text-4xl">🧭</div>
                <h1 className="text-xl font-bold" style={{ color: 'var(--foreground)' }}>
                    Page not found
                </h1>
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                    The page you are looking for does not exist or has been moved.
                </p>
                <Link
                    href="/dashboard"
                    className="inline-block px-5 py-2.5 rounded-xl text-sm font-semibold"
                    style={{
                        background: 'linear-gradient(135deg, var(--brand-500), var(--brand-700))',
                        color: 'white',
                    }}
                >
                    Back to Dashboard
                </Link>
            </div>
        </div>
    );
}

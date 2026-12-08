import Link from 'next/link';
import { Compass } from 'lucide-react';

export default function NotFound() {
    return (
        <div className="min-h-screen flex items-center justify-center p-6 text-center bg-slate-50">
            <div className="app-card p-8 max-w-md w-full space-y-4">
                <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-blue-50 border border-blue-100 text-blue-600">
                    <Compass className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold text-slate-900">
                    Page not found
                </h1>
                <p className="text-sm text-slate-500">
                    The page you are looking for does not exist or has been moved.
                </p>
                <Link
                    href="/dashboard"
                    className="inline-block px-5 py-2.5 text-sm btn-primary"
                >
                    Back to Dashboard
                </Link>
            </div>
        </div>
    );
}

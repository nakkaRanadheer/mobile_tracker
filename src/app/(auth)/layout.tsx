import { Metadata } from 'next';

export const metadata: Metadata = { title: 'Auth — MobileTracker' };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}

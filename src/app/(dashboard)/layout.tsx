import { Sidebar } from '@/components/layout/Sidebar';
import { Metadata } from 'next';

export const metadata: Metadata = { title: 'Dashboard — MobileTracker' };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-hidden pb-16 md:pb-0">
                {children}
            </main>
        </div>
    );
}

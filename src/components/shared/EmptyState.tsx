'use client';

interface EmptyStateProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                {icon}
            </div>
            <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--foreground)' }}>
                {title}
            </h3>
            <p className="text-sm max-w-xs mb-6" style={{ color: 'var(--muted)' }}>
                {description}
            </p>
            {action}
        </div>
    );
}

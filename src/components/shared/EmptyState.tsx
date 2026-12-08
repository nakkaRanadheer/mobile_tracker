'use client';

interface EmptyStateProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="app-card flex flex-col items-center justify-center py-16 px-6 text-center animate-fade-in">
            <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border"
                style={{
                    background: 'linear-gradient(135deg, var(--blue-50), var(--orange-50))',
                    borderColor: 'var(--blue-100)',
                    color: 'var(--blue-600)',
                }}
            >
                {icon}
            </div>
            <h3 className="text-lg font-bold mb-1 text-slate-900">
                {title}
            </h3>
            <p className="text-sm max-w-sm mb-6 text-slate-500">
                {description}
            </p>
            {action}
        </div>
    );
}

'use client';
import { Radio } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface BrandMarkProps {
    size?: 'sm' | 'md' | 'lg';
    showLabel?: boolean;
    className?: string;
}

/**
 * Reusable Blue-and-Orange MobileTracker brand mark.
 */
export function BrandMark({ size = 'md', showLabel = true, className }: BrandMarkProps) {
    const boxSizes = {
        sm: 'w-9 h-9 rounded-xl',
        md: 'w-10 h-10 rounded-xl',
        lg: 'w-14 h-14 rounded-2xl',
    }[size];

    const iconSizes = {
        sm: 'w-4 h-4',
        md: 'w-5 h-5',
        lg: 'w-7 h-7',
    }[size];

    return (
        <div className={cn('flex items-center gap-3', className)}>
            <div
                className={cn(
                    boxSizes,
                    'relative flex items-center justify-center text-white shrink-0 shadow-md'
                )}
                style={{
                    background: 'linear-gradient(135deg, var(--blue-600) 0%, var(--blue-700) 60%, var(--orange-500) 100%)',
                    boxShadow: '0 6px 16px rgba(37, 99, 235, 0.25)',
                }}
            >
                <Radio className={iconSizes} strokeWidth={2.2} />
                <span
                    className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white"
                    style={{ background: 'var(--orange-500)' }}
                />
            </div>
            {showLabel && (
                <div className="leading-tight">
                    <span className="font-bold text-lg tracking-tight text-slate-900">
                        Mobile<span style={{ color: 'var(--orange-500)' }}>Tracker</span>
                    </span>
                </div>
            )}
        </div>
    );
}

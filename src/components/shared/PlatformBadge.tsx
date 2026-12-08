'use client';
import { Globe, Smartphone, TabletSmartphone } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface PlatformIconProps {
    platform: string;
    className?: string;
}

/**
 * Renders a consistent vector icon and label for a device platform.
 */
export function PlatformIcon({ platform, className }: PlatformIconProps) {
    switch (platform) {
        case 'ios':
            return <Smartphone className={cn('w-5 h-5', className)} />;
        case 'android':
            return <TabletSmartphone className={cn('w-5 h-5', className)} />;
        case 'web':
            return <Globe className={cn('w-5 h-5', className)} />;
        default:
            return <Smartphone className={cn('w-5 h-5', className)} />;
    }
}

export function getPlatformLabel(platform: string): string {
    switch (platform) {
        case 'ios':
            return 'iOS / iPhone';
        case 'android':
            return 'Android';
        case 'web':
            return 'Web Browser';
        default:
            return 'Other Device';
    }
}

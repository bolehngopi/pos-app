import { SidebarInset } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import * as React from 'react';

interface AppContentProps extends React.ComponentProps<'main'> {
    variant?: 'header' | 'sidebar';
    fullWidth?: boolean;
}

export function AppContent({
    variant = 'header',
    fullWidth = false,
    className,
    children,
    ...props
}: AppContentProps) {
    if (variant === 'sidebar') {
        return (
            <SidebarInset className={className} {...props}>
                {children}
            </SidebarInset>
        );
    }

    const baseClasses = fullWidth
        ? 'flex h-full w-full flex-1 flex-col gap-4'
        : 'mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-4 rounded-xl';

    return (
        <main className={cn(baseClasses, className)} {...props}>
            {children}
        </main>
    );
}

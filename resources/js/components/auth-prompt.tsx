import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export type AuthPromptProps = {
    isGuest: boolean;
    layout?: 'stacked' | 'inline';
    size?: 'default' | 'compact';
    className?: string;
};

export function AuthPrompt({
    isGuest,
    layout = 'stacked',
    size = 'default',
    className,
}: AuthPromptProps) {
    if (!isGuest) {
        return null;
    }

    const isCompact = size === 'compact';

    return (
        <div
            className={cn(
                'rounded-2xl border border-dashed border-amber-200 bg-amber-50/80 text-amber-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]',
                isCompact ? 'p-3 text-xs' : 'p-4 text-sm',
                className,
            )}
        >
            <div
                className={cn(
                    'flex gap-3',
                    layout === 'inline'
                        ? 'flex-col md:flex-row md:items-center md:justify-between'
                        : 'flex-col',
                )}
            >
                <div className={cn('space-y-1', isCompact ? 'text-xs' : 'text-sm')}>
                    <p className={cn('font-semibold', isCompact ? 'text-sm' : 'text-base')}>
                        Login to finish checkout
                    </p>
                    <p className="text-amber-900/80">
                        We will save your ticket and send receipts to your inbox.
                    </p>
                </div>
                <div
                    className={cn(
                        'flex gap-2',
                        layout === 'inline'
                            ? 'flex-col sm:flex-row sm:items-center sm:justify-end'
                            : 'flex-col',
                    )}
                >
                    <Button
                        asChild
                        className="min-w-[140px] flex-1 bg-amber-600 text-white hover:bg-amber-700"
                    >
                        <Link href="/login">Sign in</Link>
                    </Button>
                    <Button
                        asChild
                        variant="outline"
                        className="min-w-[140px] flex-1 border-amber-200 bg-white text-amber-900 hover:bg-amber-100"
                    >
                        <Link href="/register">Create account</Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}

import { type ReactNode } from 'react';
import { Link } from '@inertiajs/react';

interface GuestLayoutProps {
    children: ReactNode;
}

export default function GuestLayout({ children }: GuestLayoutProps) {
    return (
        <div className="min-h-svh bg-[radial-gradient(circle_at_top,_#fef3c7,_#f5f3ff_40%,_#f8fafc)]">
            <header className="sticky top-0 z-20 border-b border-black/5 bg-white/80 backdrop-blur">
                <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
                    <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
                        POS Self-Order
                    </Link>
                    <nav className="text-sm text-slate-600">
                        <Link href="/self-order" className="font-medium text-slate-900">
                            Menu
                        </Link>
                    </nav>
                </div>
            </header>
            <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
                {children}
            </main>
        </div>
    );
}

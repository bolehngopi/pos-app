import AppLayout from '@/layouts/app-layout';
import orders from '@/routes/orders';
import { type BreadcrumbItem } from '@/types';
import { PropsWithChildren } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: orders.index().url,
    },
];

export default function DashboardLayout({ children }: PropsWithChildren) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            {children}
        </AppLayout>
    );
}

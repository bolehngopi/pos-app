import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency } from '@/lib/utils';
import {
    type BreadcrumbItem,
    type Order,
    type SharedData,
} from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ReceiptText } from 'lucide-react';
import { useMemo } from 'react';

const statusLabelMap: Record<string, string> = {
    pending: 'Pending',
    completed: 'Completed',
    canceled: 'Canceled',
    refunded: 'Refunded',
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
});

const formatDateTime = (value: string) => dateFormatter.format(new Date(value));

type OrderShowPageProps = SharedData & {
    order: Order;
};

export default function OrderShowPage() {
    const { props } = usePage<OrderShowPageProps>();
    const order = props.order;
    const items = order.order_items ?? [];
    const payments = order.payments ?? [];

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Orders', href: '/orders' },
        { title: order.reference_number, href: `/orders/${order.id}` },
    ];

    const subtotal = useMemo(
        () =>
            items.reduce(
                (sum, item) => sum + Number(item.price ?? 0) * Number(item.quantity ?? 0),
                0,
            ),
        [items],
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Order ${order.reference_number}`} />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
                            Order #{order.reference_number}
                        </p>
                        <h1 className="text-2xl font-bold">Order details</h1>
                        <p className="text-sm text-muted-foreground">
                            Placed on {formatDateTime(order.created_at)}
                        </p>
                    </div>
                    <Button variant="outline" asChild>
                        <Link href="/orders" className="gap-2">
                            <ArrowLeft className="size-4" /> Back to orders
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Overview</CardTitle>
                            <CardDescription>Core information about this order.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span>Status</span>
                                <Badge variant={order.status === 'completed' ? 'secondary' : 'outline'}>
                                    {statusLabelMap[order.status] ?? order.status}
                                </Badge>
                            </div>
                            <div className="flex justify-between">
                                <span>Reference</span>
                                <span className="font-medium">{order.reference_number}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Placed</span>
                                <span>{formatDateTime(order.created_at)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Cashier</span>
                                <span>{order.cashier?.name ?? '—'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Customer</span>
                                <span>
                                    {order.customer_name ?? 'Walk-in'}
                                    {order.customer_email ? (
                                        <span className="block text-xs text-muted-foreground">
                                            {order.customer_email}
                                        </span>
                                    ) : null}
                                </span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Payment recap</CardTitle>
                            <CardDescription>Amounts captured for this transaction.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span>{formatCurrency(subtotal)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Tax & adjustments</span>
                                <span>{formatCurrency(order.total_amount - subtotal)}</span>
                            </div>
                            <Separator />
                            <div className="flex justify-between text-base font-semibold">
                                <span>Total collected</span>
                                <span>{formatCurrency(order.total_amount)}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Line items</CardTitle>
                        <CardDescription>Products, variants, and modifiers included in this order.</CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        {items.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                No items recorded for this order.
                            </p>
                        ) : (
                            <table className="min-w-full divide-y divide-border text-sm">
                                <thead>
                                    <tr className="text-left text-muted-foreground">
                                        <th className="py-3 pr-4 font-medium">Product</th>
                                        <th className="py-3 pr-4 font-medium">Modifiers</th>
                                        <th className="py-3 pr-4 font-medium">Qty</th>
                                        <th className="py-3 pr-4 font-medium">Unit price</th>
                                        <th className="py-3 pr-4 font-medium">Line total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {items.map((item) => {
                                        const lineTotal = Number(item.price ?? 0) * Number(item.quantity ?? 0);
                                        return (
                                            <tr key={item.id}>
                                                <td className="py-3 pr-4">
                                                    <p className="font-medium">{item.product?.name ?? 'Product removed'}</p>
                                                    {item.variant ? (
                                                        <p className="text-xs text-muted-foreground">{item.variant.name}</p>
                                                    ) : null}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {item.modifiers?.length ? (
                                                        <ul className="list-disc pl-4 text-xs text-muted-foreground">
                                                            {item.modifiers.map((modifier) => (
                                                                <li key={`${modifier.id}-${item.id}`}>
                                                                    {modifier.name}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3 pr-4">{item.quantity}</td>
                                                <td className="py-3 pr-4">{formatCurrency(Number(item.price ?? 0))}</td>
                                                <td className="py-3 pr-4 font-semibold">{formatCurrency(lineTotal)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>Payment activity</CardTitle>
                                <CardDescription>Gateway responses and manual settlements.</CardDescription>
                            </div>
                            <ReceiptText className="size-5 text-muted-foreground" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        {payments.length === 0 ? (
                            <p className="py-4 text-sm text-muted-foreground">
                                No payment records captured for this order.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {payments.map((payment) => (
                                    <div
                                        key={payment.id}
                                        className="rounded-xl border p-4 text-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="font-semibold">
                                                    {payment.provider ?? 'Manual'} · {payment.payment_channel ?? 'N/A'}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    Status: {payment.status}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-base font-bold">
                                                    {formatCurrency(payment.amount ?? 0)}
                                                </p>
                                                {payment.paid_at ? (
                                                    <p className="text-xs text-muted-foreground">
                                                        Paid {formatDateTime(payment.paid_at)}
                                                    </p>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

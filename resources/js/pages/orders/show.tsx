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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency } from '@/lib/utils';
import {
    type BreadcrumbItem,
    type Order,
    type SharedData,
} from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Download, ReceiptText } from 'lucide-react';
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

    const totalItems = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.quantity ?? 0), 0),
        [items],
    );

    const paymentRows = useMemo(() => {
        if (!payments.length) {
            return [];
        }

        return payments.map((payment) => {
            const metadata = (payment.metadata ?? {}) as {
                amount_due?: number;
                change?: number;
            };

            const amountReceivedRaw =
                typeof payment.amount_received === 'number'
                    ? payment.amount_received / 100
                    : Number(payment.amount ?? 0);

            const amountDue = typeof metadata.amount_due === 'number'
                ? metadata.amount_due
                : order.total_amount;

            const change = typeof metadata.change === 'number'
                ? metadata.change
                : Math.max(amountReceivedRaw - amountDue, 0);

            return {
                id: payment.id,
                method: payment.payment_method_type ?? payment.payment_channel ?? 'Manual',
                provider: payment.provider ?? 'Manual',
                channel: payment.payment_channel ?? '—',
                status: payment.status,
                paid_at: payment.paid_at ? formatDateTime(payment.paid_at) : null,
                amount_due: amountDue,
                amount_received: amountReceivedRaw,
                change,
            };
        });
    }, [payments, order.total_amount]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Order ${order.reference_number}`} />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">
                            Order #{order.reference_number}
                        </p>
                        <h1 className="text-2xl font-bold">Order details</h1>
                        <p className="text-sm text-muted-foreground">
                            Placed on {formatDateTime(order.created_at)}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/orders" className="gap-2">
                                <ArrowLeft className="size-4" /> Back to orders
                            </Link>
                        </Button>

                        <Button variant="secondary" asChild>
                            <a
                                href={`/pos/orders/${order.id}/receipt`}
                                target="_blank"
                                rel="noreferrer"
                                download
                                className="gap-2"
                            >
                                <Download className="size-4" /> Download receipt
                            </a>
                        </Button>
                    </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                    {[{
                        label: 'Total collected',
                        value: formatCurrency(order.total_amount),
                    },
                    {
                        label: 'Items',
                        value: `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`,
                    },
                    {
                        label: 'Tax & adjustments',
                        value: formatCurrency(Math.max(order.total_amount - subtotal, 0)),
                    },
                    {
                        label: 'Payments',
                        value: paymentRows.length ? `${paymentRows.length} captured` : 'No records',
                    }].map((metric) => (
                        <Card key={metric.label}>
                            <CardContent className="space-y-1 p-4">
                                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                                    {metric.label}
                                </p>
                                <p className="text-xl font-semibold">{metric.value}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <CardTitle>Order overview</CardTitle>
                                <CardDescription>Core information about the transaction.</CardDescription>
                            </div>
                            <Badge variant={order.status === 'completed' ? 'secondary' : 'outline'}>
                                {statusLabelMap[order.status] ?? order.status}
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="space-y-2 text-sm">
                                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Reference</p>
                                    <p className="font-medium">{order.reference_number}</p>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Cashier</p>
                                    <p>{order.cashier?.name ?? '—'}</p>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Placed</p>
                                    <p>{formatDateTime(order.created_at)}</p>
                                </div>
                                <div className="space-y-2 text-sm">
                                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Customer</p>
                                    <div>
                                        <p>{order.customer_name ?? 'Walk-in'}</p>
                                        {order.customer_email ? (
                                            <p className="text-xs text-muted-foreground">{order.customer_email}</p>
                                        ) : null}
                                    </div>
                                </div>
                            </div>

                            {order.notes ? (
                                <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm">
                                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Notes</p>
                                    <p className="mt-1 whitespace-pre-line">{order.notes}</p>
                                </div>
                            ) : null}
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
                                <span>{formatCurrency(Math.max(order.total_amount - subtotal, 0))}</span>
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
                    <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Line items</CardTitle>
                            <CardDescription>Products, variants, and modifiers included in this order.</CardDescription>
                        </div>
                        <Badge variant="outline">{totalItems} {totalItems === 1 ? 'item' : 'items'}</Badge>
                    </CardHeader>
                    <CardContent>
                        {items.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                No items recorded for this order.
                            </p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Product</TableHead>
                                        <TableHead>Modifiers</TableHead>
                                        <TableHead className="text-right">Qty</TableHead>
                                        <TableHead className="text-right">Unit price</TableHead>
                                        <TableHead className="text-right">Line total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map((item) => {
                                        const lineTotal = Number(item.price ?? 0) * Number(item.quantity ?? 0);
                                        return (
                                            <TableRow key={item.id}>
                                                <TableCell>
                                                    <p className="font-medium">{item.product?.name ?? 'Product removed'}</p>
                                                    {item.variant ? (
                                                        <p className="text-xs text-muted-foreground">{item.variant.name}</p>
                                                    ) : null}
                                                </TableCell>
                                                <TableCell>
                                                    {item.modifiers?.length ? (
                                                        <ul className="list-disc pl-4 text-xs text-muted-foreground">
                                                            {item.modifiers.map((modifier) => (
                                                                <li key={`${modifier.id}-${item.id}`}>{modifier.name}</li>
                                                            ))}
                                                        </ul>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">—</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">{item.quantity}</TableCell>
                                                <TableCell className="text-right">{formatCurrency(Number(item.price ?? 0))}</TableCell>
                                                <TableCell className="text-right font-semibold">{formatCurrency(lineTotal)}</TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle>Payment activity</CardTitle>
                            <CardDescription>Gateway responses and manual settlements.</CardDescription>
                        </div>
                        <ReceiptText className="size-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {paymentRows.length === 0 ? (
                            <p className="py-4 text-sm text-muted-foreground">
                                No payment records captured for this order.
                            </p>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Method</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Due</TableHead>
                                        <TableHead className="text-right">Received</TableHead>
                                        <TableHead className="text-right">Change</TableHead>
                                        <TableHead className="text-right">Captured at</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paymentRows.map((payment) => (
                                        <TableRow key={payment.id}>
                                            <TableCell>
                                                <div className="font-medium">{payment.method}</div>
                                                <p className="text-xs text-muted-foreground">
                                                    {payment.provider} · {payment.channel}
                                                </p>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={payment.status === 'paid' ? 'secondary' : 'outline'}>
                                                    {payment.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">{formatCurrency(payment.amount_due)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(payment.amount_received)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(Math.max(payment.change, 0))}</TableCell>
                                            <TableCell className="text-right text-xs text-muted-foreground">
                                                {payment.paid_at ?? '—'}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

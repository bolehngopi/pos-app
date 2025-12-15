import { AppContent } from '@/components/app-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';

const statusLabelMap: Record<string, string> = {
    pending: 'Pending',
    completed: 'Ready for pickup',
    canceled: 'Canceled',
    refunded: 'Refunded',
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
});

const formatDateTime = (value?: string | null) =>
    value ? dateFormatter.format(new Date(value)) : null;

const getImage = (image?: string | null, seed?: number | string) =>
    image ?? `${FALLBACK_IMAGE}&sig=${seed ?? 'self-order-order'}`;

type OrderItemPayload = {
    id: number;
    name: string;
    variant?: string | null;
    image?: string | null;
    modifiers: { id: number | null; name: string; price: number }[];
    quantity: number;
    unit_price: number;
    line_total: number;
    notes?: string | null;
};

type OrderSummaryPayload = {
    subtotal: number;
    tax: number;
    total: number;
};

type OrderPayload = {
    reference_number: string;
    status: string;
    customer_name?: string | null;
    customer_email?: string | null;
    notes?: string | null;
    total_amount: number;
    created_at?: string | null;
    items: OrderItemPayload[];
    summary: OrderSummaryPayload;
};

type SelfOrderOrderPageProps = SharedData & {
    order: OrderPayload;
    paymentMethod?: string | null;
};

export default function SelfOrderOrderPage() {
    const { props } = usePage<SelfOrderOrderPageProps>();
    const order = props.order;
    const items = order.items ?? [];
    const summary = order.summary;
    const paymentMethod = props.paymentMethod ?? 'Pay at pickup';
    const placedAt = formatDateTime(order.created_at);
    const receiptDownloadUrl = `/self-order/orders/${order.reference_number}/receipt`;

    return (
        <>
            <Head title={`Order ${order.reference_number}`} />
            <AppContent className="min-h-screen bg-muted/40 px-4 py-10 sm:px-6 lg:px-8">
                <div className="mx-auto w-full max-w-5xl space-y-8 lg:space-y-10">
                    <div className="space-y-4 text-center lg:text-left">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                                Order #{order.reference_number}
                            </p>
                            <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">
                                Your pickup ticket
                            </h1>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Show this screen at the counter so we can match your reference number.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3 text-sm lg:justify-start">
                            <Badge variant="secondary">
                                {statusLabelMap[order.status] ?? order.status}
                            </Badge>
                            {placedAt ? (
                                <span className="text-muted-foreground">Placed {placedAt}</span>
                            ) : null}
                        </div>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_360px] lg:items-start lg:gap-8">
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Guest & payment</CardTitle>
                                    <CardDescription>
                                        Contact details help us confirm ownership of the ticket.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                        <span className="text-muted-foreground">Name</span>
                                        <span className="font-medium">{order.customer_name ?? 'Walk-in guest'}</span>
                                    </div>
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                        <span className="text-muted-foreground">Email</span>
                                        <span className="text-sm font-medium text-muted-foreground">
                                            {order.customer_email ?? 'Not provided'}
                                        </span>
                                    </div>
                                    <Separator />
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                        <span className="text-muted-foreground">Payment</span>
                                        <span className="font-medium">{paymentMethod}</span>
                                    </div>
                                </CardContent>
                            </Card>

                            {order.notes ? (
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Order note</CardTitle>
                                        <CardDescription>We will route this note to the barista.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground">{order.notes}</p>
                                    </CardContent>
                                </Card>
                            ) : null}

                            <Card>
                                <CardHeader>
                                    <CardTitle>Items ordered</CardTitle>
                                    <CardDescription>Each drink and pastry in this ticket.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {items.length === 0 ? (
                                        <p className="text-center text-sm text-muted-foreground">
                                            No items recorded for this order.
                                        </p>
                                    ) : (
                                        items.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex flex-col gap-4 rounded-2xl border bg-background/60 p-4 md:flex-row"
                                            >
                                                <div className="h-24 w-full overflow-hidden rounded-xl sm:h-28 md:h-32 md:w-32">
                                                    <img
                                                        src={getImage(item.image, item.id)}
                                                        alt={item.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                                <div className="flex-1 space-y-2">
                                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                                        <div>
                                                            <p className="text-base font-semibold">{item.name}</p>
                                                            {item.variant ? (
                                                                <p className="text-xs text-muted-foreground">{item.variant}</p>
                                                            ) : null}
                                                            {item.modifiers.length ? (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {item.modifiers.map((modifier) => modifier.name).join(' · ')}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                        <div className="text-right text-sm font-semibold">
                                                            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                                                                Qty {item.quantity}
                                                            </p>
                                                            <p>{formatCurrency(item.line_total)}</p>
                                                        </div>
                                                    </div>
                                                    {item.notes ? (
                                                        <div className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
                                                            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
                                                                Item note:
                                                            </span>{' '}
                                                            {item.notes}
                                                        </div>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        <div className="space-y-4 lg:sticky lg:top-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Order total</CardTitle>
                                    <CardDescription>Taxes are estimated.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 text-sm">
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span>Subtotal</span>
                                            <span>{formatCurrency(summary.subtotal)}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span>Tax</span>
                                            <span>{formatCurrency(summary.tax)}</span>
                                        </div>
                                        <Separator />
                                        <div className="flex items-center justify-between text-base font-semibold">
                                            <span>Total due</span>
                                            <span>{formatCurrency(summary.total)}</span>
                                        </div>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Keep this page open so we can confirm the ticket number at pickup.
                                    </p>
                                </CardContent>
                            </Card>
                            <Button asChild variant="secondary" className="w-full">
                                <a
                                    href={receiptDownloadUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Download receipt (PDF)
                                </a>
                            </Button>
                            <Button asChild size="lg" className="w-full">
                                <Link href="/self-order">Start a new order</Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </AppContent>
        </>
    );
}

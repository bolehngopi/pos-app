import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency } from '@/lib/utils';
import {
    type BreadcrumbItem,
    type Order,
    type SharedData,
} from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarRange,
    ClipboardList,
    DollarSign,
    ListChecks,
} from 'lucide-react';
import {
    type ComponentType,
    type FormEvent,
    useEffect,
    useMemo,
    useState,
} from 'react';

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Paginated<T> = {
    data: T[];
    links: PaginationLink[];
    meta?: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
    };
    from?: number | null;
    to?: number | null;
    total?: number;
};

type StatusOption = {
    value: string;
    label: string;
};

type SummaryStats = {
    total_orders: number;
    total_amount: number;
    average_order_value: number;
    pending_orders: number;
};

type OrdersPageProps = SharedData & {
    orders: Paginated<Order>;
    filters: {
        search: string | null;
        status: string | null;
        from: string | null;
        to: string | null;
    };
    summary: SummaryStats;
    statuses: StatusOption[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Orders', href: '/orders' },
];

const statusFallbackLabels: Record<string, string> = {
    pending: 'Pending',
    completed: 'Completed',
    canceled: 'Canceled',
    refunded: 'Refunded',
};

export default function OrdersIndex() {
    const { props } = usePage<OrdersPageProps>();
    const { orders, filters, summary, statuses } = props;

    const paginationStats = useMemo(
        () => ({
            from: orders.meta?.from ?? orders.from ?? 0,
            to: orders.meta?.to ?? orders.to ?? 0,
            total: orders.meta?.total ?? orders.total ?? 0,
        }),
        [orders],
    );

    const statusOptions = useMemo<StatusOption[]>(
        () => [{ value: 'all', label: 'All statuses' }, ...(statuses ?? [])],
        [statuses],
    );

    const statusLabelMap = useMemo(() => {
        return statusOptions.reduce<Record<string, string>>((map, option) => {
            map[option.value] = option.label;
            return map;
        }, { ...statusFallbackLabels });
    }, [statusOptions]);

    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? 'all');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');

    useEffect(() => {
        setSearch(filters.search ?? '');
        setStatus(filters.status ?? 'all');
        setFrom(filters.from ?? '');
        setTo(filters.to ?? '');
    }, [filters]);

    const hasFilters = useMemo(
        () => Boolean(search || from || to || (status && status !== 'all')),
        [search, status, from, to],
    );

    const applyFilters = () => {
        router.get(
            '/orders',
            {
                search: search || undefined,
                status: status !== 'all' ? status : undefined,
                from: from || undefined,
                to: to || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        applyFilters();
    };

    const handleReset = () => {
        setSearch('');
        setStatus('all');
        setFrom('');
        setTo('');
        router.get(
            '/orders',
            {},
            { preserveScroll: true, preserveState: true, replace: true },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Orders" />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Orders</h1>
                        <p className="text-sm text-muted-foreground">
                            Track every transaction, review statuses, and drill into the details.
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        title="Total orders"
                        icon={ListChecks}
                        value={summary.total_orders.toLocaleString()}
                        helper="All filtered orders"
                    />
                    <SummaryCard
                        title="Gross sales"
                        icon={DollarSign}
                        value={formatCurrency(summary.total_amount)}
                        helper="Sum of total amounts"
                    />
                    <SummaryCard
                        title="Avg. order value"
                        icon={ClipboardList}
                        value={formatCurrency(summary.average_order_value)}
                        helper="Average per ticket"
                    />
                    <SummaryCard
                        title="Pending"
                        icon={CalendarRange}
                        value={summary.pending_orders.toLocaleString()}
                        helper="Awaiting completion"
                    />
                </div>

                <Card>
                    <CardHeader className="space-y-1">
                        <CardTitle>Search & filter</CardTitle>
                        <CardDescription>Find orders by reference, customer, date, or status.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form className="grid gap-4 lg:grid-cols-5" onSubmit={handleSubmit}>
                            <div className="grid gap-2 lg:col-span-2">
                                <Label htmlFor="order-search">Search</Label>
                                <Input
                                    id="order-search"
                                    placeholder="Reference, customer, cashier"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="order-status">Status</Label>
                                <Select value={status} onValueChange={setStatus}>
                                    <SelectTrigger id="order-status">
                                        <SelectValue placeholder="All statuses" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statusOptions.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="from-date">From</Label>
                                <Input
                                    id="from-date"
                                    type="date"
                                    value={from}
                                    onChange={(event) => setFrom(event.target.value)}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="to-date">To</Label>
                                <Input
                                    id="to-date"
                                    type="date"
                                    value={to}
                                    onChange={(event) => setTo(event.target.value)}
                                />
                            </div>
                            <div className="flex items-end gap-2">
                                <Button type="submit" className="flex-1">
                                    Apply filters
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={!hasFilters}
                                    onClick={handleReset}
                                >
                                    Reset
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Order recap</CardTitle>
                        <CardDescription>
                            Showing {paginationStats.from ?? 0}-{paginationStats.to ?? 0} of {paginationStats.total ?? 0} orders.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {orders.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                <ArrowRight className="size-12 text-muted-foreground" />
                                <div>
                                    <p className="text-base font-semibold">No orders found</p>
                                    <p className="text-sm text-muted-foreground">
                                        Adjust your filters or start selling through the POS.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-border text-sm">
                                    <thead>
                                        <tr className="text-left text-muted-foreground">
                                            <th className="py-3 pr-4 font-medium">Reference</th>
                                            <th className="py-3 pr-4 font-medium">Customer</th>
                                            <th className="py-3 pr-4 font-medium">Cashier</th>
                                            <th className="py-3 pr-4 font-medium">Items</th>
                                            <th className="py-3 pr-4 font-medium">Total</th>
                                            <th className="py-3 pr-4 font-medium">Status</th>
                                            <th className="py-3 pr-4 font-medium">Placed</th>
                                            <th className="py-3 text-right font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {orders.data.map((order) => (
                                            <tr key={order.id}>
                                                <td className="py-3 pr-4 font-semibold">
                                                    {order.reference_number}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {order.customer_name ?? 'Walk-in'}
                                                    {order.customer_email ? (
                                                        <p className="text-xs text-muted-foreground">
                                                            {order.customer_email}
                                                        </p>
                                                    ) : null}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {order.cashier?.name ?? '—'}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {order.order_items_count ?? order.order_items?.length ?? 0}
                                                </td>
                                                <td className="py-3 pr-4 font-semibold">
                                                    {formatCurrency(order.total_amount)}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <Badge variant={order.status === 'completed' ? 'secondary' : 'outline'}>
                                                        {statusLabelMap[order.status] ?? order.status}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 pr-4 text-sm text-muted-foreground">
                                                    {formatDateTime(order.created_at)}
                                                </td>
                                                <td className="py-3 text-right">
                                                    <Button asChild size="sm" variant="ghost">
                                                        <Link href={`/orders/${order.id}`} className="gap-1">
                                                            View
                                                            <ArrowRight className="size-4" />
                                                        </Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {orders.data.length > 0 ? (
                            <Pagination links={orders.links} />
                        ) : null}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

function SummaryCard({
    title,
    icon: Icon,
    value,
    helper,
}: {
    title: string;
    icon: ComponentType<{ className?: string }>;
    value: string;
    helper: string;
}) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-xs text-muted-foreground">{helper}</p>
            </CardContent>
        </Card>
    );
}

function Pagination({ links }: { links: PaginationLink[] }) {
    if (!links.length) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {links.map((link, index) => {
                const label = link.label
                    .replace('&laquo;', '«')
                    .replace('&raquo;', '»')
                    .replace('&nbsp;', '');

                return (
                    <Button
                        key={`${label}-${index}`}
                        variant={link.active ? 'default' : 'outline'}
                        size="sm"
                        disabled={!link.url}
                        onClick={() => link.url && router.visit(link.url)}
                    >
                        {label}
                    </Button>
                );
            })}
        </div>
    );
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
});

const formatDateTime = (value: string) => dateFormatter.format(new Date(value));

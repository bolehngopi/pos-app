import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
    type Category,
    type Product,
    type SharedData,
} from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';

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

type ProductsPageProps = SharedData & {
    products: Paginated<Product>;
    categories: Pick<Category, 'id' | 'name'>[];
    filters: {
        search: string | null;
        category_id: number | null;
        status: 'all' | 'active' | 'inactive';
    };
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Products',
        href: '/products',
    },
];

const parsePrice = (value: unknown) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

export default function ProductsIndex() {
    const { props } = usePage<ProductsPageProps>();
    const { products, categories, filters } = props;

    const paginationStats = useMemo(
        () => ({
            from: products.meta?.from ?? products.from ?? 0,
            to: products.meta?.to ?? products.to ?? 0,
            total: products.meta?.total ?? products.total ?? 0,
        }),
        [products],
    );

    const [search, setSearch] = useState(filters.search ?? '');
    const [categoryId, setCategoryId] = useState(
        filters.category_id ? String(filters.category_id) : 'all',
    );
    const [status, setStatus] = useState<'all' | 'active' | 'inactive'>(
        filters.status ?? 'all',
    );
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    useEffect(() => {
        setSearch(filters.search ?? '');
        setCategoryId(filters.category_id ? String(filters.category_id) : 'all');
        setStatus((filters.status ?? 'all') as 'all' | 'active' | 'inactive');
    }, [filters]);

    const hasFilters = useMemo(
        () =>
            Boolean(
                search ||
                    (categoryId && categoryId !== 'all') ||
                    (status && status !== 'all'),
            ),
        [search, categoryId, status],
    );

    const applyFilters = () => {
        router.get(
            '/products',
            {
                search: search || undefined,
                category_id:
                    categoryId === 'all' ? undefined : Number(categoryId),
                status: status !== 'all' ? status : undefined,
            },
            {
                preserveScroll: true,
                preserveState: true,
                replace: true,
            },
        );
    };

    const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        applyFilters();
    };

    const handleClear = () => {
        setSearch('');
        setCategoryId('all');
        setStatus('all');
        router.get(
            '/products',
            {},
            { replace: true, preserveScroll: true, preserveState: true },
        );
    };

    const handleDeleteRequest = (product: Product) => {
        setDeleteTarget(product);
        setIsDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deleteTarget) {
            return;
        }

        router.delete(`/products/${deleteTarget.id}`, {
            preserveScroll: true,
            onStart: () => setDeleteProcessing(true),
            onFinish: () => {
                setDeleteProcessing(false);
                setIsDeleteDialogOpen(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Products" />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Products</h1>
                        <p className="text-sm text-muted-foreground">
                            Manage the menu items shown in the POS terminal.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/products/create">
                            <Plus className="mr-2 size-4" /> Add product
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader className="space-y-1">
                        <CardTitle>Search & filter</CardTitle>
                        <CardDescription>
                            Narrow the list by name, category, or status.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            className="grid gap-4 md:grid-cols-4"
                            onSubmit={handleFilterSubmit}
                        >
                            <div className="grid gap-2 md:col-span-2">
                                <Label htmlFor="search">Search</Label>
                                <Input
                                    id="search"
                                    value={search}
                                    placeholder="Latte, sandwich, ..."
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="category-filter">Category</Label>
                                <Select
                                    value={categoryId}
                                    onValueChange={(value) =>
                                        setCategoryId(value)
                                    }
                                >
                                    <SelectTrigger id="category-filter">
                                        <SelectValue placeholder="All categories" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            All categories
                                        </SelectItem>
                                        {categories.map((category) => (
                                            <SelectItem
                                                key={category.id}
                                                value={String(category.id)}
                                            >
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="status-filter">Status</Label>
                                <Select
                                    value={status}
                                    onValueChange={(value) =>
                                        setStatus(
                                            value as 'all' | 'active' | 'inactive',
                                        )
                                    }
                                >
                                    <SelectTrigger id="status-filter">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All</SelectItem>
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="inactive">
                                            Inactive
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-end gap-2">
                                <Button type="submit" className="flex-1">
                                    Apply filters
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={!hasFilters}
                                    onClick={handleClear}
                                >
                                    Reset
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Product list</CardTitle>
                        <CardDescription>
                            Showing {paginationStats.from ?? 0}-
                            {paginationStats.to ?? 0} of {paginationStats.total ?? 0}{' '}
                            items.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {products.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                <Package className="size-12 text-muted-foreground" />
                                <div>
                                    <p className="text-base font-semibold">
                                        No products found
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Adjust the filters or add your first product.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-border text-sm">
                                    <thead>
                                        <tr className="text-left text-muted-foreground">
                                            <th className="py-3 pr-4 font-medium">
                                                Product
                                            </th>
                                            <th className="py-3 pr-4 font-medium">
                                                Category
                                            </th>
                                            <th className="py-3 pr-4 font-medium">
                                                Price
                                            </th>
                                            <th className="py-3 pr-4 font-medium">
                                                Stock
                                            </th>
                                            <th className="py-3 pr-4 font-medium">
                                                Status
                                            </th>
                                            <th className="py-3 text-right font-medium">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border text-foreground">
                                        {products.data.map((product) => (
                                            <tr key={product.id}>
                                                <td className="py-3 pr-4">
                                                    <div>
                                                        <p className="font-medium">
                                                            {product.name}
                                                        </p>
                                                        {product.description && (
                                                            <p className="text-xs text-muted-foreground">
                                                                {product.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {product.category?.name ?? '—'}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {formatCurrency(
                                                        parsePrice(
                                                            product.price,
                                                        ),
                                                    )}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    {product.stock_quantity ?? 0}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <Badge
                                                        variant={
                                                            product.is_active
                                                                ? 'secondary'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {product.is_active
                                                            ? 'Active'
                                                            : 'Inactive'}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            asChild
                                                            size="icon"
                                                            variant="ghost"
                                                        >
                                                            <Link
                                                                href={`/products/${product.id}/edit`}
                                                                title="Edit"
                                                            >
                                                                <Pencil className="size-4" />
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            onClick={() =>
                                                                handleDeleteRequest(
                                                                    product,
                                                                )
                                                            }
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {products.data.length > 0 && (
                            <Pagination links={products.links} />
                        )}
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={isDeleteDialogOpen}
                onOpenChange={(open) => {
                    setIsDeleteDialogOpen(open);
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete product</DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. {deleteTarget?.name ?? 'This product'} will be
                            removed from the POS and order builder.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex flex-col gap-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setIsDeleteDialogOpen(false);
                                setDeleteTarget(null);
                            }}
                            disabled={deleteProcessing}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            disabled={deleteProcessing}
                        >
                            {deleteProcessing ? 'Deleting…' : 'Delete product'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

function Pagination({ links }: { links: PaginationLink[] }) {
    if (links.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {links.map((link) => (
                link.url ? (
                    <Link
                        key={`${link.label}-${link.url}`}
                        href={link.url}
                        preserveScroll
                        className={`rounded-md border px-3 py-1 text-sm transition-colors ${
                            link.active
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border text-muted-foreground hover:border-primary'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ) : (
                    <span
                        key={`${link.label}-disabled`}
                        className="rounded-md border border-dashed px-3 py-1 text-sm text-muted-foreground"
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                )
            ))}
        </div>
    );
}

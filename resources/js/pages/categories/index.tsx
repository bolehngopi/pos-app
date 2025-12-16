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
import {
    type BreadcrumbItem,
    type Category,
    type SharedData,
} from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Folder, Pencil, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';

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

type CategoriesPageProps = SharedData & {
    categories: Paginated<Category>;
    filters: {
        search: string | null;
        status: 'all' | 'active' | 'inactive';
    };
};

type StatusFilter = 'all' | 'active' | 'inactive';

type FilterPayload = {
    search?: string;
    status?: Exclude<StatusFilter, 'all'>;
};

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Categories',
        href: '/categories',
    },
];

export default function CategoriesIndex() {
    const { props } = usePage<CategoriesPageProps>();
    const { categories, filters } = props;
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const paginationStats = useMemo(
        () => ({
            from: categories.meta?.from ?? categories.from ?? 0,
            to: categories.meta?.to ?? categories.to ?? 0,
            total: categories.meta?.total ?? categories.total ?? 0,
        }),
        [categories],
    );

    const defaultStatus = (filters.status ?? 'all') as StatusFilter;
    const filtersKey = `${filters.search ?? ''}-${defaultStatus}`;

    const applyFilters = (payload: FilterPayload) => {
        router.get(
            '/categories',
            payload,
            {
                preserveScroll: true,
                preserveState: true,
                replace: true,
            },
        );
    };

    const resetFilters = () => {
        router.get(
            '/categories',
            {},
            { preserveScroll: true, preserveState: true, replace: true },
        );
    };

    const handleDeleteRequest = (category: Category) => {
        setDeleteTarget(category);
        setIsDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deleteTarget) {
            return;
        }

        router.delete(`/categories/${deleteTarget.id}`, {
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
            <Head title="Categories" />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Categories</h1>
                        <p className="text-sm text-muted-foreground">
                            Organize the menu into sections for POS and self-order.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/categories/create">
                            <Plus className="mr-2 size-4" /> Add category
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader className="space-y-1">
                        <CardTitle>Search & filter</CardTitle>
                        <CardDescription>Find categories by name or status.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <CategoryFilters
                            key={filtersKey}
                            defaultSearch={filters.search ?? ''}
                            defaultStatus={defaultStatus}
                            onApply={applyFilters}
                            onReset={resetFilters}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Category list</CardTitle>
                        <CardDescription>
                            Showing {paginationStats.from ?? 0}-
                            {paginationStats.to ?? 0} of {paginationStats.total ?? 0} entries.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {categories.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                <Folder className="size-12 text-muted-foreground" />
                                <div>
                                    <p className="text-base font-semibold">No categories found</p>
                                    <p className="text-sm text-muted-foreground">
                                        Adjust the filters or create a new category.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-border text-sm">
                                    <thead>
                                        <tr className="text-left text-muted-foreground">
                                            <th className="py-3 pr-4 font-medium">Category</th>
                                            <th className="py-3 pr-4 font-medium">Slug</th>
                                            <th className="py-3 pr-4 font-medium">Products</th>
                                            <th className="py-3 pr-4 font-medium">Status</th>
                                            <th className="py-3 text-right font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border text-foreground">
                                        {categories.data.map((category) => (
                                            <tr key={category.id}>
                                                <td className="py-3 pr-4">
                                                    <div>
                                                        <p className="font-medium">{category.name}</p>
                                                        {category.description ? (
                                                            <p className="text-xs text-muted-foreground">
                                                                {category.description}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </td>
                                                <td className="py-3 pr-4">{category.slug}</td>
                                                <td className="py-3 pr-4">
                                                    {category.products_count ?? 0}
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <Badge variant={category.is_active ? 'secondary' : 'outline'}>
                                                        {category.is_active ? 'Active' : 'Inactive'}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button asChild size="icon" variant="ghost">
                                                            <Link href={`/categories/${category.id}/edit`} title="Edit">
                                                                <Pencil className="size-4" />
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="ghost"
                                                            onClick={() =>
                                                                handleDeleteRequest(
                                                                    category,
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

                        {categories.data.length > 0 && (
                            <Pagination links={categories.links} />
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
                        <DialogTitle>Delete category</DialogTitle>
                        <DialogDescription>
                            Deleting {deleteTarget?.name ?? 'this category'} removes it from filters and menus.
                            Products will remain but lose their category association until updated.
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
                            {deleteProcessing ? 'Deleting…' : 'Delete category'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

type CategoryFiltersProps = {
    defaultSearch: string;
    defaultStatus: StatusFilter;
    onApply: (payload: FilterPayload) => void;
    onReset: () => void;
};

function CategoryFilters({ defaultSearch, defaultStatus, onApply, onReset }: CategoryFiltersProps) {
    const [search, setSearch] = useState(defaultSearch);
    const [status, setStatus] = useState<StatusFilter>(defaultStatus);

    const hasFilters = Boolean(search || (status && status !== 'all'));

    const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onApply({
            search: search || undefined,
            status: status !== 'all' ? status : undefined,
        });
    };

    const handleClear = () => {
        setSearch('');
        setStatus('all');
        onReset();
    };

    return (
        <form className="grid gap-4 md:grid-cols-3" onSubmit={handleFilterSubmit}>
            <div className="grid gap-2 md:col-span-2">
                <Label htmlFor="search">Search</Label>
                <Input
                    id="search"
                    value={search}
                    placeholder="Breakfast, drinks, ..."
                    onChange={(event) => setSearch(event.target.value)}
                />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="status-filter">Status</Label>
                <Select
                    value={status}
                    onValueChange={(value) => setStatus(value as StatusFilter)}
                >
                    <SelectTrigger id="status-filter">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex items-end gap-2 md:col-span-3">
                <Button type="submit" className="flex-1">
                    Apply filters
                </Button>
                <Button type="button" variant="outline" disabled={!hasFilters} onClick={handleClear}>
                    Reset
                </Button>
            </div>
        </form>
    );
}

function Pagination({ links }: { links: PaginationLink[] }) {
    if (!links || links.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {links.map((link, index) => (
                <Button
                    key={`${link.label}-${index}`}
                    variant={link.active ? 'secondary' : 'outline'}
                    size="sm"
                    disabled={!link.url}
                    onClick={() => {
                        if (link.url) {
                            router.visit(link.url, {
                                preserveScroll: true,
                                preserveState: true,
                            });
                        }
                    }}
                    dangerouslySetInnerHTML={{ __html: link.label }}
                />
            ))}
        </div>
    );
}

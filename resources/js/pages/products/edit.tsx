import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import {
    type BreadcrumbItem,
    type Category,
    type Product,
    type SharedData,
} from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent, useMemo } from 'react';
import { ProductForm, type ProductFormData } from './product-form';

type EditProductPageProps = SharedData & {
    product: Product;
    categories: Pick<Category, 'id' | 'name'>[];
};

export default function EditProductPage() {
    const { props } = usePage<EditProductPageProps>();
    const categories = useMemo(() => props.categories ?? [], [props.categories]);
    const { product } = props;

    const form = useForm<ProductFormData>({
        name: product.name ?? '',
        category_id: product.category_id,
        price: String(product.price ?? ''),
        stock_quantity: String(product.stock_quantity ?? ''),
        description: product.description ?? '',
        is_active: Boolean(product.is_active),
        variants:
            product.variants?.map((variant) => ({
                id: variant.id,
                clientId: `variant-${variant.id}`,
                name: variant.name ?? '',
                price: variant.price !== undefined && variant.price !== null
                    ? String(variant.price)
                    : '',
            })) ?? [],
        modifiers:
            product.modifiers?.map((modifier) => ({
                id: modifier.id,
                clientId: `modifier-${modifier.id}`,
                name: modifier.name ?? '',
                price: modifier.price !== undefined && modifier.price !== null
                    ? String(modifier.price)
                    : '',
            })) ?? [],
        image: null,
        remove_image: false,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const needsMultipart = form.data.image instanceof File;

        if (needsMultipart) {
            form.transform((data) => ({
                ...data,
                _method: 'put',
            }));

            form.post(`/products/${product.id}`, {
                forceFormData: true,
                onFinish: () => {
                    form.transform((data) => data);
                },
            });

            return;
        }

        form.put(`/products/${product.id}`);
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Products', href: '/products' },
        { title: product.name, href: `/products/${product.id}/edit` },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${product.name}`} />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Edit product</h1>
                        <p className="text-sm text-muted-foreground">
                            Update the details that appear in the POS and order summaries.
                        </p>
                    </div>
                    <Button variant="ghost" asChild>
                        <Link href="/products" className="gap-2">
                            <ArrowLeft className="size-4" /> Back to list
                        </Link>
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Product details</CardTitle>
                            <CardDescription>
                                Edit the main information including name, price, and status.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ProductForm
                                form={form}
                                categories={categories}
                                initialImage={product.image ?? null}
                            />
                        </CardContent>
                    </Card>

                    <div className="flex flex-wrap justify-end gap-3">
                        <Button type="button" variant="outline" asChild>
                            <Link href="/products">Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Save changes
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

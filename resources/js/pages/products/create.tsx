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
    type SharedData,
} from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent, useMemo } from 'react';
import { ProductForm, type ProductFormData } from './product-form';

type CreateProductPageProps = SharedData & {
    categories: Pick<Category, 'id' | 'name'>[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Products', href: '/products' },
    { title: 'New', href: '/products/create' },
];

export default function CreateProductPage() {
    const { props } = usePage<CreateProductPageProps>();
    const categories = useMemo(() => props.categories ?? [], [props.categories]);

    const form = useForm<ProductFormData>({
        name: '',
        category_id: '',
        price: '',
        stock_quantity: '',
        description: '',
        is_active: true,
        variants: [],
        modifiers: [],
        image: null,
        remove_image: false,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const needsMultipart = form.data.image instanceof File;
        form.post('/products', needsMultipart ? { forceFormData: true } : {});
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Add product" />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Add product</h1>
                        <p className="text-sm text-muted-foreground">
                            Set the basic information shown throughout the POS experience.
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
                                Provide the name, price, category, and availability details.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ProductForm form={form} categories={categories} />
                        </CardContent>
                    </Card>

                    <div className="flex flex-wrap justify-end gap-3">
                        <Button type="button" variant="outline" asChild>
                            <Link href="/products">Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Create product
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

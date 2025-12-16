import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Category, type SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent } from 'react';
import { CategoryForm, type CategoryFormData } from './category-form';

type EditCategoryPageProps = SharedData & {
    category: Category;
};

export default function EditCategoryPage() {
    const { props } = usePage<EditCategoryPageProps>();
    const { category } = props;

    const form = useForm<CategoryFormData>({
        name: category.name ?? '',
        slug: category.slug ?? '',
        description: category.description ?? '',
        is_active: Boolean(category.is_active),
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

            form.post(`/categories/${category.id}`, {
                forceFormData: true,
                onFinish: () => {
                    form.transform((data) => data);
                },
            });

            return;
        }

        form.put(`/categories/${category.id}`);
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Categories', href: '/categories' },
        { title: category.name, href: `/categories/${category.id}/edit` },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${category.name}`} />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Edit category</h1>
                        <p className="text-sm text-muted-foreground">
                            Update the information visible in menus and filters.
                        </p>
                    </div>
                    <Button variant="ghost" asChild>
                        <Link href="/categories" className="gap-2">
                            <ArrowLeft className="size-4" /> Back to list
                        </Link>
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Category details</CardTitle>
                            <CardDescription>
                                Adjust the name, slug, status, or image.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CategoryForm form={form} initialImage={category.image ?? null} />
                        </CardContent>
                    </Card>

                    <div className="flex flex-wrap justify-end gap-3">
                        <Button type="button" variant="outline" asChild>
                            <Link href="/categories">Cancel</Link>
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

import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent } from 'react';
import { CategoryForm, type CategoryFormData } from './category-form';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Categories', href: '/categories' },
    { title: 'Create', href: '/categories/create' },
];

export default function CreateCategoryPage() {
    const form = useForm<CategoryFormData>({
        name: '',
        slug: '',
        description: '',
        is_active: true,
        image: null,
        remove_image: false,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const needsMultipart = form.data.image instanceof File;

        if (needsMultipart) {
            form.post('/categories', {
                forceFormData: true,
            });
            return;
        }

        form.post('/categories');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create category" />

            <div className="space-y-6 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold">Create category</h1>
                        <p className="text-sm text-muted-foreground">
                            Group products for easier browsing across the POS.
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
                                Provide the name, slug, and visibility for this category.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <CategoryForm form={form} />
                        </CardContent>
                    </Card>

                    <div className="flex flex-wrap justify-end gap-3">
                        <Button type="button" variant="outline" asChild>
                            <Link href="/categories">Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Save category
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type InertiaFormProps } from '@inertiajs/react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';

export type CategoryFormData = {
    name: string;
    slug: string;
    description: string;
    is_active: boolean;
    image: File | null;
    remove_image: boolean;
    _method?: string;
};

interface CategoryFormProps {
    form: InertiaFormProps<CategoryFormData>;
    initialImage?: string | null;
}

export function CategoryForm({ form, initialImage = null }: CategoryFormProps) {
    const { data, setData, errors } = form;
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const objectUrlRef = useRef<string | null>(null);
    const [preview, setPreview] = useState<string | null>(initialImage);

    useEffect(() => {
        if (!data.image && !data.remove_image) {
            setPreview(initialImage ?? null);
        }
    }, [initialImage, data.image, data.remove_image]);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
            }
        };
    }, []);

    const setPreviewFromFile = (file: File | null, useInitialFallback = true) => {
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
        }

        if (file) {
            const objectUrl = URL.createObjectURL(file);
            objectUrlRef.current = objectUrl;
            setPreview(objectUrl);
        } else {
            setPreview(useInitialFallback ? initialImage ?? null : null);
        }
    };

    const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null;
        setData('image', file);
        setData('remove_image', false);
        setPreviewFromFile(file);
    };

    const handleRemoveImage = () => {
        setData('image', null);
        setData('remove_image', true);
        setPreviewFromFile(null, false);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div className="grid gap-6 p-4">
            <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                    id="name"
                    name="name"
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                    placeholder="Hot Coffee"
                    required
                />
                <InputError message={errors.name} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="slug">
                    Slug{' '}
                    <span className="text-xs text-muted-foreground">(auto generated if left blank)</span>
                </Label>
                <Input
                    id="slug"
                    name="slug"
                    value={data.slug}
                    onChange={(event) => setData('slug', event.target.value)}
                    placeholder="hot-coffee"
                />
                <InputError message={errors.slug} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="description">
                    Description{' '}
                    <span className="text-xs text-muted-foreground">(optional)</span>
                </Label>
                <textarea
                    id="description"
                    name="description"
                    value={data.description ?? ''}
                    onChange={(event) => setData('description', event.target.value)}
                    className="min-h-32 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                    placeholder="Short summary shown in menus."
                />
                <InputError message={errors.description} />
            </div>

            <div className="space-y-3">
                <div>
                    <Label htmlFor="image">Category image</Label>
                    <p className="text-sm text-muted-foreground">
                        Optional square image for menus and POS tiles.
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-[minmax(200px,240px)_1fr] md:items-center">
                    <div className="overflow-hidden rounded-lg border bg-muted/40">
                        {preview ? (
                            <img src={preview} alt="Category preview" className="h-48 w-full object-cover" />
                        ) : (
                            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                                No image selected
                            </div>
                        )}
                    </div>
                    <div className="space-y-3">
                        <Input
                            id="image"
                            name="image"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            ref={fileInputRef}
                            onChange={handleImageChange}
                        />
                        <div className="flex flex-wrap gap-3">
                            <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                                Choose image
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleRemoveImage}
                                disabled={!preview}
                            >
                                Remove image
                            </Button>
                        </div>
                    </div>
                </div>
                <InputError message={errors.image} />
            </div>

            <div className="space-y-2 rounded-lg border border-dashed p-4">
                <div className="flex items-center gap-3">
                    <Checkbox
                        id="is_active"
                        name="is_active"
                        checked={data.is_active}
                        onCheckedChange={(checked) => setData('is_active', checked === true)}
                    />
                    <div>
                        <Label htmlFor="is_active">Active</Label>
                        <p className="text-sm text-muted-foreground">
                            Only active categories show up in the POS and self-order screens.
                        </p>
                    </div>
                </div>
                <InputError message={errors.is_active} />
            </div>
        </div>
    );
}

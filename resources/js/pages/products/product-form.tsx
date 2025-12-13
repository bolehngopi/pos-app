import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { type Category } from '@/types';
import { type InertiaFormProps } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';

const createClientId = () =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2);

export type ProductOptionFormValue = {
    id?: number;
    clientId: string;
    name: string;
    price: string;
};

export type ProductFormData = {
    name: string;
    category_id: number | '';
    price: string;
    stock_quantity: string;
    description: string;
    is_active: boolean;
    variants: ProductOptionFormValue[];
    modifiers: ProductOptionFormValue[];
    image: File | null;
    remove_image: boolean;
    _method?: string;
};

interface ProductFormProps {
    form: InertiaFormProps<ProductFormData>;
    categories: Pick<Category, 'id' | 'name'>[];
    initialImage?: string | null;
}

export function ProductForm({ form, categories, initialImage = null }: ProductFormProps) {
    const { data, setData, errors } = form;

    const variants = data.variants ?? [];
    const modifiers = data.modifiers ?? [];
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const objectUrlRef = useRef<string | null>(null);
    const [preview, setPreview] = useState<string | null>(initialImage ?? null);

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

    const hasVariantErrors = Object.keys(errors).some((key) =>
        key.startsWith('variants'),
    );
    const hasModifierErrors = Object.keys(errors).some((key) =>
        key.startsWith('modifiers'),
    );

    const updateOption = (
        type: 'variants' | 'modifiers',
        index: number,
        field: 'name' | 'price',
        value: string,
    ) => {
        const list = [...(data[type] ?? [])];
        list[index] = {
            ...list[index],
            [field]: value,
        };
        setData(type, list);
    };

    const addOption = (type: 'variants' | 'modifiers') => {
        setData(type, [
            ...(data[type] ?? []),
            {
                clientId: createClientId(),
                name: '',
                price: '',
            },
        ]);
    };

    const removeOption = (type: 'variants' | 'modifiers', index: number) => {
        const list = [...(data[type] ?? [])];
        list.splice(index, 1);
        setData(type, list);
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
                    placeholder="Caramel Latte"
                    required
                />
                <InputError message={errors.name} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="category_id">Category</Label>
                <Select
                    value={
                        data.category_id === ''
                            ? undefined
                            : String(data.category_id)
                    }
                    onValueChange={(value) =>
                        setData('category_id', Number(value))
                    }
                >
                    <SelectTrigger id="category_id">
                        <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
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
                <InputError message={errors.category_id} />
            </div>

            <div className="grid gap-2 md:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="price">Price (IDR)</Label>
                    <Input
                        id="price"
                        name="price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={data.price}
                        onChange={(event) => setData('price', event.target.value)}
                        placeholder="45000"
                    />
                    <InputError message={errors.price} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="stock_quantity">Stock quantity</Label>
                    <Input
                        id="stock_quantity"
                        name="stock_quantity"
                        type="number"
                        min="0"
                        step="1"
                        value={data.stock_quantity}
                        onChange={(event) =>
                            setData('stock_quantity', event.target.value)
                        }
                        placeholder="120"
                    />
                    <InputError message={errors.stock_quantity} />
                </div>
            </div>

            <div className="grid gap-2">
                <Label htmlFor="description">
                    Description{' '}
                    <span className="text-xs text-muted-foreground">
                        (optional)
                    </span>
                </Label>
                <textarea
                    id="description"
                    name="description"
                    value={data.description ?? ''}
                    onChange={(event) =>
                        setData('description', event.target.value)
                    }
                    className="min-h-32 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                    placeholder="Short summary for baristas and receipts"
                />
                <InputError message={errors.description} />
            </div>

            <div className="space-y-3">
                <div>
                    <Label htmlFor="image">Product image</Label>
                    <p className="text-sm text-muted-foreground">
                        Upload a square photo for menus and receipts.
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-[minmax(200px,240px)_1fr] md:items-center">
                    <div className="overflow-hidden rounded-lg border bg-muted/40">
                        {preview ? (
                            <img
                                src={preview}
                                alt="Product preview"
                                className="h-48 w-full object-cover"
                            />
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
                        onCheckedChange={(checked) =>
                            setData('is_active', checked === true)
                        }
                    />
                    <div>
                        <Label htmlFor="is_active">Active</Label>
                        <p className="text-sm text-muted-foreground">
                            Only active products are shown in the POS.
                        </p>
                    </div>
                </div>
                <InputError message={errors.is_active} />
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <Label>Variants</Label>
                        <p className="text-sm text-muted-foreground">
                            Optional sizes or options that add to the price.
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addOption('variants')}
                    >
                        <Plus className="mr-2 size-4" /> Add variant
                    </Button>
                </div>
                <div className="space-y-3">
                    {variants.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No variants yet. Add sizes like “Medium” or “Large”.
                        </p>
                    )}
                    {variants.map((variant, index) => (
                        <div
                            key={variant.clientId ?? `${variant.id}-${index}`}
                            className="grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_minmax(120px,180px)_auto]"
                        >
                            <Input
                                placeholder="Variant name"
                                value={variant.name}
                                onChange={(event) =>
                                    updateOption(
                                        'variants',
                                        index,
                                        'name',
                                        event.target.value,
                                    )
                                }
                            />
                            <Input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0"
                                value={variant.price}
                                onChange={(event) =>
                                    updateOption(
                                        'variants',
                                        index,
                                        'price',
                                        event.target.value,
                                    )
                                }
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeOption('variants', index)}
                            >
                                <Trash2 className="size-4" />
                                <span className="sr-only">Remove variant</span>
                            </Button>
                        </div>
                    ))}
                </div>
                {hasVariantErrors && (
                    <InputError message="Please complete all variant fields before saving." />
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <Label>Modifiers</Label>
                        <p className="text-sm text-muted-foreground">
                            Extras like toppings or add-ons with an optional fee.
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addOption('modifiers')}
                    >
                        <Plus className="mr-2 size-4" /> Add modifier
                    </Button>
                </div>
                <div className="space-y-3">
                    {modifiers.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No modifiers yet. Add extras like “Extra Shot”.
                        </p>
                    )}
                    {modifiers.map((modifier, index) => (
                        <div
                            key={modifier.clientId ?? `${modifier.id}-${index}`}
                            className="grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_minmax(120px,180px)_auto]"
                        >
                            <Input
                                placeholder="Modifier name"
                                value={modifier.name}
                                onChange={(event) =>
                                    updateOption(
                                        'modifiers',
                                        index,
                                        'name',
                                        event.target.value,
                                    )
                                }
                            />
                            <Input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0"
                                value={modifier.price}
                                onChange={(event) =>
                                    updateOption(
                                        'modifiers',
                                        index,
                                        'price',
                                        event.target.value,
                                    )
                                }
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeOption('modifiers', index)}
                            >
                                <Trash2 className="size-4" />
                                <span className="sr-only">Remove modifier</span>
                            </Button>
                        </div>
                    ))}
                </div>
                {hasModifierErrors && (
                    <InputError message="Please complete all modifier fields before saving." />
                )}
            </div>
        </div>
    );
}

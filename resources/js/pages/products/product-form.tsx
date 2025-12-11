import InputError from '@/components/input-error';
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

export type ProductFormData = {
    name: string;
    category_id: number | '';
    price: string;
    stock_quantity: string;
    description: string;
    is_active: boolean;
};

interface ProductFormProps {
    form: InertiaFormProps<ProductFormData>;
    categories: Pick<Category, 'id' | 'name'>[];
}

export function ProductForm({ form, categories }: ProductFormProps) {
    const { data, setData, errors } = form;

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
        </div>
    );
}

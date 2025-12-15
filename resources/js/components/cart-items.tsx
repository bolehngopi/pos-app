import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { CartItem } from '@/types';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';

export type CartItemsProps = {
    cart: CartItem[];
    onRemove: (cartItemId: string) => void;
    onQuantityChange: (cartItemId: string, delta: number) => void;
    getImage: (image?: string | null, seed?: number | string) => string;
};

export function CartItems({ cart, onRemove, onQuantityChange, getImage }: CartItemsProps) {
    if (!cart.length) {
        return (
            <Card className="items-center justify-center border-dashed text-center">
                <CardContent className="flex flex-col items-center gap-2 p-8">
                    <ShoppingCart size={48} className="opacity-80" />
                    <CardTitle className="text-base text-slate-600">No items yet</CardTitle>
                    <CardDescription>
                        Tap menu items to start building your order.
                    </CardDescription>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            {cart.map((item) => (
                <Card
                    key={item.cartItemId}
                    className="flex flex-col gap-3 rounded-2xl border p-3 sm:flex-row sm:items-center"
                >
                    <div className="h-28 w-full overflow-hidden rounded-xl sm:h-16 sm:w-16 sm:shrink-0">
                        <img
                            src={getImage(item.image, item.productId)}
                            alt={item.name}
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <CardTitle className="truncate pr-2 text-base font-semibold">
                                {item.name}
                            </CardTitle>
                            <span className="text-sm font-bold">
                                {formatCurrency(item.unitPrice * item.qty)}
                            </span>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            {item.variant && <span className="block">• {item.variant.name}</span>}
                            {item.modifiers.map((modifier) => (
                                <span key={modifier.id} className="block">
                                    • + {modifier.name}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 sm:ml-2 sm:flex-col sm:items-end sm:gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => onRemove(item.cartItemId)}
                        >
                            <Trash2 size={14} />
                            <span className="sr-only">Remove {item.name}</span>
                        </Button>
                        <div className="inline-flex overflow-hidden rounded-md border bg-background">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 sm:size-7"
                                onClick={() => onQuantityChange(item.cartItemId, -1)}
                            >
                                <Minus size={12} />
                                <span className="sr-only">Decrease {item.name}</span>
                            </Button>
                            <span className="flex w-8 items-center justify-center text-sm">
                                {item.qty}
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 sm:size-7"
                                onClick={() => onQuantityChange(item.cartItemId, 1)}
                            >
                                <Plus size={12} />
                                <span className="sr-only">Increase {item.name}</span>
                            </Button>
                        </div>
                    </div>
                </Card>
            ))}
        </>
    );
}

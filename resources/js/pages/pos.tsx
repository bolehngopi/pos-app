import { AppContent } from '@/components/app-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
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
import { Separator } from '@/components/ui/separator';
import type { Category, Modifier, Product, SharedData, Variant } from '@/types';
import { usePage } from '@inertiajs/react';
import {
    CreditCard,
    Minus,
    Plus,
    Search,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';

type PosPageProps = SharedData & {
    categories: Category[];
    products: Product[];
};

type CartItem = {
    cartItemId: string;
    productId: number;
    name: string;
    image?: string | null;
    variant?: Variant | null;
    modifiers: Modifier[];
    unitPrice: number;
    qty: number;
};

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';

const PosInterface = () => {
    const { props } = usePage<PosPageProps>();
    const categories = props.categories ?? [];
    const products = props.products ?? [];

    const [cart, setCart] = useState<CartItem[]>([]);
    const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
    const [selectedModifiers, setSelectedModifiers] = useState<Modifier[]>([]);

    const toNumber = (value?: number | string | null) => {
        if (typeof value === 'string') {
            const parsed = parseFloat(value);
            return Number.isNaN(parsed) ? 0 : parsed;
        }

        return value ?? 0;
    };

    const getImage = (image?: string | null, seed?: string | number) =>
        image ?? `${FALLBACK_IMAGE}&sig=${seed ?? 'pos'}`;

    const formatCurrency = (value: number) => `$${value.toFixed(2)}`;

    const handleProductClick = (product: Product) => {
        if (!product.variants?.length && !product.modifiers?.length) {
            addToCart(product, null, []);
            return;
        }

        setSelectedProduct(product);
        setSelectedVariant(product.variants?.[0] ?? null);
        setSelectedModifiers([]);
    };

    const addToCart = (
        product: Product,
        variant: Variant | null,
        modifiers: Modifier[],
    ) => {
        const basePrice = toNumber(product.price);
        const variantPrice = toNumber(variant?.price);
        const modifiersPrice = modifiers.reduce(
            (total, modifier) => total + toNumber(modifier.price),
            0,
        );

        const finalPrice = basePrice + variantPrice + modifiersPrice;

        const cartItemId = `${product.id}-${variant ? variant.id : 'base'}-${modifiers
            .map((m) => m.id)
            .sort()
            .join('-')}`;

        setCart((prev) => {
            const existing = prev.find((item) => item.cartItemId === cartItemId);
            if (existing) {
                return prev.map((item) =>
                    item.cartItemId === cartItemId
                        ? { ...item, qty: item.qty + 1 }
                        : item,
                );
            }

            return [
                ...prev,
                {
                    cartItemId,
                    productId: product.id,
                    name: product.name,
                    image: product.image ?? null,
                    variant,
                    modifiers,
                    unitPrice: finalPrice,
                    qty: 1,
                },
            ];
        });

        closeModal();
    };

    const closeModal = () => {
        setSelectedProduct(null);
        setSelectedVariant(null);
        setSelectedModifiers([]);
    };

    const toggleModifier = (modifier: Modifier) => {
        setSelectedModifiers((prev) => {
            const exists = prev.some((m) => m.id === modifier.id);
            if (exists) {
                return prev.filter((m) => m.id !== modifier.id);
            }

            return [...prev, modifier];
        });
    };

    const updateQty = (cartItemId: string, delta: number) => {
        setCart((prev) =>
            prev.map((item) =>
                item.cartItemId === cartItemId
                    ? { ...item, qty: Math.max(1, item.qty + delta) }
                    : item,
            ),
        );
    };

    const removeFromCart = (cartItemId: string) => {
        setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
    };

    const categorySummaries = useMemo(() => {
        const counts = products.reduce<Record<number, number>>((acc, product) => {
            acc[product.category_id] = (acc[product.category_id] ?? 0) + 1;
            return acc;
        }, {});

        return categories.map((category) => ({
            ...category,
            count: counts[category.id] ?? 0,
        }));
    }, [categories, products]);

    const filteredProducts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return products.filter((product) => {
            const matchesCategory =
                activeCategory === 'all' || product.category_id === activeCategory;
            const matchesSearch = query.length
                ? product.name.toLowerCase().includes(query)
                : true;

            return matchesCategory && matchesSearch;
        });
    }, [products, activeCategory, searchQuery]);

    const cartTotal = useMemo(
        () => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
        [cart],
    );

    const tax = cartTotal * 0.1;

    const modalTotal = useMemo(() => {
        if (!selectedProduct) {
            return 0;
        }

        const base = toNumber(selectedProduct.price);
        const variantPrice = toNumber(selectedVariant?.price);
        const modifiersTotal = selectedModifiers.reduce(
            (sum, modifier) => sum + toNumber(modifier.price),
            0,
        );

        return base + variantPrice + modifiersTotal;
    }, [selectedProduct, selectedVariant, selectedModifiers]);

    return (
        <AppContent className="flex h-dvh bg-background grid-cols-8 gap-4 lg:grid">
            {/* LEFT SECTION: MENU & PRODUCTS */}
            <div className="lg:col-span-6 ">
                <div className="border-b p-6 shadow-sm backdrop-blur-sm transition-colors border-slate-700">
                    <div className="mb-6 flex flex-wrap items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold">
                                Counter - Today
                            </h1>
                        </div>
                        <div className="ml-auto w-full max-w-md">
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 transform text-muted-foreground"
                                    size={18}
                                />
                                <Input
                                    type="text"
                                    placeholder="Search menu or scan SKU"
                                    className="pl-10"
                                    value={searchQuery}
                                    onChange={(event) => setSearchQuery(event.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2">
                        <Button
                            type="button"
                            variant={activeCategory === 'all' ? 'default' : 'outline'}
                            className={`flex min-w-[150px] flex-col items-start gap-1 rounded-2xl px-4 py-4 text-left ${
                                activeCategory === 'all' ? 'shadow-md shadow-blue-500/30' : ''
                            }`}
                            onClick={() => setActiveCategory('all')}
                        >
                            <span className="text-sm font-semibold">All items</span>
                            <span className="text-xs text-muted-foreground">
                                {products.length} choices
                            </span>
                        </Button>

                        {categorySummaries.map((category) => {
                            const isActive = activeCategory === category.id;
                            return (
                                <Button
                                    type="button"
                                    key={category.id}
                                    variant={isActive ? 'default' : 'outline'}
                                    className={`flex min-w-[150px] flex-col items-start gap-1 rounded-2xl px-4 py-4 text-left ${
                                        isActive ? 'shadow-md shadow-blue-500/30' : ''
                                    }`}
                                    onClick={() => setActiveCategory(category.id)}
                                >
                                    <span className="text-sm font-semibold">{category.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {category.count} {category.count === 1 ? 'item' : 'items'}
                                    </span>
                                </Button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex-1 space-y-20 overflow-auto p-6">
                    {filteredProducts.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center text-slate-500 border-slate-700">
                            <Search size={40} className="mb-4 opacity-60" />
                            <p className="text-lg font-semibold">We couldn't find anything</p>
                            <p className="text-sm">Try another keyword or reset the filters.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredProducts.map((product) => (
                                <Card
                                    key={product.id}
                                    onClick={() => handleProductClick(product)}
                                    className="group cursor-pointer overflow-hidden border transition-all hover:-translate-y-1 hover:shadow-xl border-slate-800"
                                >
                                    <div className="relative h-40 overflow-hidden">
                                        <img
                                            src={getImage(product.image, product.id)}
                                            alt={product.name}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        />
                                        {(product.variants?.length || product.modifiers?.length) && (
                                            <Badge
                                                variant="secondary"
                                                className="absolute right-3 top-3 bg-slate-900/80 text-white hover:bg-slate-900"
                                            >
                                                Customizable
                                            </Badge>
                                        )}
                                    </div>
                                    <CardContent className="space-y-3 p-4">
                                        <CardDescription className="text-[10px] font-semibold uppercase tracking-[0.35em] text-slate-400">
                                            {product.category?.name ?? 'Uncategorized'}
                                        </CardDescription>
                                        <CardTitle className="text-lg">
                                            {product.name}
                                        </CardTitle>
                                        <div className="flex items-center justify-between">
                                            <span className="text-lg font-bold text-blue-500">
                                                {formatCurrency(toNumber(product.price))}
                                            </span>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="secondary"
                                                className="rounded-full"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    handleProductClick(product);
                                                }}
                                            >
                                                <Plus size={18} />
                                                <span className="sr-only">Add {product.name}</span>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* RIGHT SECTION: CART */}
            <div className="flex h-full w-full max-w-md flex-col lg:col-span-2 lg:flex border-l shadow-2xl transition-colors border-slate-800">
                <div className="border-b p-6 border-slate-800">
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Ticket</p>
                    <h2 className="text-xl font-bold">Current Order</h2>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {cart.length === 0 ? (
                        <Card className="items-center justify-center border-dashed text-center text-slate-400 border-slate-800">
                            <CardContent className="flex flex-col items-center gap-2 p-8">
                                <ShoppingCart size={48} className="opacity-80" />
                                <CardTitle className="text-base text-slate-600 dark:text-slate-200">
                                    No items added yet
                                </CardTitle>
                                <CardDescription>Start tapping items to build the order.</CardDescription>
                            </CardContent>
                        </Card>
                    ) : (
                        cart.map((item) => (
                            <Card
                                key={item.cartItemId}
                                className="flex-row items-center gap-3 rounded-2xl border  bg-slate-50/80 p-3 border-slate-800"
                            >
                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                                    <img
                                        src={getImage(item.image, item.productId)}
                                        alt={item.name}
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between">
                                        <CardTitle className="truncate pr-2 text-base font-semibold">
                                            {item.name}
                                        </CardTitle>
                                        <span className="text-sm font-bold text-blue-500">
                                            {formatCurrency(item.unitPrice * item.qty)}
                                        </span>
                                    </div>
                                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                                        {item.variant && <span className="block">• {item.variant.name}</span>}
                                        {item.modifiers.map((modifier) => (
                                            <span key={modifier.id} className="block">
                                                • + {modifier.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="ml-2 flex flex-col items-end justify-between gap-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="text-destructive hover:text-destructive"
                                        onClick={() => removeFromCart(item.cartItemId)}
                                    >
                                        <Trash2 size={14} />
                                        <span className="sr-only">Remove {item.name}</span>
                                    </Button>
                                    <div className="flex items-center gap-2 rounded-full bg-white px-2 py-1 text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-50">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 text-slate-400 hover:text-blue-500"
                                            onClick={() => updateQty(item.cartItemId, -1)}
                                        >
                                            <Minus size={12} />
                                            <span className="sr-only">Decrease {item.name}</span>
                                        </Button>
                                        <span className="w-5 text-center text-xs font-semibold">
                                            {item.qty}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 text-slate-400 hover:text-blue-500"
                                            onClick={() => updateQty(item.cartItemId, 1)}
                                        >
                                            <Plus size={12} />
                                            <span className="sr-only">Increase {item.name}</span>
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        ))
                    )}
                </div>

                <div className="border-t p-6 text-sm border-slate-800">
                    <div className="space-y-3">
                        <div className="flex justify-between">
                            <span>Subtotal</span>
                            <span>{formatCurrency(cartTotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Tax (10%)</span>
                            <span>{formatCurrency(tax)}</span>
                        </div>
                        <Separator className="border-slate-800" />
                        <div className="flex justify-between text-lg font-bold">
                            <span>Total</span>
                            <span>{formatCurrency(cartTotal + tax)}</span>
                        </div>
                    </div>

                    <Button
                        type="button"
                        size="lg"
                        disabled={cart.length === 0}
                        className="mt-4 w-full gap-2"
                        onClick={() =>
                            alert(`Processing payment for ${formatCurrency(cartTotal + tax)}`)
                        }
                    >
                        <CreditCard size={20} />
                        Charge {formatCurrency(cartTotal + tax)}
                    </Button>
                </div>
            </div>

            <Dialog
                open={Boolean(selectedProduct)}
                onOpenChange={(open) => {
                    if (!open) {
                        closeModal();
                    }
                }}
            >
                {selectedProduct && (
                    <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-hidden border-0 p-0">
                        <div className="relative h-56">
                            <img
                                src={getImage(selectedProduct.image, selectedProduct.id)}
                                alt={selectedProduct.name}
                                className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-from-black/80 to-transparent p-5">
                                <DialogHeader className="text-left text-white">
                                    <p className="text-xs uppercase tracking-[0.3em] text-white/70">
                                        {selectedProduct.category?.name ?? 'Menu Item'}
                                    </p>
                                    <DialogTitle className="text-2xl text-white">
                                        {selectedProduct.name}
                                    </DialogTitle>
                                    <DialogDescription className="text-white/80">
                                        Base price {formatCurrency(toNumber(selectedProduct.price))}
                                    </DialogDescription>
                                </DialogHeader>
                            </div>
                        </div>

                        <div className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-6">
                            {selectedProduct.variants?.length ? (
                                <div>
                                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.35em] text-slate-500 dark:text-slate-400">
                                        Size
                                    </p>
                                    <div className="grid grid-cols-2 gap-3">
                                        {selectedProduct.variants.map((variant) => {
                                            const isSelected = selectedVariant?.id === variant.id;
                                            return (
                                                <Button
                                                    key={variant.id}
                                                    type="button"
                                                    variant={isSelected ? 'default' : 'outline'}
                                                    className={`flex flex-col items-start rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold ${
                                                        isSelected ? 'border-blue-500' : 'border-slate-700'
                                                    }`}
                                                    onClick={() => setSelectedVariant(variant)}
                                                >
                                                    <span>{variant.name}</span>
                                                    <span className="mt-1 text-xs font-normal text-muted-foreground">
                                                        {toNumber(variant.price) > 0
                                                            ? `+${formatCurrency(toNumber(variant.price))}`
                                                            : 'Included'}
                                                    </span>
                                                </Button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}

                            {selectedProduct.modifiers?.length ? (
                                <div>
                                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.35em] text-slate-500 dark:text-slate-400">
                                        Extras
                                    </p>
                                    <div className="space-y-2">
                                        {selectedProduct.modifiers.map((modifier) => {
                                            const isSelected = selectedModifiers.some((m) => m.id === modifier.id);
                                            return (
                                                <Button
                                                    key={modifier.id}
                                                    type="button"
                                                    variant={isSelected ? 'default' : 'outline'}
                                                    className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm ${
                                                        isSelected ? 'border-blue-500' : 'border-slate-700'
                                                    }`}
                                                    onClick={() => toggleModifier(modifier)}
                                                >
                                                    <span>{modifier.name}</span>
                                                    <span className="text-xs font-semibold text-muted-foreground">
                                                        +{formatCurrency(toNumber(modifier.price))}
                                                    </span>
                                                </Button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <DialogFooter className="border-t p-5 border-slate-800">
                            <Button
                                type="button"
                                className="w-full justify-between rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30 hover:bg-blue-700"
                                onClick={() =>
                                    addToCart(
                                        selectedProduct,
                                        selectedVariant,
                                        selectedModifiers,
                                    )
                                }
                            >
                                <span>Add to order</span>
                                <span>{formatCurrency(modalTotal)}</span>
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                )}
            </Dialog>
        </AppContent>
    );
};

export default PosInterface;

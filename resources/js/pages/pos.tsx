import { AppContent } from '@/components/app-content';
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
import { RadioGroup } from '@/components/ui/radio-group';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { formatCurrency } from '@/lib/utils';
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
    const categories = useMemo(
        () => props.categories ?? [],
        [props.categories],
    );
    const products = useMemo(() => props.products ?? [], [props.products]);

    const [cart, setCart] = useState<CartItem[]>([]);
    const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedProduct, setSelectedProduct] = useState<Product | null>(
        null,
    );
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
        null,
    );
    const [selectedModifiers, setSelectedModifiers] = useState<Modifier[]>([]);
    const [isCartOpen, setIsCartOpen] = useState(false);

    const toNumber = (value?: number | string | null) => {
        if (typeof value === 'string') {
            const parsed = parseFloat(value);
            return Number.isNaN(parsed) ? 0 : parsed;
        }

        return value ?? 0;
    };

    const getImage = (image?: string | null, seed?: string | number) =>
        image ?? `${FALLBACK_IMAGE}&sig=${seed ?? 'pos'}`;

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
            const existing = prev.find(
                (item) => item.cartItemId === cartItemId,
            );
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
        setCart((prev) =>
            prev.filter((item) => item.cartItemId !== cartItemId),
        );
    };

    const categorySummaries = useMemo(() => {
        const counts = products.reduce<Record<number, number>>(
            (acc, product) => {
                acc[product.category_id] = (acc[product.category_id] ?? 0) + 1;
                return acc;
            },
            {},
        );

        return categories.map((category) => ({
            ...category,
            count: counts[category.id] ?? 0,
        }));
    }, [categories, products]);

    const filteredProducts = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return products.filter((product) => {
            const matchesCategory =
                activeCategory === 'all' ||
                product.category_id === activeCategory;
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
    const totalItems = useMemo(
        () => cart.reduce((sum, item) => sum + item.qty, 0),
        [cart],
    );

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

    const cartIsEmpty = cart.length === 0;
    const chargeTotal = cartTotal + tax;

    const handleCheckout = () => {
        if (cartIsEmpty) {
            return;
        }

        alert(`Processing payment for ${formatCurrency(chargeTotal)}`);
        setIsCartOpen(false);
    };

    const renderCartItems = () =>
        cartIsEmpty ? (
            <Card className="items-center justify-center border-dashed text-center">
                <CardContent className="flex flex-col items-center gap-2 p-8">
                    <ShoppingCart size={48} className="opacity-80" />
                    <CardTitle className="text-base text-slate-600 dark:text-slate-200">
                        No items added yet
                    </CardTitle>
                    <CardDescription>
                        Start tapping items to build the order.
                    </CardDescription>
                </CardContent>
            </Card>
        ) : (
            cart.map((item) => (
                <Card
                    key={item.cartItemId}
                    className="flex-row items-center gap-3 rounded-2xl border p-3"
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
                            <span className="text-sm font-bold">
                                {formatCurrency(item.unitPrice * item.qty)}
                            </span>
                        </div>
                        <div className="mt-1 text-xs">
                            {item.variant && (
                                <span className="block">• {item.variant.name}</span>
                            )}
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
                        <div className="inline-flex overflow-hidden rounded-md border bg-background">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                onClick={() => updateQty(item.cartItemId, -1)}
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
                                className="size-7"
                                onClick={() => updateQty(item.cartItemId, 1)}
                            >
                                <Plus size={12} />
                                <span className="sr-only">Increase {item.name}</span>
                            </Button>
                        </div>
                    </div>
                </Card>
            ))
        );

    const CartSummaryContent = () => (
        <>
            <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(cartTotal)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Tax (10%)</span>
                    <span>{formatCurrency(tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatCurrency(chargeTotal)}</span>
                </div>
            </div>

            <Button
                type="button"
                size="lg"
                disabled={cartIsEmpty}
                className="mt-4 w-full gap-2"
                onClick={handleCheckout}
            >
                <CreditCard size={20} />
                Charge {formatCurrency(chargeTotal)}
            </Button>
        </>
    );

    return (
        <AppContent className="flex min-h-screen flex-col gap-6 pb-28 lg:grid lg:grid-cols-8 lg:gap-8 lg:overflow-hidden lg:pb-0">
            {/* LEFT SECTION: MENU & PRODUCTS */}
            <div className="flex min-h-screen flex-col gap-4 lg:col-span-6 lg:h-dvh">
                <div className="p-6 shadow-sm backdrop-blur-sm transition-colors">
                    <div className="mb-6 flex flex-wrap items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold">Counter</h1>
                        </div>
                        <div className="ml-auto w-full max-w-md">
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 transform text-muted-foreground"
                                    size={18}
                                />
                                <Input
                                    type="text"
                                    placeholder="Search menu or scan SKU"
                                    className="pl-10"
                                    value={searchQuery}
                                    onChange={(event) =>
                                        setSearchQuery(event.target.value)
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    <ScrollArea className="relative w-full whitespace-nowrap">
                        <RadioGroup className="flex w-max space-x-2 p-4">
                            <Button
                                type="button"
                                variant={
                                    activeCategory === 'all'
                                        ? 'default'
                                        : 'outline'
                                }
                                className={`justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap`}
                                onClick={() => setActiveCategory('all')}
                            >
                                <span className="text-sm font-semibold">
                                    All items
                                </span>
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
                                        variant={
                                            isActive ? 'default' : 'outline'
                                        }
                                        className={`justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap`}
                                        onClick={() =>
                                            setActiveCategory(category.id)
                                        }
                                    >
                                        <span className="text-sm font-semibold">
                                            {category.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {category.count}{' '}
                                            {category.count === 1
                                                ? 'item'
                                                : 'items'}
                                        </span>
                                    </Button>
                                );
                            })}
                        </RadioGroup>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </div>
                <Separator />

                <div className="flex-1 space-y-20 overflow-auto p-6">
                    {filteredProducts.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center">
                            <Search size={40} className="mb-4 opacity-60" />
                            <p className="text-lg font-semibold">
                                We couldn't find anything
                            </p>
                            <p className="text-sm">
                                Try another keyword or reset the filters.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                            {filteredProducts.map((product) => (
                                <div
                                    key={product.id}
                                    onClick={() => handleProductClick(product)}
                                    className="overflow-hidden rounded-md border"
                                >
                                    <div className="relative aspect-4/3">
                                        <img
                                            src={getImage(
                                                product.image,
                                                product.id,
                                            )}
                                            alt={product.name}
                                            className="object-cover"
                                        />
                                    </div>
                                    <CardContent className="p-4">
                                        <h3 className="truncate font-semibold">
                                            {product.name}
                                        </h3>
                                        <div className="flex items-center justify-between">
                                            <p className="text-muted-foreground">
                                                {formatCurrency(
                                                    toNumber(product.price),
                                                )}
                                            </p>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="secondary"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        handleProductClick(
                                                            product,
                                                        );
                                                    }}
                                                >
                                                    <Plus size={18} />
                                                    <span className="sr-only">
                                                        Add {product.name}
                                                    </span>
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* RIGHT SECTION: CART */}
            <div className="hidden h-dvh w-full max-w-md flex-col border-l shadow-2xl transition-colors lg:col-span-2 lg:flex">
                <div className="border-b p-6">
                    <p className="text-xs tracking-[0.3em] uppercase">Ticket</p>
                    <h2 className="text-xl font-bold">Current Order</h2>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {renderCartItems()}
                </div>

                <div className="border-t p-6">
                    <CartSummaryContent />
                </div>
            </div>

            <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
                <SheetTrigger asChild>
                    <Button
                        type="button"
                        disabled={cartIsEmpty}
                        className="fixed bottom-4 left-4 right-4 z-40 flex items-center justify-between rounded-full px-6 py-4 shadow-2xl lg:hidden"
                    >
                        <div className="text-left">
                            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/70">
                                {cartIsEmpty
                                    ? 'Cart'
                                    : `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}
                            </p>
                            <p className="text-base font-semibold">
                                {cartIsEmpty
                                    ? 'No items yet'
                                    : formatCurrency(chargeTotal)}
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-2 text-sm font-semibold">
                            View order
                            <ShoppingCart size={18} />
                        </div>
                    </Button>
                </SheetTrigger>
                <SheetContent
                    side="bottom"
                    className="h-[85vh] max-h-[95vh] rounded-t-3xl border-none p-0 lg:hidden"
                >
                    <SheetHeader className="border-b bg-muted/40">
                        <SheetTitle>Current Order</SheetTitle>
                        <SheetDescription>
                            Review items before completing the payment.
                        </SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 space-y-3 overflow-y-auto p-4">
                        {renderCartItems()}
                    </div>
                    <SheetFooter className="border-t bg-background p-6">
                        <CartSummaryContent />
                    </SheetFooter>
                </SheetContent>
            </Sheet>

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
                                src={getImage(
                                    selectedProduct.image,
                                    selectedProduct.id,
                                )}
                                alt={selectedProduct.name}
                                className="h-full w-full object-cover brightness-50"
                            />
                            <div className="bg-gradient-from-black/80 absolute inset-x-0 bottom-0 to-transparent p-5">
                                <DialogHeader className="text-left text-white">
                                    <p className="text-xs tracking-[0.3em] text-white/70 uppercase">
                                        {selectedProduct.category?.name ??
                                            'Menu Item'}
                                    </p>
                                    <DialogTitle className="text-2xl text-white">
                                        {selectedProduct.name}
                                    </DialogTitle>
                                    <DialogDescription className="text-white/80">
                                        Base price{' '}
                                        {formatCurrency(
                                            toNumber(selectedProduct.price),
                                        )}
                                    </DialogDescription>
                                </DialogHeader>
                            </div>
                        </div>

                        <div className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-6">
                            {selectedProduct.variants?.length ? (
                                <div>
                                    <p className="mb-3">Size</p>
                                    <div className="grid grid-cols-2 gap-3">
                                        {selectedProduct.variants.map(
                                            (variant) => {
                                                const isSelected =
                                                    selectedVariant?.id ===
                                                    variant.id;
                                                return (
                                                    <Button
                                                        key={variant.id}
                                                        type="button"
                                                        variant={
                                                            isSelected
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        className={`flex h-max flex-col items-start`}
                                                        onClick={() =>
                                                            setSelectedVariant(
                                                                variant,
                                                            )
                                                        }
                                                    >
                                                        <span>
                                                            {variant.name}
                                                        </span>
                                                        <span className="mt-1 text-xs font-normal text-muted-foreground">
                                                            {toNumber(
                                                                variant.price,
                                                            ) > 0
                                                                ? `+ ${formatCurrency(toNumber(variant.price))}`
                                                                : 'Included'}
                                                        </span>
                                                    </Button>
                                                );
                                            },
                                        )}
                                    </div>
                                </div>
                            ) : null}

                            {selectedProduct.modifiers?.length ? (
                                <div>
                                    <p className="mb-3">Extras</p>
                                    <div className="space-y-2">
                                        {selectedProduct.modifiers.map(
                                            (modifier) => {
                                                const isSelected =
                                                    selectedModifiers.some(
                                                        (m) =>
                                                            m.id ===
                                                            modifier.id,
                                                    );
                                                return (
                                                    <Button
                                                        key={modifier.id}
                                                        type="button"
                                                        variant={
                                                            isSelected
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                        className={`flex w-full items-center justify-between`}
                                                        onClick={() =>
                                                            toggleModifier(
                                                                modifier,
                                                            )
                                                        }
                                                    >
                                                        <span>
                                                            {modifier.name}
                                                        </span>
                                                        <span className="text-xs font-semibold text-muted-foreground">
                                                            +
                                                            {formatCurrency(
                                                                toNumber(
                                                                    modifier.price,
                                                                ),
                                                            )}
                                                        </span>
                                                    </Button>
                                                );
                                            },
                                        )}
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <DialogFooter className="border-t p-5">
                            <Button
                                type="button"
                                className="w-full justify-between"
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

import { AppContent } from '@/components/app-content';
import InputError from '@/components/input-error';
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
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn, formatCurrency } from '@/lib/utils';
import {
    type Category,
    type Modifier,
    type PosReceipt,
    type Product,
    type SharedData,
    type Variant,
} from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BadgeCheck,
    Minus,
    Plus,
    Search,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';

type CheckoutItemPayload = {
    product_id: number;
    variant_id: number | null;
    quantity: number;
    modifiers: number[];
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

type AuthPromptProps = {
    layout?: 'stacked' | 'inline';
    size?: 'default' | 'compact';
    className?: string;
};

type SelfOrderPageProps = SharedData & {
    categories: Category[];
    products: Product[];
    taxRate: number;
    paymentMethods: Record<string, string>;
    recentOrder?: PosReceipt | null;
};

const toNumber = (value?: number | string | null) => {
    if (typeof value === 'string') {
        const parsed = parseFloat(value);
        return Number.isNaN(parsed) ? 0 : parsed;
    }

    return value ?? 0;
};

const buildCartItemId = (
    productId: number,
    variant: Variant | null,
    modifiers: Modifier[],
) => {
    return [
        productId,
        variant ? `variant-${variant.id}` : 'base',
        modifiers
            .map((modifier) => modifier.id)
            .sort()
            .join('-') || 'nomods',
    ].join(':');
};

const getImage = (image?: string | null, seed?: number | string) =>
    image ?? `${FALLBACK_IMAGE}&sig=${seed ?? 'self-order'}`;

export default function SelfOrderPage() {
    const { props } = usePage<SelfOrderPageProps>();
    const categories = props.categories ?? [];
    const products = props.products ?? [];
    const taxRate = props.taxRate ?? 0;
    const recentOrder = props.recentOrder ?? null;
    const isAuthenticated = Boolean(props.auth?.user);
    const isGuest = !isAuthenticated;
    const [prepareError, setPrepareError] = useState<string | null>(null);
    const [isPreparingCheckout, setIsPreparingCheckout] = useState(false);

    const [cart, setCart] = useState<CartItem[]>([]);
    const [activeCategory, setActiveCategory] = useState<number | 'all'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(
        null,
    );
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
        null,
    );
    const [selectedModifiers, setSelectedModifiers] = useState<Modifier[]>([]);
    const [isReceiptOpen, setIsReceiptOpen] = useState(Boolean(recentOrder));

    useEffect(() => {
        setIsReceiptOpen(Boolean(recentOrder));
    }, [recentOrder]);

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
            const inCategory =
                activeCategory === 'all' ||
                product.category_id === activeCategory;
            const matchesSearch = query
                ? product.name.toLowerCase().includes(query) ||
                  (product.description ?? '').toLowerCase().includes(query)
                : true;

            return inCategory && matchesSearch;
        });
    }, [products, activeCategory, searchQuery]);

    const openProductModal = (product: Product) => {
        setSelectedProduct(product);
        setSelectedVariant(product.variants?.[0] ?? null);
        setSelectedModifiers([]);
    };

    const modalTotal = useMemo(() => {
        if (!selectedProduct) {
            return 0;
        }

        const variantPrice = selectedVariant
            ? toNumber(selectedVariant.price)
            : 0;
        const modifiersTotal = selectedModifiers.reduce(
            (sum, modifier) => sum + toNumber(modifier.price),
            0,
        );

        return toNumber(selectedProduct.price) + variantPrice + modifiersTotal;
    }, [selectedProduct, selectedVariant, selectedModifiers]);

    const closeModal = () => {
        setSelectedProduct(null);
        setSelectedVariant(null);
        setSelectedModifiers([]);
    };

    const toggleModifier = (modifier: Modifier) => {
        setSelectedModifiers((prev) => {
            const exists = prev.some((item) => item.id === modifier.id);
            if (exists) {
                return prev.filter((item) => item.id !== modifier.id);
            }

            return [...prev, modifier];
        });
    };

    const addToCart = (
        product: Product,
        variant: Variant | null,
        modifiers: Modifier[],
    ) => {
        const unitPrice =
            toNumber(product.price) +
            (variant ? toNumber(variant.price) : 0) +
            modifiers.reduce(
                (sum, modifier) => sum + toNumber(modifier.price),
                0,
            );

        const cartItemId = buildCartItemId(product.id, variant, modifiers);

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
                    image: product.image,
                    variant,
                    modifiers,
                    unitPrice,
                    qty: 1,
                },
            ];
        });

        closeModal();
    };

    const handleProductClick = (product: Product) => {
        if (!product.variants?.length && !product.modifiers?.length) {
            addToCart(product, null, []);
            return;
        }

        openProductModal(product);
    };

    const updateQuantity = (cartItemId: string, delta: number) => {
        setCart((prev) =>
            prev
                .map((item) =>
                    item.cartItemId === cartItemId
                        ? { ...item, qty: Math.max(1, item.qty + delta) }
                        : item,
                )
                .filter((item) => item.qty > 0),
        );
    };

    const removeItem = (cartItemId: string) => {
        setCart((prev) =>
            prev.filter((item) => item.cartItemId !== cartItemId),
        );
    };

    const cartSubtotal = useMemo(
        () => cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
        [cart],
    );

    const tax = cartSubtotal * taxRate;
    const total = cartSubtotal + tax;
    const totalItems = useMemo(
        () => cart.reduce((sum, item) => sum + item.qty, 0),
        [cart],
    );
    const cartIsEmpty = totalItems === 0;

    const AuthPrompt = ({
        layout = 'stacked',
        size = 'default',
        className,
    }: AuthPromptProps) => {
        if (!isGuest) {
            return null;
        }

        const isCompact = size === 'compact';

        return (
            <div
                className={cn(
                    'rounded-2xl border border-dashed border-amber-200 bg-amber-50/80 text-amber-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]',
                    isCompact ? 'p-3 text-xs' : 'p-4 text-sm',
                    className,
                )}
            >
                <div
                    className={cn(
                        'flex gap-3',
                        layout === 'inline'
                            ? 'flex-col md:flex-row md:items-center md:justify-between'
                            : 'flex-col',
                    )}
                >
                    <div
                        className={cn(
                            'space-y-1',
                            isCompact ? 'text-xs' : 'text-sm',
                        )}
                    >
                        <p
                            className={cn(
                                'font-semibold',
                                isCompact ? 'text-sm' : 'text-base',
                            )}
                        >
                            Login to finish checkout
                        </p>
                        <p className="text-amber-900/80">
                            We will save your ticket and send receipts to your
                            inbox.
                        </p>
                    </div>
                    <div
                        className={cn(
                            'flex gap-2',
                            layout === 'inline'
                                ? 'flex-col sm:flex-row sm:items-center sm:justify-end'
                                : 'flex-col',
                        )}
                    >
                        <Button
                            asChild
                            className="min-w-[140px] flex-1 bg-amber-600 text-white hover:bg-amber-700"
                        >
                            <Link href="/login">Sign in</Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="min-w-[140px] flex-1 border-amber-200 bg-white text-amber-900 hover:bg-amber-100"
                        >
                            <Link href="/register">Create account</Link>
                        </Button>
                    </div>
                </div>
            </div>
        );
    };

    const handleCheckout = () => {
        if (!cart.length || isPreparingCheckout) {
            return;
        }

        const payloadItems: CheckoutItemPayload[] = cart.map((item) => ({
            product_id: item.productId,
            variant_id: item.variant?.id ?? null,
            quantity: item.qty,
            modifiers: item.modifiers.map((modifier) => modifier.id),
        }));

        setPrepareError(null);
        setIsPreparingCheckout(true);

        router.post(
            '/self-order/prepare',
            { items: payloadItems },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCart([]);
                    setIsCartOpen(false);
                    closeModal();
                },
                onError: (errors) => {
                    const rawError = (errors?.items ?? null) as unknown;
                    if (typeof rawError === 'string') {
                        setPrepareError(rawError);
                    } else if (Array.isArray(rawError) && rawError.length > 0) {
                        setPrepareError(String(rawError[0] ?? ''));
                    } else {
                        setPrepareError(
                            'Unable to prepare checkout. Please try again.',
                        );
                    }
                },
                onFinish: () => {
                    setIsPreparingCheckout(false);
                },
            },
        );
    };

    const receiptItems = recentOrder?.items ?? [];

    const renderCartItems = () =>
        cartIsEmpty ? (
            <Card className="items-center justify-center border-dashed text-center">
                <CardContent className="flex flex-col items-center gap-2 p-8">
                    <ShoppingCart size={48} className="opacity-80" />
                    <CardTitle className="text-base text-slate-600">
                        No items yet
                    </CardTitle>
                    <CardDescription>
                        Tap menu items to start building your order.
                    </CardDescription>
                </CardContent>
            </Card>
        ) : (
            cart.map((item) => (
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
                            {item.variant && (
                                <span className="block">
                                    • {item.variant.name}
                                </span>
                            )}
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
                            onClick={() => removeItem(item.cartItemId)}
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
                                onClick={() =>
                                    updateQuantity(item.cartItemId, -1)
                                }
                            >
                                <Minus size={12} />
                                <span className="sr-only">
                                    Decrease {item.name}
                                </span>
                            </Button>
                            <span className="flex w-8 items-center justify-center text-sm">
                                {item.qty}
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 sm:size-7"
                                onClick={() =>
                                    updateQuantity(item.cartItemId, 1)
                                }
                            >
                                <Plus size={12} />
                                <span className="sr-only">
                                    Increase {item.name}
                                </span>
                            </Button>
                        </div>
                    </div>
                </Card>
            ))
        );

    const CheckoutFields = () => (
        <>
            <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(cartSubtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span>Tax ({(taxRate * 100).toFixed(1)}%)</span>
                    <span>{formatCurrency(tax)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-base font-semibold">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                    Payment details and notes are collected on the next step.
                </p>
            </div>

            {isAuthenticated ? (
                <Button
                    type="button"
                    className="w-full"
                    onClick={handleCheckout}
                    disabled={cartIsEmpty || isPreparingCheckout}
                >
                    {isPreparingCheckout
                        ? 'Preparing checkout...'
                        : cartIsEmpty
                          ? 'Add menu items'
                          : `Review & checkout · ${formatCurrency(total)}`}
                </Button>
            ) : (
                <AuthPrompt size="compact" />
            )}
            <InputError message={prepareError ?? undefined} />
        </>
    );

    return (
        <>
            <Head title="Self order" />

            <AppContent className="flex min-h-screen flex-col gap-6 px-4 pb-28 sm:px-6 lg:grid lg:grid-cols-8 lg:gap-8 lg:overflow-hidden lg:px-8 lg:pb-0">
                <div className="flex min-h-screen flex-col gap-4 lg:col-span-6 lg:h-dvh">
                    <div className="p-6 shadow-sm backdrop-blur-sm transition-colors">
                        <div className="mb-6 flex flex-col gap-4 text-center lg:flex-row lg:items-center lg:justify-between lg:text-left">
                            <div className="space-y-2">
                                <p className="text-xs font-semibold tracking-[0.3em] uppercase">
                                    Self order
                                </p>
                                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                    Pick-up counter
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Browse the live menu, customize drinks, and
                                    send tickets straight to the barista.
                                </p>
                            </div>
                            <div className="w-full lg:ml-auto lg:max-w-md">
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                                        size={18}
                                    />
                                    <Input
                                        type="text"
                                        placeholder="Search menu or seasonal specials"
                                        className="pl-10"
                                        value={searchQuery}
                                        onChange={(event) =>
                                            setSearchQuery(event.target.value)
                                        }
                                    />
                                </div>
                            </div>
                        </div>

                        <AuthPrompt layout="inline" className="mt-4" />

                        <ScrollArea className="relative w-full whitespace-nowrap">
                            <div className="flex w-max space-x-2 p-1">
                                <Button
                                    type="button"
                                    variant={
                                        activeCategory === 'all'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    className="justify-center gap-2 rounded-md text-sm font-medium"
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
                                    const isActive =
                                        activeCategory === category.id;
                                    return (
                                        <Button
                                            type="button"
                                            key={category.id}
                                            variant={
                                                isActive ? 'default' : 'outline'
                                            }
                                            className="justify-center gap-2 rounded-md text-sm font-medium"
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
                            </div>
                            <ScrollBar orientation="horizontal" />
                        </ScrollArea>
                    </div>
                    <Separator />

                    <div className="flex-1 space-y-20 overflow-auto p-6">
                        {filteredProducts.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center">
                                <Search size={40} className="mb-4 opacity-60" />
                                <p className="text-lg font-semibold">
                                    No items match your search
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Try another keyword or reset the filters.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                                {filteredProducts.map((product) => (
                                    <div
                                        key={product.id}
                                        onClick={() =>
                                            handleProductClick(product)
                                        }
                                        className="cursor-pointer overflow-hidden rounded-xl border bg-background transition hover:shadow-lg"
                                    >
                                        <div className="relative aspect-4/3">
                                            <img
                                                src={getImage(
                                                    product.image,
                                                    product.id,
                                                )}
                                                alt={product.name}
                                                className="h-full w-full object-cover"
                                            />
                                            {product.category && (
                                                <span className="absolute top-3 left-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium">
                                                    {product.category.name}
                                                </span>
                                            )}
                                        </div>
                                        <CardContent className="space-y-2 p-4">
                                            <div>
                                                <h3 className="truncate text-base font-semibold">
                                                    {product.name}
                                                </h3>
                                                {product.description && (
                                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                                        {product.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <p className="text-sm font-semibold text-muted-foreground">
                                                    {formatCurrency(
                                                        toNumber(product.price),
                                                    )}
                                                </p>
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
                                        </CardContent>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="hidden h-dvh w-full max-w-md flex-col border-l shadow-2xl transition-colors lg:col-span-2 lg:flex">
                    <div className="border-b p-6">
                        <p className="text-xs tracking-[0.3em] uppercase">
                            Ticket
                        </p>
                        <h2 className="text-xl font-bold">Your order</h2>
                    </div>
                    <form
                        className="flex h-full flex-col"
                        onSubmit={handleCheckout}
                    >
                        <div className="flex-1 space-y-3 overflow-y-auto p-4">
                            {renderCartItems()}
                        </div>
                        <div className="space-y-4 border-t bg-background p-6">
                            <CheckoutFields />
                        </div>
                    </form>
                </div>

                <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
                    <SheetTrigger asChild>
                        <Button
                            type="button"
                            disabled={cartIsEmpty}
                            className="fixed right-4 bottom-4 left-4 z-40 flex items-center justify-between rounded-full px-6 py-4 shadow-2xl lg:hidden"
                        >
                            <div className="text-left">
                                <p className="text-xs font-semibold tracking-[0.25em] text-white/70 uppercase">
                                    {cartIsEmpty
                                        ? 'Cart'
                                        : `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}
                                </p>
                                <p className="text-base font-semibold">
                                    {cartIsEmpty
                                        ? 'Add menu items'
                                        : formatCurrency(total)}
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
                        className="flex h-[85vh] max-h-[95vh] flex-col rounded-t-3xl border-none p-0 lg:hidden"
                    >
                        <SheetHeader className="border-b bg-muted/40 p-4 text-left">
                            <SheetTitle>Current order</SheetTitle>
                            <SheetDescription>
                                Review the items before sending the ticket to
                                the counter.
                            </SheetDescription>
                        </SheetHeader>
                        <form
                            className="flex h-full flex-col overflow-hidden"
                            onSubmit={handleCheckout}
                        >
                            <div className="flex-1 space-y-3 overflow-y-auto p-4">
                                {renderCartItems()}
                            </div>
                            <div className="shrink-0 space-y-4 border-t bg-background p-4 shadow-[0_-8px_20px_rgba(15,23,42,0.15)]">
                                <CheckoutFields />
                            </div>
                        </form>
                    </SheetContent>
                </Sheet>
            </AppContent>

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
                            <div className="absolute inset-x-0 bottom-0 from-black/80 to-transparent p-5">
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
                                    <p className="mb-3 text-sm font-semibold text-muted-foreground">
                                        Choose a size
                                    </p>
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
                                                        className="flex h-max flex-col items-start"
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
                                    <p className="mb-3 text-sm font-semibold text-muted-foreground">
                                        Extras
                                    </p>
                                    <div className="space-y-2">
                                        {selectedProduct.modifiers.map(
                                            (modifier) => {
                                                const isSelected =
                                                    selectedModifiers.some(
                                                        (item) =>
                                                            item.id ===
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
                                                        className="flex w-full items-center justify-between"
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

            <Dialog
                open={isReceiptOpen && Boolean(recentOrder)}
                onOpenChange={setIsReceiptOpen}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-emerald-600">
                            <BadgeCheck className="size-5" /> Order received
                        </DialogTitle>
                        <p className="text-sm text-muted-foreground">
                            Present this reference number at the counter to pick
                            up your order.
                        </p>
                    </DialogHeader>
                    {recentOrder && (
                        <div className="space-y-4">
                            <div className="rounded-2xl border bg-slate-50 px-4 py-3 text-center text-lg font-semibold text-slate-900">
                                {recentOrder.reference_number}
                            </div>
                            <div className="space-y-2 text-sm">
                                <div className="flex items-center justify-between">
                                    <span>Total</span>
                                    <span className="font-semibold">
                                        {formatCurrency(recentOrder.total)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-slate-500">
                                    <span>Tax</span>
                                    <span>
                                        {formatCurrency(recentOrder.tax)}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-2 text-sm">
                                {receiptItems.map((item) => (
                                    <div
                                        key={`${item.name}-${item.variant}-${item.quantity}`}
                                        className="flex items-center justify-between rounded-lg border px-3 py-2"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-900">
                                                {item.name}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {item.variant
                                                    ? `${item.variant} · `
                                                    : ''}
                                                {item.quantity} ×{' '}
                                                {formatCurrency(
                                                    item.unit_price,
                                                )}
                                            </p>
                                        </div>
                                        <span className="text-sm font-semibold">
                                            {formatCurrency(item.line_total)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            {recentOrder.reference_number ? (
                                <Button asChild className="w-full">
                                    <Link
                                        href={`/self-order/orders/${recentOrder.reference_number}`}
                                    >
                                        View full order
                                    </Link>
                                </Button>
                            ) : null}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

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
import { Label } from '@/components/ui/label';
import { RadioGroup } from '@/components/ui/radio-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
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
import { login, logout as logoutRoute } from '@/routes';
import { formatCurrency } from '@/lib/utils';
import type {
    Category,
    Modifier,
    PosReceipt,
    Product,
    SharedData,
    Variant,
} from '@/types';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import {
    CreditCard,
    Download,
    LogIn,
    LogOut,
    Minus,
    Plus,
    Search,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';

type PaymentMethodMap = Record<string, string>;

type PosPageProps = SharedData & {
    categories: Category[];
    products: Product[];
    taxRate: number;
    paymentMethods: PaymentMethodMap;
    recentOrder?: PosReceipt | null;
};

type CheckoutPayloadItem = {
    product_id: number;
    variant_id: number | null;
    quantity: number;
    modifiers: number[];
};

type CheckoutFormData = {
    customer_name: string;
    customer_email: string;
    items: CheckoutPayloadItem[];
    payments: CheckoutPaymentPayload[];
};

type CheckoutPaymentPayload = {
    method: string;
    amount_due: number;
    amount_received: number;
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

const formatPercent = (value: number) =>
    (value * 100).toFixed(2).replace(/\.00$/, '');

const PosInterface = () => {
    const { props } = usePage<PosPageProps>();
    const authUser = props.auth?.user ?? null;
    const isAuthenticated = Boolean(authUser);
    const categories = useMemo(
        () => props.categories ?? [],
        [props.categories],
    );
    const products = useMemo(() => props.products ?? [], [props.products]);
    const taxRate = props.taxRate ?? 0.1;
    const paymentMethods = useMemo<PaymentMethodMap>(
        () => props.paymentMethods ?? {},
        [props.paymentMethods],
    );
    const paymentMethodFallback = useMemo(
        () => Object.keys(paymentMethods)[0] ?? 'cash',
        [paymentMethods],
    );
    const recentOrder = props.recentOrder ?? null;

    const checkoutForm = useForm<CheckoutFormData>({
        customer_name: '',
        customer_email: '',
        items: [],
        payments: [],
    });

    const { reset: resetCheckoutForm } = checkoutForm;
    const formErrors = checkoutForm.errors as Record<string, string | undefined>;
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>(
        paymentMethodFallback,
    );
    const [cashAmountReceived, setCashAmountReceived] = useState<string>('');
    const [cashInputDirty, setCashInputDirty] = useState<boolean>(false);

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
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isReceiptOpen, setIsReceiptOpen] = useState(Boolean(recentOrder));
    const [receipt, setReceipt] = useState<PosReceipt | null>(recentOrder);

    const handleLogout = () => {
        router.post(
            logoutRoute().url,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    useEffect(() => {
        if (recentOrder) {
            setReceipt(recentOrder);
            setIsReceiptOpen(true);
            setIsCheckoutOpen(false);
            setCart([]);
            resetCheckoutForm('customer_name', 'customer_email');
            setSelectedPaymentMethod(paymentMethodFallback);
            setCashAmountReceived('');
            setCashInputDirty(false);
        }
    }, [recentOrder, paymentMethodFallback, resetCheckoutForm]);

    useEffect(() => {
        if (!Object.keys(paymentMethods).length) {
            return;
        }

        if (!paymentMethods[selectedPaymentMethod]) {
            setSelectedPaymentMethod(paymentMethodFallback);
        }
    }, [paymentMethods, paymentMethodFallback, selectedPaymentMethod]);

    useEffect(() => {
        setIsReceiptOpen(Boolean(recentOrder));
    }, [recentOrder]);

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

    const tax = cartTotal * taxRate;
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

    const paymentEntries = useMemo<CheckoutPaymentPayload[]>(() => {
        const amountDue = chargeTotal;
        const amountReceived =
            selectedPaymentMethod === 'cash'
                ? Math.max(toNumber(cashAmountReceived), 0)
                : amountDue;

        return [
            {
                method: selectedPaymentMethod,
                amount_due: amountDue,
                amount_received: amountReceived,
            },
        ];
    }, [chargeTotal, selectedPaymentMethod, cashAmountReceived]);

    const activePayment = paymentEntries[0];
    const paymentShort = activePayment
        ? activePayment.amount_received + 0.0001 < activePayment.amount_due
        : true;
    const changeDue = paymentShort
        ? 0
        : activePayment.amount_received - activePayment.amount_due;

    useEffect(() => {
        if (selectedPaymentMethod === 'cash') {
            if (!cashInputDirty) {
                setCashAmountReceived(
                    chargeTotal > 0 ? chargeTotal.toFixed(2) : '',
                );
            }
            return;
        }

        setCashAmountReceived('');
        setCashInputDirty(false);
    }, [selectedPaymentMethod, chargeTotal, cashInputDirty]);

    const handleCheckout = () => {
        if (cartIsEmpty) {
            return;
        }

        setIsCheckoutOpen(true);
        setIsCartOpen(false);
    };

    const handleCheckoutSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (cartIsEmpty || checkoutForm.processing) {
            return;
        }

        const payloadItems: CheckoutPayloadItem[] = cart.map((item) => ({
            product_id: item.productId,
            variant_id: item.variant?.id ?? null,
            quantity: item.qty,
            modifiers: item.modifiers.map((modifier) => modifier.id),
        }));

        const paymentsPayload = paymentEntries.map((payment) => ({
            method: payment.method,
            amount_due: parseFloat(payment.amount_due.toFixed(2)),
            amount_received: parseFloat(
                Math.max(payment.amount_received, 0).toFixed(2),
            ),
        }));

        checkoutForm.transform((data) => ({
            ...data,
            items: payloadItems,
            payments: paymentsPayload,
        }));

        checkoutForm.post('/pos/checkout', {
            preserveScroll: true,
            onSuccess: () => {
                setIsCheckoutOpen(false);
                setCart([]);
                closeModal();
                checkoutForm.reset('customer_name', 'customer_email');
                setSelectedPaymentMethod(paymentMethodFallback);
                setCashAmountReceived('');
                setCashInputDirty(false);
            },
        });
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
                    className="flex flex-col gap-3 rounded-2xl border p-3 sm:flex-row sm:items-center"
                >
                    <div className="h-32 w-full overflow-hidden rounded-xl sm:h-16 sm:w-16 sm:shrink-0">
                        <img
                            src={getImage(item.image, item.productId)}
                            alt={item.name}
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <CardTitle className="truncate text-base font-semibold">
                                {item.name}
                            </CardTitle>
                            <span className="text-sm font-bold">
                                {formatCurrency(item.unitPrice * item.qty)}
                            </span>
                        </div>
                        <div className="mt-1 text-xs">
                            {item.variant ? (
                                <span className="block">• {item.variant.name}</span>
                            ) : null}
                            {item.modifiers.map((modifier) => (
                                <span key={modifier.id} className="block">
                                    • + {modifier.name}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className="flex flex-col items-stretch justify-between gap-2 sm:ml-2 sm:items-end">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="self-end text-destructive hover:text-destructive"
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
                                className="size-10 sm:size-7"
                                onClick={() => updateQty(item.cartItemId, -1)}
                            >
                                <Minus size={12} />
                                <span className="sr-only">Decrease {item.name}</span>
                            </Button>
                            <span className="flex w-12 items-center justify-center text-sm sm:w-8">
                                {item.qty}
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-10 sm:size-7"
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
                    <span>
                        Tax ({formatPercent(taxRate)}%)
                    </span>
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
        <AppContent
            fullWidth
            className="flex flex-col gap-6 lg:grid lg:h-dvh lg:grid-cols-8 lg:gap-8"
        >
            {/* LEFT SECTION: MENU & PRODUCTS */}
            <div className="flex min-h-screen flex-col gap-4 lg:col-span-6 lg:h-dvh lg:min-h-0 lg:overflow-hidden">
                <div className="p-6 shadow-sm backdrop-blur-sm transition-colors">
                    <div className="mb-6 flex flex-wrap items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold">Counter</h1>
                        </div>
                        <div className="ml-auto flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                            <div className="flex w-full sm:w-auto sm:justify-end">
                                {isAuthenticated ? (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        className="w-full sm:w-auto"
                                        onClick={handleLogout}
                                    >
                                        <LogOut size={16} />
                                        Log out
                                    </Button>
                                ) : (
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="w-full sm:w-auto"
                                    >
                                        <Link href={login()} prefetch>
                                            <LogIn size={16} />
                                            Log in
                                        </Link>
                                    </Button>
                                )}
                            </div>
                            <div className="w-full sm:max-w-md">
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
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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
                open={isCheckoutOpen}
                onOpenChange={(open) => {
                    setIsCheckoutOpen(open);
                    if (!open) {
                        checkoutForm.clearErrors();
                    }
                }}
            >
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Complete checkout</DialogTitle>
                        <DialogDescription>
                            Review the order, confirm the payment, and finalize the sale.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCheckoutSubmit} className="space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="customer_name">Customer name</Label>
                                <Input
                                    id="customer_name"
                                    placeholder="Optional"
                                    value={checkoutForm.data.customer_name}
                                    onChange={(event) =>
                                        checkoutForm.setData(
                                            'customer_name',
                                            event.target.value,
                                        )
                                    }
                                />
                                {checkoutForm.errors.customer_name ? (
                                    <p className="text-xs text-destructive">
                                        {checkoutForm.errors.customer_name}
                                    </p>
                                ) : null}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="customer_email">Customer email</Label>
                                <Input
                                    id="customer_email"
                                    placeholder="Optional"
                                    type="email"
                                    value={checkoutForm.data.customer_email}
                                    onChange={(event) =>
                                        checkoutForm.setData(
                                            'customer_email',
                                            event.target.value,
                                        )
                                    }
                                />
                                {checkoutForm.errors.customer_email ? (
                                    <p className="text-xs text-destructive">
                                        {checkoutForm.errors.customer_email}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex flex-col gap-1">
                                <Label className="text-base font-semibold">
                                    Payments
                                </Label>
                                <p className="text-sm text-muted-foreground">
                                    Select the payment method and capture any cash received to
                                    calculate change automatically.
                                </p>
                            </div>

                            <div className="hidden sm:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[200px]">Method</TableHead>
                                            <TableHead className="text-right">Due</TableHead>
                                            <TableHead className="w-[200px] text-right">
                                                Received
                                            </TableHead>
                                            <TableHead className="text-right">Change</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow>
                                            <TableCell>
                                                <Select
                                                    value={selectedPaymentMethod}
                                                    onValueChange={(value) => {
                                                        setSelectedPaymentMethod(value);
                                                        setCashInputDirty(false);
                                                    }}
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select method" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {Object.entries(paymentMethods).map(
                                                            ([key, label]) => (
                                                                <SelectItem key={key} value={key}>
                                                                    {label}
                                                                </SelectItem>
                                                            ),
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                                {formErrors['payments.0.method'] ? (
                                                    <p className="mt-1 text-xs text-destructive">
                                                        {formErrors['payments.0.method']}
                                                    </p>
                                                ) : null}
                                            </TableCell>
                                            <TableCell className="text-right font-medium">
                                                {formatCurrency(chargeTotal)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {selectedPaymentMethod === 'cash' ? (
                                                    <div className="space-y-1">
                                                        <Input
                                                            type="number"
                                                            inputMode="decimal"
                                                            step="0.01"
                                                            min="0"
                                                            value={cashAmountReceived}
                                                            onChange={(event) => {
                                                                setCashInputDirty(true);
                                                                setCashAmountReceived(event.target.value);
                                                            }}
                                                        />
                                                        {formErrors['payments.0.amount_received'] ? (
                                                            <p className="text-xs text-destructive">
                                                                {formErrors['payments.0.amount_received']}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <span className="font-medium">
                                                        {formatCurrency(chargeTotal)}
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold">
                                                {formatCurrency(Math.max(changeDue, 0))}
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="space-y-3 sm:hidden">
                                <div className="space-y-2 rounded-2xl border p-4 text-sm">
                                    <div className="space-y-1">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                            Method
                                        </p>
                                        <Select
                                            value={selectedPaymentMethod}
                                            onValueChange={(value) => {
                                                setSelectedPaymentMethod(value);
                                                setCashInputDirty(false);
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select method" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(paymentMethods).map(([key, label]) => (
                                                    <SelectItem key={key} value={key}>
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {formErrors['payments.0.method'] ? (
                                            <p className="text-xs text-destructive">
                                                {formErrors['payments.0.method']}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="flex flex-wrap gap-4">
                                        <div className="flex-1 min-w-[120px]">
                                            <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                                Due
                                            </p>
                                            <p className="text-base font-semibold">
                                                {formatCurrency(chargeTotal)}
                                            </p>
                                        </div>
                                        <div className="flex-1 min-w-[120px]">
                                            <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                                Received
                                            </p>
                                            {selectedPaymentMethod === 'cash' ? (
                                                <div className="space-y-1">
                                                    <Input
                                                        type="number"
                                                        inputMode="decimal"
                                                        step="0.01"
                                                        min="0"
                                                        value={cashAmountReceived}
                                                        onChange={(event) => {
                                                            setCashInputDirty(true);
                                                            setCashAmountReceived(event.target.value);
                                                        }}
                                                    />
                                                    {formErrors['payments.0.amount_received'] ? (
                                                        <p className="text-xs text-destructive">
                                                            {formErrors['payments.0.amount_received']}
                                                        </p>
                                                    ) : null}
                                                </div>
                                            ) : (
                                                <p className="text-base font-semibold">
                                                    {formatCurrency(chargeTotal)}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                            Change
                                        </p>
                                        <p className="text-base font-semibold">
                                            {formatCurrency(Math.max(changeDue, 0))}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {formErrors.payments ? (
                                <p className="text-xs text-destructive">
                                    {formErrors.payments}
                                </p>
                            ) : null}
                        </div>

                        <div className="rounded-2xl border">
                            <div className="border-b p-4">
                                <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                    Order items ({totalItems})
                                </p>
                            </div>
                            <div className="max-h-60 space-y-3 overflow-y-auto p-4">
                                {cart.map((item) => (
                                    <div key={item.cartItemId} className="text-sm">
                                        <div className="flex items-center justify-between">
                                            <p className="font-medium">
                                                {item.qty}× {item.name}
                                            </p>
                                            <p className="text-right font-semibold">
                                                {formatCurrency(item.unitPrice * item.qty)}
                                            </p>
                                        </div>
                                        {item.variant ? (
                                            <p className="text-muted-foreground">
                                                • {item.variant.name}
                                            </p>
                                        ) : null}
                                        {item.modifiers.map((modifier) => (
                                            <p
                                                key={modifier.id}
                                                className="text-muted-foreground"
                                            >
                                                • +{modifier.name}
                                            </p>
                                        ))}
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-2 border-t p-4 text-sm">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span>{formatCurrency(cartTotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>
                                        Tax ({formatPercent(taxRate)}%)
                                    </span>
                                    <span>{formatCurrency(tax)}</span>
                                </div>
                                <Separator />
                                <div className="flex justify-between text-base font-semibold">
                                    <span>Total due</span>
                                    <span>{formatCurrency(chargeTotal)}</span>
                                </div>
                                <div className="flex justify-between text-base text-muted-foreground">
                                    <span>Received</span>
                                    <span>{formatCurrency(activePayment?.amount_received ?? 0)}</span>
                                </div>
                                <div className="flex justify-between text-base font-semibold">
                                    <span>Change</span>
                                    <span
                                        className={
                                            paymentShort ? 'text-destructive' : undefined
                                        }
                                    >
                                        {formatCurrency(Math.max(changeDue, 0))}
                                    </span>
                                </div>
                                {paymentShort ? (
                                    <p className="text-xs text-destructive">
                                        Payment must cover the total due before completing checkout.
                                    </p>
                                ) : null}
                                {checkoutForm.errors.items ? (
                                    <p className="text-xs text-destructive">
                                        {checkoutForm.errors.items}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                className="w-full sm:w-auto"
                                onClick={() => setIsCheckoutOpen(false)}
                                disabled={checkoutForm.processing}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="w-full sm:w-auto"
                                disabled={
                                    cartIsEmpty ||
                                    checkoutForm.processing ||
                                    paymentShort
                                }
                            >
                                {checkoutForm.processing
                                    ? 'Processing…'
                                    : `Charge ${formatCurrency(chargeTotal)}`}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(receipt) && isReceiptOpen}
                onOpenChange={(open) => {
                    setIsReceiptOpen(open);
                    if (!open) {
                        setReceipt(null);
                    }
                }}
            >
                <DialogContent className="max-w-xl">
                    {receipt ? (
                        <>
                            <DialogHeader>
                                <DialogTitle>Receipt #{receipt.reference_number}</DialogTitle>
                                <DialogDescription>
                                    {new Date(receipt.placed_at).toLocaleString()}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4">
                                <div className="grid gap-2 rounded-2xl border p-4 text-sm">
                                    <div className="flex justify-between">
                                        <span>Payment</span>
                                        <span className="font-medium">
                                            {paymentMethods[receipt.payment_method] ??
                                                receipt.payment_method}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Customer</span>
                                        <span>
                                            {receipt.customer_name ?? 'Walk-in'}
                                            {receipt.customer_email
                                                ? ` · ${receipt.customer_email}`
                                                : ''}
                                        </span>
                                    </div>
                                </div>

                                {receipt.payments?.length ? (
                                    <div className="rounded-2xl border">
                                        <div className="border-b p-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                            Payment breakdown
                                        </div>
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Method</TableHead>
                                                    <TableHead className="text-right">
                                                        Due
                                                    </TableHead>
                                                    <TableHead className="text-right">
                                                        Received
                                                    </TableHead>
                                                    <TableHead className="text-right">
                                                        Change
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {receipt.payments.map((payment, index) => (
                                                    <TableRow key={`${payment.method}-${index}`}>
                                                        <TableCell className="font-medium">
                                                            {paymentMethods[payment.method] ??
                                                                payment.method}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(payment.amount_due)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(payment.amount_received)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(Math.max(payment.change, 0))}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : null}

                                <div className="rounded-2xl border">
                                    <div className="border-b p-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                                        Items
                                    </div>
                                    <div className="divide-y">
                                        {receipt.items.map((item, index) => (
                                            <div
                                                key={`${item.name}-${index}`}
                                                className="p-4 text-sm"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <p className="font-medium">
                                                        {item.quantity}× {item.name}
                                                    </p>
                                                    <p className="font-semibold">
                                                        {formatCurrency(item.line_total)}
                                                    </p>
                                                </div>
                                                {item.variant ? (
                                                    <p className="text-muted-foreground">
                                                        • {item.variant}
                                                    </p>
                                                ) : null}
                                                {item.modifiers.map((modifier) => (
                                                    <p
                                                        key={modifier.id}
                                                        className="text-muted-foreground"
                                                    >
                                                        • +{modifier.name}
                                                    </p>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2 rounded-2xl border p-4 text-sm">
                                    <div className="flex justify-between">
                                        <span>Subtotal</span>
                                        <span>{formatCurrency(receipt.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>
                                            Tax ({formatPercent(receipt.tax_rate)}%)
                                        </span>
                                        <span>{formatCurrency(receipt.tax)}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between text-base font-semibold">
                                        <span>Total</span>
                                        <span>{formatCurrency(receipt.total)}</span>
                                    </div>
                                    <div className="flex justify-between text-base">
                                        <span>Paid</span>
                                        <span>{formatCurrency(receipt.amount_paid)}</span>
                                    </div>
                                    <div className="flex justify-between text-base font-semibold">
                                        <span>Change</span>
                                        <span>{formatCurrency(receipt.change)}</span>
                                    </div>
                                </div>
                            </div>

                            <DialogFooter className="flex flex-col gap-2 sm:flex-row">
                                {receipt.receipt_url ? (
                                    <Button type="button" variant="secondary" asChild>
                                        <a
                                            href={receipt.receipt_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            download
                                        >
                                            <Download className="mr-2 h-4 w-4" />
                                            Download receipt
                                        </a>
                                    </Button>
                                ) : null}
                                <Button type="button" onClick={() => setIsReceiptOpen(false)}>
                                    Close
                                </Button>
                            </DialogFooter>
                        </>
                    ) : null}
                </DialogContent>
            </Dialog>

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

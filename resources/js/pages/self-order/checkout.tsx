import { AppContent } from '@/components/app-content';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/utils';
import {
    type PosReceipt,
    type SelfOrderCartSnapshot,
    type SharedData,
} from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent } from 'react';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';

const getImage = (image?: string | null, seed?: number | string) =>
    image ?? `${FALLBACK_IMAGE}&sig=${seed ?? 'self-order'}`;

type CheckoutFormItem = {
    token: string;
    note: string;
};

type CheckoutFormData = {
    customer_name: string;
    customer_email: string;
    payment_method: string;
    order_note: string;
    items: CheckoutFormItem[];
};

type CheckoutPageProps = SharedData & {
    cart: SelfOrderCartSnapshot;
    paymentMethods: Record<string, string>;
    recentOrder?: PosReceipt | null;
};

export default function SelfOrderCheckoutPage() {
    const { props } = usePage<CheckoutPageProps>();
    const cart = props.cart;
    const { auth } = usePage<SharedData>().props;
    const paymentMethods = props.paymentMethods ?? {};
    const cartItems = cart.items ?? [];
    const defaultPaymentMethod = Object.keys(paymentMethods)[0] ?? '';

    const checkoutForm = useForm<CheckoutFormData>({
        customer_name: auth.user.name ?? '',
        customer_email: auth.user.email ?? '',
        payment_method: defaultPaymentMethod,
        order_note: '',
        items: cartItems.map((item) => ({ token: item.token, note: '' })),
    });
    const formErrors = checkoutForm.errors as Record<string, string | undefined>;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        checkoutForm.post('/self-order', {
            preserveScroll: true,
        });
    };

    const handleItemNoteChange = (token: string, value: string) => {
        checkoutForm.setData(
            'items',
            checkoutForm.data.items.map((item) =>
                item.token === token ? { ...item, note: value } : item,
            ),
        );
    };

    const getItemNoteValue = (token: string) =>
        checkoutForm.data.items.find((item) => item.token === token)?.note ??
        '';

    if (!cartItems.length) {
        return (
            <AppContent className="flex min-h-screen items-center justify-center bg-muted/30">
                <Card className="max-w-md text-center">
                    <CardHeader>
                        <CardTitle>Checkout expired</CardTitle>
                        <CardDescription>
                            Your checkout session is empty. Please rebuild your
                            order from the menu.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <Button asChild>
                            <Link href="/self-order">Back to menu</Link>
                        </Button>
                    </CardContent>
                </Card>
            </AppContent>
        );
    }

    return (
        <>
            <Head title="Self order checkout" />
            <AppContent className="min-h-screen bg-muted/30 px-4 py-8 sm:px-6 lg:px-8">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 lg:flex-row lg:gap-10">
                    <div className="flex-1 space-y-6">
                        <div className="flex flex-col gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
                            <div className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
                                    Checkout
                                </p>
                                <h1 className="text-3xl font-bold tracking-tight">
                                    Confirm your pick-up order
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Provide contact details, choose a payment method, and leave optional notes before submitting.
                                </p>
                            </div>
                            <Button variant="outline" asChild className="justify-center">
                                <Link href="/self-order" className="inline-flex items-center gap-2">
                                    <ArrowLeft size={16} /> Back to menu
                                </Link>
                            </Button>
                        </div>

                        <form className="space-y-6" onSubmit={handleSubmit}>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Guest details</CardTitle>
                                    <CardDescription>
                                        We will send the receipt to this email
                                        in case you need a copy.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="grid gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="customer_name">
                                            Full name
                                        </Label>
                                        <Input
                                            id="customer_name"
                                            value={
                                                checkoutForm.data.customer_name
                                            }
                                            onChange={(event) =>
                                                checkoutForm.setData(
                                                    'customer_name',
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Jamie Carter"
                                        />
                                        <InputError
                                            message={
                                                checkoutForm.errors
                                                    .customer_name
                                            }
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="customer_email">
                                            Email address
                                        </Label>
                                        <Input
                                            id="customer_email"
                                            type="email"
                                            value={
                                                checkoutForm.data.customer_email
                                            }
                                            onChange={(event) =>
                                                checkoutForm.setData(
                                                    'customer_email',
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="you@example.com"
                                        />
                                        <InputError
                                            message={
                                                checkoutForm.errors
                                                    .customer_email
                                            }
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Payment & order note</CardTitle>
                                    <CardDescription>
                                        Payments are completed at pickup. Let us
                                        know how you plan to settle up and leave
                                        instructions for the barista.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="payment_method">
                                            Payment method
                                        </Label>
                                        <Select
                                            value={
                                                checkoutForm.data.payment_method
                                            }
                                            onValueChange={(value) =>
                                                checkoutForm.setData(
                                                    'payment_method',
                                                    value,
                                                )
                                            }
                                            disabled={
                                                !Object.keys(paymentMethods)
                                                    .length
                                            }
                                        >
                                            <SelectTrigger id="payment_method">
                                                <SelectValue placeholder="Choose how you'll pay" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {Object.entries(
                                                    paymentMethods,
                                                ).map(([value, label]) => (
                                                    <SelectItem
                                                        key={value}
                                                        value={value}
                                                    >
                                                        {label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError
                                            message={
                                                checkoutForm.errors
                                                    .payment_method
                                            }
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="order_note">
                                            Order note
                                        </Label>
                                        <textarea
                                            id="order_note"
                                            value={checkoutForm.data.order_note}
                                            onChange={(event) =>
                                                checkoutForm.setData(
                                                    'order_note',
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Add delivery instructions, allergies, or pickup timing."
                                            className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none"
                                        />
                                        <InputError
                                            message={
                                                checkoutForm.errors.order_note
                                            }
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="flex flex-col gap-6 lg:flex-row">
                                <div className="flex-1 space-y-4">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Item notes</CardTitle>
                                            <CardDescription>
                                                Tell us how to customize each
                                                drink or pastry. We'll attach
                                                the note to the ticket for the
                                                barista.
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            {cartItems.map((item, index) => {
                                                const noteErrorKey = `items.${index}.note`;
                                                const noteError = formErrors[noteErrorKey];

                                                return (
                                                    <div
                                                        key={item.token}
                                                        className="rounded-2xl border bg-background/60 p-4"
                                                    >
                                                        <div className="flex gap-3">
                                                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                                                                <img
                                                                    src={getImage(
                                                                        item.image,
                                                                        item.product_id,
                                                                    )}
                                                                    alt={
                                                                        item.name
                                                                    }
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <div>
                                                                        <p className="text-base font-semibold">
                                                                            {
                                                                                item.name
                                                                            }
                                                                        </p>
                                                                        {item.variant && (
                                                                            <p className="text-xs text-muted-foreground">
                                                                                {
                                                                                    item.variant
                                                                                }
                                                                            </p>
                                                                        )}
                                                                        {item
                                                                            .modifiers
                                                                            ?.length ? (
                                                                            <p className="text-xs text-muted-foreground">
                                                                                {item.modifiers
                                                                                    .map(
                                                                                        (
                                                                                            modifier,
                                                                                        ) =>
                                                                                            modifier.name,
                                                                                    )
                                                                                    .join(
                                                                                        ' · ',
                                                                                    )}
                                                                            </p>
                                                                        ) : null}
                                                                    </div>
                                                                    <div className="text-right text-sm font-semibold">
                                                                        <p className="text-xs tracking-[0.25em] text-muted-foreground uppercase">
                                                                            Qty{' '}
                                                                            {
                                                                                item.quantity
                                                                            }
                                                                        </p>
                                                                        <p>
                                                                            {formatCurrency(
                                                                                item.line_total,
                                                                            )}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <div className="mt-3 space-y-2">
                                                                    <Label
                                                                        htmlFor={`note-${item.token}`}
                                                                        className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase"
                                                                    >
                                                                        Item
                                                                        note
                                                                    </Label>
                                                                    <textarea
                                                                        id={`note-${item.token}`}
                                                                        value={getItemNoteValue(
                                                                            item.token,
                                                                        )}
                                                                        onChange={(
                                                                            event,
                                                                        ) =>
                                                                            handleItemNoteChange(
                                                                                item.token,
                                                                                event
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        placeholder="Add sweetness level, milk preference, etc."
                                                                        className="min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none"
                                                                    />
                                                                    <InputError
                                                                        message={
                                                                            noteError
                                                                        }
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </CardContent>
                                    </Card>
                                </div>

                                <div className="w-full lg:max-w-sm">
                                    <Card className="sticky top-6">
                                        <CardHeader>
                                            <CardTitle>Order summary</CardTitle>
                                            <CardDescription>
                                                Tax is calculated using your kiosk configuration and is due at pickup.
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="space-y-2 text-sm">
                                                <div className="flex items-center justify-between">
                                                    <span>Subtotal</span>
                                                    <span>
                                                        {formatCurrency(
                                                            cart.subtotal,
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span>
                                                        Tax (
                                                        {(
                                                            cart.tax_rate * 100
                                                        ).toFixed(1)}
                                                        %)
                                                    </span>
                                                    <span>
                                                        {formatCurrency(
                                                            cart.tax,
                                                        )}
                                                    </span>
                                                </div>
                                                <Separator />
                                                <div className="flex items-center justify-between text-base font-semibold">
                                                    <span>Total</span>
                                                    <span>
                                                        {formatCurrency(
                                                            cart.total,
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                            <InputError
                                                message={
                                                    checkoutForm.errors.items
                                                }
                                            />
                                            <Button
                                                type="submit"
                                                className="w-full"
                                                disabled={
                                                    checkoutForm.processing
                                                }
                                            >
                                                {checkoutForm.processing
                                                    ? 'Placing order...'
                                                    : `Place order · ${formatCurrency(cart.total)}`}
                                            </Button>
                                            <p className="text-xs text-muted-foreground">
                                                You'll receive a confirmation on
                                                screen right away. Please
                                                present the reference number
                                                when you arrive.
                                            </p>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </AppContent>
        </>
    );
}

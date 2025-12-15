import { cn, formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import InputError from "./input-error";
import { Separator } from "./ui/separator";
import { Button } from "./ui/button";
import { SelfOrderCartSnapshot } from "@/types";

type CheckoutSummaryCardProps = {
    cart: SelfOrderCartSnapshot;
    processing: boolean;
    lineItemError?: string;
    className?: string;
};

export const CheckoutSummaryCard = ({
    cart,
    processing,
    lineItemError,
    className,
}: CheckoutSummaryCardProps) => (
    <Card
        className={cn(
            'border border-border/70 bg-background/90 shadow-lg ring-1 ring-black/5 backdrop-blur',
            className,
        )}
    >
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
                    <span>{formatCurrency(cart.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span>Tax ({(cart.tax_rate * 100).toFixed(1)}%)</span>
                    <span>{formatCurrency(cart.tax)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-base font-semibold">
                    <span>Total</span>
                    <span>{formatCurrency(cart.total)}</span>
                </div>
            </div>
            <InputError message={lineItemError} />
            <Button type="submit" className="w-full" disabled={processing}>
                {processing ? 'Placing order...' : `Place order · ${formatCurrency(cart.total)}`}
            </Button>
            <p className="text-xs text-muted-foreground">
                You'll receive a confirmation on screen right away. Please present the reference number when you arrive.
            </p>
        </CardContent>
    </Card>
);

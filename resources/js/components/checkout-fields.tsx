import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/utils';
import { AuthPrompt } from './auth-prompt';

type CheckoutFieldsProps = {
    cartSubtotal: number;
    taxRate: number;
    tax: number;
    total: number;
    cartIsEmpty: boolean;
    isAuthenticated: boolean;
    isPreparingCheckout: boolean;
    onCheckout: () => void;
    prepareError?: string | null;
};

export function CheckoutFields({
    cartSubtotal,
    taxRate,
    tax,
    total,
    cartIsEmpty,
    isAuthenticated,
    isPreparingCheckout,
    onCheckout,
    prepareError,
}: CheckoutFieldsProps) {
    return (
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
                    onClick={onCheckout}
                    disabled={cartIsEmpty || isPreparingCheckout}
                >
                    {isPreparingCheckout
                        ? 'Preparing checkout...'
                        : cartIsEmpty
                          ? 'Add menu items'
                          : `Review & checkout · ${formatCurrency(total)}`}
                </Button>
            ) : (
                <AuthPrompt isGuest size="compact" />
            )}
            <InputError message={prepareError ?? undefined} />
        </>
    );
}

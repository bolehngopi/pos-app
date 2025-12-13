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
import { Separator } from '@/components/ui/separator';
import AppLayout from '@/layouts/app-layout';
import { formatCurrency } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { type ChangeEvent, useMemo, useState } from 'react';

const defaultState = {
    materials: '0',
    labor: '0',
    packaging: '0',
    overhead: '0',
    other: '0',
    quantity: '1',
    margin: '20',
};

type CalculatorState = typeof defaultState;

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Operations', href: '#' },
    { title: 'HPP Calculator', href: '/hpp' },
];

const parseAmount = (value: string): number => {
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? 0 : parsed;
};

export default function HppCalculatorPage() {
    const [state, setState] = useState<CalculatorState>(defaultState);

    const numericValues = useMemo(() => ({
        materials: parseAmount(state.materials),
        labor: parseAmount(state.labor),
        packaging: parseAmount(state.packaging),
        overhead: parseAmount(state.overhead),
        other: parseAmount(state.other),
        quantity: Math.max(1, parseAmount(state.quantity) || 1),
        margin: Math.max(0, parseAmount(state.margin)),
    }), [state]);

    const totalCost = useMemo(
        () =>
            numericValues.materials +
            numericValues.labor +
            numericValues.packaging +
            numericValues.overhead +
            numericValues.other,
        [numericValues],
    );

    const unitCost = totalCost / numericValues.quantity;
    const suggestedPrice = numericValues.margin
        ? unitCost * (1 + numericValues.margin / 100)
        : unitCost;
    const marginValue = suggestedPrice - unitCost;

    const handleChange = (field: keyof CalculatorState) =>
        (event: ChangeEvent<HTMLInputElement>) => {
            setState((prev) => ({
                ...prev,
                [field]: event.target.value,
            }));
        };

    const handleReset = () => setState(defaultState);

    const breakdown = [
        { label: 'Raw materials', value: numericValues.materials },
        { label: 'Labor', value: numericValues.labor },
        { label: 'Packaging', value: numericValues.packaging },
        { label: 'Overhead', value: numericValues.overhead },
        { label: 'Other costs', value: numericValues.other },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="HPP Calculator" />

            <div className="space-y-6 p-4">
                <div>
                    <h1 className="text-2xl font-bold">HPP calculator</h1>
                    <p className="text-sm text-muted-foreground">
                        Figure out your total product cost (Harga Pokok Produksi) and a suggested selling price in seconds.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                    <Card>
                        <CardHeader>
                            <CardTitle>Cost inputs</CardTitle>
                            <CardDescription>Enter the current cost structure for the batch you are producing.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="materials">Raw materials</Label>
                                    <Input
                                        id="materials"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={state.materials}
                                        onChange={handleChange('materials')}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="labor">Labor</Label>
                                    <Input
                                        id="labor"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={state.labor}
                                        onChange={handleChange('labor')}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="packaging">Packaging</Label>
                                    <Input
                                        id="packaging"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={state.packaging}
                                        onChange={handleChange('packaging')}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="overhead">Overhead</Label>
                                    <Input
                                        id="overhead"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={state.overhead}
                                        onChange={handleChange('overhead')}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="other">Other</Label>
                                    <Input
                                        id="other"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={state.other}
                                        onChange={handleChange('other')}
                                        placeholder="0"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="quantity">Quantity produced</Label>
                                    <Input
                                        id="quantity"
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={state.quantity}
                                        onChange={handleChange('quantity')}
                                        placeholder="1"
                                    />
                                </div>
                            </div>

                            <Separator />

                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="margin">Target margin (%)</Label>
                                    <Input
                                        id="margin"
                                        type="number"
                                        min="0"
                                        step="0.1"
                                        value={state.margin}
                                        onChange={handleChange('margin')}
                                        placeholder="20"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <Button type="button" variant="outline" onClick={handleReset} className="w-full">
                                        Reset values
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="h-fit">
                        <CardHeader>
                            <CardTitle>Summary</CardTitle>
                            <CardDescription>Live HPP results based on your inputs.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Total cost</p>
                                <p className="text-2xl font-semibold">{formatCurrency(totalCost)}</p>
                                <p className="text-xs text-muted-foreground">
                                    Batch of {numericValues.quantity.toLocaleString()} units
                                </p>
                            </div>
                            <div className="rounded-lg border p-4">
                                <p className="text-sm text-muted-foreground">Cost per unit</p>
                                <p className="text-xl font-semibold">{formatCurrency(unitCost)}</p>
                            </div>
                            <div className="rounded-lg border p-4">
                                <p className="text-sm text-muted-foreground">Suggested price</p>
                                <p className="text-xl font-semibold">{formatCurrency(suggestedPrice)}</p>
                                <p className="text-xs text-muted-foreground">
                                    Margin {numericValues.margin}% ({formatCurrency(marginValue)} per unit)
                                </p>
                            </div>
                            <Separator />
                            <div className="space-y-2">
                                <p className="text-sm font-semibold text-muted-foreground">Breakdown</p>
                                <ul className="space-y-1 text-sm">
                                    {breakdown.map((entry) => (
                                        <li key={entry.label} className="flex items-center justify-between">
                                            <span>{entry.label}</span>
                                            <span>{formatCurrency(entry.value)}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

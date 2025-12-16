import { InertiaLinkProps } from '@inertiajs/react';
import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    sidebarOpen: boolean;
    flash?: FlashMessages;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name?: string;
    username: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    description?: string;
    image?: string | null;
    image_path?: string | null;
    products_count?: number;
    created_at: string;
    updated_at: string;
}

export interface Product {
    id: number;
    category_id: number;
    category?: Category;
    name: string;
    description?: string;
    price: number;
    is_active: boolean;
    image?: string;
    image_path?: string;
    stock_quantity?: number;
    variants?: Variant[];
    modifiers?: Modifier[];
    created_at: string;
    updated_at: string;
}

export interface Variant {
    id: number;
    product?: Product;
    name: string;
    price: number;
    created_at: string;
    updated_at: string;
}

export interface Modifier {
    id: number;
    product?: Product;
    name: string;
    price: number;
    created_at: string;
    updated_at: string;
}

export interface Order {
    id: number;
    reference_number: string;
    customer_name?: string | null;
    customer_email?: string | null;
    total_amount: number;
    status: string;
    cashier_id?: number | null;
    cashier?: User;
    created_at: string;
    updated_at: string;
    order_items?: OrderItem[];
    order_items_count?: number;
    notes: string | null;
    payments?: Payment[];
}

export interface OrderItem {
    id: number;
    product?: Product;
    variant?: Variant | null;
    order?: Order;
    quantity: number;
    price: number;
    modifiers?: PosReceiptItemModifier[] | null;
    created_at: string;
    updated_at: string;
}

export interface Payment {
    id: number;
    order_id?: number | null;
    provider?: string | null;
    external_id: string;
    invoice_id?: string | null;
    reference_id?: string | null;
    customer_id?: string | null;
    currency: string;
    amount: number;
    amount_received?: number | null;
    fee: number;
    status: string;
    payment_method_type?: string | null;
    payment_channel?: string | null;
    paid_at?: string | null;
    expires_at?: string | null;
    metadata?: Record<string, unknown> | null;
    response_payload?: Record<string, unknown> | null;
    failure_code?: string | null;
    failure_message?: string | null;
    created_at: string;
    updated_at: string;
}

export interface PosReceiptItemModifier {
    id: number;
    name: string;
    price: number;
}

export interface PosReceiptItem {
    name: string;
    variant?: string | null;
    modifiers: PosReceiptItemModifier[];
    quantity: number;
    unit_price: number;
    line_total: number;
}

export interface PosReceiptPayment {
    method: string;
    amount_due: number;
    amount_received: number;
    change: number;
}

export interface PosReceipt {
    reference_number: string;
    subtotal: number;
    tax: number;
    tax_rate: number;
    total: number;
    amount_paid: number;
    change: number;
    payment_method: string;
    customer_name?: string | null;
    customer_email?: string | null;
    placed_at: string;
    items: PosReceiptItem[];
    payments?: PosReceiptPayment[];
    receipt_url?: string;
}

export interface SelfOrderCartItem {
    token: string;
    product_id: number;
    variant_id?: number | null;
    name: string;
    variant?: string | null;
    image?: string | null;
    modifiers: PosReceiptItemModifier[];
    quantity: number;
    unit_price: number;
    line_total: number;
}

export interface SelfOrderCartSnapshot {
    items: SelfOrderCartItem[];
    subtotal: number;
    tax: number;
    total: number;
    tax_rate: number;
}

export type CartItem = {
    cartItemId: string;
    productId: number;
    name: string;
    image?: string | null;
    variant?: Variant | null;
    modifiers: Modifier[];
    unitPrice: number;
    qty: number;
};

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

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    sidebarOpen: boolean;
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
    image?: string;
    image_path?: string;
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
    total_amount: number;
    status: string;
    items: OrderItem[];
    cashier_id?: number;
    cashier?: User;
    created_at: string;
    updated_at: string;
}

export interface OrderItem {
    id: number;
    product?: Product;
    order?: Order;
    quantity: number;
    price: number;
    created_at: string;
    updated_at: string;
}

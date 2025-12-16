import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { Boxes, FolderTree, Monitor, ReceiptText } from 'lucide-react';
import AppLogo from './app-logo';
import orders from '@/routes/orders';

const mainNavItems: NavItem[] = [
    {
        title: 'Orders',
        href: orders.index(),
        icon: ReceiptText,
    },
    {
        title: 'Products',
        href: '/products',
        icon: Boxes,
    },
    {
        title: 'Categories',
        href: '/categories',
        icon: FolderTree,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'POS',
        href: '/pos',
        icon: Monitor,
    }
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={orders.index()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

import { AppContent } from '@/components/app-content';
import AppHeaderLayout from '@/layouts/app/app-header-layout';
import {
    Coffee,
    CreditCard,
    Minus,
    Plus,
    Search,
    ShoppingCart,
    Trash2,
    Utensils,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';

// --- MOCK DATA ---
const CATEGORIES = [
    { id: 'all', name: 'All Items', icon: null },
    { id: 1, name: 'Coffee', icon: <Coffee size={18} /> },
    { id: 2, name: 'Food', icon: <Utensils size={18} /> },
    { id: 3, name: 'Desserts', icon: <ShoppingCart size={18} /> },
];

const PRODUCTS = [
    {
        id: 1,
        category_id: 1,
        name: 'Caramel Macchiato',
        base_price: 4.5,
        image: 'https://images.unsplash.com/photo-1485808191679-5f8c7c8606af?auto=format&fit=crop&w=400&q=80',
        variants: [
            { id: 'v1', name: 'Small', price: 0 },
            { id: 'v2', name: 'Medium', price: 0.5 },
            { id: 'v3', name: 'Large', price: 1.0 },
        ],
        modifiers: [
            { id: 'm1', name: 'Extra Shot', price: 1.5 },
            { id: 'm2', name: 'Oat Milk', price: 0.75 },
            { id: 'm3', name: 'Vanilla Syrup', price: 0.5 },
        ],
    },
    {
        id: 2,
        category_id: 1,
        name: 'Iced Americano',
        base_price: 3.25,
        image: 'https://images.unsplash.com/photo-1517701604599-bb29b5c7355c?auto=format&fit=crop&w=400&q=80',
        variants: [
            { id: 'v1', name: 'Regular', price: 0 },
            { id: 'v2', name: 'Large', price: 0.75 },
        ],
        modifiers: [{ id: 'm1', name: 'Extra Shot', price: 1.5 }],
    },
    {
        id: 3,
        category_id: 2,
        name: 'Avocado Toast',
        base_price: 8.5,
        image: 'https://images.unsplash.com/photo-1588137372308-15f75323a4dd?auto=format&fit=crop&w=400&q=80',
        variants: [],
        modifiers: [
            { id: 'm4', name: 'Add Egg', price: 1.5 },
            { id: 'm5', name: 'Bacon Bits', price: 2.0 },
        ],
    },
    {
        id: 4,
        category_id: 2,
        name: 'Club Sandwich',
        base_price: 10.0,
        image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=400&q=80',
        variants: [],
        modifiers: [],
    },
    {
        id: 5,
        category_id: 3,
        name: 'Cheesecake',
        base_price: 5.5,
        image: 'https://images.unsplash.com/photo-1524351199678-941a58a3dfcd?auto=format&fit=crop&w=400&q=80',
        variants: [],
        modifiers: [],
    },
];

const PosInterface = () => {
    const [cart, setCart] = useState([]);
    const [activeCategory, setActiveCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Modal State
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedVariant, setSelectedVariant] = useState(null);
    const [selectedModifiers, setSelectedModifiers] = useState([]);

    // --- LOGIC ---
    const handleProductClick = (product) => {
        if (
            (!product.variants || product.variants.length === 0) &&
            (!product.modifiers || product.modifiers.length === 0)
        ) {
            addToCart(product, null, []);
        } else {
            setSelectedProduct(product);
            setSelectedVariant(
                product.variants && product.variants.length > 0
                    ? product.variants[0]
                    : null,
            );
            setSelectedModifiers([]);
        }
    };

    const addToCart = (product, variant, modifiers) => {
        let finalPrice = product.base_price;
        if (variant) finalPrice += variant.price;
        modifiers.forEach((mod) => (finalPrice += mod.price));

        const cartItemId = `${product.id}-${variant ? variant.id : 'base'}-${modifiers
            .map((m) => m.id)
            .sort()
            .join('')}`;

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
                    ...product,
                    cartItemId,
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

    const toggleModifier = (modifier) => {
        if (selectedModifiers.find((m) => m.id === modifier.id)) {
            setSelectedModifiers((prev) =>
                prev.filter((m) => m.id !== modifier.id),
            );
        } else {
            setSelectedModifiers((prev) => [...prev, modifier]);
        }
    };

    const updateQty = (cartItemId, delta) => {
        setCart((prev) =>
            prev.map((item) => {
                if (item.cartItemId === cartItemId) {
                    return { ...item, qty: Math.max(1, item.qty + delta) };
                }
                return item;
            }),
        );
    };

    const removeFromCart = (cartItemId) => {
        setCart((prev) =>
            prev.filter((item) => item.cartItemId !== cartItemId),
        );
    };

    const filteredProducts = useMemo(() => {
        return PRODUCTS.filter((p) => {
            const matchesCategory =
                activeCategory === 'all' || p.category_id === activeCategory;
            const matchesSearch = p.name
                .toLowerCase()
                .includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [activeCategory, searchQuery]);

    const cartTotal = cart.reduce(
        (sum, item) => sum + item.unitPrice * item.qty,
        0,
    );
    const tax = cartTotal * 0.1;

    return (
        // MAIN CONTAINER: Uses dark:bg-gray-900 for dark mode background
        <AppContent className='flex h-dvh'>
            {/* LEFT SECTION: MENU & PRODUCTS */}
            <div className="relative flex h-full flex-1 flex-col">
                {/* Header */}
                <div className="z-10 border-b border-transparent bg-white p-6 shadow-sm transition-colors dark:border-gray-700 dark:bg-gray-800">
                    <div className="mb-6 flex items-center justify-between">
                        <h1 className="text-2xl font-bold">Cafe POS</h1>

                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <Search
                                    className="absolute top-1/2 left-3 -translate-y-1/2 transform text-gray-400"
                                    size={20}
                                />
                                <input
                                    type="text"
                                    placeholder="Search menu..."
                                    className="w-64 rounded-full border border-gray-200 bg-white py-2 pr-4 pl-10 transition-colors focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    {/* Categories */}
                    <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-2">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setActiveCategory(cat.id)}
                                className={`flex items-center gap-2 rounded-xl px-6 py-3 font-medium whitespace-nowrap transition-all ${
                                    activeCategory === cat.id
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                                }`}
                            >
                                {cat.icon}
                                {cat.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredProducts.map((product) => (
                            <div
                                key={product.id}
                                onClick={() => handleProductClick(product)}
                                className="group cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                            >
                                <div className="relative h-40 overflow-hidden">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                    {(product.variants?.length > 0 ||
                                        product.modifiers?.length > 0) && (
                                        <div className="absolute right-2 bottom-2 rounded-md bg-black/60 px-2 py-1 text-xs text-white backdrop-blur-sm">
                                            Customizable
                                        </div>
                                    )}
                                </div>
                                <div className="p-4">
                                    <h3 className="mb-1 text-lg font-bold text-gray-800 dark:text-white">
                                        {product.name}
                                    </h3>
                                    <div className="flex items-center justify-between">
                                        <span className="text-lg font-bold text-blue-500">
                                            ${product.base_price.toFixed(2)}
                                        </span>
                                        <button className="rounded-full bg-blue-50 p-2 text-blue-600 hover:bg-blue-100 dark:bg-blue-500/20 dark:text-blue-400 dark:hover:bg-blue-500/30">
                                            <Plus size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* RIGHT SECTION: CART */}
            <div className="flex h-full w-96 flex-col border-l border-gray-200 bg-white shadow-2xl transition-colors dark:border-gray-700 dark:bg-gray-800">
                <div className="border-b border-gray-100 p-6 dark:border-gray-700">
                    <h2 className="text-xl font-bold">Current Order</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Order #2040
                    </p>
                </div>

                {/* Cart Items */}
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {cart.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center text-gray-400 opacity-60">
                            <ShoppingCart size={48} className="mb-4" />
                            <p>No items added yet</p>
                        </div>
                    ) : (
                        cart.map((item) => (
                            <div
                                key={item.cartItemId}
                                className="flex gap-3 rounded-xl border border-transparent bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-700/50"
                            >
                                {/* Image */}
                                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="h-full w-full object-cover"
                                    />
                                </div>

                                {/* Details */}
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between">
                                        <h4 className="truncate pr-2 font-semibold text-gray-800 dark:text-white">
                                            {item.name}
                                        </h4>
                                        <span className="text-sm font-bold text-blue-500">
                                            $
                                            {(
                                                item.unitPrice * item.qty
                                            ).toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        {item.variant && (
                                            <span className="block">
                                                • {item.variant.name}
                                            </span>
                                        )}
                                        {item.modifiers &&
                                            item.modifiers.map((m) => (
                                                <span
                                                    key={m.id}
                                                    className="block"
                                                >
                                                    • + {m.name}
                                                </span>
                                            ))}
                                    </div>
                                </div>

                                {/* Controls */}
                                <div className="ml-2 flex flex-col items-end justify-between">
                                    <button
                                        onClick={() =>
                                            removeFromCart(item.cartItemId)
                                        }
                                        className="p-1 text-red-400 transition-colors hover:text-red-500"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                    <div className="flex items-center gap-2 rounded-lg bg-white px-2 py-1 shadow-sm dark:bg-gray-800 dark:shadow-none">
                                        <button
                                            onClick={() =>
                                                updateQty(item.cartItemId, -1)
                                            }
                                            className="text-gray-400 hover:text-blue-500"
                                        >
                                            <Minus size={12} />
                                        </button>
                                        <span className="w-3 text-center text-xs font-medium text-gray-800 dark:text-white">
                                            {item.qty}
                                        </span>
                                        <button
                                            onClick={() =>
                                                updateQty(item.cartItemId, 1)
                                            }
                                            className="text-gray-400 hover:text-blue-500"
                                        >
                                            <Plus size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Totals & Checkout */}
                <div className="border-t border-gray-200 bg-gray-50 p-6 dark:border-gray-700 dark:bg-gray-800">
                    <div className="mb-4 space-y-2 text-sm">
                        <div className="flex justify-between text-gray-600 dark:text-gray-400">
                            <span>Subtotal</span>
                            <span>${cartTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-gray-600 dark:text-gray-400">
                            <span>Tax (10%)</span>
                            <span>${tax.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between border-t border-gray-200 pt-4 text-xl font-bold text-gray-800 dark:border-gray-700 dark:text-white">
                            <span>Total</span>
                            <span>${(cartTotal + tax).toFixed(2)}</span>
                        </div>
                    </div>

                    <button
                        disabled={cart.length === 0}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() =>
                            alert(
                                `Processing payment for $${(cartTotal + tax).toFixed(2)}`,
                            )
                        }
                    >
                        <CreditCard size={20} />
                        Charge ${(cartTotal + tax).toFixed(2)}
                    </button>
                </div>
            </div>

            {/* MODAL OVERLAY */}
            {selectedProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white text-gray-800 shadow-2xl dark:bg-gray-800 dark:text-white">
                        {/* Modal Header */}
                        <div className="relative h-48 shrink-0">
                            <img
                                src={selectedProduct.image}
                                alt={selectedProduct.name}
                                className="h-full w-full object-cover"
                            />
                            <button
                                onClick={closeModal}
                                className="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/70"
                            >
                                <X size={20} />
                            </button>
                            <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12">
                                <h2 className="text-2xl font-bold text-white">
                                    {selectedProduct.name}
                                </h2>
                                <p className="text-gray-200">
                                    ${selectedProduct.base_price.toFixed(2)}{' '}
                                    base price
                                </p>
                            </div>
                        </div>

                        {/* Modal Content */}
                        <div className="custom-scrollbar overflow-y-auto p-6">
                            {/* VARIANTS (Single Select) */}
                            {selectedProduct.variants &&
                                selectedProduct.variants.length > 0 && (
                                    <div className="mb-6">
                                        <h3 className="mb-3 text-sm font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Size
                                        </h3>
                                        <div className="grid grid-cols-3 gap-3">
                                            {selectedProduct.variants.map(
                                                (variant) => (
                                                    <button
                                                        key={variant.id}
                                                        onClick={() =>
                                                            setSelectedVariant(
                                                                variant,
                                                            )
                                                        }
                                                        className={`rounded-xl border-2 px-2 py-3 text-sm font-semibold transition-all ${
                                                            selectedVariant?.id ===
                                                            variant.id
                                                                ? 'border-blue-500 bg-blue-500/10 text-blue-500'
                                                                : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-700/50 dark:hover:border-gray-500'
                                                        }`}
                                                    >
                                                        {variant.name}
                                                        <div className="mt-1 text-xs opacity-70">
                                                            {variant.price > 0
                                                                ? `+$${variant.price.toFixed(2)}`
                                                                : 'Standard'}
                                                        </div>
                                                    </button>
                                                ),
                                            )}
                                        </div>
                                    </div>
                                )}

                            {/* MODIFIERS (Multi Select) */}
                            {selectedProduct.modifiers &&
                                selectedProduct.modifiers.length > 0 && (
                                    <div className="mb-2">
                                        <h3 className="mb-3 text-sm font-bold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                                            Extras
                                        </h3>
                                        <div className="space-y-2">
                                            {selectedProduct.modifiers.map(
                                                (mod) => {
                                                    const isSelected =
                                                        selectedModifiers.some(
                                                            (m) =>
                                                                m.id === mod.id,
                                                        );
                                                    return (
                                                        <div
                                                            key={mod.id}
                                                            onClick={() =>
                                                                toggleModifier(
                                                                    mod,
                                                                )
                                                            }
                                                            className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all ${
                                                                isSelected
                                                                    ? 'border-blue-500 bg-blue-500/5'
                                                                    : 'border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700'
                                                            }`}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <div
                                                                    className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                                                                        isSelected
                                                                            ? 'border-blue-500 bg-blue-500'
                                                                            : 'border-gray-300 dark:border-gray-600'
                                                                    }`}
                                                                >
                                                                    {isSelected && (
                                                                        <div className="h-2 w-2 rounded-full bg-white" />
                                                                    )}
                                                                </div>
                                                                <span
                                                                    className={
                                                                        isSelected
                                                                            ? 'font-semibold text-blue-500'
                                                                            : ''
                                                                    }
                                                                >
                                                                    {mod.name}
                                                                </span>
                                                            </div>
                                                            <span
                                                                className={`text-sm ${isSelected ? 'font-bold text-blue-500' : 'text-gray-500 dark:text-gray-400'}`}
                                                            >
                                                                +$
                                                                {mod.price.toFixed(
                                                                    2,
                                                                )}
                                                            </span>
                                                        </div>
                                                    );
                                                },
                                            )}
                                        </div>
                                    </div>
                                )}
                        </div>

                        {/* Modal Footer */}
                        <div className="border-t border-gray-100 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                            <button
                                onClick={() =>
                                    addToCart(
                                        selectedProduct,
                                        selectedVariant,
                                        selectedModifiers,
                                    )
                                }
                                className="flex w-full items-center justify-between rounded-xl bg-blue-600 px-6 py-3 text-lg font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:bg-blue-700"
                            >
                                <span>Add to Order</span>
                                <span>
                                    $
                                    {(
                                        selectedProduct.base_price +
                                        (selectedVariant?.price || 0) +
                                        selectedModifiers.reduce(
                                            (acc, m) => acc + m.price,
                                            0,
                                        )
                                    ).toFixed(2)}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppContent>
    );
};

export default PosInterface;

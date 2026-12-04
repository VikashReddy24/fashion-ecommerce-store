import React, { useMemo, useState } from "react";
import {
  Check,
  Heart,
  Menu,
  Ruler,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AdminConsole } from "./components/AdminConsole";
import { ProductVisual } from "./components/ProductVisual";
import {
  BRANDS,
  CATEGORIES,
  CartItem,
  FREE_SHIPPING_THRESHOLD,
  HERO_IMAGE,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductVariant,
  ReviewItem,
  STANDARD_SHIPPING_FEE,
  SizeRecommendationOutput,
  TAX_RATE,
  buildSeedProducts,
  computeSizeRecommendation,
  formatINR,
} from "./data/catalog";

type AppView =
  | "home"
  | "catalog"
  | "pdp"
  | "bag"
  | "checkout"
  | "orders"
  | "wishlist"
  | "profile"
  | "admin";

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => buildSeedProducts());
  const [view, setView] = useState<AppView>("home");
  const [selectedSlug, setSelectedSlug] = useState<string>("classic-european-linen-shirt");

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterGender, setFilterGender] = useState<string>("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterBrand, setFilterBrand] = useState<string>("");
  const [filterSize, setFilterSize] = useState<string>("");
  const [filterOnSale, setFilterOnSale] = useState(false);
  const [filterInStock, setFilterInStock] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "popular">("newest");
  const [catalogPage, setCatalogPage] = useState(1);

  // Commerce State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [newsletterEmails, setNewsletterEmails] = useState<string[]>([]);

  // User Profile (Editable & Reusable in Checkout)
  const [profile, setProfile] = useState({
    firstName: "Aarav",
    lastName: "Mehta",
    email: "aarav.mehta@velora.example",
    phone: "+91 98201 44510",
    address: "14 Marine Drive, Churchgate",
    city: "Mumbai",
    state: "Maharashtra",
    postalCode: "400020",
    country: "India",
  });

  // UI Overlays & Notifications
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // PDP Interactive State
  const [pdpColor, setPdpColor] = useState<string>("");
  const [pdpVariantId, setPdpVariantId] = useState<number | null>(null);
  const [pdpQty, setPdpQty] = useState(1);

  // Size Recommender Modal
  const [recommenderOpen, setRecommenderOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [srHeight, setSrHeight] = useState(176);
  const [srWeight, setSrWeight] = useState(72);
  const [srChest, setSrChest] = useState("");
  const [srWaist, setSrWaist] = useState("");
  const [srFit, setSrFit] = useState<"slim" | "regular" | "relaxed">("regular");
  const [srResult, setSrResult] = useState<SizeRecommendationOutput | null>(null);

  // Quick View Variant State
  const [qvColor, setQvColor] = useState("");
  const [qvVariantId, setQvVariantId] = useState<number | null>(null);

  // Checkout State
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3 | 4>(1);
  const [shipForm, setShipForm] = useState({
    fullName: `${profile.firstName} ${profile.lastName}`,
    phone: profile.phone,
    address: profile.address,
    city: profile.city,
    state: profile.state,
    postalCode: profile.postalCode,
    country: profile.country,
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [latestOrder, setLatestOrder] = useState<Order | null>(null);

  // Review Form State
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");

  // Newsletter State
  const [nlEmail, setNlEmail] = useState("");
  const [nlMessage, setNlMessage] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const openCatalogWith = (opts?: {
    gender?: string;
    category?: string;
    onSale?: boolean;
    q?: string;
  }) => {
    setFilterGender(opts?.gender ?? "");
    setFilterCategory(opts?.category ?? "");
    setFilterBrand("");
    setFilterSize("");
    setFilterOnSale(Boolean(opts?.onSale));
    setFilterInStock(false);
    setSearchQuery(opts?.q ?? "");
    setCatalogPage(1);
    setView("catalog");
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openProductDetail = (slug: string) => {
    const prod = products.find((p) => p.slug === slug) || products[0];
    setSelectedSlug(prod.slug);
    const firstColor = prod.variants.find((v) => v.isActive)?.color || "";
    setPdpColor(firstColor);
    setPdpVariantId(null);
    setPdpQty(1);
    setSrResult(null);
    setView("pdp");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openQuickView = (product: Product) => {
    setQuickViewProduct(product);
    setQvColor(product.variants.find((v) => v.isActive)?.color || "");
    setQvVariantId(null);
  };

  const toggleWishlist = (productId: number) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      notify(exists ? "Removed from saved wishlist." : "Saved to wishlist.");
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const addVariantToCart = (variant: ProductVariant, quantity: number) => {
    if (variant.stockQuantity <= 0) {
      notify("This variant is currently out of stock.");
      return false;
    }
    const existing = cart.find((c) => c.variantId === variant.id);
    const nextQty = quantity + (existing ? existing.quantity : 0);
    if (nextQty > variant.stockQuantity) {
      notify(`Only ${variant.stockQuantity} unit(s) available for ${variant.size} / ${variant.color}.`);
      return false;
    }
    setCart((prev) => {
      if (existing) {
        return prev.map((c) => (c.variantId === variant.id ? { ...c, quantity: nextQty } : c));
      }
      return [...prev, { variantId: variant.id, productId: variant.productId, quantity }];
    });
    notify(`Added (${variant.size} · ${variant.color}) to shopping bag.`);
    return true;
  };

  // Resolved Bag Items & Server-Parity Totals
  const bagSummary = useMemo(() => {
    const resolved = cart
      .map((ci) => {
        const prod = products.find((p) => p.id === ci.productId);
        const variant = prod?.variants.find((v) => v.id === ci.variantId);
        if (!prod || !variant || !prod.isActive) return null;
        const unitPrice = prod.discountPrice ?? prod.price;
        return {
          ...ci,
          product: prod,
          variant,
          unitPrice,
          originalPrice: prod.price,
          lineTotal: unitPrice * ci.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const totalItems = resolved.reduce((sum, x) => sum + x.quantity, 0);
    const subtotal = resolved.reduce((sum, x) => sum + x.lineTotal, 0);
    const originalSubtotal = resolved.reduce((sum, x) => sum + x.originalPrice * x.quantity, 0);
    const discountTotal = Math.max(0, originalSubtotal - subtotal);
    const shippingFee = subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const taxAmount = subtotal === 0 ? 0 : Math.round(subtotal * TAX_RATE);
    const totalAmount = subtotal + shippingFee + taxAmount;
    const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

    return {
      items: resolved,
      totalItems,
      subtotal,
      discountTotal,
      shippingFee,
      taxAmount,
      totalAmount,
      amountToFreeShipping,
    };
  }, [cart, products]);

  // Catalog Filtering & Sorting
  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.brandName} ${p.categoryName} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filterGender && p.gender !== filterGender && p.gender !== "unisex") return false;
      if (filterCategory && p.categorySlug !== filterCategory) return false;
      if (filterBrand && p.brandSlug !== filterBrand) return false;
      if (filterSize && !p.variants.some((v) => v.size === filterSize && v.isActive)) return false;
      if (filterOnSale && !(p.discountPrice && p.discountPrice < p.price)) return false;
      if (filterInStock && !p.variants.some((v) => v.stockQuantity > 0)) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
    } else if (sortBy === "popular") {
      sorted.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
    }
    return sorted;
  }, [activeProducts, searchQuery, filterGender, filterCategory, filterBrand, filterSize, filterOnSale, filterInStock, sortBy]);

  const pageSize = 9;
  const totalPages = Math.max(1, Math.ceil(filteredCatalog.length / pageSize));
  const pagedProducts = filteredCatalog.slice((catalogPage - 1) * pageSize, catalogPage * pageSize);

  const availableFilterSizes = useMemo(() => {
    const order = ["XS", "S", "M", "L", "XL", "30", "32", "34", "36", "UK 7", "UK 8", "UK 9", "UK 10", "One Size"];
    const set = new Set<string>();
    activeProducts.forEach((p) => p.variants.forEach((v) => set.add(v.size)));
    return Array.from(set).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [activeProducts]);

  const currentPdpProduct = useMemo(
    () => products.find((p) => p.slug === selectedSlug) || products[0],
    [products, selectedSlug]
  );

  const pdpColors = useMemo(() => {
    const seen = new Set<string>();
    return currentPdpProduct.variants.filter((v) => {
      if (!v.isActive || seen.has(v.color)) return false;
      seen.add(v.color);
      return true;
    });
  }, [currentPdpProduct]);

  const pdpSizesForColor = useMemo(
    () => currentPdpProduct.variants.filter((v) => v.isActive && v.color === (pdpColor || pdpColors[0]?.color)),
    [currentPdpProduct, pdpColor, pdpColors]
  );

  const selectedPdpVariant = useMemo(
    () => currentPdpProduct.variants.find((v) => v.id === pdpVariantId) || null,
    [currentPdpProduct, pdpVariantId]
  );

  const handlePlaceOrder = () => {
    if (bagSummary.items.length === 0) return;

    // Validate stock and deduct atomically
    for (const item of bagSummary.items) {
      if (item.variant.stockQuantity < item.quantity) {
        notify(`Insufficient stock for ${item.product.name} (${item.variant.size}).`);
        return;
      }
    }

    const isDemoOnline = paymentMethod === "online_demo";
    const orderNumber = `VLR-20261203-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
    const newOrder: Order = {
      id: Date.now(),
      orderNumber,
      status: isDemoOnline ? "Confirmed" : "Pending",
      paymentMethod,
      paymentStatus: isDemoOnline ? "Paid" : "Pending",
      subtotal: bagSummary.subtotal,
      discountAmount: bagSummary.discountTotal,
      shippingFee: bagSummary.shippingFee,
      taxAmount: bagSummary.taxAmount,
      totalAmount: bagSummary.totalAmount,
      shippingFullName: shipForm.fullName,
      shippingPhone: shipForm.phone,
      shippingAddress: shipForm.address,
      shippingCity: shipForm.city,
      shippingState: shipForm.state,
      shippingPostalCode: shipForm.postalCode,
      shippingCountry: shipForm.country,
      createdAt: new Date().toISOString(),
      items: bagSummary.items.map((item) => ({
        productId: item.product.id,
        variantId: item.variant.id,
        productName: item.product.name,
        brandName: item.product.brandName,
        size: item.variant.size,
        color: item.variant.color,
        sku: item.variant.sku,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
        image: item.product.image,
        colorHex: item.variant.colorHex,
      })),
    };

    // Deduct per-variant stock
    setProducts((prev) =>
      prev.map((prod) => ({
        ...prod,
        variants: prod.variants.map((v) => {
          const orderedItem = bagSummary.items.find((ci) => ci.variant.id === v.id);
          return orderedItem ? { ...v, stockQuantity: v.stockQuantity - orderedItem.quantity } : v;
        }),
      }))
    );

    setOrders((prev) => [newOrder, ...prev]);
    setLatestOrder(newOrder);
    setCart([]);
    setCheckoutStep(4);
    notify(`Order ${orderNumber} placed successfully.`);
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revComment.trim()) return;
    const newRev: ReviewItem = {
      id: Date.now(),
      productId: currentPdpProduct.id,
      authorName: `${profile.firstName} ${profile.lastName}`,
      rating: revRating,
      title: revTitle.trim() || undefined,
      comment: revComment.trim(),
      createdAt: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    };

    const updatedProductReviews = [
      newRev,
      ...reviews.filter((r) => !(r.productId === currentPdpProduct.id && r.authorName === newRev.authorName)),
    ];
    setReviews((prev) => [
      newRev,
      ...prev.filter((r) => !(r.productId === currentPdpProduct.id && r.authorName === newRev.authorName)),
    ]);

    const matching = updatedProductReviews.filter((r) => r.productId === currentPdpProduct.id);
    const avg = matching.reduce((s, r) => s + r.rating, 0) / matching.length;
    setProducts((prev) =>
      prev.map((p) =>
        p.id === currentPdpProduct.id ? { ...p, ratingAvg: Number(avg.toFixed(1)), reviewCount: matching.length } : p
      )
    );
    setRevTitle("");
    setRevComment("");
    notify("Review published.");
  };

  if (view === "admin") {
    return (
      <AdminConsole
        products={products}
        orders={orders}
        customerCount={1}
        onUpdateVariantStock={(productId, variantId, stock) => {
          setProducts((prev) =>
            prev.map((p) =>
              p.id === productId
                ? {
                    ...p,
                    variants: p.variants.map((v) =>
                      v.id === variantId ? { ...v, stockQuantity: stock } : v
                    ),
                  }
                : p
            )
          );
          notify("Variant stock updated.");
        }}
        onToggleProductActive={(productId) => {
          setProducts((prev) =>
            prev.map((p) => (p.id === productId ? { ...p, isActive: !p.isActive } : p))
          );
          notify("Product visibility updated.");
        }}
        onCreateProduct={(newProd) => {
          const nextId = Math.max(...products.map((p) => p.id)) + 1;
          const nextVarId = Math.max(...products.flatMap((p) => p.variants.map((v) => v.id))) + 1;
          setProducts((prev) => [
            {
              ...newProd,
              id: nextId,
              image: newProd.image || CATEGORIES.find((c) => c.slug === newProd.categorySlug)?.image || HERO_IMAGE,
              ratingAvg: 0,
              reviewCount: 0,
              variants: [
                {
                  id: nextVarId,
                  productId: nextId,
                  size: "M",
                  color: "Charcoal",
                  colorHex: "#292929",
                  stockQuantity: 10,
                  sku: `VLR-${String(nextId).padStart(3, "0")}-CHA-M`,
                  isActive: true,
                },
              ],
            },
            ...prev,
          ]);
          notify("New product added to catalog.");
        }}
        onUpdateOrder={(orderId, status, paymentStatus) => {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    status: status ?? o.status,
                    paymentStatus: paymentStatus ?? o.paymentStatus,
                  }
                : o
            )
          );
          notify("Order updated.");
        }}
        onExitAdmin={() => setView("home")}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] text-[#171717]">
      {/* Slim Announcement Bar (<= 40px) */}
      <div className="bg-[#171717] text-[#F7F5F0] text-[11px] tracking-[0.14em] uppercase text-center py-2 px-4">
        Complimentary shipping on orders above ₹2,499 &middot; Easy 14-day returns
      </div>

      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E5DFD3]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-1.5 text-[#171717]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setView("home")}
              className="font-editorial text-2xl font-semibold tracking-[0.22em] text-[#171717] whitespace-nowrap shrink-0 cursor-pointer"
            >
              VÉLORA
            </button>
          </div>

          {/* Zone 2: 5 Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs uppercase tracking-[0.12em] font-medium text-[#292929]">
            <button type="button" onClick={() => openCatalogWith()} className="hover:text-[#171717] whitespace-nowrap shrink-0 cursor-pointer">
              New Arrivals
            </button>
            <button type="button" onClick={() => openCatalogWith({ gender: "men" })} className="hover:text-[#171717] whitespace-nowrap shrink-0 cursor-pointer">
              Men
            </button>
            <button type="button" onClick={() => openCatalogWith({ gender: "women" })} className="hover:text-[#171717] whitespace-nowrap shrink-0 cursor-pointer">
              Women
            </button>
            <button type="button" onClick={() => openCatalogWith({ category: "streetwear" })} className="hover:text-[#171717] whitespace-nowrap shrink-0 cursor-pointer">
              Streetwear
            </button>
            <button type="button" onClick={() => openCatalogWith({ category: "accessories" })} className="hover:text-[#171717] whitespace-nowrap shrink-0 cursor-pointer">
              Accessories
            </button>
          </nav>

          {/* Zone 3: Utility & Primary Bag Action */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-1.5 text-[#171717] hover:text-[#70745B] cursor-pointer"
              aria-label="Search catalog"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("wishlist")}
              className="relative p-1.5 text-[#171717] hover:text-[#70745B] cursor-pointer"
              aria-label="Wishlist"
            >
              <Heart className="w-4 h-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-1 text-[10px] font-semibold tabular-nums">{wishlistIds.length}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setView("profile")}
              className="p-1.5 text-[#171717] hover:text-[#70745B] cursor-pointer"
              aria-label="Account Profile"
            >
              <User className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("bag")}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] text-white text-xs uppercase tracking-[0.1em] whitespace-nowrap shrink-0 hover:bg-[#292929] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">Bag ({bagSummary.totalItems})</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="bg-white border-t border-[#E5DFD3] px-4 sm:px-8 py-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchOpen(false);
                openCatalogWith({ q: searchQuery });
              }}
              className="max-w-[1400px] mx-auto flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#777777]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search linen shirts, denim, blazers, streetwear, footwear..."
                className="flex-1 text-sm py-1.5 border-b border-[#D8CBB8] focus:outline-none focus:border-[#171717]"
                autoFocus
              />
              <button type="submit" className="px-4 py-1.5 bg-[#171717] text-white text-xs uppercase tracking-wider">
                Search
              </button>
              <button type="button" onClick={() => setSearchOpen(false)} className="p-1.5 text-[#777777]">
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#F7F5F0] border-t border-[#E5DFD3] px-4 py-4 space-y-2 text-sm uppercase tracking-wider">
            <button type="button" onClick={() => openCatalogWith()} className="block w-full text-left py-2 border-b border-[#E5DFD3]">New Arrivals</button>
            <button type="button" onClick={() => openCatalogWith({ gender: "men" })} className="block w-full text-left py-2 border-b border-[#E5DFD3]">Men</button>
            <button type="button" onClick={() => openCatalogWith({ gender: "women" })} className="block w-full text-left py-2 border-b border-[#E5DFD3]">Women</button>
            <button type="button" onClick={() => openCatalogWith({ category: "streetwear" })} className="block w-full text-left py-2 border-b border-[#E5DFD3]">Streetwear</button>
            <button type="button" onClick={() => openCatalogWith({ category: "accessories" })} className="block w-full text-left py-2 border-b border-[#E5DFD3]">Accessories</button>
            <button type="button" onClick={() => { setMobileMenuOpen(false); setView("orders"); }} className="block w-full text-left py-2 border-b border-[#E5DFD3]">Orders</button>
            <button type="button" onClick={() => { setMobileMenuOpen(false); setView("admin"); }} className="block w-full text-left py-2 text-[#70745B] font-medium">Admin Console</button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* HOME VIEW (Max 4 disciplined sections) */}
        {view === "home" && (
          <>
            {/* 1. Editorial Hero */}
            <section className="relative min-h-[76vh] flex items-end bg-[#292929] overflow-hidden">
              <img
                src={HERO_IMAGE}
                alt="VÉLORA Autumn Winter Collection"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center brightness-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
              <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-8 py-14 sm:py-20 text-white">
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/75 mb-3">Autumn / Winter Archive</p>
                <h1 className="font-editorial text-4xl sm:text-6xl font-medium leading-[1.05] max-w-2xl text-balance mb-4">
                  Style that speaks without saying a word.
                </h1>
                <p className="text-sm sm:text-base text-white/80 max-w-lg mb-7">
                  Architectural tailoring, European flax linen, and heavyweight jersey essentials crafted for deliberate everyday dressing.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openCatalogWith({ gender: "men" })}
                    className="px-6 py-3 bg-white text-[#171717] text-xs uppercase tracking-[0.12em] font-medium hover:bg-[#F7F5F0] transition-colors cursor-pointer"
                  >
                    Shop Men
                  </button>
                  <button
                    type="button"
                    onClick={() => openCatalogWith({ gender: "women" })}
                    className="px-6 py-3 border border-white text-white text-xs uppercase tracking-[0.12em] font-medium hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Shop Women
                  </button>
                </div>
              </div>
            </section>

            {/* 2. Featured Collection Grid */}
            <section className="py-16 sm:py-20 bg-white">
              <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
                <div className="flex items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#777777] mb-1">Seasonal Selection</p>
                    <h2 className="font-editorial text-3xl sm:text-4xl">Featured Pieces</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCatalogWith()}
                    className="text-xs uppercase tracking-[0.12em] text-[#171717] underline underline-offset-4 cursor-pointer"
                  >
                    Explore All {activeProducts.length} Pieces
                  </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {activeProducts
                    .filter((p) => p.image && p.isFeatured)
                    .slice(0, 4)
                    .map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        inWishlist={wishlistIds.includes(product.id)}
                        onOpen={() => openProductDetail(product.slug)}
                        onQuickView={() => openQuickView(product)}
                        onToggleWishlist={() => toggleWishlist(product.id)}
                      />
                    ))}
                </div>
              </div>
            </section>

            {/* 3. Curated Departments & Atelier Story */}
            <section className="py-16 sm:py-20">
              <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
                <div className="grid lg:grid-cols-12 gap-8 items-stretch">
                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {CATEGORIES.slice(0, 3).map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => openCatalogWith({ category: cat.slug })}
                        className="group relative aspect-[3/4] overflow-hidden bg-[#D8CBB8] text-left cursor-pointer"
                      >
                        {cat.image && (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                          <span className="font-editorial text-xl block">{cat.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="lg:col-span-5 bg-white border border-[#E5DFD3] p-8 sm:p-10 flex flex-col justify-center">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#777777] mb-2">The Atelier Monograph</p>
                    <h2 className="font-editorial text-3xl sm:text-4xl mb-4 leading-tight">
                      Measured proportion. Tactile longevity.
                    </h2>
                    <p className="text-sm text-[#555555] leading-relaxed mb-6">
                      Every VÉLORA garment begins with fabric density and seam architecture—from 210 GSM Supima cotton and Normandy flax linen to virgin wool suiting and vegetable-tanned leather.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => openCatalogWith({ onSale: true })}
                        className="px-5 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-[0.12em] cursor-pointer"
                      >
                        Shop Archive Sale
                      </button>
                      <button
                        type="button"
                        onClick={() => setView("admin")}
                        className="px-5 py-2.5 border border-[#171717] text-[#171717] text-xs uppercase tracking-[0.12em] cursor-pointer"
                      >
                        Open Admin Console
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. Private Dispatch Newsletter */}
            <section className="py-16 bg-[#292929] text-[#F7F5F0]">
              <div className="max-w-xl mx-auto px-4 text-center">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60 mb-2">Private Dispatch</p>
                <h2 className="font-editorial text-3xl text-white mb-2">Join the VÉLORA Private List</h2>
                <p className="text-sm text-white/70 mb-6">
                  Receive early access to seasonal lookbooks, limited capsules, and private archive previews.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!nlEmail.trim()) return;
                    setNewsletterEmails((prev) => Array.from(new Set([...prev, nlEmail.trim().toLowerCase()])));
                    setNlMessage(`Subscribed ${nlEmail.trim()} to VÉLORA Private Dispatch.`);
                    setNlEmail("");
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="email"
                    required
                    value={nlEmail}
                    onChange={(e) => setNlEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 bg-white text-[#171717] px-4 py-3 text-sm focus:outline-none"
                  />
                  <button type="submit" className="px-6 py-3 bg-[#70745B] text-white text-xs uppercase tracking-[0.12em] cursor-pointer">
                    Join
                  </button>
                </form>
                {nlMessage && <p className="text-xs text-[#D8CBB8] mt-3">{nlMessage}</p>}
                {newsletterEmails.length > 0 && (
                  <p className="text-[11px] text-white/50 mt-1 tabular-nums">{newsletterEmails.length} active subscriber(s) this session</p>
                )}
              </div>
            </section>
          </>
        )}

        {/* CATALOG VIEW */}
        {view === "catalog" && (
          <section className="py-10 sm:py-14">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-8 border-b border-[#E5DFD3]">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#777777] mb-1">VÉLORA Catalog</p>
                  <h1 className="font-editorial text-4xl">
                    {filterOnSale
                      ? "Archive Sale"
                      : filterGender === "men"
                      ? "Men's Collection"
                      : filterGender === "women"
                      ? "Women's Collection"
                      : "All Ready-to-Wear & Objects"}
                  </h1>
                </div>
                <span className="text-xs text-[#777777] tabular-nums">{filteredCatalog.length} pieces</span>
              </div>

              <div className="grid lg:grid-cols-12 gap-8">
                {/* Filter Sidebar */}
                <aside className="lg:col-span-3 space-y-5">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#292929] font-medium mb-2">Gender</label>
                    <select
                      value={filterGender}
                      onChange={(e) => { setFilterGender(e.target.value); setCatalogPage(1); }}
                      className="w-full bg-white border border-[#D8CBB8] px-3 py-2 text-sm"
                    >
                      <option value="">All Genders</option>
                      <option value="men">Men</option>
                      <option value="women">Women</option>
                      <option value="unisex">Unisex</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#292929] font-medium mb-2">Category</label>
                    <select
                      value={filterCategory}
                      onChange={(e) => { setFilterCategory(e.target.value); setCatalogPage(1); }}
                      className="w-full bg-white border border-[#D8CBB8] px-3 py-2 text-sm"
                    >
                      <option value="">All Categories</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#292929] font-medium mb-2">Brand</label>
                    <select
                      value={filterBrand}
                      onChange={(e) => { setFilterBrand(e.target.value); setCatalogPage(1); }}
                      className="w-full bg-white border border-[#D8CBB8] px-3 py-2 text-sm"
                    >
                      <option value="">All Brands</option>
                      {BRANDS.map((b) => (
                        <option key={b.slug} value={b.slug}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#292929] font-medium mb-2">Size</label>
                    <select
                      value={filterSize}
                      onChange={(e) => { setFilterSize(e.target.value); setCatalogPage(1); }}
                      className="w-full bg-white border border-[#D8CBB8] px-3 py-2 text-sm"
                    >
                      <option value="">All Sizes</option>
                      {availableFilterSizes.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={filterInStock} onChange={(e) => setFilterInStock(e.target.checked)} />
                      In Stock Only
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={filterOnSale} onChange={(e) => setFilterOnSale(e.target.checked)} />
                      On Sale
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCatalogWith()}
                    className="w-full py-2.5 border border-[#171717] text-xs uppercase tracking-wider hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </aside>

                {/* Product Grid */}
                <div className="lg:col-span-9">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => { setSearchQuery(e.target.value); setCatalogPage(1); }}
                      placeholder="Filter by keyword..."
                      className="bg-white border border-[#D8CBB8] px-3 py-2 text-sm w-full sm:w-72 focus:outline-none focus:border-[#171717]"
                    />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="bg-white border border-[#D8CBB8] px-3 py-2 text-sm"
                    >
                      <option value="newest">Sort: Newest</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="popular">Popularity</option>
                    </select>
                  </div>

                  {pagedProducts.length === 0 ? (
                    <div className="bg-white border border-[#E5DFD3] p-12 text-center">
                      <h3 className="font-editorial text-2xl mb-2">No pieces match your filters</h3>
                      <p className="text-sm text-[#777777] mb-5">Try clearing your size or brand filter to explore all {activeProducts.length} pieces.</p>
                      <button type="button" onClick={() => openCatalogWith()} className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider">
                        Show All Products
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        {pagedProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            inWishlist={wishlistIds.includes(product.id)}
                            onOpen={() => openProductDetail(product.slug)}
                            onQuickView={() => openQuickView(product)}
                            onToggleWishlist={() => toggleWishlist(product.id)}
                          />
                        ))}
                      </div>

                      {totalPages > 1 && (
                        <div className="flex justify-center gap-2 mt-10">
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setCatalogPage(p)}
                              className={`w-9 h-9 text-xs tabular-nums border cursor-pointer ${
                                p === catalogPage
                                  ? "bg-[#171717] text-white border-[#171717]"
                                  : "bg-white text-[#171717] border-[#D8CBB8]"
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PRODUCT DETAIL PAGE */}
        {view === "pdp" && (
          <section className="py-10 sm:py-14">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
              <div className="flex items-center gap-2 text-xs text-[#777777] mb-6">
                <button type="button" onClick={() => setView("home")} className="hover:text-[#171717] cursor-pointer">Home</button>
                <span>/</span>
                <button type="button" onClick={() => openCatalogWith({ category: currentPdpProduct.categorySlug })} className="hover:text-[#171717] cursor-pointer">
                  {currentPdpProduct.categoryName}
                </button>
                <span>/</span>
                <span className="text-[#171717]">{currentPdpProduct.name}</span>
              </div>

              <div className="grid lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-7 aspect-[3/4] bg-[#EFECE4] border border-[#E5DFD3] overflow-hidden">
                  <ProductVisual
                    product={currentPdpProduct}
                    colorHex={pdpColors.find((c) => c.color === pdpColor)?.colorHex}
                  />
                </div>

                <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#777777] mb-1">
                      {currentPdpProduct.brandName} · {currentPdpProduct.fabricNote}
                    </p>
                    <h1 className="font-editorial text-4xl mb-2">{currentPdpProduct.name}</h1>
                    <div className="flex items-baseline gap-3">
                      <span className="text-xl font-medium tabular-nums">
                        {formatINR(currentPdpProduct.discountPrice ?? currentPdpProduct.price)}
                      </span>
                      {currentPdpProduct.discountPrice && currentPdpProduct.discountPrice < currentPdpProduct.price && (
                        <span className="text-sm line-through text-[#777777] tabular-nums">
                          {formatINR(currentPdpProduct.price)}
                        </span>
                      )}
                      {currentPdpProduct.reviewCount > 0 && (
                        <span className="text-xs text-[#292929] ml-auto flex items-center gap-1 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {currentPdpProduct.ratingAvg} ({currentPdpProduct.reviewCount})
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#555555] leading-relaxed">{currentPdpProduct.description}</p>

                  {/* Color Selector */}
                  <div>
                    <div className="text-xs uppercase tracking-wider font-medium mb-2">
                      Color: <span className="text-[#777777]">{pdpColor || pdpColors[0]?.color}</span>
                    </div>
                    <div className="flex gap-2.5">
                      {pdpColors.map((v) => {
                        const active = (pdpColor || pdpColors[0]?.color) === v.color;
                        return (
                          <button
                            key={v.color}
                            type="button"
                            onClick={() => { setPdpColor(v.color); setPdpVariantId(null); }}
                            title={v.color}
                            className={`w-7 h-7 rounded-full border-2 p-0.5 cursor-pointer ${
                              active ? "border-[#171717]" : "border-transparent"
                            }`}
                          >
                            <span className="block w-full h-full rounded-full border border-black/20" style={{ backgroundColor: v.colorHex }} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Size Selector */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs uppercase tracking-wider font-medium">Select Size *</span>
                      <div className="flex items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => setRecommenderOpen(true)}
                          className="inline-flex items-center gap-1 underline underline-offset-4 cursor-pointer"
                        >
                          <Ruler className="w-3.5 h-3.5" /> Find My Size
                        </button>
                        <button
                          type="button"
                          onClick={() => setSizeGuideOpen(true)}
                          className="underline underline-offset-4 cursor-pointer"
                        >
                          Size Guide
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {pdpSizesForColor.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          disabled={v.stockQuantity <= 0}
                          onClick={() => { setPdpVariantId(v.id); setPdpQty(1); }}
                          className={`min-w-12 h-10 px-3 text-xs uppercase tracking-wider border cursor-pointer ${
                            pdpVariantId === v.id
                              ? "bg-[#171717] text-white border-[#171717]"
                              : "bg-white text-[#171717] border-[#D8CBB8]"
                          } disabled:opacity-40 disabled:line-through`}
                        >
                          {v.size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs text-[#555555]">
                    {selectedPdpVariant ? (
                      <span className={selectedPdpVariant.stockQuantity <= 5 ? "text-amber-700 font-medium" : "text-emerald-700"}>
                        {selectedPdpVariant.stockQuantity} unit(s) available · SKU {selectedPdpVariant.sku}
                      </span>
                    ) : (
                      "Select a size to verify stock and enable purchase."
                    )}
                  </div>

                  {/* Qty + CTAs */}
                  <div className="space-y-2.5">
                    <div className="flex gap-2">
                      <div className="flex items-center border border-[#D8CBB8] bg-white">
                        <button type="button" onClick={() => setPdpQty((q) => Math.max(1, q - 1))} className="px-3 py-2.5 text-sm">-</button>
                        <span className="px-3 text-sm tabular-nums">{pdpQty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPdpQty((q) => Math.min(selectedPdpVariant ? selectedPdpVariant.stockQuantity : 10, q + 1))
                          }
                          className="px-3 py-2.5 text-sm"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={!selectedPdpVariant}
                        onClick={() => selectedPdpVariant && addVariantToCart(selectedPdpVariant, pdpQty)}
                        className="flex-1 bg-[#171717] text-white text-xs uppercase tracking-[0.12em] font-medium disabled:opacity-40 cursor-pointer"
                      >
                        {selectedPdpVariant ? "Add to Bag" : "Select a Size"}
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!selectedPdpVariant}
                        onClick={() => {
                          if (selectedPdpVariant && addVariantToCart(selectedPdpVariant, pdpQty)) {
                            setCheckoutStep(1);
                            setView("checkout");
                          }
                        }}
                        className="flex-1 py-3 border border-[#171717] text-xs uppercase tracking-[0.12em] font-medium disabled:opacity-40 cursor-pointer"
                      >
                        Buy Now
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(currentPdpProduct.id)}
                        className="px-4 border border-[#171717] cursor-pointer"
                        aria-label="Toggle wishlist"
                      >
                        <Heart className={`w-4 h-4 ${wishlistIds.includes(currentPdpProduct.id) ? "fill-[#9E2A2B] text-[#9E2A2B]" : ""}`} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reviews */}
              <div className="mt-16 pt-12 border-t border-[#E5DFD3] grid lg:grid-cols-12 gap-8">
                <form onSubmit={handleSubmitReview} className="lg:col-span-5 bg-white border border-[#E5DFD3] p-6 space-y-4">
                  <h3 className="font-editorial text-2xl">Write a Client Review</h3>
                  <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="w-full border border-[#D8CBB8] px-3 py-2 text-sm">
                    <option value={5}>5 Stars — Exceptional</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Satisfactory</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                  <input
                    type="text"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="Headline (optional)"
                    className="w-full border border-[#D8CBB8] px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    rows={3}
                    placeholder="Share your thoughts on sizing, fabric, and finish..."
                    className="w-full border border-[#D8CBB8] px-3 py-2 text-sm"
                  />
                  <button type="submit" className="w-full py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider cursor-pointer">
                    Submit Review
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-editorial text-2xl">Client Reviews ({currentPdpProduct.reviewCount})</h3>
                  {reviews.filter((r) => r.productId === currentPdpProduct.id).length === 0 ? (
                    <div className="bg-white border border-[#E5DFD3] p-6 text-sm text-[#777777]">
                      No client reviews yet. Be the first to share your fit experience.
                    </div>
                  ) : (
                    reviews
                      .filter((r) => r.productId === currentPdpProduct.id)
                      .map((r) => (
                        <div key={r.id} className="bg-white border border-[#E5DFD3] p-5">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium text-sm">{r.authorName}</span>
                            <span className="text-xs text-[#777777]">{r.createdAt}</span>
                          </div>
                          <div className="text-xs text-amber-600 mb-2">{"★".repeat(r.rating)}</div>
                          {r.title && <div className="font-medium text-sm mb-1">{r.title}</div>}
                          <p className="text-sm text-[#555555]">{r.comment}</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SHOPPING BAG */}
        {view === "bag" && (
          <section className="py-12">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
              <h1 className="font-editorial text-4xl pb-4 mb-8 border-b border-[#E5DFD3]">Shopping Bag</h1>
              {bagSummary.items.length === 0 ? (
                <div className="bg-white border border-[#E5DFD3] p-12 text-center">
                  <h2 className="font-editorial text-2xl mb-2">Your shopping bag is empty</h2>
                  <p className="text-sm text-[#777777] mb-6">Explore tailored shirts, dresses, streetwear, and leather goods.</p>
                  <button type="button" onClick={() => openCatalogWith()} className="px-6 py-3 bg-[#171717] text-white text-xs uppercase tracking-wider cursor-pointer">
                    Explore Collection
                  </button>
                </div>
              ) : (
                <div className="grid lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8 bg-white border border-[#E5DFD3] divide-y divide-[#E5DFD3]">
                    {bagSummary.items.map((item) => (
                      <div key={item.variantId} className="p-5 flex gap-4 items-start">
                        <div className="w-24 h-32 shrink-0 bg-[#EFECE4] overflow-hidden">
                          <ProductVisual product={item.product} colorHex={item.variant.colorHex} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between gap-3">
                            <div>
                              <p className="text-[11px] uppercase tracking-wider text-[#777777]">{item.product.brandName}</p>
                              <button type="button" onClick={() => openProductDetail(item.product.slug)} className="font-medium text-left hover:underline">
                                {item.product.name}
                              </button>
                              <p className="text-xs text-[#777777] mt-1">
                                {item.variant.color} · Size {item.variant.size} · {item.variant.sku}
                              </p>
                            </div>
                            <div className="text-right tabular-nums">
                              <div className="font-medium">{formatINR(item.lineTotal)}</div>
                              <div className="text-xs text-[#777777]">{formatINR(item.unitPrice)} each</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center border border-[#D8CBB8]">
                              <button
                                type="button"
                                onClick={() =>
                                  setCart((prev) =>
                                    prev.map((c) =>
                                      c.variantId === item.variantId ? { ...c, quantity: Math.max(1, c.quantity - 1) } : c
                                    )
                                  )
                                }
                                className="px-3 py-1 text-sm"
                              >
                                -
                              </button>
                              <span className="px-3 text-sm tabular-nums">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.quantity + 1 > item.variant.stockQuantity) {
                                    notify(`Only ${item.variant.stockQuantity} in stock.`);
                                    return;
                                  }
                                  setCart((prev) =>
                                    prev.map((c) =>
                                      c.variantId === item.variantId ? { ...c, quantity: c.quantity + 1 } : c
                                    )
                                  );
                                }}
                                className="px-3 py-1 text-sm"
                              >
                                +
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setCart((prev) => prev.filter((c) => c.variantId !== item.variantId))}
                              className="inline-flex items-center gap-1 text-xs text-[#777777] hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="lg:col-span-4 bg-white border border-[#E5DFD3] p-6 h-fit space-y-3">
                    <h2 className="font-editorial text-2xl mb-2">Order Summary</h2>
                    <div className="p-3 bg-[#F7F5F0] border border-[#E5DFD3] text-xs">
                      {bagSummary.amountToFreeShipping === 0
                        ? "You qualify for complimentary shipping."
                        : `Add ${formatINR(bagSummary.amountToFreeShipping)} more for complimentary shipping.`}
                    </div>
                    <div className="flex justify-between text-sm tabular-nums">
                      <span className="text-[#777777]">Subtotal ({bagSummary.totalItems} items)</span>
                      <span>{formatINR(bagSummary.subtotal)}</span>
                    </div>
                    {bagSummary.discountTotal > 0 && (
                      <div className="flex justify-between text-sm text-emerald-700 tabular-nums">
                        <span>Catalog Savings</span>
                        <span>-{formatINR(bagSummary.discountTotal)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm tabular-nums">
                      <span className="text-[#777777]">Shipping</span>
                      <span>{bagSummary.shippingFee === 0 ? "Free" : formatINR(bagSummary.shippingFee)}</span>
                    </div>
                    <div className="flex justify-between text-sm pb-3 border-b border-[#E5DFD3] tabular-nums">
                      <span className="text-[#777777]">GST (5%)</span>
                      <span>{formatINR(bagSummary.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-base pt-1 tabular-nums">
                      <span>Total</span>
                      <span>{formatINR(bagSummary.totalAmount)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutStep(1);
                        setView("checkout");
                      }}
                      className="w-full py-3 bg-[#171717] text-white text-xs uppercase tracking-[0.12em] cursor-pointer"
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 4-STEP CHECKOUT */}
        {view === "checkout" && (
          <section className="py-12">
            <div className="max-w-5xl mx-auto px-4 sm:px-8">
              <h1 className="font-editorial text-4xl pb-4 mb-6 border-b border-[#E5DFD3]">Checkout</h1>

              <div className="grid grid-cols-4 gap-2 mb-8 text-center text-xs uppercase tracking-wider">
                {["1. Review", "2. Shipping", "3. Payment", "4. Confirmed"].map((label, idx) => (
                  <div
                    key={label}
                    className={`py-2.5 border ${
                      checkoutStep === idx + 1 ? "bg-[#171717] text-white border-[#171717]" : "bg-white text-[#777777] border-[#E5DFD3]"
                    }`}
                  >
                    {label}
                  </div>
                ))}
              </div>

              {checkoutStep === 1 && (
                <div className="bg-white border border-[#E5DFD3] p-6 space-y-4">
                  <h2 className="font-editorial text-2xl">Step 1 — Cart Review</h2>
                  {bagSummary.items.map((item) => (
                    <div key={item.variantId} className="flex justify-between text-sm pb-3 border-b border-[#E5DFD3]">
                      <div>
                        <span className="font-medium">{item.product.name}</span>
                        <span className="text-[#777777]"> · {item.variant.size} / {item.variant.color} &times; {item.quantity}</span>
                      </div>
                      <span className="tabular-nums font-medium">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-semibold pt-2 tabular-nums">
                    <span>Total (incl. shipping &amp; GST)</span>
                    <span>{formatINR(bagSummary.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-3">
                    <button type="button" onClick={() => setView("bag")} className="px-5 py-2.5 border border-[#171717] text-xs uppercase tracking-wider">
                      Back to Bag
                    </button>
                    <button type="button" onClick={() => setCheckoutStep(2)} className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider">
                      Continue to Shipping
                    </button>
                  </div>
                </div>
              )}

              {checkoutStep === 2 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setCheckoutStep(3);
                  }}
                  className="bg-white border border-[#E5DFD3] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-2xl">Step 2 — Shipping Details</h2>
                    <button
                      type="button"
                      onClick={() =>
                        setShipForm({
                          fullName: `${profile.firstName} ${profile.lastName}`,
                          phone: profile.phone,
                          address: profile.address,
                          city: profile.city,
                          state: profile.state,
                          postalCode: profile.postalCode,
                          country: profile.country,
                        })
                      }
                      className="text-xs underline underline-offset-4 cursor-pointer"
                    >
                      Reuse Saved Profile Address
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <input required value={shipForm.fullName} onChange={(e) => setShipForm({ ...shipForm, fullName: e.target.value })} placeholder="Full Name" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                    <input required value={shipForm.phone} onChange={(e) => setShipForm({ ...shipForm, phone: e.target.value })} placeholder="Phone" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                    <input required value={shipForm.address} onChange={(e) => setShipForm({ ...shipForm, address: e.target.value })} placeholder="Address" className="border border-[#D8CBB8] px-3 py-2 text-sm sm:col-span-2" />
                    <input required value={shipForm.city} onChange={(e) => setShipForm({ ...shipForm, city: e.target.value })} placeholder="City" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                    <input required value={shipForm.state} onChange={(e) => setShipForm({ ...shipForm, state: e.target.value })} placeholder="State" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                    <input required value={shipForm.postalCode} onChange={(e) => setShipForm({ ...shipForm, postalCode: e.target.value })} placeholder="Postal Code" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                    <input required value={shipForm.country} onChange={(e) => setShipForm({ ...shipForm, country: e.target.value })} placeholder="Country" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                  </div>
                  <div className="flex justify-between pt-2">
                    <button type="button" onClick={() => setCheckoutStep(1)} className="px-5 py-2.5 border border-[#171717] text-xs uppercase tracking-wider">Back</button>
                    <button type="submit" className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider">Continue to Payment</button>
                  </div>
                </form>
              )}

              {checkoutStep === 3 && (
                <div className="bg-white border border-[#E5DFD3] p-6 space-y-4">
                  <h2 className="font-editorial text-2xl">Step 3 — Payment Method</h2>
                  <label className="flex items-start gap-3 border border-[#D8CBB8] p-4 cursor-pointer">
                    <input type="radio" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="mt-1" />
                    <div>
                      <div className="text-sm font-medium">Cash on Delivery (COD)</div>
                      <div className="text-xs text-[#777777]">Pay in cash or UPI upon delivery.</div>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 border border-[#D8CBB8] p-4 cursor-pointer">
                    <input type="radio" checked={paymentMethod === "online_demo"} onChange={() => setPaymentMethod("online_demo")} className="mt-1" />
                    <div>
                      <div className="text-sm font-medium">Online Payment (Demo Mode — Simulated Payment)</div>
                      <div className="text-xs text-[#777777]">Simulates instant payment authorization for evaluation without real card processing.</div>
                    </div>
                  </label>
                  <div className="flex justify-between pt-2">
                    <button type="button" onClick={() => setCheckoutStep(2)} className="px-5 py-2.5 border border-[#171717] text-xs uppercase tracking-wider">Back</button>
                    <button type="button" onClick={handlePlaceOrder} className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider tabular-nums">
                      Place Order · {formatINR(bagSummary.totalAmount)}
                    </button>
                  </div>
                </div>
              )}

              {checkoutStep === 4 && latestOrder && (
                <div className="bg-white border border-[#E5DFD3] p-8 space-y-4">
                  <p className="text-xs uppercase tracking-[0.14em] text-emerald-700 font-medium">Order Confirmed</p>
                  <h2 className="font-editorial text-3xl">Thank you, {latestOrder.shippingFullName}</h2>
                  <p className="text-sm text-[#555555]">
                    Order Number: <strong className="text-[#171717] tabular-nums">{latestOrder.orderNumber}</strong> · Status:{" "}
                    <strong>{latestOrder.status}</strong> · Total: <strong className="tabular-nums">{formatINR(latestOrder.totalAmount)}</strong>
                  </p>
                  <div className="flex flex-wrap gap-3 pt-3">
                    <button type="button" onClick={() => setView("orders")} className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider cursor-pointer">
                      Track Order Progress
                    </button>
                    <button type="button" onClick={() => openCatalogWith()} className="px-6 py-2.5 border border-[#171717] text-xs uppercase tracking-wider cursor-pointer">
                      Continue Shopping
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ORDERS & TRACKING TIMELINE */}
        {view === "orders" && (
          <section className="py-12">
            <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-6">
              <div className="flex items-end justify-between border-b border-[#E5DFD3] pb-4">
                <h1 className="font-editorial text-4xl">Order History &amp; Tracking</h1>
                <button type="button" onClick={() => setView("admin")} className="text-xs underline underline-offset-4 cursor-pointer">
                  Update Status in Admin Console
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="bg-white border border-[#E5DFD3] p-12 text-center">
                  <p className="text-sm text-[#777777] mb-4">You have not placed any orders yet.</p>
                  <button type="button" onClick={() => openCatalogWith()} className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider">
                    Browse Collection
                  </button>
                </div>
              ) : (
                orders.map((order) => {
                  const steps: OrderStatus[] = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];
                  const currentIdx = steps.indexOf(order.status);
                  return (
                    <div key={order.id} className="bg-white border border-[#E5DFD3] p-6 space-y-5">
                      <div className="flex flex-wrap justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
                        <div>
                          <div className="font-semibold tabular-nums">{order.orderNumber}</div>
                          <div className="text-xs text-[#777777]">
                            {order.shippingFullName} · {order.shippingCity} · Payment: {order.paymentStatus}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-semibold">{formatINR(order.totalAmount)}</div>
                          <div className="text-xs text-[#70745B] font-medium">{order.status}</div>
                        </div>
                      </div>

                      {order.status !== "Cancelled" && (
                        <div className="grid grid-cols-5 gap-2 text-center text-xs">
                          {steps.map((step, idx) => {
                            const done = idx <= currentIdx;
                            return (
                              <div key={step}>
                                <div
                                  className={`w-6 h-6 mx-auto mb-1.5 rounded-full border flex items-center justify-center ${
                                    done ? "bg-[#171717] border-[#171717] text-white" : "border-[#D8CBB8] text-[#777777]"
                                  }`}
                                >
                                  {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                                </div>
                                <span className={done ? "text-[#171717] font-medium" : "text-[#777777]"}>{step}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="text-xs text-[#555555] space-y-1">
                        {order.items.map((item) => (
                          <div key={item.sku} className="flex justify-between">
                            <span>{item.productName} ({item.size} · {item.color}) &times; {item.quantity}</span>
                            <span className="tabular-nums">{formatINR(item.lineTotal)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* WISHLIST */}
        {view === "wishlist" && (
          <section className="py-12">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
              <h1 className="font-editorial text-4xl pb-4 mb-8 border-b border-[#E5DFD3]">Saved Wishlist</h1>
              {wishlistIds.length === 0 ? (
                <div className="bg-white border border-[#E5DFD3] p-12 text-center">
                  <p className="text-sm text-[#777777] mb-4">Your wishlist is empty. Tap the heart icon on any piece to save it here.</p>
                  <button type="button" onClick={() => openCatalogWith()} className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider">
                    Browse Collection
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {products
                    .filter((p) => wishlistIds.includes(p.id))
                    .map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        inWishlist
                        onOpen={() => openProductDetail(product.slug)}
                        onQuickView={() => openQuickView(product)}
                        onToggleWishlist={() => toggleWishlist(product.id)}
                      />
                    ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* PROFILE */}
        {view === "profile" && (
          <section className="py-12">
            <div className="max-w-3xl mx-auto px-4 sm:px-8 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#777777]">Client Account</p>
                  <h1 className="font-editorial text-4xl">{profile.firstName} {profile.lastName}</h1>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setView("orders")} className="px-4 py-2 border border-[#171717] text-xs uppercase tracking-wider cursor-pointer">
                    Order History ({orders.length})
                  </button>
                  <button type="button" onClick={() => setView("admin")} className="px-4 py-2 bg-[#171717] text-white text-xs uppercase tracking-wider cursor-pointer">
                    Admin Console
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  notify("Profile & default shipping address updated.");
                }}
                className="bg-white border border-[#E5DFD3] p-6 grid sm:grid-cols-2 gap-4"
              >
                <input value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} placeholder="First Name" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                <input value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} placeholder="Last Name" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="Phone" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                <input value={profile.email} disabled className="border border-[#E5DFD3] bg-[#F7F5F0] px-3 py-2 text-sm text-[#777777]" />
                <input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} placeholder="Address" className="border border-[#D8CBB8] px-3 py-2 text-sm sm:col-span-2" />
                <input value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} placeholder="City" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                <input value={profile.postalCode} onChange={(e) => setProfile({ ...profile, postalCode: e.target.value })} placeholder="Postal Code" className="border border-[#D8CBB8] px-3 py-2 text-sm" />
                <div className="sm:col-span-2">
                  <button type="submit" className="px-6 py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider cursor-pointer">
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E5DFD3] py-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 flex flex-col md:flex-row justify-between gap-6 text-xs text-[#777777]">
          <div>
            <span className="font-editorial text-xl tracking-[0.2em] text-[#171717] block mb-2">VÉLORA</span>
            <span>Contemporary Wardrobe Essentials · Prices in INR</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-[#292929]">
            <button type="button" onClick={() => openCatalogWith()} className="hover:underline cursor-pointer">Catalog</button>
            <button type="button" onClick={() => setView("orders")} className="hover:underline cursor-pointer">Orders</button>
            <button type="button" onClick={() => setView("wishlist")} className="hover:underline cursor-pointer">Wishlist</button>
            <button type="button" onClick={() => setView("admin")} className="hover:underline cursor-pointer">Admin Console</button>
          </div>
          <div>&copy; 2026 VÉLORA Atelier Pvt. Ltd.</div>
        </div>
      </footer>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-3xl w-full grid md:grid-cols-2 border border-[#E5DFD3] relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              className="absolute top-3 right-3 z-10 p-1.5 bg-white border border-[#E5DFD3] cursor-pointer"
              aria-label="Close quick view"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="aspect-[3/4] bg-[#EFECE4]">
              <ProductVisual
                product={quickViewProduct}
                colorHex={quickViewProduct.variants.find((v) => v.color === qvColor)?.colorHex}
              />
            </div>
            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#777777]">{quickViewProduct.brandName}</p>
                  <h3 className="font-editorial text-2xl">{quickViewProduct.name}</h3>
                  <p className="text-base font-medium mt-1 tabular-nums">
                    {formatINR(quickViewProduct.discountPrice ?? quickViewProduct.price)}
                  </p>
                </div>
                <p className="text-xs text-[#555555] leading-relaxed">{quickViewProduct.description}</p>
                <div>
                  <div className="text-xs uppercase tracking-wider mb-1.5">Color: {qvColor}</div>
                  <div className="flex gap-2">
                    {Array.from(new Map(quickViewProduct.variants.map((v) => [v.color, v])).values()).map((v) => (
                      <button
                        key={v.color}
                        type="button"
                        onClick={() => { setQvColor(v.color); setQvVariantId(null); }}
                        className={`w-6 h-6 rounded-full border-2 p-0.5 cursor-pointer ${qvColor === v.color ? "border-[#171717]" : "border-transparent"}`}
                      >
                        <span className="block w-full h-full rounded-full border border-black/20" style={{ backgroundColor: v.colorHex }} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider mb-1.5">Size</div>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.variants
                      .filter((v) => v.color === qvColor)
                      .map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          disabled={v.stockQuantity <= 0}
                          onClick={() => setQvVariantId(v.id)}
                          className={`px-3 py-1.5 text-xs border cursor-pointer ${
                            qvVariantId === v.id ? "bg-[#171717] text-white border-[#171717]" : "border-[#D8CBB8]"
                          }`}
                        >
                          {v.size}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!qvVariantId}
                  onClick={() => {
                    const variant = quickViewProduct.variants.find((v) => v.id === qvVariantId);
                    if (variant && addVariantToCart(variant, 1)) {
                      setQuickViewProduct(null);
                    }
                  }}
                  className="w-full py-3 bg-[#171717] text-white text-xs uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                >
                  {qvVariantId ? "Add to Bag" : "Select Size"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const slug = quickViewProduct.slug;
                    setQuickViewProduct(null);
                    openProductDetail(slug);
                  }}
                  className="w-full text-xs underline underline-offset-4 py-1 cursor-pointer"
                >
                  View Full Details &amp; Size Recommender
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rule-Based Size Recommender Modal */}
      {recommenderOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 border border-[#E5DFD3] space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#777777]">Rule-Based Fit Assistant</p>
                <h3 className="font-editorial text-2xl">Find Your Recommended Size</h3>
              </div>
              <button type="button" onClick={() => setRecommenderOpen(false)} className="p-1 text-[#777777]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSrResult(
                  computeSizeRecommendation({
                    product: currentPdpProduct,
                    heightCm: srHeight,
                    weightKg: srWeight,
                    chestCm: srChest ? Number(srChest) : undefined,
                    waistCm: srWaist ? Number(srWaist) : undefined,
                    fitPreference: srFit,
                  })
                );
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Height (cm)</label>
                  <input type="number" min={120} max={230} value={srHeight} onChange={(e) => setSrHeight(Number(e.target.value))} className="w-full border border-[#D8CBB8] px-3 py-2 text-sm tabular-nums" required />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Weight (kg)</label>
                  <input type="number" min={30} max={200} value={srWeight} onChange={(e) => setSrWeight(Number(e.target.value))} className="w-full border border-[#D8CBB8] px-3 py-2 text-sm tabular-nums" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Chest (cm, opt.)</label>
                  <input type="number" min={60} max={160} value={srChest} onChange={(e) => setSrChest(e.target.value)} className="w-full border border-[#D8CBB8] px-3 py-2 text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider mb-1">Waist (cm, opt.)</label>
                  <input type="number" min={50} max={150} value={srWaist} onChange={(e) => setSrWaist(e.target.value)} className="w-full border border-[#D8CBB8] px-3 py-2 text-sm tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1">Fit Preference</label>
                <select value={srFit} onChange={(e) => setSrFit(e.target.value as typeof srFit)} className="w-full border border-[#D8CBB8] px-3 py-2 text-sm">
                  <option value="slim">Slim — Closer to body</option>
                  <option value="regular">Regular — Classic drape</option>
                  <option value="relaxed">Relaxed — Roomy silhouette</option>
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 bg-[#171717] text-white text-xs uppercase tracking-wider cursor-pointer">
                Calculate Recommended Size
              </button>
            </form>

            {srResult && (
              <div className="bg-[#F7F5F0] border border-[#D8CBB8] p-4 space-y-1.5">
                <div className="flex justify-between items-baseline">
                  <span className="text-xs uppercase tracking-wider text-[#777777]">Recommended</span>
                  <span className="text-xs text-[#70745B] font-medium">{srResult.confidenceNote}</span>
                </div>
                <div className="font-editorial text-3xl">{srResult.recommendedSize}</div>
                <p className="text-xs text-[#292929]">{srResult.explanation}</p>
                <p className="text-[11px] text-[#777777]">{srResult.disclaimer}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full p-6 border border-[#E5DFD3] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl">VÉLORA Garment Size Guide (cm)</h3>
              <button type="button" onClick={() => setSizeGuideOpen(false)} className="p-1 text-[#777777]"><X className="w-4 h-4" /></button>
            </div>
            <table className="w-full text-xs border border-[#E5DFD3] tabular-nums">
              <thead className="bg-[#F7F5F0]">
                <tr>
                  <th className="p-2 text-left border-b">Size</th>
                  <th className="p-2 text-left border-b">Chest</th>
                  <th className="p-2 text-left border-b">Waist</th>
                  <th className="p-2 text-left border-b">Hip</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className="p-2 border-b">XS</td><td className="p-2 border-b">82–86</td><td className="p-2 border-b">66–71</td><td className="p-2 border-b">88–92</td></tr>
                <tr><td className="p-2 border-b">S</td><td className="p-2 border-b">87–94</td><td className="p-2 border-b">72–78</td><td className="p-2 border-b">93–98</td></tr>
                <tr><td className="p-2 border-b">M</td><td className="p-2 border-b">95–102</td><td className="p-2 border-b">79–84</td><td className="p-2 border-b">99–104</td></tr>
                <tr><td className="p-2 border-b">L</td><td className="p-2 border-b">103–110</td><td className="p-2 border-b">85–91</td><td className="p-2 border-b">105–111</td></tr>
                <tr><td className="p-2">XL</td><td className="p-2">111–118</td><td className="p-2">92–99</td><td className="p-2">112–118</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#171717] text-white text-xs px-4 py-3 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

interface ProductCardProps {
  product: Product;
  inWishlist: boolean;
  onOpen: () => void;
  onQuickView: () => void;
  onToggleWishlist: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  inWishlist,
  onOpen,
  onQuickView,
  onToggleWishlist,
}) => {
  const uniqueSwatches = Array.from(new Map(product.variants.map((v) => [v.color, v.colorHex])).entries());

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] bg-[#EFECE4] overflow-hidden">
        <button type="button" onClick={onOpen} className="block w-full h-full cursor-pointer text-left">
          <ProductVisual
            product={product}
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        {(product.discountPrice && product.discountPrice < product.price) ? (
          <span className="absolute top-3 left-3 bg-[#70745B] text-white text-[10px] uppercase tracking-[0.12em] px-2 py-0.5">
            Sale
          </span>
        ) : product.isBestseller ? (
          <span className="absolute top-3 left-3 bg-white text-[#171717] text-[10px] uppercase tracking-[0.12em] px-2 py-0.5">
            Bestseller
          </span>
        ) : null}

        <button
          type="button"
          onClick={onToggleWishlist}
          className="absolute top-3 right-3 w-8 h-8 bg-white/90 flex items-center justify-center cursor-pointer"
          aria-label="Toggle wishlist"
        >
          <Heart className={`w-4 h-4 ${inWishlist ? "fill-[#9E2A2B] text-[#9E2A2B]" : "text-[#171717]"}`} />
        </button>

        <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={onQuickView}
            className="w-full py-2 bg-white text-[#171717] text-[11px] uppercase tracking-[0.12em] font-medium hover:bg-[#F7F5F0] cursor-pointer"
          >
            Quick View
          </button>
        </div>
      </div>

      <div className="pt-3 space-y-1">
        <div className="text-[11px] uppercase tracking-[0.1em] text-[#777777]">{product.brandName}</div>
        <button type="button" onClick={onOpen} className="text-sm font-medium text-left text-[#171717] hover:underline cursor-pointer">
          {product.name}
        </button>
        <div className="flex items-center gap-2 text-sm tabular-nums">
          <span className="font-medium">{formatINR(product.discountPrice ?? product.price)}</span>
          {product.discountPrice && product.discountPrice < product.price && (
            <span className="text-xs line-through text-[#777777]">{formatINR(product.price)}</span>
          )}
        </div>
        <div className="flex gap-1.5 pt-1">
          {uniqueSwatches.slice(0, 4).map(([color, hex]) => (
            <span
              key={color}
              title={color}
              className="w-3 h-3 rounded-full border border-black/20 inline-block"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
    </article>
  );
};

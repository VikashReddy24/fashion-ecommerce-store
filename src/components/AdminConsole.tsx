import React, { useState } from "react";
import {
  BRANDS,
  CATEGORIES,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  formatINR,
} from "../data/catalog";

interface AdminConsoleProps {
  products: Product[];
  orders: Order[];
  customerCount: number;
  onUpdateVariantStock: (productId: number, variantId: number, stock: number) => void;
  onToggleProductActive: (productId: number) => void;
  onCreateProduct: (product: Omit<Product, "id" | "ratingAvg" | "reviewCount" | "variants">) => void;
  onUpdateOrder: (orderId: number, status?: OrderStatus, paymentStatus?: PaymentStatus) => void;
  onExitAdmin: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const PAYMENT_STATUSES: PaymentStatus[] = ["Pending", "Paid", "Failed", "Refunded"];

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  products,
  orders,
  customerCount,
  onUpdateVariantStock,
  onToggleProductActive,
  onCreateProduct,
  onUpdateOrder,
  onExitAdmin,
}) => {
  const [tab, setTab] = useState<"overview" | "products" | "orders">("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState(CATEGORIES[0].slug);
  const [newBrand, setNewBrand] = useState(BRANDS[0].slug);
  const [newGender, setNewGender] = useState<"men" | "women" | "unisex">("unisex");
  const [newPrice, setNewPrice] = useState("3499");
  const [newDesc, setNewDesc] = useState("");

  const totalRevenue = orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === "Pending").length;

  const lowStockVariants = products.flatMap((p) =>
    p.variants
      .filter((v) => v.isActive && v.stockQuantity <= 5)
      .map((v) => ({ product: p, variant: v }))
  );

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.brandName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDesc.trim()) return;
    const cat = CATEGORIES.find((c) => c.slug === newCategory) || CATEGORIES[0];
    const br = BRANDS.find((b) => b.slug === newBrand) || BRANDS[0];
    onCreateProduct({
      name: newName.trim(),
      slug: newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: newDesc.trim(),
      price: Math.max(499, Number(newPrice) || 2999),
      discountPrice: null,
      gender: newGender,
      categorySlug: cat.slug,
      categoryName: cat.name,
      brandSlug: br.slug,
      brandName: br.name,
      isFeatured: true,
      isBestseller: false,
      isActive: true,
      image: cat.image,
      fabricNote: "Atelier Capsule",
    });
    setNewName("");
    setNewDesc("");
    setShowNewForm(false);
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-[#111827] flex flex-col lg:flex-row">
      {/* Operational Sidebar */}
      <aside className="w-full lg:w-64 bg-[#111827] text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-6 py-5 border-b border-white/10">
            <span className="font-semibold tracking-[0.16em] text-sm">VÉLORA ADMIN</span>
          </div>
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTab("overview")}
              className={`text-left px-4 py-2.5 text-sm whitespace-nowrap transition-colors ${
                tab === "overview" ? "bg-[#1F2937] text-white font-medium" : "text-gray-300 hover:bg-[#1F2937]"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setTab("products")}
              className={`text-left px-4 py-2.5 text-sm whitespace-nowrap transition-colors ${
                tab === "products" ? "bg-[#1F2937] text-white font-medium" : "text-gray-300 hover:bg-[#1F2937]"
              }`}
            >
              Products &amp; Variants
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`text-left px-4 py-2.5 text-sm whitespace-nowrap transition-colors ${
                tab === "orders" ? "bg-[#1F2937] text-white font-medium" : "text-gray-300 hover:bg-[#1F2937]"
              }`}
            >
              Orders ({orders.length})
            </button>
          </nav>
        </div>
        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full px-4 py-2 text-xs uppercase tracking-wider border border-white/30 text-white hover:bg-white hover:text-[#111827] transition-colors"
          >
            Return to Storefront
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 p-5 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-gray-200">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-gray-500">Operations Console</p>
            <h1 className="text-2xl font-semibold text-gray-900">
              {tab === "overview" && "Executive Overview"}
              {tab === "products" && "Catalog & Variant Stock"}
              {tab === "orders" && "Order Fulfillment"}
            </h1>
          </div>
          <span className="text-xs text-gray-500">Role: Store Administrator</span>
        </div>

        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-gray-200 p-4">
                <div className="text-xs uppercase tracking-wider text-gray-500">Revenue</div>
                <div className="text-2xl font-semibold mt-1 tabular-nums">{formatINR(totalRevenue)}</div>
              </div>
              <div className="bg-white border border-gray-200 p-4">
                <div className="text-xs uppercase tracking-wider text-gray-500">Orders</div>
                <div className="text-2xl font-semibold mt-1 tabular-nums">{orders.length}</div>
              </div>
              <div className="bg-white border border-gray-200 p-4">
                <div className="text-xs uppercase tracking-wider text-gray-500">Pending</div>
                <div className="text-2xl font-semibold mt-1 text-amber-700 tabular-nums">{pendingOrdersCount}</div>
              </div>
              <div className="bg-white border border-gray-200 p-4">
                <div className="text-xs uppercase tracking-wider text-gray-500">Products</div>
                <div className="text-2xl font-semibold mt-1 tabular-nums">{products.length}</div>
              </div>
              <div className="bg-white border border-gray-200 p-4 col-span-2 lg:col-span-1">
                <div className="text-xs uppercase tracking-wider text-gray-500">Customers</div>
                <div className="text-2xl font-semibold mt-1 tabular-nums">{customerCount}</div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white border border-gray-200 p-5">
                <h2 className="text-sm font-semibold mb-3">Low-Stock Variants (&le; 5 units)</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-xs text-gray-500 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-2">Product</th>
                        <th className="text-left py-2">Variant</th>
                        <th className="text-right py-2">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockVariants.slice(0, 8).map(({ product, variant }) => (
                        <tr key={variant.id} className="border-b border-gray-100">
                          <td className="py-2 pr-2 font-medium">{product.name}</td>
                          <td className="py-2 pr-2 text-gray-600">{variant.size} / {variant.color}</td>
                          <td className="py-2 text-right font-semibold text-amber-700 tabular-nums">{variant.stockQuantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-gray-200 p-5">
                <h2 className="text-sm font-semibold mb-3">Recent Orders</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-gray-500">No orders placed yet. Place an order from the storefront to inspect live fulfillment here.</p>
                ) : (
                  <div className="space-y-2">
                    {orders.slice(0, 6).map((o) => (
                      <div key={o.id} className="flex items-center justify-between border-b border-gray-100 pb-2 text-sm">
                        <div>
                          <div className="font-medium tabular-nums">{o.orderNumber}</div>
                          <div className="text-xs text-gray-500">{o.shippingFullName} · {o.status}</div>
                        </div>
                        <div className="font-semibold tabular-nums">{formatINR(o.totalAmount)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "products" && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or brands..."
                className="border border-gray-300 px-3 py-2 text-sm w-full sm:w-80 focus:outline-none focus:border-gray-900"
              />
              <button
                type="button"
                onClick={() => setShowNewForm((v) => !v)}
                className="px-4 py-2 bg-[#111827] text-white text-xs uppercase tracking-wider whitespace-nowrap"
              >
                {showNewForm ? "Close Form" : "+ Add Product"}
              </button>
            </div>

            {showNewForm && (
              <form onSubmit={handleAddProduct} className="bg-white border border-gray-200 p-5 grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Product name"
                  className="border border-gray-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Price (INR)"
                  className="border border-gray-300 px-3 py-2 text-sm"
                />
                <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="border border-gray-300 px-3 py-2 text-sm">
                  {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
                <div className="flex gap-2">
                  <select value={newBrand} onChange={(e) => setNewBrand(e.target.value)} className="border border-gray-300 px-3 py-2 text-sm flex-1">
                    {BRANDS.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
                  </select>
                  <select value={newGender} onChange={(e) => setNewGender(e.target.value as "men" | "women" | "unisex")} className="border border-gray-300 px-3 py-2 text-sm">
                    <option value="men">Men</option>
                    <option value="women">Women</option>
                    <option value="unisex">Unisex</option>
                  </select>
                </div>
                <textarea
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Product description..."
                  className="border border-gray-300 px-3 py-2 text-sm sm:col-span-2"
                  rows={2}
                />
                <div className="sm:col-span-2 flex justify-end">
                  <button type="submit" className="px-5 py-2 bg-[#111827] text-white text-xs uppercase tracking-wider">
                    Save Product
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200">
                  <tr>
                    <th className="text-left p-3">Product</th>
                    <th className="text-left p-3">Category / Brand</th>
                    <th className="text-left p-3">Price</th>
                    <th className="text-left p-3">Total Stock</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-right p-3">Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const totalStock = p.variants.reduce((acc, v) => acc + v.stockQuantity, 0);
                    return (
                      <tr key={p.id} className="border-b border-gray-100">
                        <td className="p-3 font-medium">{p.name}</td>
                        <td className="p-3 text-gray-600">{p.categoryName} · {p.brandName}</td>
                        <td className="p-3 tabular-nums">{formatINR(p.discountPrice ?? p.price)}</td>
                        <td className="p-3 tabular-nums">{totalStock}</td>
                        <td className="p-3">
                          <span className={`text-xs font-medium ${p.isActive ? "text-emerald-700" : "text-gray-500"}`}>
                            {p.isActive ? "Active" : "Hidden"}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="px-3 py-1 border border-gray-300 text-xs hover:bg-gray-100"
                          >
                            Variants ({p.variants.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleProductActive(p.id)}
                            className="px-3 py-1 border border-gray-300 text-xs hover:bg-gray-100"
                          >
                            {p.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {editingProduct && (
              <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                <div className="bg-white max-w-2xl w-full p-6 border border-gray-200 max-h-[85vh] overflow-y-auto">
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-200">
                    <h3 className="font-semibold text-base">Variant Inventory — {editingProduct.name}</h3>
                    <button type="button" onClick={() => setEditingProduct(null)} className="text-sm text-gray-500 hover:text-gray-900">
                      Close
                    </button>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="text-xs text-gray-500 border-b">
                      <tr>
                        <th className="text-left py-2">Size</th>
                        <th className="text-left py-2">Color</th>
                        <th className="text-left py-2">SKU</th>
                        <th className="text-right py-2">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(products.find((x) => x.id === editingProduct.id)?.variants || []).map((v) => (
                        <tr key={v.id} className="border-b border-gray-100">
                          <td className="py-2 font-medium">{v.size}</td>
                          <td className="py-2">{v.color}</td>
                          <td className="py-2 text-xs text-gray-500 tabular-nums">{v.sku}</td>
                          <td className="py-2 text-right">
                            <input
                              type="number"
                              min={0}
                              value={v.stockQuantity}
                              onChange={(e) => onUpdateVariantStock(editingProduct.id, v.id, Math.max(0, Number(e.target.value) || 0))}
                              className="w-20 border border-gray-300 px-2 py-1 text-right text-sm tabular-nums"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "orders" && (
          <div className="bg-white border border-gray-200 overflow-x-auto">
            {orders.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                No orders yet. Complete a checkout in the storefront to manage order fulfillment status.
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-200">
                  <tr>
                    <th className="text-left p-3">Order #</th>
                    <th className="text-left p-3">Recipient</th>
                    <th className="text-left p-3">Total</th>
                    <th className="text-left p-3">Order Status</th>
                    <th className="text-left p-3">Payment Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-gray-100">
                      <td className="p-3 font-medium tabular-nums">{o.orderNumber}</td>
                      <td className="p-3">{o.shippingFullName} · {o.shippingCity}</td>
                      <td className="p-3 font-medium tabular-nums">{formatINR(o.totalAmount)}</td>
                      <td className="p-3">
                        <select
                          value={o.status}
                          onChange={(e) => onUpdateOrder(o.id, e.target.value as OrderStatus, undefined)}
                          className="border border-gray-300 px-2 py-1 text-xs"
                        >
                          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={o.paymentStatus}
                          onChange={(e) => onUpdateOrder(o.id, undefined, e.target.value as PaymentStatus)}
                          className="border border-gray-300 px-2 py-1 text-xs"
                        >
                          {PAYMENT_STATUSES.map((ps) => <option key={ps} value={ps}>{ps}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

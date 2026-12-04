export type Gender = "men" | "women" | "unisex";

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image?: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  description: string;
}

export interface ProductVariant {
  id: number;
  productId: number;
  size: string;
  color: string;
  colorHex: string;
  stockQuantity: number;
  sku: string;
  isActive: boolean;
}

export interface ReviewItem {
  id: number;
  productId: number;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice: number | null;
  gender: Gender;
  categorySlug: string;
  categoryName: string;
  brandSlug: string;
  brandName: string;
  ratingAvg: number;
  reviewCount: number;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
  image?: string;
  fabricNote: string;
  variants: ProductVariant[];
}

export interface CartItem {
  variantId: number;
  productId: number;
  quantity: number;
}

export type OrderStatus = "Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";
export type PaymentMethod = "cod" | "online_demo";

export interface OrderItemSnapshot {
  productId: number;
  variantId: number;
  productName: string;
  brandName: string;
  size: string;
  color: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  image?: string;
  colorHex: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  shippingFullName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  createdAt: string;
  items: OrderItemSnapshot[];
}

export const HERO_IMAGE = "/src/assets/images/velora_hero_editorial_1796306395381.jpg";
export const MENS_IMAGE = "/src/assets/images/velora_mens_linen_1796306395346.jpg";
export const WOMENS_IMAGE = "/src/assets/images/velora_womens_dress_1796306396075.jpg";
export const STREETWEAR_IMAGE = "/src/assets/images/velora_streetwear_hoodie_1796306396437.jpg";
export const OUTERWEAR_IMAGE = "/src/assets/images/velora_outerwear_blazer_1796306396988.jpg";
export const LEATHER_IMAGE = "/src/assets/images/velora_leather_accessories_1796306397646.jpg";
export const TSHIRT_IMAGE = "/src/assets/images/velora_cotton_tshirt_1796306659793.jpg";
export const DENIM_IMAGE = "/src/assets/images/velora_selvedge_denim_1796306659940.jpg";
export const KNITWEAR_IMAGE = "/src/assets/images/velora_knitwear_sweater_1796306660749.jpg";
export const WOMENS_TAILORING_IMAGE = "/src/assets/images/velora_womens_tailoring_1796306661328.jpg";
export const BOOTS_IMAGE = "/src/assets/images/velora_chelsea_boots_1796306663128.jpg";
export const TOTE_SCARF_IMAGE = "/src/assets/images/velora_tote_scarf_1796306661779.jpg";

export const CATEGORIES: Category[] = [
  {
    id: 1,
    name: "Men's Essentials",
    slug: "mens-essentials",
    description: "Tailored shirts, structured knitwear, and everyday menswear silhouettes.",
    image: MENS_IMAGE,
  },
  {
    id: 2,
    name: "Women's Collection",
    slug: "womens-collection",
    description: "Fluid dresses, sculpted knit tops, and refined wardrobe foundations.",
    image: WOMENS_IMAGE,
  },
  {
    id: 3,
    name: "Streetwear",
    slug: "streetwear",
    description: "Heavyweight jersey tees, relaxed cargos, and contemporary urban outerwear.",
    image: STREETWEAR_IMAGE,
  },
  {
    id: 4,
    name: "Outerwear & Tailoring",
    slug: "outerwear",
    description: "Double-breasted blazers, trench coats, and architectural layering.",
    image: OUTERWEAR_IMAGE,
  },
  {
    id: 5,
    name: "Footwear",
    slug: "footwear",
    description: "Minimalist leather sneakers, Chelsea boots, and artisanal loafers.",
    image: BOOTS_IMAGE,
  },
  {
    id: 6,
    name: "Accessories",
    slug: "accessories",
    description: "Full-grain leather goods, crossbody bags, and understated finishing pieces.",
    image: TOTE_SCARF_IMAGE,
  },
];

export const BRANDS: Brand[] = [
  { id: 1, name: "VÉLORA Atelier", slug: "velora-atelier", description: "Signature house tailoring crafted from long-staple cotton and fine wool blends." },
  { id: 2, name: "VÉLORA Studio", slug: "velora-studio", description: "Everyday minimalist essentials engineered for drape and longevity." },
  { id: 3, name: "Kuro Street", slug: "kuro-street", description: "Architectural streetwear with heavyweight organic jersey and utilitarian cuts." },
  { id: 4, name: "Solis Linen", slug: "solis-linen", description: "Breathable European flax linen tailored for warm-weather ease." },
  { id: 5, name: "Forma", slug: "forma", description: "Small-batch footwear and structured leather accessories." },
];

export const FREE_SHIPPING_THRESHOLD = 2499;
export const STANDARD_SHIPPING_FEE = 149;
export const TAX_RATE = 0.05;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

interface RawSeedProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice: number | null;
  gender: Gender;
  categorySlug: string;
  brandSlug: string;
  isFeatured: boolean;
  isBestseller: boolean;
  image?: string;
  fabricNote: string;
  colors: Array<[string, string]>;
  sizes: string[];
  stock: number[];
}

const RAW_PRODUCTS: RawSeedProduct[] = [
  {
    name: "Basic Supima Cotton T-Shirt",
    slug: "basic-supima-cotton-t-shirt",
    description: "Cut from 210 GSM combed Supima cotton with a clean crew neckline and breathable tailored drape.",
    price: 1499,
    discountPrice: 1199,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "velora-studio",
    isFeatured: true,
    isBestseller: true,
    image: TSHIRT_IMAGE,
    fabricNote: "210 GSM Supima Cotton",
    colors: [["Ivory White", "#F4F1EA"], ["Obsidian Black", "#171717"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [14, 18, 12, 7],
  },
  {
    name: "Classic European Linen Shirt",
    slug: "classic-european-linen-shirt",
    description: "Garment-washed Normandy flax linen shirt featuring mother-of-pearl buttons and a relaxed collar.",
    price: 3299,
    discountPrice: null,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "solis-linen",
    isFeatured: true,
    isBestseller: true,
    image: MENS_IMAGE,
    fabricNote: "100% Normandy Flax Linen",
    colors: [["Warm Sand", "#D8CBB8"], ["Olive Mist", "#70745B"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [9, 15, 11, 6],
  },
  {
    name: "Straight Fit Selvedge Denim",
    slug: "straight-fit-selvedge-denim",
    description: "13.5 oz Japanese selvedge cotton denim with subtle enzyme wash and classic five-pocket construction.",
    price: 4499,
    discountPrice: 3899,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "velora-atelier",
    isFeatured: false,
    isBestseller: true,
    image: DENIM_IMAGE,
    fabricNote: "13.5 oz Selvedge Denim",
    colors: [["Indigo Wash", "#2C3E50"], ["Charcoal", "#292929"]],
    sizes: ["30", "32", "34", "36"],
    stock: [10, 14, 9, 5],
  },
  {
    name: "Merino Fine-Gauge Polo",
    slug: "merino-fine-gauge-polo",
    description: "Lightweight extra-fine merino knit polo with tonal placket and ribbed cuffs for smart layering.",
    price: 3699,
    discountPrice: null,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: false,
    image: KNITWEAR_IMAGE,
    fabricNote: "Extra-Fine Merino Wool",
    colors: [["Espresso", "#3B2F2F"], ["Ivory", "#F7F5F0"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [8, 12, 10, 4],
  },
  {
    name: "Pleated Tailored Chino Trousers",
    slug: "pleated-tailored-chino-trousers",
    description: "Single-pleat tapered trousers woven in compact organic cotton twill with concealed hook closure.",
    price: 3499,
    discountPrice: null,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "velora-atelier",
    isFeatured: false,
    isBestseller: false,
    image: MENS_IMAGE,
    fabricNote: "Compact Cotton Twill",
    colors: [["Stone Khaki", "#C8BCA8"], ["Charcoal", "#292929"]],
    sizes: ["30", "32", "34", "36"],
    stock: [11, 13, 8, 6],
  },
  {
    name: "Oversized Poplin Resort Shirt",
    slug: "oversized-poplin-resort-shirt",
    description: "Crisp high-density cotton poplin camp-collar shirt designed with dropped shoulders.",
    price: 2799,
    discountPrice: 2299,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "solis-linen",
    isFeatured: false,
    isBestseller: false,
    image: DENIM_IMAGE,
    fabricNote: "High-Density Poplin",
    colors: [["Chalk White", "#FAFAFA"], ["Sage Olive", "#70745B"]],
    sizes: ["S", "M", "L"],
    stock: [9, 14, 10],
  },
  {
    name: "Women's Sculpted Ribbed Knit Top",
    slug: "womens-sculpted-ribbed-knit-top",
    description: "Soft modal-cotton ribbed tank with squared neckline and refined contoured fit.",
    price: 1899,
    discountPrice: 1499,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "velora-studio",
    isFeatured: true,
    isBestseller: true,
    image: WOMENS_TAILORING_IMAGE,
    fabricNote: "Modal-Cotton Rib",
    colors: [["Oatmeal", "#E3DAC9"], ["Black", "#171717"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [12, 16, 14, 8],
  },
  {
    name: "Fluid Satin Bias Midi Dress",
    slug: "fluid-satin-bias-midi-dress",
    description: "Bias-cut matte cupro satin midi dress featuring delicate adjustable straps and natural drape.",
    price: 5499,
    discountPrice: null,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: true,
    image: WOMENS_IMAGE,
    fabricNote: "Matte Cupro Satin",
    colors: [["Champagne Sand", "#D8CBB8"], ["Noir", "#171717"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [7, 11, 9, 5],
  },
  {
    name: "High-Waist Wide Leg Trousers",
    slug: "high-waist-wide-leg-trousers",
    description: "Elongating full-length tailored trousers with crisp front creases and fluid drape.",
    price: 4199,
    discountPrice: null,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: false,
    image: WOMENS_TAILORING_IMAGE,
    fabricNote: "Tailored Wool-Viscose",
    colors: [["Warm Taupe", "#B8AA99"], ["Charcoal", "#292929"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [8, 12, 10, 6],
  },
  {
    name: "Relaxed Cashmere-Touch Knit Sweater",
    slug: "relaxed-cashmere-touch-knit-sweater",
    description: "Plush combed wool-blend crewneck sweater with saddle shoulders and wide ribbed hem.",
    price: 4799,
    discountPrice: 3999,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "velora-studio",
    isFeatured: false,
    isBestseller: true,
    image: KNITWEAR_IMAGE,
    fabricNote: "Combed Wool-Cashmere Blend",
    colors: [["Cream", "#F7F5F0"], ["Olive", "#70745B"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [6, 11, 9, 4],
  },
  {
    name: "Belted Linen Wrap Midi Skirt",
    slug: "belted-linen-wrap-midi-skirt",
    description: "Wrap-front linen midi skirt finished with a tonal waist tie and side seam pockets.",
    price: 3199,
    discountPrice: null,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "solis-linen",
    isFeatured: false,
    isBestseller: false,
    image: WOMENS_IMAGE,
    fabricNote: "Washed European Flax",
    colors: [["Ecru", "#EAE4D7"], ["Black", "#171717"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [9, 13, 10, 5],
  },
  {
    name: "Organic Poplin Tunic Shirt",
    slug: "organic-poplin-tunic-shirt",
    description: "Longline organic cotton shirt featuring concealed placket and exaggerated cuffs.",
    price: 2999,
    discountPrice: null,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "solis-linen",
    isFeatured: false,
    isBestseller: false,
    image: WOMENS_TAILORING_IMAGE,
    fabricNote: "Organic Cotton Poplin",
    colors: [["Crisp White", "#FFFFFF"], ["Sand", "#D8CBB8"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [10, 14, 11, 7],
  },
  {
    name: "Oversized Heavyweight Streetwear Tee",
    slug: "oversized-heavyweight-streetwear-tee",
    description: "280 GSM loopback cotton boxy t-shirt with thick mock-rib collar and dropped shoulders.",
    price: 1999,
    discountPrice: 1699,
    gender: "unisex",
    categorySlug: "streetwear",
    brandSlug: "kuro-street",
    isFeatured: true,
    isBestseller: true,
    image: TSHIRT_IMAGE,
    fabricNote: "280 GSM Loopback Jersey",
    colors: [["Washed Charcoal", "#292929"], ["Bone", "#EFECE4"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [15, 20, 16, 10],
  },
  {
    name: "Relaxed Ripstop Cargo Pants",
    slug: "relaxed-ripstop-cargo-pants",
    description: "Articulated knee pleats, bellows utility pockets, and drawcord ankle hems in cotton ripstop.",
    price: 3999,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "streetwear",
    brandSlug: "kuro-street",
    isFeatured: true,
    isBestseller: true,
    image: STREETWEAR_IMAGE,
    fabricNote: "Heavy Cotton Ripstop",
    colors: [["Field Olive", "#70745B"], ["Jet Black", "#171717"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [10, 14, 12, 6],
  },
  {
    name: "420 GSM French Terry Boxy Hoodie",
    slug: "french-terry-boxy-hoodie",
    description: "Double-lined structured hood, kangaroo pocket, and garment-dyed heavyweight French terry.",
    price: 4299,
    discountPrice: 3599,
    gender: "unisex",
    categorySlug: "streetwear",
    brandSlug: "kuro-street",
    isFeatured: false,
    isBestseller: true,
    image: STREETWEAR_IMAGE,
    fabricNote: "420 GSM French Terry",
    colors: [["Washed Charcoal", "#292929"], ["Ash Gray", "#8C8C8C"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [9, 15, 11, 7],
  },
  {
    name: "Raw Hem Studio Overshirt",
    slug: "raw-hem-studio-overshirt",
    description: "Boxy cotton-canvas overshirt with twin chest flap pockets and matte snap hardware.",
    price: 3799,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "streetwear",
    brandSlug: "kuro-street",
    isFeatured: false,
    isBestseller: false,
    image: OUTERWEAR_IMAGE,
    fabricNote: "Brushed Cotton Canvas",
    colors: [["Slate Black", "#222222"], ["Sandstone", "#D8CBB8"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [8, 12, 9, 4],
  },
  {
    name: "Architectural Oversized Wool Blazer",
    slug: "architectural-oversized-wool-blazer",
    description: "Structured double-breasted wool-blend blazer with padded shoulders and cupro lining.",
    price: 8999,
    discountPrice: null,
    gender: "women",
    categorySlug: "outerwear",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: true,
    image: OUTERWEAR_IMAGE,
    fabricNote: "Structured Virgin Wool",
    colors: [["Charcoal", "#292929"], ["Oat Sand", "#D8CBB8"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [5, 9, 8, 4],
  },
  {
    name: "Single-Breasted Gabardine Trench",
    slug: "single-breasted-gabardine-trench",
    description: "Water-repellent cotton gabardine trench coat with storm welt pockets and horn buttons.",
    price: 11499,
    discountPrice: 9999,
    gender: "unisex",
    categorySlug: "outerwear",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: false,
    image: HERO_IMAGE,
    fabricNote: "Water-Repellent Gabardine",
    colors: [["Camel Sand", "#C9B393"], ["Deep Olive", "#5A5F47"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [4, 7, 6, 3],
  },
  {
    name: "Cropped Minimalist Bomber Jacket",
    slug: "cropped-minimalist-bomber-jacket",
    description: "Matte technical twill bomber with two-way metal zipper and tonal rib collar.",
    price: 6499,
    discountPrice: null,
    gender: "men",
    categorySlug: "outerwear",
    brandSlug: "kuro-street",
    isFeatured: false,
    isBestseller: false,
    image: OUTERWEAR_IMAGE,
    fabricNote: "Matte Technical Twill",
    colors: [["Obsidian", "#171717"], ["Olive", "#70745B"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [6, 10, 8, 5],
  },
  {
    name: "Court Low Running Sneakers",
    slug: "court-low-running-sneakers",
    description: "Full-grain calfskin and suede court runners built on a cushioned cup sole.",
    price: 6999,
    discountPrice: 5999,
    gender: "unisex",
    categorySlug: "footwear",
    brandSlug: "forma",
    isFeatured: true,
    isBestseller: true,
    image: LEATHER_IMAGE,
    fabricNote: "Italian Calfskin & Suede",
    colors: [["Ivory / Gum", "#F7F5F0"], ["Triple Black", "#171717"]],
    sizes: ["UK 7", "UK 8", "UK 9", "UK 10"],
    stock: [8, 12, 10, 6],
  },
  {
    name: "Hand-Stitched Leather Chelsea Boots",
    slug: "hand-stitched-leather-chelsea-boots",
    description: "Goodyear-welted vegetable-tanned leather boots with elastic gussets and stacked heel.",
    price: 8499,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "footwear",
    brandSlug: "forma",
    isFeatured: false,
    isBestseller: false,
    image: BOOTS_IMAGE,
    fabricNote: "Vegetable-Tanned Calfskin",
    colors: [["Dark Espresso", "#3A281E"], ["Black", "#171717"]],
    sizes: ["UK 7", "UK 8", "UK 9", "UK 10"],
    stock: [5, 9, 7, 4],
  },
  {
    name: "Minimal Full-Grain Leather Wallet",
    slug: "minimal-full-grain-leather-wallet",
    description: "Slim bifold cardholder crafted from Italian vegetable-tanned leather with burnished edges.",
    price: 2499,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "accessories",
    brandSlug: "forma",
    isFeatured: false,
    isBestseller: true,
    image: LEATHER_IMAGE,
    fabricNote: "Full-Grain Bridle Leather",
    colors: [["Saddle Tan", "#8B5A2B"], ["Matte Black", "#171717"]],
    sizes: ["One Size"],
    stock: [18, 22],
  },
  {
    name: "Structured Pebbled Crossbody Bag",
    slug: "structured-pebbled-crossbody-bag",
    description: "Compact everyday crossbody silhouette with adjustable webbing strap and brushed brass hardware.",
    price: 4999,
    discountPrice: 4299,
    gender: "women",
    categorySlug: "accessories",
    brandSlug: "forma",
    isFeatured: true,
    isBestseller: true,
    image: LEATHER_IMAGE,
    fabricNote: "Pebbled Calfskin Leather",
    colors: [["Warm Cognac", "#9C6644"], ["Noir", "#171717"]],
    sizes: ["One Size"],
    stock: [10, 14],
  },
  {
    name: "Cashmere Blend Fringed Scarf",
    slug: "cashmere-blend-fringed-scarf",
    description: "Generously proportioned cold-weather scarf woven in brushed wool and cashmere.",
    price: 2899,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "accessories",
    brandSlug: "velora-studio",
    isFeatured: false,
    isBestseller: false,
    image: TOTE_SCARF_IMAGE,
    fabricNote: "Brushed Wool-Cashmere",
    colors: [["Oat Sand", "#D8CBB8"], ["Charcoal", "#292929"]],
    sizes: ["One Size"],
    stock: [16, 12],
  },
  {
    name: "Structured Merino Crewneck Sweater",
    slug: "structured-merino-crewneck-sweater",
    description: "Fine-gauge Italian merino wool crewneck knitted with linked shoulder seams and refined rib trim.",
    price: 4299,
    discountPrice: null,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "velora-studio",
    isFeatured: false,
    isBestseller: true,
    image: KNITWEAR_IMAGE,
    fabricNote: "100% Extra-Fine Merino",
    colors: [["Olive Moss", "#70745B"], ["Ivory", "#F7F5F0"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [8, 13, 10, 5],
  },
  {
    name: "Relaxed Linen Drawstring Trousers",
    slug: "relaxed-linen-drawstring-trousers",
    description: "Breathable Normandy flax trousers tailored with an internal drawstring waist and clean straight leg.",
    price: 3399,
    discountPrice: 2899,
    gender: "men",
    categorySlug: "mens-essentials",
    brandSlug: "solis-linen",
    isFeatured: false,
    isBestseller: false,
    image: MENS_IMAGE,
    fabricNote: "Washed Normandy Flax",
    colors: [["Warm Sand", "#D8CBB8"], ["Charcoal", "#292929"]],
    sizes: ["30", "32", "34", "36"],
    stock: [9, 14, 11, 6],
  },
  {
    name: "Pleated Silk-Blend Midi Skirt",
    slug: "pleated-silk-blend-midi-skirt",
    description: "Knife-pleated A-line midi skirt in lustrous silk-cupro faille with concealed side zip closure.",
    price: 4899,
    discountPrice: null,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: false,
    image: WOMENS_IMAGE,
    fabricNote: "Silk-Cupro Faille",
    colors: [["Champagne", "#D8CBB8"], ["Espresso", "#3B2F2F"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [6, 10, 9, 4],
  },
  {
    name: "Boxy Ribbed Merino Cardigan",
    slug: "boxy-ribbed-merino-cardigan",
    description: "Cropped architectural cardigan knitted in ribbed merino wool with horn-effect buttons.",
    price: 4599,
    discountPrice: 3899,
    gender: "women",
    categorySlug: "womens-collection",
    brandSlug: "velora-studio",
    isFeatured: false,
    isBestseller: true,
    image: KNITWEAR_IMAGE,
    fabricNote: "Combed Merino Knit",
    colors: [["Oat Cream", "#F4F1EA"], ["Olive", "#70745B"]],
    sizes: ["XS", "S", "M", "L"],
    stock: [7, 12, 10, 5],
  },
  {
    name: "Cropped Utility Field Jacket",
    slug: "cropped-utility-field-jacket",
    description: "Boxy cropped field jacket constructed from water-resistant waxed cotton twill with gusseted pockets.",
    price: 5999,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "streetwear",
    brandSlug: "kuro-street",
    isFeatured: true,
    isBestseller: false,
    image: STREETWEAR_IMAGE,
    fabricNote: "Waxed Cotton Twill",
    colors: [["Field Olive", "#70745B"], ["Washed Charcoal", "#292929"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [7, 11, 9, 5],
  },
  {
    name: "Double-Faced Wool Overcoat",
    slug: "double-faced-wool-overcoat",
    description: "Unlined hand-finished double-faced virgin wool overcoat featuring wide notch lapels and tie belt.",
    price: 12999,
    discountPrice: 10999,
    gender: "unisex",
    categorySlug: "outerwear",
    brandSlug: "velora-atelier",
    isFeatured: true,
    isBestseller: true,
    image: HERO_IMAGE,
    fabricNote: "Double-Faced Virgin Wool",
    colors: [["Camel", "#C9B393"], ["Charcoal", "#292929"]],
    sizes: ["S", "M", "L", "XL"],
    stock: [4, 7, 6, 3],
  },
  {
    name: "Suede Penny Loafers",
    slug: "suede-penny-loafers",
    description: "Hand-lasted Italian calf suede penny loafers set on a flexible Blake-stitched leather sole.",
    price: 7499,
    discountPrice: null,
    gender: "unisex",
    categorySlug: "footwear",
    brandSlug: "forma",
    isFeatured: false,
    isBestseller: true,
    image: BOOTS_IMAGE,
    fabricNote: "Italian Calf Suede",
    colors: [["Sand Suede", "#C8BCA8"], ["Dark Espresso", "#3A281E"]],
    sizes: ["UK 7", "UK 8", "UK 9", "UK 10"],
    stock: [6, 10, 8, 5],
  },
  {
    name: "Minimalist Pebbled Leather Tote Bag",
    slug: "minimalist-pebbled-leather-tote-bag",
    description: "Generous vertical carryall crafted in supple pebbled full-grain calfskin with internal zip sleeve.",
    price: 6499,
    discountPrice: 5499,
    gender: "unisex",
    categorySlug: "accessories",
    brandSlug: "forma",
    isFeatured: true,
    isBestseller: true,
    image: TOTE_SCARF_IMAGE,
    fabricNote: "Full-Grain Pebbled Calfskin",
    colors: [["Matte Black", "#171717"], ["Saddle Cognac", "#9C6644"]],
    sizes: ["One Size"],
    stock: [9, 12],
  },
];

export function buildSeedProducts(): Product[] {
  const catMap = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.name]));
  const brandMap = Object.fromEntries(BRANDS.map((b) => [b.slug, b.name]));

  let variantIdCounter = 1;
  return RAW_PRODUCTS.map((raw, idx) => {
    const productId = idx + 1;
    const variants: ProductVariant[] = [];

    raw.colors.forEach(([colorName, colorHex], colorIdx) => {
      const colorCode = colorName.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase();
      raw.sizes.forEach((sizeLabel, sizeIdx) => {
        const baseStock = raw.stock[sizeIdx % raw.stock.length];
        const adjustedStock = Math.max(2, baseStock - colorIdx * 2);
        const sizeCode = sizeLabel.replace(/\s+/g, "").toUpperCase();
        variants.push({
          id: variantIdCounter++,
          productId,
          size: sizeLabel,
          color: colorName,
          colorHex,
          stockQuantity: adjustedStock,
          sku: `VLR-${String(productId).padStart(3, "0")}-${colorCode}-${sizeCode}`,
          isActive: true,
        });
      });
    });

    return {
      id: productId,
      name: raw.name,
      slug: raw.slug,
      description: raw.description,
      price: raw.price,
      discountPrice: raw.discountPrice,
      gender: raw.gender,
      categorySlug: raw.categorySlug,
      categoryName: catMap[raw.categorySlug],
      brandSlug: raw.brandSlug,
      brandName: brandMap[raw.brandSlug],
      ratingAvg: 0,
      reviewCount: 0,
      isFeatured: raw.isFeatured,
      isBestseller: raw.isBestseller,
      isActive: true,
      image: raw.image,
      fabricNote: raw.fabricNote,
      variants,
    };
  });
}

// Mirror of app/services/size_recommendation.py rule engine
const ALPHA_SIZES = ["XS", "S", "M", "L", "XL"];
const WAIST_SIZES = ["30", "32", "34", "36"];
const SHOE_SIZES = ["UK 7", "UK 8", "UK 9", "UK 10"];

function nearestAvailable(target: string, orderedScale: string[], available: string[]): string {
  if (available.includes(target) || available.length === 0) return target;
  if (orderedScale.includes(target)) {
    const targetIdx = orderedScale.indexOf(target);
    const candidates = available
      .filter((s) => orderedScale.includes(s))
      .map((s) => ({ size: s, dist: Math.abs(orderedScale.indexOf(s) - targetIdx) }))
      .sort((a, b) => a.dist - b.dist);
    if (candidates.length > 0) return candidates[0].size;
  }
  return available[0];
}

export interface SizeRecommendationInput {
  product: Product;
  heightCm: number;
  weightKg: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  fitPreference: "slim" | "regular" | "relaxed";
}

export interface SizeRecommendationOutput {
  recommendedSize: string;
  confidenceNote: string;
  explanation: string;
  disclaimer: string;
  availableSizes: string[];
}

export function computeSizeRecommendation(input: SizeRecommendationInput): SizeRecommendationOutput {
  const { product, heightCm, weightKg, chestCm, waistCm, hipCm, fitPreference } = input;
  const availableSizes = Array.from(
    new Set(product.variants.filter((v) => v.isActive && v.stockQuantity > 0).map((v) => v.size))
  );
  const disclaimer =
    "Rule-based estimate derived from standard garment grading and your measurements. Check the Size Guide for exact dimensions.";

  if ((availableSizes.length === 1 && availableSizes[0] === "One Size") || product.categorySlug === "accessories") {
    return {
      recommendedSize: availableSizes[0] || "One Size",
      confidenceNote: "Universal Sizing",
      explanation: "Accessories in this collection are tailored in a universal One Size proportion.",
      disclaimer,
      availableSizes: availableSizes.length ? availableSizes : ["One Size"],
    };
  }

  if (product.categorySlug === "footwear" || availableSizes.some((s) => s.startsWith("UK "))) {
    const base = heightCm < 168 ? "UK 7" : heightCm < 176 ? "UK 8" : heightCm < 184 ? "UK 9" : "UK 10";
    const chosen = nearestAvailable(base, SHOE_SIZES, availableSizes);
    return {
      recommendedSize: chosen,
      confidenceNote: chosen === base ? "Estimated from stature" : `Closest in-stock to ${base}`,
      explanation: `Based on ${heightCm} cm height, ${base} is the standard footwear estimate (verified against current stock).`,
      disclaimer,
      availableSizes,
    };
  }

  if (availableSizes.some((s) => WAIST_SIZES.includes(s))) {
    let idx = 1;
    let basis = "";
    if (waistCm) {
      idx = waistCm < 79 ? 0 : waistCm < 84 ? 1 : waistCm < 90 ? 2 : 3;
      basis = `waist measurement (${waistCm} cm)`;
    } else {
      const bmi = weightKg / (heightCm / 100) ** 2;
      idx = bmi < 21 && weightKg < 66 ? 0 : bmi < 24.5 && weightKg < 78 ? 1 : bmi < 27.5 ? 2 : 3;
      basis = `height (${heightCm} cm) and weight (${weightKg} kg)`;
    }
    if (fitPreference === "relaxed") idx = Math.min(WAIST_SIZES.length - 1, idx + 1);
    if (fitPreference === "slim") idx = Math.max(0, idx - 1);
    const base = WAIST_SIZES[idx];
    const chosen = nearestAvailable(base, WAIST_SIZES, availableSizes);
    return {
      recommendedSize: chosen,
      confidenceNote: waistCm ? "Direct waist rule" : "BMI proportion rule",
      explanation: `Calculated from your ${basis} with a ${fitPreference} fit preference.`,
      disclaimer,
      availableSizes,
    };
  }

  const bmi = weightKg / (heightCm / 100) ** 2;
  let score = 2;
  let basis = "";
  if (chestCm) {
    score = chestCm < 86 ? 0 : chestCm < 94 ? 1 : chestCm < 102 ? 2 : chestCm < 110 ? 3 : 4;
    basis = `chest measurement (${chestCm} cm)`;
  } else {
    if (weightKg < 54 && heightCm < 166) score = 0;
    else if (weightKg < 65 && bmi < 23) score = 1;
    else if (weightKg < 78 && bmi < 25.5) score = 2;
    else if (weightKg < 90 && bmi < 28.5) score = 3;
    else score = 4;
    basis = `height (${heightCm} cm) and weight (${weightKg} kg)`;
  }

  if (hipCm && hipCm >= 106 && score < 3) score += 1;
  let categoryNote = "";
  if (product.categorySlug === "streetwear" && fitPreference === "slim") {
    score = Math.max(0, score - 1);
    categoryNote = " Adjusted down for streetwear's boxy cut.";
  } else if (product.categorySlug === "outerwear" && fitPreference === "relaxed") {
    score = Math.min(4, score + 1);
    categoryNote = " Sized with room for layering.";
  } else {
    if (fitPreference === "slim") score = Math.max(0, score - 1);
    if (fitPreference === "relaxed") score = Math.min(4, score + 1);
  }

  const base = ALPHA_SIZES[score];
  const chosen = nearestAvailable(base, ALPHA_SIZES, availableSizes);
  return {
    recommendedSize: chosen,
    confidenceNote: chosen === base ? (chestCm ? "Good match" : "Standard estimate") : `Closest available to ${base}`,
    explanation: `Based on your ${basis} and ${fitPreference} fit preference, size ${chosen} matches your proportions.${categoryNote}`,
    disclaimer,
    availableSizes,
  };
}

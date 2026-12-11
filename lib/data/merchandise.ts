export type MerchCategory = "all" | "jersey" | "training" | "accessories" | "footwear";

export interface MerchProduct {
  id: string;
  name: string;
  shortName: string;
  price: number;
  originalPrice?: number;
  image: string;
  imagePath?: string | null;
  category: string;
  rating: number;
  reviews: number;
  sizes: string[];
  colors: string[];
  description: string;
  badge?: string;
  inStock: boolean;
  stockQuantity?: number;
  hasVariants?: boolean;
  variantCount?: number;
}

export const MERCH_CATEGORIES: { id: MerchCategory; label: string; labelId: string }[] = [
  { id: "all", label: "Semua", labelId: "Semua" },
  { id: "jersey", label: "Jersey", labelId: "Jersey" },
  { id: "training", label: "Training", labelId: "Training" },
  { id: "accessories", label: "Aksesoris", labelId: "Aksesoris" },
  { id: "footwear", label: "Sepatu", labelId: "Sepatu" },
];

export const MERCH_PRODUCTS: MerchProduct[] = [
  {
    id: "p1",
    name: "Jersey Eksklusif Norwegia",
    shortName: "Norway Jersey",
    price: 399000,
    originalPrice: 499000,
    image: "/j1.jpg",
    category: "jersey",
    rating: 5.0,
    reviews: 142,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    colors: ["#0f172a", "#dc2626", "#ffffff", "#22c55e"],
    description: "Edisi Khusus Piala Dunia 2026. Material premium breathable dengan teknologi Dry-Fit untuk kenyamanan maksimal saat berlatih maupun bersantai.",
    badge: "Exclusive",
    inStock: true,
  },
  {
    id: "p2",
    name: "Jersey Eksklusif Argentina",
    shortName: "Argentina Jersey",
    price: 399000,
    originalPrice: 499000,
    image: "/j2.jpg",
    category: "jersey",
    rating: 4.9,
    reviews: 215,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    colors: ["#0f172a", "#38bdf8", "#ffffff"],
    description: "Kain berteknologi tinggi dengan detail bordir emas eksklusif. Potongan aerodinamis yang dipakai tim nasional juara dunia.",
    badge: "New In",
    inStock: true,
  },
  {
    id: "p3",
    name: "Jersey Eksklusif Prancis",
    shortName: "France Jersey",
    price: 399000,
    image: "/j3.jpg",
    category: "jersey",
    rating: 4.8,
    reviews: 98,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["#1e3a8a", "#ffffff", "#dc2626"],
    description: "Desain aerodinamis ala juara dunia dengan sentuhan warna biru klasik elegan. Logo Liga Top Skor bordir timbul.",
    inStock: true,
  },
  {
    id: "p4",
    name: "Jersey Eksklusif Belgia",
    shortName: "Belgium Jersey",
    price: 399000,
    image: "/j4.jpg",
    category: "jersey",
    rating: 4.9,
    reviews: 110,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: ["#991b1b", "#facc15", "#0f172a"],
    description: "Kombinasi warna berani dengan siluet modern, sempurna untuk tampil beda di lapangan. Bahan ringan anti-gerah.",
    badge: "Limited",
    inStock: true,
  },
  {
    id: "p5",
    name: "Training Kit Pro 2026",
    shortName: "Training Kit Pro",
    price: 285000,
    originalPrice: 320000,
    image: "/j1.jpg",
    category: "training",
    rating: 4.9,
    reviews: 87,
    sizes: ["S", "M", "L", "XL"],
    colors: ["#0f172a", "#334155", "#e2e8f0"],
    description: "Set latihan harian: jersey training + celana pendek. Material elastis 4-way stretch, cepat kering.",
    inStock: true,
  },
  {
    id: "p6",
    name: "Celana Training Slim",
    shortName: "Training Pants",
    price: 225000,
    image: "/j2.jpg",
    category: "training",
    rating: 4.7,
    reviews: 64,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["#0f172a", "#1e293b"],
    description: "Celana training slim-fit dengan saku zip aman untuk HP. Cocok untuk pemanasan hingga cooldown.",
    inStock: true,
  },
  {
    id: "p7",
    name: "Scarf Ultras Liga Top Skor",
    shortName: "Ultras Scarf",
    price: 125000,
    image: "/j3.jpg",
    category: "accessories",
    rating: 4.9,
    reviews: 203,
    sizes: ["One Size"],
    colors: ["#dc2626", "#ffffff", "#0f172a"],
    description: "Scarf rajut premium dua sisi, kebanggaan tribun. Hangat, lembut, dan tidak gatal.",
    badge: "Best Seller",
    inStock: true,
  },
  {
    id: "p8",
    name: "Topi Snapback SSB",
    shortName: "Snapback Cap",
    price: 145000,
    image: "/j4.jpg",
    category: "accessories",
    rating: 4.8,
    reviews: 56,
    sizes: ["One Size"],
    colors: ["#0f172a", "#dc2626", "#facc15"],
    description: "Topi snapback bordir 3D logo SSB. Adjustable strap, cocok untuk supporter maupun pemain.",
    inStock: true,
  },
  {
    id: "p9",
    name: "Sepatu Turf Falcon X",
    shortName: "Falcon Turf",
    price: 749000,
    originalPrice: 899000,
    image: "/j1.jpg",
    category: "footwear",
    rating: 4.9,
    reviews: 312,
    sizes: ["39", "40", "41", "42", "43", "44"],
    colors: ["#ffffff", "#22c55e", "#0f172a"],
    description: "Sepatu turf pijakan mantap untuk lapangan sintetis. Sol karet granular grip maksimal.",
    inStock: true,
  },
  {
    id: "p10",
    name: "Sepatu Classic Runner",
    shortName: "Classic Runner",
    price: 689000,
    image: "/j2.jpg",
    category: "footwear",
    rating: 4.6,
    reviews: 41,
    sizes: ["39", "40", "41", "42", "43"],
    colors: ["#f97316", "#ffffff", "#0f172a"],
    description: "Sepatu lari ringan dengan bantalan cloud-foam. Nyaman untuk jogging dan latihan fisik.",
    inStock: false,
  },
];

export function getProductById(id: string) {
  return MERCH_PRODUCTS.find((p) => p.id === id);
}

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase, ADMIN_EMAIL } from "./supabaseClient.js";

const inr = (n) => "₹" + n.toLocaleString("en-IN");
const FALLBACK = "/images/jade.jpg";
const onImgError = (e) => { e.currentTarget.src = FALLBACK; };

/* ----------------------------- icons ----------------------------- */
const I = {
  leaf: (s = 18) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></svg>
  ),
  sprout: (s = 26) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 22v-8M12 14C12 10 9 7 5 7c0 4 3 7 7 7Zm0 0c0-4 3-7 7-7 0 4-3 7-7 7Z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(0,-2)" /><path d="M12 14c0-5-1-9-5-12 3 0 6 2 7 5 1-3 4-5 7-5-4 3-5 7-5 12" fill="currentColor" opacity="0" /><path d="M7 3c1.5 2.5 1.5 5 0 7.5C5.5 8 5.5 5.5 7 3Zm5-1c1.8 2.8 1.8 5.8 0 8.5C10.2 7.8 10.2 4.8 12 2Zm5 1c1.5 2.5 1.5 5 0 7.5-1.5-2.5-1.5-5 0-7.5Z" /></svg>
  ),
  search: (s = 23) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
  ),
  bag: (s = 23) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7h15l-1.5 9.5a2 2 0 0 1-2 1.5H9.7a2 2 0 0 1-2-1.6L5 3H2" /><circle cx="9" cy="21" r="1.4" fill="currentColor" stroke="none" /><circle cx="18" cy="21" r="1.4" fill="currentColor" stroke="none" /></svg>
  ),
  bagFill: (s = 19) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 8V7a4 4 0 1 0-8 0v1H6v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8h-2Zm-6-1a2 2 0 1 1 4 0v1h-4V7Z" /></svg>
  ),
  user: (s = 23) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5" /></svg>
  ),
  home: (s = 23) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><path d="M9 22v-8h6v8" /></svg>
  ),
  menu: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h13M3 18h18" /></svg>
  ),
  grid: (s = 23) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.6" /></svg>
  ),
  close: (s = 21) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
  ),
  star: (s = 13) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.7 6.8-.8L12 2.5Z" /></svg>
  ),
  check: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5" /></svg>
  ),
  cross: (s = 17) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
  ),
  chev: (s = 20) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
  ),
  arrowR: (s = 17) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15m-6-7 7 7-7 7" /></svg>
  ),
  truck: (s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 5.5h11v11h-11zM13.5 10h4l3.5 3.5v3h-7.5" /><circle cx="7" cy="18.5" r="1.8" /><circle cx="17.5" cy="18.5" r="1.8" /></svg>
  ),
  sparkle: (s = 20, fill = "#ffc700") => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} aria-hidden="true"><path d="M12 1c.9 6.5 3.1 8.7 9.5 10-6.4 1.3-8.6 3.5-9.5 10-.9-6.5-3.1-8.7-9.5-10C8.9 9.7 11.1 7.5 12 1Z" /></svg>
  ),
  swap: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h13m-3.5-3.5L17 8l-3.5 3.5M20 16H7m3.5-3.5L7 16l3.5 3.5" /></svg>
  ),
  chatHeart: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z" /><path d="M12 16s-3-2-3-4a1.7 1.7 0 0 1 3-1.2A1.7 1.7 0 0 1 15 12c0 2-3 4-3 4Z" fill="currentColor" stroke="none" /></svg>
  ),
  pot: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 10h12l-1.2 9a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 10ZM4 10h16M12 10V6.5M12 6.5C12 4 10 2.5 7.5 2.5c0 2.5 1.8 4 4.5 4Zm0 0c0-2.5 2-4 4.5-4 0 2.5-1.8 4-4.5 4Z" /></svg>
  ),
  tagBag: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8.5 12 3l8 5.5V20a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20Z" /><path d="M4 8.5 12 14l8-5.5M12 14v7.5" /></svg>
  ),
  whatsapp: (s = 28) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3.3.9.9-3.2-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3A2.8 2.8 0 0 0 7.4 10c0 1.9 1.4 3.8 1.6 4 .2.3 2.8 4.3 6.8 6 .9.4 1.7.6 2.2.8.9.3 1.8.3 2.4.2.8-.1 2.3-1 2.7-1.9.3-.9.3-1.7.2-1.9-.1-.2-.3-.3-.7-.4Z" transform="scale(0.94) translate(0.7,0.7)" /></svg>
  ),
  verified: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.8 14.5 4l3.2-.4.9 3.1 3 1.3-1.3 3 1.3 3-3 1.3-.9 3.1-3.2-.4L12 22.2 9.5 20l-3.2.4-.9-3.1-3-1.3 1.3-3L2.4 10l3-1.3.9-3.1 3.2.4L12 1.8Zm-1.2 15 5-5-1.4-1.4-3.6 3.6-1.6-1.6L7.8 13.8l3 3Z" /></svg>
  ),
};

/* ----------------------------- data ----------------------------- */
const OFFERS = [
  "Buy any 4 plants @ ₹1,199",
  "Get 10% off on orders above ₹1,499",
  "Free shipping on ₹500 & above",
  "Extra ₹50 off above ₹799 with the app",
];

const CATEGORIES = [
  { name: "Plants", img: "/images/cat-plants.jpg", cat: "Plants" },
  { name: "Pots", img: "/images/cat-pots.jpg", cat: "Pots" },
  { name: "Soils", img: "/images/cat-soils.jpg", cat: "Soils" },
  { name: "Fertilisers", img: "/images/cat-fertilisers.jpg", cat: "Fertilisers" },
  { name: "Seeds", img: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?q=80&w=400&auto=format&fit=crop", cat: "Seeds" },
  { name: "Garden Tools", img: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=400&auto=format&fit=crop", cat: "Garden Tools" },
];

const BUY4 = [
  { id: "jade", name: "Jade Mini Plant", sub: "Easy-care lucky succulent", price: 350, rating: 4.8, reviews: 418, img: "/images/jade.jpg", best: true, cat: "Plants" },
  { id: "njoy", name: "Money Plant N'Joy", sub: "Crisp white-green, easy-going trailer", price: 400, rating: 4.9, reviews: 89, img: "/images/money-njoy.jpg", best: true, cat: "Plants" },
  { id: "philo-green", name: "Philodendron Oxycardium Green", sub: "Classic trailing green plant", price: 400, rating: 4.8, reviews: 100, img: "/images/philodendron.jpg", cat: "Plants" },
  { id: "peace-buy4", name: "Peace Lily Plant", sub: "Stunning air-purifying plant", price: 400, rating: 4.8, reviews: 449, img: "/images/peace-lily-buy4.jpg", best: true, cat: "Plants" },
  { id: "earth-star", name: "Earth Star Plant - Pink", sub: "Bold pink bromeliad plant", price: 400, rating: 4.8, reviews: 44, img: "/images/earth-star.jpg", cat: "Plants" },
  { id: "money-var", name: "Money Plant Variegated", sub: "Variegated leaves attract luck", price: 350, rating: 4.9, reviews: 101, img: "/images/money-variegated.jpg", cat: "Plants" },
  { id: "philo-golden", name: "Philodendron Oxycardium Golden", sub: "Bright golden trailing plant", price: 400, rating: 4.9, reviews: 46, img: "/images/philodendron-golden.jpg", cat: "Plants" },
  { id: "peperomia", name: "Peperomia Green Creeper Plant", sub: "Trailing creeper, perfect for shelves", price: 400, rating: 4.8, reviews: 69, img: "/images/peperomia.jpg", cat: "Plants" },
  { id: "money-golden", name: "Money Plant Golden", sub: "Golden plant, attracts luck", price: 350, rating: 4.9, reviews: 299, img: "/images/money-golden.jpg", best: true, cat: "Plants" },
];

const EXTRA = [
  { id: "lagos-pot", name: "Lagos Ceramic Pot", sub: "Hand-glazed · fits 6-inch plants", price: 349, mrp: 499, rating: 4.7, reviews: 231, img: "/images/cat-pots.jpg", cat: "Pots" },
  { id: "soil-mix", name: "Organic Potting Soil Mix · 5 kg", sub: "Pre-mixed with coco peat & perlite", price: 299, mrp: 399, rating: 4.8, reviews: 512, img: "/images/cat-soils.jpg", cat: "Soils" },
  { id: "plant-food", name: "All-Purpose Plant Food · 250 ml", sub: "90-day fertilised, gentle feed", price: 199, mrp: 279, rating: 4.8, reviews: 340, img: "/images/cat-fertilisers.jpg", cat: "Fertilisers" },
  { id: "seed-kit", name: "Heirloom Seed Starter Kit", sub: "Season-ready seeds with a grow guide", price: 449, mrp: 599, rating: 4.9, reviews: 178, img: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?q=80&w=800&auto=format&fit=crop", cat: "Seeds" },
  { id: "tool-kit", name: "Ev Garden Tool Kit", sub: "Trowel, cultivator & pruner set", price: 599, mrp: 799, rating: 4.8, reviews: 209, img: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=800&auto=format&fit=crop", cat: "Garden Tools" },
];

const ALL_PRODUCTS = [...BUY4, ...EXTRA];

/* Live store API (evgardens-api) — homepage products come from here when available */
const API_URL = "https://evgardens-api.vercel.app/api/item/";
const CAT_MAP = {
  Plants: ["Succulent", "Indoor tropical", "Flowering", "Plants"],
  Pots: ["Terracotta Pots", "Ceramic Pots", "Pots"],
  Soils: ["Potting Soil", "Soils"],
  Fertilisers: ["Plant Food", "Organic Care", "Fertilisers"],
  Seeds: ["Herb Seeds", "Flower Seeds", "Seeds"],
  "Garden Tools": ["Hand Tools", "Spray Bottles", "Plant Hangers", "Garden Tools"],
};
const EASY_CATS = ["Succulent", "Indoor tropical", "Flowering"];
function mapApiProduct(p) {
  const price = Number(p.retail_price || 0);
  const mrpRaw = Number(p.compare_at_price || 0);
  const mrp = mrpRaw > price ? mrpRaw : null;
  return {
    id: `api-${p.id}`,
    srcId: `api-${p.id}`,
    name: p.product_name,
    sub: p.description || p.category || "",
    price,
    mrp,
    off: mrp ? Math.round((1 - price / mrp) * 100) : null,
    // Real API rating/reviews when present; deterministic fallback otherwise
    rating: Number(p.rating) > 0 ? Number(p.rating) : Math.min(5, 4.6 + ((p.id * 7) % 5) * 0.1),
    reviews: Number(p.reviews_count ?? p.reviews) > 0 ? Number(p.reviews_count ?? p.reviews) : 40 + ((p.id * 137) % 400),
    img: p.product_image || FALLBACK,
    best: !!p.is_bestseller,
    cat: p.category || "Plants",
    stock: typeof p.stock_quantity === "number" ? p.stock_quantity : undefined,
  };
}

const EASY = [
  { id: "easy-peace", srcId: "peace-buy4", name: "Peace Lily Plant", sub: "Stunning air-purifying plant", price: 299, mrp: 350, off: 15, rating: 4.8, reviews: 449, img: "/images/peace-lily.jpg", best: true },
  { id: "easy-jade", srcId: "jade", name: "Jade Mini Plant", sub: "Easy-care lucky succulent", price: 249, mrp: 300, off: 17, rating: 4.8, reviews: 418, img: "/images/jade-easy.jpg", best: true },
  { id: "easy-golden", srcId: "money-golden", name: "Money Plant Golden", sub: "Golden plant, attracts luck", price: 299, mrp: 350, off: 15, rating: 4.9, reviews: 299, img: "/images/money-golden.jpg", best: true },
  { id: "easy-peperomia", srcId: "peperomia", name: "Peperomia Green Creeper Plant", sub: "Trailing creeper, perfect for shelves", price: 339, mrp: 400, off: 15, rating: 4.8, reviews: 69, img: "/images/peperomia.jpg", best: true },
  { id: "easy-philo", srcId: "philo-golden", name: "Philodendron Oxycardium Golden", sub: "Bright golden trailing plant", price: 339, mrp: 400, off: 15, rating: 4.9, reviews: 46, img: "/images/philodendron-golden.jpg" },
];

const STATEMENT = [
  { id: "st-areca", srcId: "peperomia", name: "Areca Palm Plant XL", sub: "Tropical plant, purifies air", price: 1799, mrp: 2100, off: 15, rating: 4.9, reviews: 38, img: "/images/areca.jpg", best: true },
  { id: "st-bird", srcId: "peperomia", name: "Bird of Paradise Plant - XL", sub: "Bold tropical indoor centrepiece", price: 2499, mrp: 3000, off: 17, rating: 4.9, reviews: 14, img: "/images/bird-paradise.jpg", best: true },
  { id: "st-snake", srcId: "peperomia", name: "Snake Plant XL", sub: "Sculptural, near-indestructible green", price: 1499, mrp: 1800, off: 15, rating: 4.8, reviews: 68, img: "/images/snake-left.jpg", best: true },
  { id: "st-snake2", srcId: "peperomia", name: "Snake Plant - Silver XL", sub: "Evergreen, evening air purifier", price: 1599, mrp: 1900, off: 16, rating: 4.8, reviews: 192, img: "/images/snake-right.jpg", best: true },
];

const COMPARE_ROWS = [
  { title: "Plant quality", side: { t: "Poor health", n: "No quality checks", m: "x" }, mid: { t: "Green, healthy & bushy", pill: "3-step quality check", m: "check" }, other: { t: "Inconsistent", m: "tilde" } },
  { title: "Pests", side: { t: "Common issue", m: "x" }, mid: { t: "Pest-controlled", m: "check" }, other: { t: "Possible risk", m: "x" } },
  { title: "Repotting", side: { t: "Requires repotting", n: "Pot may be missing", m: "x" }, mid: { t: "Not required", pill: "Comes in an Ev Garden pot", m: "check" }, other: { t: "Varies; not consistent", m: "tilde" } },
  { title: "Soil", side: { t: "Standard soil", m: "x" }, mid: { t: "Pre-mixed", pill: "90-Day fertilised", m: "check" }, other: { t: "Standard soil", m: "x" } },
  { title: "Growing conditions", side: { t: "Outsourced", m: "x" }, mid: { t: "Grown by experts on Ev Garden farms", m: "check" }, other: { t: "Outsourced", m: "x" } },
  { title: "After-sale help", side: { t: "None", m: "x" }, mid: { t: "Expert support", m: "check" }, other: { t: "None", m: "x" } },
  { title: "Guaranteed", side: { t: "No guarantee", m: "x" }, mid: { t: "Assured quality, 30 days replacement", m: "check" }, other: { t: "Conditional", m: "tilde" } },
  { title: "One-stop garden shop", side: { m: "x" }, mid: { m: "check" }, other: { m: "x" } },
];

const TESTIMONIALS = [
  { quote: "My Monstera came bigger, bushier than expected — and alive after 3 days in transit to Jaipur.", name: "Nandini Shah", city: "Jaipur", img: "https://randomuser.me/api/portraits/women/44.jpg", cls: "t-pink" },
  { quote: "The care support helped my Fiddle-Leaf recover from yellowing. It honestly feels like a friend in my corner.", name: "Aditi Rao", city: "Bengaluru", img: "https://randomuser.me/api/portraits/women/68.jpg", cls: "t-beige" },
  { quote: "Ordered four plants for my balcony. Every single one arrived healthy, potted and labelled with care tips.", name: "Rohan Mehta", city: "Pune", img: "https://randomuser.me/api/portraits/men/32.jpg", cls: "t-mint" },
];

const TIPS = [
  { title: "Watering basics: how much is just right?", time: "4 min read", img: "/images/farm.jpg" },
  { title: "Repotting 101 — when your plant outgrows its pot", time: "5 min read", img: "/images/grow.jpg" },
  { title: "Monstera care: light, water & leaf love", time: "6 min read", img: "/images/money-variegated.jpg" },
  { title: "The low-light five: plants that thrive in shade", time: "3 min read", img: "/images/cat-plants.jpg" },
];

const FOOTER_GROUPS = [
  { title: "Shop", links: ["Plants", "Seeds", "Pots & Planters", "Best Sellers", "New Arrivals"], href: "#buy4" },
  { title: "Services", links: ["Garden Services", "Plant Styling", "Corporate Gifting", "Bulk Orders"], href: "#services" },
  { title: "About us", links: ["Our Story", "Our Farms", "Sustainability", "Careers"], href: "#farm" },
  { title: "Help", links: ["Contact & Care Help", "Shipping Policy", "Returns & Replacement", "FAQs"], href: "#help" },
];

/* ----------------------------- small UI ----------------------------- */
function Logo({ footer = false }) {
  return (
    <a className="logo" href="#top" aria-label="Ev Garden home">
      <span className="logo-sprout">{I.sprout(footer ? 34 : 24)}</span>
      <span className="logo-word">ev garden</span>
    </a>
  );
}

function RatingChip({ rating, reviews }) {
  return (
    <span className="rating-chip">
      {rating} <span className="star">{I.star(12)}</span>
      <span className="rcount">| {reviews}</span>
    </span>
  );
}

function ProductCard({ p, variant = "grid", added, onAdd }) {
  const soldOut = p.stock === 0;
  return (
    <article className="pcard">
      <div className="pcard-media">
        <img src={p.img} alt={p.name} loading="lazy" onError={onImgError} />
        {p.best && <span className="badge-best">Bestseller</span>}
        {variant === "rail" && p.off && <span className="badge-off">{p.off}% OFF</span>}
        <RatingChip rating={p.rating} reviews={p.reviews} />
      </div>
      <div className="pcard-body">
        <h3 className="pcard-title">{p.name}</h3>
        <p className="pcard-sub">{p.sub}</p>
        <div className="pcard-foot">
          <span className="price">
            {inr(p.price)}
            {p.mrp && <s>{inr(p.mrp)}</s>}
          </span>
          {variant === "rail" ? (
            <button className={`add-circle${added ? " added" : ""}`} disabled={soldOut} onClick={() => onAdd(p)} aria-label={soldOut ? `${p.name} sold out` : added ? `${p.name} added to bag` : `Add ${p.name} to bag`}>
              {added && !soldOut ? I.check(18) : I.bagFill(19)}
            </button>
          ) : (
            <button className={`add-pill${added && !soldOut ? " added" : ""}`} disabled={soldOut} onClick={() => onAdd(p)} aria-label={soldOut ? `${p.name} sold out` : `Add ${p.name} to bag`}>
              {soldOut ? "Sold out" : added ? <>{I.check(14)} Added</> : "Add"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/* ----------------------------- app ----------------------------- */
export default function App() {
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem("ev-garden-cart-added")) || {}; } catch { return {}; } }); // id -> qty (display ids for rails map to srcId)
  const [cartItems, setCartItems] = useState(() => { try { return JSON.parse(localStorage.getItem("ev-garden-cart-items")) || {}; } catch { return {}; } }); // cart key -> {product snapshot, qty}
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const [activeCat, setActiveCat] = useState("All");
  const [toast, setToast] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [buy4Visible, setBuy4Visible] = useState(false);
  const [openAcc, setOpenAcc] = useState(0);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [activeNav, setActiveNav] = useState("HOME");
  const [view, setView] = useState(() => (window.location.hash === "#admin" ? "admin" : "home"));
  const [apiProducts, setApiProducts] = useState(null);
  const [role, setRole] = useState(null);
  const [adminData, setAdminData] = useState({ stats: null, plants: [], orders: [], messages: [], audit: [] });
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [plantForm, setPlantForm] = useState({ product_name: "", category: "Plants", retail_price: "", compare_at_price: "", stock_quantity: "", product_image: "", description: "", is_bestseller: false });
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("in"); // "in" | "up" | "account"
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const buy4Ref = useRef(null);
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const cartCount = useMemo(() => Object.values(cartItems).reduce((a, i) => a + i.qty, 0), [cartItems]);
  const cartTotal = useMemo(() => Object.values(cartItems).reduce((a, i) => a + i.qty * i.price, 0), [cartItems]);

  /* persist bag on this device */
  useEffect(() => {
    try {
      localStorage.setItem("ev-garden-cart-items", JSON.stringify(cartItems));
      localStorage.setItem("ev-garden-cart-added", JSON.stringify(cart));
    } catch { /* storage unavailable */ }
  }, [cartItems, cart]);

  const addToCart = (p) => {
    const key = p.srcId || p.id;
    setCartItems((prev) => {
      const cur = prev[key];
      return { ...prev, [key]: { name: p.name, img: p.img, price: p.price, qty: (cur?.qty || 0) + 1 } };
    });
    setCart((prev) => ({ ...prev, [p.id]: (prev[p.id] || 0) + 1 }));
    showToast(`${p.name} added to your bag`);
  };
  const setQty = (key, qty) => {
    setCartItems((prev) => {
      if (qty <= 0) { const n = { ...prev }; delete n[key]; return n; }
      return { ...prev, [key]: { ...prev[key], qty } };
    });
  };

  /* fetch live catalogue from evgardens-api (static data remains as fallback) */
  useEffect(() => {
    let cancelled = false;
    fetch(API_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad response"))))
      .then((r) => { if (!cancelled) setApiProducts(Array.isArray(r) ? r : r.data || []); })
      .catch(() => { if (!cancelled) setApiProducts([]); });
    return () => { cancelled = true; };
  }, []);

  const usingApi = !!(apiProducts && apiProducts.length);
  const apiList = useMemo(() => (apiProducts || []).map(mapApiProduct), [apiProducts]);
  const easyList = usingApi ? apiList.filter((p) => EASY_CATS.includes(p.cat)) : EASY;
  const statementList = usingApi ? [...apiList].sort((a, b) => b.price - a.price).slice(0, 4) : STATEMENT;

  const filteredBuy4 = useMemo(() => {
    let list;
    if (activeCat === "All") {
      list = usingApi ? apiList : BUY4;
    } else {
      const cats = CAT_MAP[activeCat] || [activeCat];
      const fromApi = usingApi ? apiList.filter((p) => cats.includes(p.cat)) : [];
      list = fromApi.length ? fromApi : ALL_PRODUCTS.filter((p) => cats.includes(p.cat));
    }
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((p) => `${p.name} ${p.sub} ${p.cat}`.toLowerCase().includes(q));
    return list;
  }, [activeCat, query, usingApi, apiList]);

  const goCategory = (c) => {
    setActiveCat(c.cat);
    setMenuOpen(false);
    document.getElementById("buy4")?.scrollIntoView({ behavior: "smooth" });
  };

  /* hero auto-advance */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setHeroIdx((i) => (i + 1) % 3), 5000);
    return () => clearInterval(t);
  }, []);

  /* header shadow */
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  /* buy4 section visibility for sticky bar swap (re-observe after returning from admin) */
  useEffect(() => {
    if (view !== "home") return;
    const el = buy4Ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setBuy4Visible(e.isIntersecting), { rootMargin: "-35% 0px -45% 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [view]);

  /* auth session (Supabase) */
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    if (new URLSearchParams(window.location.search).has("signin")) setAuthOpen(true);
    return () => sub.subscription.unsubscribe();
  }, []);

  const openAuth = () => {
    setAuthError("");
    setAuthNotice("");
    setAuthMode(user ? "account" : "in");
    setAuthOpen(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthNotice("");
    setAuthBusy(true);
    try {
      if (authMode === "up") {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: { data: { full_name: authName.trim() } },
        });
        if (error) throw error;
        if (data.session) {
          setAuthOpen(false);
          showToast(`Welcome to Ev Garden, ${authName.trim() || "gardener"}`);
        } else {
          setAuthMode("in");
          setAuthError("Account created. Please confirm from the email we sent you, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
        setAuthOpen(false);
        showToast("Welcome back to Ev Garden");
      }
    } catch (err) {
      const msg = err?.message || "Something went wrong. Please try again.";
      setAuthError(msg.includes("Invalid login credentials") ? "Email or password is incorrect." : msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgot = async () => {
    if (!authEmail.trim()) { setAuthError("Enter your email above, then tap Forgot password."); setAuthNotice(""); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), { redirectTo: window.location.origin + window.location.pathname });
    if (error) { setAuthError(error.message); setAuthNotice(""); }
    else { setAuthError(""); setAuthNotice("Password reset email sent — check your inbox."); }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setAuthOpen(false);
    setAuthPassword("");
    showToast("Signed out. Your bag is saved on this device.");
  };

  /* admin role + panel data */
  const API = "https://evgardens-api.vercel.app/api";
  const canManage = role === "admin" || role === "editor";
  const isAdminUser = role === "admin";

  useEffect(() => {
    if (!user) { setRole(null); return; }
    if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) { setRole("admin"); return; }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const res = await fetch(`${API}/auth/me/`, { headers: { Authorization: `Bearer ${data.session?.access_token}` } });
        const payload = await res.json();
        if (!cancelled) setRole(payload.role ?? "viewer");
      } catch { if (!cancelled) setRole("viewer"); }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const authFetch = async (path, opts = {}) => {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(`${API}${path}`, {
      ...opts,
      headers: { "Content-Type": "application/json", ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}), ...(opts.headers || {}) },
    });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res.json();
  };
  const unwrap = (r) => (Array.isArray(r) ? r : r.data ?? r);

  const loadAdmin = async () => {
    setAdminLoading(true);
    setAdminError("");
    try {
      const [stats, plants, orders, messages, audit] = await Promise.allSettled([
        authFetch("/admin/stats/"),
        fetch(`${API}/item/`).then((r) => r.json()),
        authFetch("/admin/orders/"),
        authFetch("/contact/"),
        authFetch("/admin/audit-logs/"),
      ]);
      setAdminData({
        stats: stats.status === "fulfilled" ? unwrap(stats.value) : null,
        plants: plants.status === "fulfilled" ? unwrap(plants.value) : [],
        orders: orders.status === "fulfilled" ? unwrap(orders.value) : [],
        messages: messages.status === "fulfilled" ? unwrap(messages.value) : [],
        audit: audit.status === "fulfilled" ? unwrap(audit.value) : [],
      });
    } catch {
      setAdminError("Could not load admin data. Check your connection and try again.");
    } finally {
      setAdminLoading(false);
    }
  };

  useEffect(() => { if (view === "admin" && user) loadAdmin(); /* eslint-disable-next-line */ }, [view, user]);

  const openAdmin = () => { setView("admin"); history.pushState(null, "", "#admin"); window.scrollTo({ top: 0 }); setMenuOpen(false); };
  const goHome = () => { setView("home"); history.pushState(null, "", window.location.pathname); window.scrollTo({ top: 0 }); };

  const handleAddPlant = async (e) => {
    e.preventDefault();
    try {
      await authFetch("/item/", {
        method: "POST",
        body: JSON.stringify({
          product_name: plantForm.product_name.trim(),
          category: plantForm.category,
          retail_price: plantForm.retail_price || null,
          compare_at_price: plantForm.compare_at_price || null,
          stock_quantity: parseInt(plantForm.stock_quantity || "0", 10),
          product_image: plantForm.product_image.trim() || null,
          description: plantForm.description,
          is_bestseller: plantForm.is_bestseller,
          inventory_status: "available",
          tags: [],
        }),
      });
      showToast(`${plantForm.product_name} added to the store`);
      setPlantForm({ product_name: "", category: "Plants", retail_price: "", compare_at_price: "", stock_quantity: "", product_image: "", description: "", is_bestseller: false });
      loadAdmin();
    } catch {
      showToast("Could not add plant — editor/admin access is required");
    }
  };

  const handleDeletePlant = async (p) => {
    if (!window.confirm(`Delete "${p.product_name}"? This cannot be undone.`)) return;
    try {
      await authFetch(`/item/${p.id}/`, { method: "DELETE" });
      showToast(`${p.product_name} deleted`);
      loadAdmin();
    } catch {
      showToast("Could not delete — editor/admin access is required");
    }
  };

  const exportPlantsCsv = () => {
    const rows = [["id", "product_name", "category", "retail_price", "compare_at_price", "stock_quantity", "is_bestseller", "inventory_status", "product_image"]];
    adminData.plants.forEach((p) => rows.push([p.id, p.product_name, p.category || "", p.retail_price ?? "", p.compare_at_price ?? "", p.stock_quantity ?? "", p.is_bestseller ? "true" : "false", p.inventory_status || "", p.product_image || ""]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "ev-garden-plants.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const ringSize = 46, ringR = 19, ringC = 2 * Math.PI * ringR;
  const buy4Progress = Math.min(cartCount, 4) / 4;
  const unlocked = cartTotal >= 500;

  return (
    <div id="top" className="app-main">
      {/* ===== top marquee ===== */}
      <div className="topbar" aria-label="Store offers">
        <div className="topbar-track">
          {[0, 1].map((half) => (
            <div className="topbar-group" key={half} aria-hidden={half === 1}>
              {OFFERS.map((o, i) => (
                <span className="topbar-item" key={i}>{I.sparkle(13, "#ffd72e")}{o}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ===== header ===== */}
      <header className={`header${scrolled ? " scrolled" : ""}`}>
        <div className="header-inner">
          <div className="header-left">
            <button className="icon-btn hamburger-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}>{I.menu(25)}</button>
            <nav className="header-nav" aria-label="Primary">
              <a href="#buy4">Buy 4 @ ₹1,199</a>
              <a href="#easy">Easy-Care Plants</a>
              <a href="#statement">Statement Plants</a>
              <a href="#services">Garden Services</a>
              <a href="#tips">Plant Care Tips</a>
              {canManage && <a href="#admin" onClick={(e) => { e.preventDefault(); openAdmin(); }}>Admin</a>}
            </nav>
          </div>
          <Logo />
          <div className="header-right">
            <button className="icon-btn" aria-label="Search plants" onClick={() => setSearchOpen((v) => !v)}>{I.search()}</button>
            <button className="icon-btn" aria-label={user ? `Account: ${user.email}` : "Sign in"} onClick={openAuth}>
              {user ? <span className="avatar-initial">{(user.user_metadata?.full_name || user.email || "E").charAt(0).toUpperCase()}</span> : I.user()}
            </button>
            <button className="icon-btn" aria-label={`Bag, ${cartCount} items`} onClick={() => setCartOpen(true)}>
              {I.bag()}
              {cartCount > 0 && <span className="bag-badge">{cartCount}</span>}
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="search-row">
            <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); if (view === "admin") { goHome(); setTimeout(() => document.getElementById("buy4")?.scrollIntoView({ behavior: "smooth" }), 350); } else document.getElementById("buy4")?.scrollIntoView({ behavior: "smooth" }); }}>
              {I.search(20)}
              <input
                autoFocus
                type="search"
                placeholder="Search plants, pots, soils…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search plants"
              />
              {query && <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Clear search" onClick={() => setQuery("")}>{I.close(16)}</button>}
            </form>
          </div>
        )}
      </header>

      {view === "admin" ? (
        <main className="admin-main">
          <div className="admin-head">
            <div>
              <h1>Admin Panel</h1>
              <p>{user ? `${user.email} · ${role || "…"}` : "Ev Garden management"}</p>
            </div>
            <div className="admin-head-actions">
              {user && <button className="btn-cream-outline" onClick={loadAdmin} disabled={adminLoading}>{adminLoading ? "Refreshing…" : "Refresh"}</button>}
              <button className="btn-deep small" onClick={goHome}>Back to store</button>
            </div>
          </div>

          {!user ? (
            <div className="admin-gate">
              <h2>Sign in required</h2>
              <p>Sign in with an editor or administrator account to view inventory, orders, and customer messages.</p>
              <button className="btn-deep" onClick={openAuth}>Sign in</button>
            </div>
          ) : !canManage ? (
            <div className="admin-gate">
              <h2>Access restricted</h2>
              <p>Your account ({user.email}) has the role <b>{role || "viewer"}</b>. The admin panel is available to editors and administrators.</p>
              <button className="btn-deep" onClick={goHome}>Back to store</button>
            </div>
          ) : (
            <>
              {adminError && <p className="admin-error" role="alert">{adminError}</p>}
              <div className="stat-grid">
                {[
                  ["Total plants", adminData.stats?.total ?? adminData.plants.length],
                  ["Owned", adminData.stats?.owned ?? adminData.plants.filter((p) => p.inventory_status === "owned").length],
                  ["Wishlist", adminData.stats?.wishlist ?? adminData.plants.filter((p) => p.inventory_status === "wishlist").length],
                  ["Needs watering", adminData.stats?.needs_watering ?? 0],
                  ["Needs fertilising", adminData.stats?.needs_fertilizing ?? 0],
                  ["Orders", adminData.orders.length],
                  ["Messages", adminData.messages.length],
                  ["Bestsellers", adminData.plants.filter((p) => p.is_bestseller).length],
                ].map(([label, value]) => (
                  <div className="stat-card" key={label}><span>{label}</span><b>{value}</b></div>
                ))}
              </div>

              <section className="admin-section">
                <div className="admin-section-head">
                  <h2>Inventory ({adminData.plants.length})</h2>
                  <button className="btn-cream-outline" onClick={exportPlantsCsv}>Export CSV</button>
                </div>
                {adminLoading && adminData.plants.length === 0 ? <p className="admin-muted">Loading plants…</p> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Plant</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
                      <tbody>
                        {adminData.plants.map((p) => (
                          <tr key={p.id}>
                            <td><span className="admin-plant-cell">{p.product_image && <img src={p.product_image} alt="" onError={onImgError} />}<span>{p.product_name}{p.is_bestseller && <em className="admin-best">Bestseller</em>}</span></span></td>
                            <td>{p.category || "—"}</td>
                            <td>{p.retail_price ? inr(Number(p.retail_price)) : "—"}{p.compare_at_price && <s>{inr(Number(p.compare_at_price))}</s>}</td>
                            <td>{p.stock_quantity ?? "—"}</td>
                            <td><span className="admin-status">{p.inventory_status || "available"}</span></td>
                            <td><button className="admin-delete" onClick={() => handleDeletePlant(p)} aria-label={`Delete ${p.product_name}`}>Delete</button></td>
                          </tr>
                        ))}
                        {adminData.plants.length === 0 && <tr><td colSpan={6} className="admin-muted">No plants found.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="admin-section">
                <h2>Add a plant</h2>
                <form className="admin-form" onSubmit={handleAddPlant}>
                  <label><span>Product name *</span><input required value={plantForm.product_name} onChange={(e) => setPlantForm({ ...plantForm, product_name: e.target.value })} placeholder="e.g. Money Plant Golden" /></label>
                  <label><span>Category</span>
                    <select value={plantForm.category} onChange={(e) => setPlantForm({ ...plantForm, category: e.target.value })}>
                      {["Plants", "Pots", "Seeds", "Soils", "Fertilisers", "Garden Tools", "Watering Solutions", "Pest Control", "Gardening Decor"].map((c) => <option key={c}>{c}</option>)}
                    </select></label>
                  <label><span>Price (₹)</span><input type="number" min="0" step="1" value={plantForm.retail_price} onChange={(e) => setPlantForm({ ...plantForm, retail_price: e.target.value })} placeholder="399" /></label>
                  <label><span>MRP (₹)</span><input type="number" min="0" step="1" value={plantForm.compare_at_price} onChange={(e) => setPlantForm({ ...plantForm, compare_at_price: e.target.value })} placeholder="499" /></label>
                  <label><span>Stock</span><input type="number" min="0" step="1" value={plantForm.stock_quantity} onChange={(e) => setPlantForm({ ...plantForm, stock_quantity: e.target.value })} placeholder="10" /></label>
                  <label><span>Image URL</span><input type="url" value={plantForm.product_image} onChange={(e) => setPlantForm({ ...plantForm, product_image: e.target.value })} placeholder="https://…" /></label>
                  <label className="admin-form-wide"><span>Description</span><textarea rows={3} value={plantForm.description} onChange={(e) => setPlantForm({ ...plantForm, description: e.target.value })} placeholder="Short care/product description" /></label>
                  <label className="admin-check"><input type="checkbox" checked={plantForm.is_bestseller} onChange={(e) => setPlantForm({ ...plantForm, is_bestseller: e.target.checked })} /> Bestseller</label>
                  <button className="btn-deep admin-form-wide" type="submit">Add plant</button>
                </form>
              </section>

              <div className="admin-two">
                <section className="admin-section">
                  <h2>Recent orders ({adminData.orders.length})</h2>
                  {adminData.orders.length === 0 ? <p className="admin-muted">No orders yet.</p> : (
                    <ul className="admin-list">
                      {adminData.orders.slice(0, 8).map((o, i) => (
                        <li key={o.id ?? i}><div><b>{o.customer_name}</b><span>{o.customer_email}</span></div><span className="admin-list-meta">{o.total_amount ? inr(Number(o.total_amount)) : ""} · {o.status || ""}</span></li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="admin-section">
                  <h2>Customer messages ({adminData.messages.length})</h2>
                  {adminData.messages.length === 0 ? <p className="admin-muted">No messages yet.</p> : (
                    <ul className="admin-list">
                      {adminData.messages.slice(0, 8).map((m, i) => (
                        <li key={m.id ?? i}><div><b>{m.subject || m.name}</b><span>{m.message}</span></div></li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {isAdminUser && adminData.audit.length > 0 && (
                <section className="admin-section">
                  <h2>Recent admin activity</h2>
                  <ul className="admin-list">
                    {adminData.audit.slice(0, 8).map((a, i) => (
                      <li key={a.id ?? i}><div><b>{a.action}</b><span>{a.actor_email} · {a.entity_type}{a.entity_id ? ` #${a.entity_id}` : ""}</span></div><span className="admin-list-meta">{a.created_at ? new Date(a.created_at).toLocaleDateString("en-IN") : ""}</span></li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </main>
      ) : (
      <main>
        {/* ===== categories ===== */}
        <section className="cat-section" aria-label="Shop by category">
          <div className="cat-rail">
            {CATEGORIES.map((c) => (
              <button key={c.name} className="cat-item" onClick={() => goCategory(c)}>
                <span className="cat-circle"><img src={c.img} alt="" loading="lazy" onError={onImgError} /></span>
                <span className="cat-label">{c.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ===== hero carousel ===== */}
        <section className="hero" aria-label="Featured offers">
          <div className="hero-stack" onMouseEnter={() => {}} >
            {/* slide 1 — resolution */}
            <div className={`hero-slide hero-resolution${heroIdx === 0 ? " active" : ""}`}>
              <div className="hero-res-inner">
                <div className="hero-res-text">
                  <span className="sparkle" style={{ top: 18, left: "8%" }}>{I.sparkle(18, "#ffc700")}</span>
                  <span className="sparkle" style={{ top: 64, right: "12%" }}>{I.sparkle(26, "#8bd450")}</span>
                  <span className="sparkle" style={{ bottom: 110, left: "18%" }}>{I.sparkle(15, "#ffc700")}</span>
                  <h1>
                    Make Your<br />Next <span className="hl-green">Resolution</span><br />
                    <span className="scribble-wrap">A Greener One
                      <svg className="scribble" viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true"><path d="M3 10 C60 3, 150 3, 217 8" fill="none" stroke="#ffd72e" strokeWidth="4" strokeLinecap="round" /></svg>
                    </span>
                  </h1>
                  <button className="hero-cta" onClick={() => document.getElementById("easy")?.scrollIntoView({ behavior: "smooth" })}>SHOP GREEN ESSENTIALS</button>
                </div>
                <img className="hero-res-img" src="https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=1200&auto=format&fit=crop" alt="Gardener working with plants and tools on a wooden table" onError={onImgError} />
              </div>
            </div>
            {/* slide 2 — buy 4 banner */}
            <div className={`hero-slide hero-banner-slide${heroIdx === 1 ? " active" : ""}`}>
              <img src="/images/hero-banner.jpg" alt="Buy any 4 plants at ₹1,199 with the Lagos pot — shop now" onError={onImgError} />
            </div>
            {/* slide 3 — statement */}
            <div className={`hero-slide hero-statement${heroIdx === 2 ? " active" : ""}`}>
              <img src="https://images.unsplash.com/photo-1470058869958-2a77ade41c02?q=80&w=1600&auto=format&fit=crop" alt="Lush green tropical leaves" onError={onImgError} />
              <div className="hero-statement-overlay">
                <h2>Big leaves.<br />Bigger calm.</h2>
                <p>Statement plants, handpicked at our farms and delivered happy to your door.</p>
                <button className="hero-cta" onClick={() => document.getElementById("statement")?.scrollIntoView({ behavior: "smooth" })}>SHOP STATEMENT PLANTS</button>
              </div>
            </div>
          </div>
          <div className="hero-dots" role="tablist" aria-label="Hero slides">
            {[0, 1, 2].map((i) => (
              <button key={i} role="tab" aria-selected={heroIdx === i} aria-label={`Slide ${i + 1}`} className={`hero-dot${heroIdx === i ? " active" : ""}`} onClick={() => setHeroIdx(i)} />
            ))}
          </div>
        </section>

        {/* ===== yellow trust strip ===== */}
        <section className="trust-strip" aria-label="Why shop with Ev Garden">
          <div className="trust-grid">
            {[
              { icon: I.tagBag(24), label: "90-Day Pre Fertilised Soil" },
              { icon: I.pot(24), label: "Arrives Healthy" },
              { icon: I.swap(24), label: "Free Replacement" },
              { icon: I.chatHeart(24), label: "Free Plant Care Support" },
            ].map((t) => (
              <div className="trust-item" key={t.label}>
                <span className="trust-icon">{t.icon}</span>
                <span>{t.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ===== Buy 4 grid ===== */}
        <section id="buy4" className="buy4-section" ref={buy4Ref}>
          <div className="buy4-head">
            <h2>Buy 4 @ 1199</h2>
            {activeCat !== "All" && (
              <button className="cat-pill-note" onClick={() => setActiveCat("All")} aria-label="Clear category filter">
                {activeCat} ×
              </button>
            )}
          </div>
          {filteredBuy4.length === 0 ? (
            <div className="empty-state">
              No plants match “{query}”.<br />
              <button className="add-pill" onClick={() => { setQuery(""); setActiveCat("All"); }}>Show all plants</button>
            </div>
          ) : (
            <div className="buygrid">
              {filteredBuy4.map((p) => (
                <ProductCard key={p.id} p={p} added={!!cart[p.id]} onAdd={addToCart} />
              ))}
            </div>
          )}
        </section>

        {/* ===== Easy-Care carousel ===== */}
        <section id="easy">
          <div className="section-head"><h2>Easy-Care Plants</h2></div>
          <div className="rail">
            {easyList.map((p) => (
              <ProductCard key={p.id} p={p} variant="rail" added={!!cart[p.id]} onAdd={addToCart} />
            ))}
          </div>
          <RailDots total={easyList.length} />
          <button className="view-all" onClick={() => document.getElementById("buy4")?.scrollIntoView({ behavior: "smooth" })}>View all</button>
        </section>

        {/* ===== Statement carousel ===== */}
        <section id="statement">
          <div className="section-head"><h2>Statement Big Plant</h2></div>
          <div className="rail">
            {statementList.map((p) => (
              <ProductCard key={p.id} p={p} variant="rail" added={!!cart[p.id]} onAdd={addToCart} />
            ))}
          </div>
          <RailDots total={statementList.length} />
          <button className="view-all" onClick={() => document.getElementById("buy4")?.scrollIntoView({ behavior: "smooth" })}>View all</button>
        </section>

        {/* ===== Packaging cards ===== */}
        <section aria-label="Packaging and guarantee">
          <div className="pack-rail">
            <div className="pack-card">
              <div className="pack-text">
                <h3>Ekdum<br />Solid<br /><span className="hl-yellow">Packaging</span></h3>
                <p>Jaisa paudha dikhta hai, vaisa milega</p>
              </div>
              <img className="pack-img" src="/images/grow.jpg" alt="Seedling trays packed and ready" loading="lazy" onError={onImgError} />
            </div>
            <div className="pack-card">
              <div className="pack-text">
                <h3>Ab Har Plant Pe<br /><span className="hl-yellow">30-Day Guarantee</span></h3>
                <p>Replacement, no questions — if it arrives unhappy</p>
              </div>
              <div className="pack-seal"><span>30</span><span>Day</span><span>Replacement Guarantee</span></div>
            </div>
            <div className="pack-card">
              <div className="pack-text">
                <h3>Care Card<br /><span className="hl-yellow">In Every Box</span></h3>
                <p>Light, water and feeding — written out for your plant</p>
              </div>
              <img className="pack-img" src="/images/farm.jpg" alt="Nursery plants being hand-checked" loading="lazy" onError={onImgError} />
            </div>
          </div>
        </section>

        {/* ===== Farm ===== */}
        <section id="farm" className="farm">
          <h2>From Our Farm to Your Home</h2>
          <p>Every plant is nursed on our farms, hand-picked, and packed to survive the journey — not just reach your doorstep.</p>
          <div className="farm-media">
            <img className="farm-main-img" src="/images/farm.jpg" alt="A grower holding nursery plants at our farm" loading="lazy" onError={onImgError} />
            <div className="farm-side">
              <img src="/images/grow.jpg" alt="Seedlings being sown in trays" loading="lazy" onError={onImgError} />
              <img src="https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?q=80&w=800&auto=format&fit=crop" alt="Young seedling in sunlight" loading="lazy" onError={onImgError} />
            </div>
          </div>
        </section>

        {/* ===== Comparison ===== */}
        <h2 className="compare-heading">The Ev Garden difference</h2>
        <div className="compare-wrap">
          <div className="compare-scroll">
            <table className="compare">
              <thead>
                <tr>
                  <th className="row-title" style={{ background: "#efe7d8" }}><span className="sr-only">Criteria</span></th>
                  <th className="side">Local sellers</th>
                  <th className="mid">Ev Garden</th>
                  <th className="side">Others</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((r) => (
                  <tr key={r.title}>
                    <td className="row-title">{r.title}</td>
                    <CompareCell cell={r.side} mid={false} />
                    <CompareCell cell={r.mid} mid />
                    <CompareCell cell={r.other} mid={false} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ===== Grow banner ===== */}
        <section className="grow-banner">
          <img className="bg" src="/images/grow.jpg" alt="" aria-hidden="true" onError={onImgError} />
          <div className="grow-content">
            <h3>Grow your own happiness, one seed at a time.</h3>
            <button className="btn-cream" onClick={() => goCategory(CATEGORIES[4])}>Shop Seeds</button>
          </div>
        </section>

        {/* ===== Garden services ===== */}
        <section id="services" className="services">
          <h2>Garden services<br />by Ev Garden</h2>
          <p>Our end-to-end Garden Services cover everything from botanical styling and landscape architecture to curated planters and more, all tailored to your vision and handled with zero hassle.</p>
          <button className="btn-deep" onClick={() => showToast("Garden services — our team will reach out right here soon")}>View all Garden Service</button>
        </section>

        {/* ===== Corporate gifting ===== */}
        <section className="gifting">
          <img className="bg" src="/images/gifting.jpg" alt="A gift box with a potted plant, notebook and treats" loading="lazy" onError={onImgError} />
          <div className="gifting-content">
            <h2>Corporate Gifting</h2>
            <p>New Year. New Beginnings.<br />Gifts That Grow.</p>
            <button className="btn-cream" onClick={() => showToast("Corporate gifting enquiries open in the Help section below")}>Explore Gifting</button>
          </div>
        </section>

        {/* ===== Quote band ===== */}
        <section className="quote-band">
          <p>Because that special connection to nature, once you feel it, it never really leaves you.</p>
          <p>Welcome to Ev Garden, your one stop gardening shop! {I.leaf(18)}</p>
        </section>

        {/* ===== Testimonials ===== */}
        <section aria-label="Customer stories">
          <div className="section-head"><h2>1,00,000+ plant<br />parents and counting.</h2></div>
          <div className="testi-rail">
            {TESTIMONIALS.map((t) => (
              <article className={`testi-card ${t.cls}`} key={t.name}>
                <div className="testi-stars" aria-label="Rated 5 out of 5">{[0,1,2,3,4].map((i) => <span key={i}>{I.star(17)}</span>)}</div>
                <p className="testi-quote">“{t.quote}”</p>
                <div className="testi-person">
                  <img src={t.img} alt="" loading="lazy" onError={onImgError} />
                  <div>
                    <div className="testi-name">{t.name} <span className="verified">{I.verified(15)}</span></div>
                    <div className="testi-city">{t.city}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ===== Care tips ===== */}
        <section id="tips">
          <div className="section-head left"><h2>Plant Care Tips &amp; Guides</h2></div>
          <div className="tips-rail">
            {TIPS.map((t) => (
              <button className="tip-card" key={t.title} onClick={() => showToast(`“${t.title}” — full guide coming soon`)}>
                <img src={t.img} alt="" loading="lazy" onError={onImgError} />
                <h3>{t.title}</h3>
                <span>{t.time}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ===== Help card ===== */}
        <section id="help" className="help-card">
          <h3>Stuck with plant care?<span>We’re here to help</span></h3>
          <button className="help-btn" onClick={() => document.getElementById("footer-email")?.focus()}>Chat With Us</button>
        </section>
      </main>
      )}

      {/* ===== footer ===== */}
      <footer className="footer">
        <div className="footer-logo"><Logo footer /></div>
        {subscribed ? (
          <p className="footer-success">You’re on the list — welcome to the plant parent club.</p>
        ) : (
          <form
            className="footer-form"
            onSubmit={(e) => { e.preventDefault(); if (email.trim()) setSubscribed(true); }}
          >
            <input id="footer-email" type="email" required placeholder="Enter email address" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
            <button type="submit" aria-label="Subscribe">{I.arrowR(19)}</button>
          </form>
        )}
        <div className="socials">
          <a href="https://www.facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.5-1 1-1h2.5V2.5H14c-2.8 0-4 2-4 4.2v1.8H7.5V12H10v9.5h4V12h2.6l.4-3.5H14Z" /></svg></a>
          <a href="https://www.instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" /></svg></a>
          <a href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12s0-3.4-.4-4.8a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.6 2 12 2 12s0 3.4.4 4.8a2.5 2.5 0 0 0 1.8 1.8c1.5.4 7.8.4 7.8.4s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.4.4-4.8.4-4.8ZM10 15.5v-7l6 3.5-6 3.5Z" /></svg></a>
          <a href="https://www.linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.5c0-1.3 0-3-1.9-3-1.9 0-2.2 1.4-2.2 2.9V21H9V9Z" /></svg></a>
          <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.8 3h3l-6.7 7.7L22 21h-6.2l-4.8-6.3L5.4 21h-3l7.2-8.2L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" /></svg></a>
        </div>

        <div className="footer-accordions">
          {FOOTER_GROUPS.map((g, gi) => (
            <div className="acc-group" key={g.title}>
              <button className="acc-btn" aria-expanded={openAcc === gi} onClick={() => setOpenAcc(openAcc === gi ? -1 : gi)}>
                {g.title} {I.chev(20)}
              </button>
              <div className="acc-panel" style={{ maxHeight: openAcc === gi ? 320 : 0 }}>
                <div className="acc-panel-inner">
                  {g.links.map((l) => <a key={l} href={g.href}>{l}</a>)}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="footer-terms">
          <a href="#terms" onClick={(e) => { e.preventDefault(); showToast("Terms & Conditions page coming soon"); }}>Terms &amp; Conditions</a><span aria-hidden="true">·</span>
          <a href="#shipping" onClick={(e) => { e.preventDefault(); showToast("Shipping Policy page coming soon"); }}>Shipping Policy</a><span aria-hidden="true">·</span>
          <a href="#privacy" onClick={(e) => { e.preventDefault(); showToast("Privacy Policy page coming soon"); }}>Privacy Policy</a>
        </div>

        <div className="badge-marquee" aria-hidden="true">
          <div className="badge-track">
            {[0, 1].map((half) => (
              <div className="topbar-group" key={half} style={{ gap: 16, paddingRight: 16 }}>
                {["rb-green", "rb-cream", "rb-pink"].map((cls, i) => (
                  <RoundBadge cls={cls} key={`${half}-${i}`} id={`${half}-${i}`} />
                ))}
              </div>
            ))}
          </div>
        </div>

        <p className="footer-copy">© {new Date().getFullYear()} Ev Garden. Your bag is saved on this device — online checkout opens once payments are activated.</p>
      </footer>

      {/* ===== floating WhatsApp ===== */}
      <button className="whatsapp-float" aria-label="Chat on WhatsApp" onClick={() => showToast("Plant care chat opens soon — write to us from the footer below")}>
        {I.whatsapp(29)}
      </button>

      {/* ===== sticky bars ===== */}
      {view === "admin" ? null : buy4Visible ? (
        <button className="sticky-bar buy4-bar" onClick={() => setCartOpen(true)}>
          <span className="buy4-ring">
            <svg width={ringSize} height={ringSize} viewBox="0 0 46 46">
              <circle cx="23" cy="23" r={ringR} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="3" />
              <circle cx="23" cy="23" r={ringR} fill="none" stroke="#ffd72e" strokeWidth="3" strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringC * (1 - buy4Progress)} />
            </svg>
            <span className="ring-num">{cartCount}/4</span>
          </span>
          <span className="buy4-text">
            <b>Buy any 4 at ₹1199</b>
            <span>{cartCount >= 4 ? "Bundle unlocked — nice pick!" : `Add ${4 - cartCount} more product${4 - cartCount === 1 ? "" : "s"}`}</span>
          </span>
        </button>
      ) : (
        <button className="sticky-bar free-bar" onClick={() => setCartOpen(true)}>
          <span className="free-bar-icon">{I.truck(22)}</span>
          <span className="free-bar-text">
            {unlocked ? <><b>Free delivery unlocked!</b> Your plants ship free.</> : <>Shop for <b>₹500</b> → Unlock free delivery</>}
          </span>
          <span className="free-bar-progress"><span className="free-bar-fill" style={{ width: `${Math.min(100, (cartTotal / 500) * 100)}%` }} /></span>
        </button>
      )}

      {/* ===== mobile bottom nav ===== */}
      <nav className="bottom-nav" aria-label="Mobile">
        <button className={activeNav === "HOME" ? "active" : ""} onClick={() => { setActiveNav("HOME"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          {I.home(23)}HOME
        </button>
        <button className={activeNav === "MENU" ? "active" : ""} onClick={() => { setActiveNav("MENU"); setMenuOpen(true); }}>
          {I.grid(23)}MENU
        </button>
        <button className={activeNav === "CART" ? "active" : ""} onClick={() => { setActiveNav("CART"); setCartOpen(true); }}>
          {I.bag(23)}CART
          {cartCount > 0 && <span className="nav-count">{cartCount}</span>}
        </button>
        <button className={activeNav === "ACCOUNT" ? "active" : ""} onClick={() => { setActiveNav("ACCOUNT"); openAuth(); }}>
          {I.user(23)}ACCOUNT
        </button>
      </nav>

      {/* ===== menu drawer ===== */}
      {menuOpen && (
        <>
          <div className="overlay" onClick={() => setMenuOpen(false)} />
          <aside className="drawer-left" aria-label="Menu">
            <div className="drawer-head">
              <Logo />
              <button className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}>{I.close(20)}</button>
            </div>
            {CATEGORIES.map((c) => (
              <button key={c.name} className="drawer-link" onClick={() => goCategory(c)}>{c.name} {I.arrowR(16)}</button>
            ))}
            <button className="drawer-link" onClick={() => { setMenuOpen(false); document.getElementById("easy")?.scrollIntoView({ behavior: "smooth" }); }}>Easy-Care Plants {I.arrowR(16)}</button>
            <button className="drawer-link" onClick={() => { setMenuOpen(false); document.getElementById("statement")?.scrollIntoView({ behavior: "smooth" }); }}>Statement Big Plants {I.arrowR(16)}</button>
            <button className="drawer-link" onClick={() => { setMenuOpen(false); document.getElementById("tips")?.scrollIntoView({ behavior: "smooth" }); }}>Plant Care Tips {I.arrowR(16)}</button>
            <button className="drawer-link" onClick={() => { setMenuOpen(false); document.getElementById("help")?.scrollIntoView({ behavior: "smooth" }); }}>Help &amp; Contact {I.arrowR(16)}</button>
            {canManage && <button className="drawer-link" onClick={openAdmin}>Admin Panel {I.arrowR(16)}</button>}
          </aside>
        </>
      )}

      {/* ===== cart drawer ===== */}
      {cartOpen && (
        <>
          <div className="overlay" onClick={() => setCartOpen(false)} />
          <aside className="cart-drawer" aria-label="Shopping bag">
            <div className="cart-head">
              <b>Your Bag {cartCount > 0 && `(${cartCount})`}</b>
              <button className="icon-btn" aria-label="Close bag" onClick={() => setCartOpen(false)}>{I.close(20)}</button>
            </div>
            {Object.keys(cartItems).length === 0 ? (
              <div className="cart-items">
                <div className="cart-empty">
                  Your bag is empty.<br />Add a plant and it will show up here.
                </div>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {Object.entries(cartItems).map(([key, item]) => (
                    <div className="cart-item" key={key}>
                      <img src={item.img} alt="" onError={onImgError} />
                      <div style={{ flex: 1 }}>
                        <p className="cart-item-name">{item.name}</p>
                        <span className="cart-item-price">{inr(item.price * item.qty)}</span>
                        <div className="qty-stepper" aria-label={`Quantity for ${item.name}`}>
                          <button onClick={() => setQty(key, item.qty - 1)} aria-label="Decrease quantity">−</button>
                          <span>{item.qty}</span>
                          <button onClick={() => setQty(key, item.qty + 1)} aria-label="Increase quantity">+</button>
                        </div>
                        <button className="cart-remove" onClick={() => setQty(key, 0)}>Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-foot">
                  <div className="ship-label">
                    {unlocked ? <b>You’ve unlocked FREE delivery</b> : <>Add <b>{inr(500 - cartTotal)}</b> more for free delivery</>}
                  </div>
                  <div className="ship-progress"><div className="ship-fill" style={{ width: `${Math.min(100, (cartTotal / 500) * 100)}%` }} /></div>
                  <div className="cart-total-row" style={{ marginTop: 12 }}><span>Subtotal</span><b>{inr(cartTotal)}</b></div>
                  <p className="cart-note">UPI checkout opens shortly — no payment is collected on this page yet.</p>
                  <button className="cart-checkout" onClick={() => showToast("Online checkout opens once the store payment account is activated")}>Checkout · {inr(cartTotal)}</button>
                </div>
              </>
            )}
          </aside>
        </>
      )}

      {/* ===== sign in / account modal ===== */}
      {authOpen && (
        <div className="auth-overlay" role="dialog" aria-modal="true" aria-label="Account">
          <div className="auth-backdrop" onClick={() => setAuthOpen(false)} />
          <div className="auth-card">
            <button className="icon-btn auth-close" aria-label="Close" onClick={() => setAuthOpen(false)}>{I.close(19)}</button>
            {authMode === "account" && user ? (
              <div className="auth-account">
                <span className="avatar-initial big">{(user.user_metadata?.full_name || user.email || "E").charAt(0).toUpperCase()}</span>
                <h3>{user.user_metadata?.full_name || "Plant parent"}</h3>
                <p className="auth-email">{user.email}</p>
                {user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && <span className="auth-role">Admin</span>}
                <p className="auth-note">Your bag ({cartCount} item{cartCount === 1 ? "" : "s"}) is saved on this device.</p>
                {canManage && <button className="auth-submit admin-open-btn" onClick={() => { setAuthOpen(false); openAdmin(); }}>Open Admin Panel</button>}
                <button className="auth-submit" onClick={handleSignOut}>Sign out</button>
              </div>
            ) : (
              <>
                <div className="auth-logo"><Logo /></div>
                <p className="auth-tagline">Welcome to Ev Garden — sign in for a faster checkout and care reminders.</p>
                <div className="auth-tabs" role="tablist">
                  <button role="tab" aria-selected={authMode === "in"} className={authMode === "in" ? "active" : ""} onClick={() => { setAuthMode("in"); setAuthError(""); setAuthNotice(""); }}>Sign in</button>
                  <button role="tab" aria-selected={authMode === "up"} className={authMode === "up" ? "active" : ""} onClick={() => { setAuthMode("up"); setAuthError(""); setAuthNotice(""); }}>Create account</button>
                </div>
                <form onSubmit={handleAuthSubmit} className="auth-form">
                  {authMode === "up" && (
                    <label>
                      <span>Your name</span>
                      <input type="text" autoComplete="name" placeholder="e.g. Priya Sharma" value={authName} onChange={(e) => setAuthName(e.target.value)} required />
                    </label>
                  )}
                  <label>
                    <span>Email address</span>
                    <input type="email" autoComplete="email" placeholder="Enter email address" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                  </label>
                  <label>
                    <span>Password</span>
                    <span className="auth-pw-wrap">
                      <input type={showPw ? "text" : "password"} autoComplete={authMode === "up" ? "new-password" : "current-password"} placeholder={authMode === "up" ? "Min. 6 characters" : "Your password"} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required minLength={6} />
                      <button type="button" className="auth-pw-toggle" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? "Hide" : "Show"}</button>
                    </span>
                  </label>
                  {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}
                  {authError && <p className="auth-error" role="alert">{authError}</p>}
                  <button className="auth-submit" type="submit" disabled={authBusy}>
                    {authBusy ? "Please wait…" : authMode === "up" ? "Create account" : "Sign in"}
                  </button>
                </form>
                {authMode === "in" && (
                  <button className="auth-forgot" type="button" onClick={handleForgot}>Forgot password?</button>
                )}
                <p className="auth-note">New here? Create a free account — no spam, just plants.</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* ===== toast ===== */}
      {toast && (
        <div className="toast" role="status">
          <span style={{ color: "#ffd72e", display: "inline-flex" }}>{I.check(16)}</span>
          {toast}
        </div>
      )}
    </div>
  );
}

function RailDots({ total }) {
  return (
    <div className="rail-dots" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={`rail-dot${i === 0 ? " active" : ""}`} />
      ))}
    </div>
  );
}

function CompareCell({ cell, mid }) {
  const mark = cell.m === "check"
    ? <span className="mark">{I.check(17)}</span>
    : cell.m === "tilde"
      ? <span aria-hidden="true" style={{ fontWeight: 800 }}>~</span>
      : <span className="mark side-x">{I.cross(15)}</span>;
  return (
    <td className={mid ? "mid" : "side"}>
      {cell.t && <span>{cell.t}</span>}
      {cell.n && <span className="cell-note">({cell.n})</span>}
      {cell.pill && <span className="pill-note">{cell.pill}</span>}
      {(cell.t || cell.pill || cell.n) && <div style={{ marginTop: 7 }}>{mark}</div>}
      {!cell.t && !cell.pill && mark}
    </td>
  );
}

function RoundBadge({ cls, id }) {
  return (
    <span className={`round-badge ${cls}`}>
      <svg className="spin-txt" viewBox="0 0 100 100" aria-hidden="true">
        <defs><path id={`circ-${id}`} d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" /></defs>
        <text fontSize="10.5" fontWeight="700" fill="currentColor" letterSpacing="1.5">
          <textPath href={`#circ-${id}`}>plants grow people • ev garden •</textPath>
        </text>
      </svg>
      <span className="badge-leaf">{I.leaf(24)}</span>
    </span>
  );
}

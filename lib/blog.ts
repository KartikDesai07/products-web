/** Blog registry — "Counter Notes". Newest first; slugs map to components/blog/posts/<slug>.tsx */
export type PostMeta = {
  slug: string;
  title: string;
  excerpt: string;
  /** ISO date, rendered as-is in receipt style */
  date: string;
  readMins: number;
  tag: string;
};

export const POSTS: PostMeta[] = [
  {
    slug: "qr-menu-ordering-guide",
    title: "Table pe QR menu: kaise kaam karta hai, aur kya sach me chalta hai?",
    excerpt:
      "QR ordering sirf trend nahi — sahi setup ho to waiter ke do chakkar bachte hain aur order galat nahi jaata. Poora flow, faayde, aur kab ye aapke cafe ke liye sahi hai.",
    date: "2026-08-12",
    readMins: 6,
    tag: "QR Ordering",
  },
  {
    slug: "cafe-pos-kaise-chune",
    title: "Cafe ke liye POS kaise chune: 7 cheezein jo demo me hi check kar lo",
    excerpt:
      "Subscription trap se leke data ownership tak — POS kharidne se pehle ye 7 sawaal pooch lo, warna renewal ke time pachtaoge.",
    date: "2026-07-28",
    readMins: 7,
    tag: "Buying Guide",
  },
  {
    slug: "gst-billing-restaurant-basics",
    title: "Restaurant GST billing ke basics: inclusive vs exclusive, bill pe kya-kya chahiye",
    excerpt:
      "GST inclusive ya exclusive? FSSAI number bill pe kyu? Chhote cafe ke liye GST billing ka seedha-saadha primer — bina CA wali bhaasha ke.",
    date: "2026-07-14",
    readMins: 5,
    tag: "GST",
  },
  {
    slug: "thermal-printer-58mm-vs-80mm",
    title: "Thermal printer guide: 58mm vs 80mm, aur KOT ke liye kya lena chahiye",
    excerpt:
      "Naya printer lene se pehle: paper width ka farak, KOT vs bill printing, aur kaunsi cheezein bilkul matter nahi karti.",
    date: "2026-06-30",
    readMins: 5,
    tag: "Hardware",
  },
];

export function getPost(slug: string): PostMeta | undefined {
  return POSTS.find((p) => p.slug === slug);
}

export function formatPostDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Archive,
  Ban,
  Banknote,
  BookOpen,
  CalendarCheck,
  Clock,
  Copy,
  FileBarChart,
  FileText,
  Gauge,
  Hash,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  ListOrdered,
  MessageCircle,
  PartyPopper,
  Percent,
  Printer,
  QrCode,
  RotateCcw,
  Ruler,
  Search,
  Settings2,
  ShieldCheck,
  TrendingUp,
  Upload,
  Users,
  Wallet,
  Zap,
} from "lucide-react";

export type Feature = {
  icon: LucideIcon;
  title: string;
  body: string;
  /** Optional inline link appended after the body text (e.g. "see detail →"). */
  link?: { href: string; label: string };
};

export type Group = {
  code: string;
  label: string;
  intro: string;
  paper?: boolean;
  items: Feature[];
};

/** The full feature list — five KOT-ticket groups, real features only, per language. */
export const GROUPS: { en: Group[]; hi: Group[] } = {
  en: [
    {
      code: "KOT #01",
      label: "AT THE COUNTER",
      intro:
        "Everything that happens at the counter, every day — bill it, discount it, take payment any way you like.",
      items: [
        { icon: Zap, title: "3-second billing grid", body: "Tap the product grid, the cart builds itself, print it — the counter line never stops." },
        { icon: Layers, title: "Item modifiers + size variations", body: "Extra cheese, less spicy, S/M/L — add it all in one tap." },
        { icon: Percent, title: "Per-order discount", body: "Apply a discount straight on the bill — flat amount or percentage, your call." },
        { icon: Wallet, title: "Payment modes: cash, online, due, split", body: "Cash, online, on credit, or split — take payment your way, every time." },
        { icon: Clock, title: "Open tabs / running orders", body: "Fire multiple KOT rounds, settle payment just once at the end." },
        { icon: RotateCcw, title: "Reopen order", body: "Bill's printed but the table wants more? Reopen the order and keep going." },
        { icon: Hash, title: "Bill number series customization", body: "Your numbering, your prefix — bill numbers that match your cafe's style." },
      ],
    },
    {
      code: "KOT #02",
      label: "KITCHEN",
      intro: "The order fires straight to the kitchen — printed exactly the way you want it.",
      paper: true,
      items: [
        { icon: Printer, title: "KOT direct print on order fire", body: "The moment an order's placed, the kitchen ticket prints itself — no more running back and forth." },
        { icon: Copy, title: "Separate KOT + bill printing", body: "A separate ticket for the kitchen, a separate bill for the customer." },
        { icon: Settings2, title: "Print customization per surface", body: "Logo, address, mobile number, GST number, FSSAI — show exactly what you want on each print." },
        { icon: Ruler, title: "58mm & 80mm paper widths + font sizes", body: "Set both width and font size to match your thermal printer." },
        { icon: ListOrdered, title: "KOT number series", body: "Kitchen tickets get their own, separate numbering." },
      ],
    },
    {
      code: "KOT #03",
      label: "TABLES & BOOKINGS",
      intro: "Every table's status live, every booking accounted for.",
      items: [
        { icon: LayoutGrid, title: "Live floor plan", body: "Empty, running, bill pending — every table's status at a glance." },
        { icon: Users, title: "Table capacity", body: "Set the seating limit for each table and manage seating with ease." },
        { icon: Banknote, title: "Per-table charges", body: "AC, rooftop, cover charge — configure whatever extras you need." },
        { icon: CalendarCheck, title: "Reservations with advance payment tracking", body: "Take the booking, and keep the advance payment on record too." },
        { icon: PartyPopper, title: "Event bookings", body: "Birthdays, parties, gatherings — handle special bookings through the same system." },
      ],
    },
    {
      code: "KOT #04",
      label: "CUSTOMERS",
      intro: "Recognize your customers, keep their record, let them order themselves.",
      items: [
        { icon: BookOpen, title: "Khata (credit ledger) / dues tracking with payment history audit", body: "The credit diary, now in the app — with a full, audit-ready payment history." },
        { icon: History, title: "Visit history + total spend", body: "Who came how often, and how much they spent — it's all on record." },
        { icon: Search, title: "Search by mobile number", body: "Type in a mobile number, and the whole customer record opens up." },
        { icon: MessageCircle, title: "WhatsApp receipt share", body: "Send the bill as a WhatsApp link — save paper, keep the record." },
        {
          icon: QrCode,
          title: "Table QR ordering",
          body: "Every table gets its own QR — the order request comes in, and staff accepts it to fire the KOT.",
          link: { href: "/qr-menu", label: "See QR ordering in detail" },
        },
      ],
    },
    {
      code: "KOT #05",
      label: "FOR THE OWNER",
      intro: "See the whole business from your seat — sales to stock, all of it.",
      items: [
        { icon: Gauge, title: "Live dashboard", body: "Sales, cash collected, in-progress orders, open tables, dues — one screen." },
        { icon: TrendingUp, title: "Sales-by-hour chart", body: "See which hour is busiest, at a glance." },
        { icon: FileBarChart, title: "Date-range + product-wise + payment-mode reports", body: "Whatever report you need, whenever you need it — by date, item, or payment mode." },
        { icon: FileText, title: "End-of-day printable summary", body: "Close the day and pull a printable summary." },
        { icon: ShieldCheck, title: "Admin/staff roles", body: "Who sees what, who can do what — access stays in your control." },
        { icon: AlertTriangle, title: "Void trail", body: "Who voided what, and when — it's all on record, no leakage." },
        { icon: Upload, title: "Bulk menu CSV import", body: "Upload your entire menu from one CSV file, in one go." },
        { icon: ImageIcon, title: "Per-item photos", body: "A photo for every item — so customers see exactly what they're ordering." },
        { icon: Ban, title: "Out-of-stock (86) toggle", body: "Item run out? One tap turns it off, and orders stop instantly." },
        { icon: Archive, title: "Archive/restore items", body: "Pull seasonal items out, bring them back whenever you need to." },
      ],
    },
  ],
  hi: [
    {
      code: "KOT #01",
      label: "COUNTER PE",
      intro: "Jo counter pe roz hota hai — bill banao, discount do, jaise chaho paise lo.",
      items: [
        { icon: Zap, title: "3-second billing grid", body: "Product grid pe tap karo, cart ban jaye, print ho jaye — line kabhi na ruke." },
        { icon: Layers, title: "Item modifiers + size variations", body: "Extra cheese, less spicy, S/M/L size — sab ek tap me add ho jaye." },
        { icon: Percent, title: "Per-order discount", body: "Bill pe seedha discount do — flat amount ho ya percentage." },
        { icon: Wallet, title: "Payment modes: cash, online, due, split", body: "Cash, online, udhaar ya split — ek order, kaise bhi le lo paisa." },
        { icon: Clock, title: "Open tabs / running orders", body: "Kai KOT round bhejo, payment sabse akhir me ek baar." },
        { icon: RotateCcw, title: "Reopen order", body: "Bill ban gaya, phir bhi kuch add karna hai? Order reopen karo." },
        { icon: Hash, title: "Bill number series customization", body: "Apni numbering, apna prefix — jaisa cafe ka style, waisa bill number." },
      ],
    },
    {
      code: "KOT #02",
      label: "KITCHEN",
      intro: "Order fire hote hi kitchen tak seedha — print bhi apne hisaab se.",
      paper: true,
      items: [
        { icon: Printer, title: "KOT direct print on order fire", body: "Order lagte hi kitchen ticket seedha print — waiter ke chakkar khatam." },
        { icon: Copy, title: "Separate KOT + bill printing", body: "Kitchen ke liye alag ticket, customer ke liye alag bill." },
        { icon: Settings2, title: "Print customization per surface", body: "Logo, address, mobile, GST no., FSSAI — har print pe jo dikhana hai, wahi dikhe." },
        { icon: Ruler, title: "58mm & 80mm paper widths + font sizes", body: "Apne thermal printer ke hisaab se width aur font — dono set karo." },
        { icon: ListOrdered, title: "KOT number series", body: "Kitchen tickets ki apni, alag numbering." },
      ],
    },
    {
      code: "KOT #03",
      label: "TABLES & BOOKING",
      intro: "Har table ka status live, har booking ka hisaab.",
      items: [
        { icon: LayoutGrid, title: "Live floor plan", body: "Khaali, running, bill pending — har table ka status ek nazar me." },
        { icon: Users, title: "Table capacity", body: "Har table ki seating limit set karo, seating manage karo." },
        { icon: Banknote, title: "Per-table charges", body: "AC, rooftop, cover — jo extra charge chahiye, configure karo." },
        { icon: CalendarCheck, title: "Reservations with advance payment tracking", body: "Booking le lo, advance payment bhi record me rahe." },
        { icon: PartyPopper, title: "Event bookings", body: "Birthday, party, gathering — special booking bhi isi system se." },
      ],
    },
    {
      code: "KOT #04",
      label: "CUSTOMERS",
      intro: "Customer pehchano, unka record rakho, unhe order karne do.",
      items: [
        { icon: BookOpen, title: "Khata/dues tracking with payment history audit", body: "Udhaar ki diary ab app me — poora payment history audit ke saath." },
        { icon: History, title: "Visit history + total spend", body: "Kaun kitni baar aaya, kitna khaya — sab record me." },
        { icon: Search, title: "Search by mobile number", body: "Ek mobile number daalo, poora customer record khul jaye." },
        { icon: MessageCircle, title: "WhatsApp receipt share", body: "Bill WhatsApp link se bhejo — paper bache, record rahe." },
        {
          icon: QrCode,
          title: "Table QR ordering",
          body: "Har table ka apna QR — order request aati hai, staff accept kare to KOT bane.",
          link: { href: "/qr-menu", label: "QR ordering detail me dekho" },
        },
      ],
    },
    {
      code: "KOT #05",
      label: "MALIK KE LIYE",
      intro: "Baithe-baithe pura dhandha dikhe — sale se leke stock tak.",
      items: [
        { icon: Gauge, title: "Live dashboard", body: "Sale, cash collected, in-progress orders, open tables, dues — ek screen pe." },
        { icon: TrendingUp, title: "Sales-by-hour chart", body: "Kaunsa ghanta busy hai, ek nazar me dikh jaye." },
        { icon: FileBarChart, title: "Date-range + product-wise + payment-mode reports", body: "Jo report chahiye, jab chahiye — date, item ya payment mode se." },
        { icon: FileText, title: "End-of-day printable summary", body: "Din band karo, ek printable summary nikaal lo." },
        { icon: ShieldCheck, title: "Admin/staff roles", body: "Kisko kya dikhe, kaun kya kar sake — access aapke control me." },
        { icon: AlertTriangle, title: "Void trail", body: "Kaun, kya, kab void hua — sab record me, koi leakage nahi." },
        { icon: Upload, title: "Bulk menu CSV import", body: "Poora menu ek CSV file se, ek baar me upload." },
        { icon: ImageIcon, title: "Per-item photos", body: "Har item ki photo — customer ko dikhe jo mangwa raha hai." },
        { icon: Ban, title: "Out-of-stock (86) toggle", body: "Item khatam? Ek tap me off, order aana turant band." },
        { icon: Archive, title: "Archive/restore items", body: "Seasonal item hata do, jab chahiye wapas bhi le aao." },
      ],
    },
  ],
};

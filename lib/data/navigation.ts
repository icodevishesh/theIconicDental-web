import type { NavItem, NavLink } from "@/lib/types";

/** Iconic Connect sign-in — target for "Start a case" and "Become a milling partner". */
export const CONNECT_APP_URL = "https://connectapp.theiconicdental.com/auth/sign-in";

/** Milling links surfaced in the "Dental Milling" submenu (dental labs only). */
const millingSubmenu: NavLink[] = [
  { label: "Explore milling services", href: "/dental-milling-services" },
  { label: "Become a milling partner", href: CONNECT_APP_URL, openInNewTab: true },
  { label: "Zirconia Crowns", href: "/dental-milling-services/zirconia-crowns" },
  { label: "Full Contour Zirconia", href: "/dental-milling-services/full-contour-zirconia" },
  { label: "Screw Retained Zirconia Bridge", href: "/dental-milling-services/screw-retained-zirconia-bridge" },
  { label: "Titanium Custom Abutments", href: "/dental-milling-services/titanium-custom-abutments" },
];

const designSubmenu: NavLink[] = [
  { label: "Fixed Prosthesis", href: "/services/fixed-prosthesis" },
  { label: "Digital Dentures", href: "/services/digital-dentures" },
  { label: "Night Guards & Splints", href: "/services/night-guards-and-splints" },
  { label: "Implants", href: "/services/implants" },
  { label: "Cosmetic Dentistry", href: "/services/cosmetic-dentistry" },
  { label: "Models", href: "/services/models" },
];

export const navItems: NavItem[] = [
  {
    label: "Services",
    href: "/design-services",
    groups: [
      { label: "Design Services", href: "/design-services", children: designSubmenu },
      { label: "Dental Milling", href: "/dental-milling-services", children: millingSubmenu },
    ],
  },
  {
    label: "Learnings",
    href: "/articles",
    menu: [
      { label: "Articles", href: "/articles" },
      { label: "Webinars", href: "/webinars" },
      { label: "Customer Reviews", href: "/customer-reviews" },
    ],
  },
  { label: "About Us", href: "/#about" },
  { label: "Iconic Connect", href: CONNECT_APP_URL, openInNewTab: true },
  {
    label: "Quick Links",
    href: "/#faq",
    menu: [
      { label: "Download Rx Form", href: "/download-rx-form" },
      { label: "Shipping Label", href: "/shipping-label" },
      { label: "Track Case", href: "/track-case" },
    ],
  },
];

export const CTA = { label: "Start a case", href: CONNECT_APP_URL };

export const contact = {
  phone: "+1 209 751 0975",
  phoneHref: "tel:+12097510975",
  whatsapp: "+1 647 802 8420",
  whatsappHref: "https://wa.me/16478028420",
  ukLine: "+44 203 949 5549",
  ukLineHref: "tel:+442039495549",
  email: "info@theiconicdental.com",
  address: "17131-53 Ave NW, Edmonton, AB T5T 2K1",
};

export const socialLinks = {
  facebook: "https://www.facebook.com/iconicdentaldesigns",
  instagram: "https://www.instagram.com/iconicdentaldesigns",
  linkedin: "https://www.linkedin.com/company/iconic-dental-designs-centre/",
};

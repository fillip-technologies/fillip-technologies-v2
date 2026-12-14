import type { AdServiceContent } from "../types";

/**
 * Website Designing: content for its ad landing pages.
 *
 * Prices and package features are copied from the quote calculator
 * (src/data/pricing.ts) so the two agree. They are copied rather than imported
 * on purpose: an ad can run a different price from the calculator.
 *
 * PLACEHOLDER items to replace before going live are marked below.
 */
export const websiteDesigning: AdServiceContent = {
  key: "website-designing",
  name: "Website Designing",
  fallbackUrl: "/website-development",
  theme: {
    primary: "#0242A2",
    primaryDark: "#01306F",
    accent: "#0EA5E9",
    tint: "#EFF5FF",
  },
  seo: {
    title: "Website Design That Brings Enquiries | Fillip Technologies",
    description:
      "Mobile-friendly, fast, SEO-ready business websites from Fillip Technologies. 13+ years of experience. Get a free consultation today.",
  },
  hero: {
    badge: "Website Design & Development",
    title: "A Website That Brings You",
    highlight: "Customers, Not Just Visitors",
    subtitle:
      "Fast, mobile-friendly and SEO-ready websites, designed to turn visitors into calls and enquiries. Built by a team with 13+ years of experience.",
    bullets: [
      "100% mobile responsive",
      "WhatsApp & enquiry forms built in",
      "SEO-ready from day one",
      "Fast loading speed",
    ],
    primaryCta: "Get a Free Consultation",
  },
  // PLACEHOLDER offer: the Basic package price from pricing.ts.
  offer: {
    label: "Business websites starting at",
    price: "₹16,000",
    note: "One-time payment · GST extra",
  },
  form: {
    title: "Get a Free Website Consultation",
    subtitle: "Share your details and our team will call you to plan your website.",
    needLabel: "What do you need?",
    needOptions: [
      "New business website",
      "Redesign my current website",
      "E-commerce / online store",
      "Landing page",
      "Not sure yet",
    ],
    submitLabel: "Get My Free Consultation",
  },
  stats: [
    { value: "13+", label: "Years of experience" },
    { value: "1000+", label: "Projects delivered" },
    { value: "20+", label: "Industries served" },
    { value: "4.9/5", label: "Average client rating" },
  ],
  benefits: {
    title: "Everything Your Business Website Needs",
    subtitle: "No templates stretched to fit. A site planned around your customers and what you want them to do.",
    items: [
      {
        icon: "palette",
        title: "Custom Design",
        description: "A modern design made for your brand, not a recycled template.",
      },
      {
        icon: "smartphone",
        title: "Mobile First",
        description: "Looks and works perfectly on phones, where most of your visitors are.",
      },
      {
        icon: "zap",
        title: "Fast Loading",
        description: "Optimised images and code, so visitors don't leave before the page opens.",
      },
      {
        icon: "search",
        title: "SEO Ready",
        description: "Clean structure, meta tags and speed that help you show up on Google.",
      },
      {
        icon: "message",
        title: "Built to Get Enquiries",
        description: "WhatsApp chat, call buttons and contact forms placed where people act.",
      },
      {
        icon: "layout",
        title: "Easy to Update",
        description: "Admin panel on the Standard plan, so you can change content without coding.",
      },
    ],
  },
  // Dummy sample websites (no real client, no brand names), one per industry.
  // Images live in public/images/ad-landing/work. Replace them with real work
  // from the admin editor ("Our work" → My own samples) if wanted.
  portfolio: {
    title: "Websites We Build",
    subtitle: "From clinics to colleges, we design websites for businesses across 20+ industries.",
    items: [
      { title: "Hospital & Clinic Website", tag: "Healthcare", image: "/images/ad-landing/work/clinic-website.webp" },
      { title: "School & College Website", tag: "Education", image: "/images/ad-landing/work/school-website.webp" },
      { title: "Real Estate Website", tag: "Real Estate", image: "/images/ad-landing/work/real-estate-website.webp" },
      { title: "Online Store", tag: "E-commerce", image: "/images/ad-landing/work/online-store.webp" },
      { title: "Ticket Booking Portal", tag: "Events", image: "/images/ad-landing/work/booking-portal.webp" },
      { title: "Corporate Website", tag: "Business", image: "/images/ad-landing/work/corporate-website.webp" },
    ],
  },
  packages: {
    title: "Simple, Transparent Pricing",
    subtitle: "Pick a starting point. We'll fine-tune it to your needs on the call.",
    note: "One-time payment. GST extra. Domain & hosting can be added.",
    items: [
      {
        name: "Basic",
        price: "₹16,000",
        bestFor: "Startups and small businesses",
        features: [
          "5–7 custom designed pages",
          "100% mobile responsive",
          "Contact form with email alerts",
          "WhatsApp chat integration",
          "Basic on-page SEO",
          "Fast loading speed",
        ],
      },
      {
        name: "Standard",
        price: "₹40,000",
        bestFor: "Growing businesses",
        featured: true,
        features: [
          "10–15 premium pages",
          "Admin panel to edit content",
          "Custom UI/UX for your brand",
          "Full SEO setup + blog",
          "Google Maps & Analytics",
          "Lead generation pop-ups",
        ],
      },
      {
        name: "Premium",
        price: "₹1,20,000",
        bestFor: "E-commerce and large portals",
        features: [
          "Full e-commerce setup",
          "Payment gateway (Razorpay/Paytm/Stripe)",
          "Inventory & order management",
          "CRM integration",
          "Automated invoices",
          "6 months premium support",
        ],
      },
    ],
  },
  process: {
    title: "From Call to Launch in 4 Simple Steps",
    subtitle: "A clear process, with you in the loop at every step.",
    steps: [
      {
        title: "Free Consultation",
        description: "We understand your business, your customers and what the website must do.",
      },
      {
        title: "Design Preview",
        description: "You see the homepage design first and give feedback before we build.",
      },
      {
        title: "Development",
        description: "We build every page, mobile-ready, fast and SEO-friendly.",
      },
      {
        title: "Launch & Support",
        description: "We put your site live, test everything, and stay with you after launch.",
      },
    ],
  },
  whyUs: {
    title: "Why Businesses Choose Fillip",
    subtitle: "13+ years of building websites that work for real businesses.",
    items: [
      {
        icon: "badgeCheck",
        title: "13+ Years of Experience",
        description: "1000+ projects delivered for businesses, hospitals, colleges and government bodies.",
      },
      {
        icon: "users",
        title: "One Dedicated Manager",
        description: "One point of contact who knows your project, from first call to launch.",
      },
      {
        icon: "trendingUp",
        title: "Marketing Under One Roof",
        description: "SEO, social media and ads by the same team when you're ready to grow.",
      },
      {
        icon: "headphones",
        title: "Support After Launch",
        description: "We don't disappear after go-live. Changes and fixes are a call away.",
      },
    ],
  },
  faq: [
    {
      question: "How much does a website cost?",
      answer:
        "Business websites start at ₹16,000 for 5–7 pages. The final price depends on the number of pages and features. We share an exact quote after the free consultation.",
    },
    {
      question: "How long does it take to build my website?",
      answer:
        "A basic business website usually takes 2–3 weeks. Larger sites and online stores take longer. We give you a timeline before we start.",
    },
    {
      question: "Will my website work on mobile phones?",
      answer: "Yes. Every website we build is fully responsive and tested on mobiles, tablets and desktops.",
    },
    {
      question: "Can I update the website myself?",
      answer:
        "Yes. The Standard and Premium plans include an admin panel, so you can change text, images and blog posts without coding.",
    },
    {
      question: "Do you provide domain and hosting?",
      answer: "Yes, we can set up the domain, hosting and SSL for you, or use the ones you already have.",
    },
  ],
  finalCta: {
    title: "Ready for a Website That Works as Hard as You Do?",
    subtitle: "Book a free consultation. No obligation, just a clear plan and price for your website.",
    button: "Get a Free Consultation",
  },
  sections: {
    a: ["logos", "benefits", "portfolio", "packages", "process", "whyUs", "testimonials", "faq", "finalCta"],
    b: ["logos", "benefits", "portfolio", "stats", "testimonials", "faq", "finalCta"],
  },
};

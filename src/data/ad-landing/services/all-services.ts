import type { AdServiceContent } from "../types";

/**
 * All Services: one page for every service Fillip offers. For broad ads
 * ("IT company", "digital agency") where the visitor hasn't picked a service.
 *
 * Starting prices are copied from the quote calculator (src/data/pricing.ts).
 *
 * PLACEHOLDER items to replace before going live are marked below.
 */
export const allServices: AdServiceContent = {
  key: "all-services",
  name: "All Services",
  fallbackUrl: "/services",
  theme: {
    primary: "#C2410C",
    primaryDark: "#9A3412",
    accent: "#FACC15",
    tint: "#FFF7ED",
  },
  seo: {
    title: "Websites, Apps, Marketing & AI | Fillip Technologies",
    description:
      "Website development, mobile apps, custom software, digital marketing and AI solutions from one team. 13+ years, 1000+ projects. Get a free consultation.",
  },
  hero: {
    badge: "Complete Digital Solutions",
    title: "Everything Your Business Needs to",
    highlight: "Grow Online",
    subtitle:
      "Websites, mobile apps, software, digital marketing and AI, all from one experienced team. No juggling agencies, one partner who knows your business.",
    bullets: [
      "Websites & mobile apps",
      "SEO, social media & ads",
      "CRM, ERP & custom software",
      "AI chatbots & automation",
    ],
    primaryCta: "Get a Free Consultation",
  },
  // No offer: this page covers services with very different prices. The
  // starting prices are in the packages section instead.
  form: {
    title: "Tell Us What You Need",
    subtitle: "Share a few details and our team will call you with the right solution and a clear quote.",
    needLabel: "What are you looking for?",
    needOptions: [
      "Website / e-commerce store",
      "Mobile app",
      "Digital marketing (SEO, social, ads)",
      "Custom software / CRM / ERP",
      "AI chatbot / automation",
      "Logo & branding",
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
    title: "One Partner for Your Entire Digital Journey",
    subtitle: "Start with what you need today. Add the rest when you're ready, with the same team.",
    items: [
      {
        icon: "layout",
        title: "Websites & E-commerce",
        description: "Fast, mobile-friendly business websites and online stores built to bring enquiries.",
      },
      {
        icon: "smartphone",
        title: "Mobile Apps",
        description: "Android, iOS and cross-platform apps with smooth design and a solid backend.",
      },
      {
        icon: "megaphone",
        title: "Digital Marketing",
        description: "SEO, social media management, and Google & Meta ads focused on leads.",
      },
      {
        icon: "barChart",
        title: "Software, CRM & ERP",
        description: "Custom software, dashboards and CRMs that automate how your business runs.",
      },
      {
        icon: "sparkles",
        title: "AI & Automation",
        description: "AI chatbots for your website and WhatsApp, plus workflow automation.",
      },
      {
        icon: "palette",
        title: "Branding & Design",
        description: "Logos, brand identity, UI/UX and creatives that make you look professional.",
      },
    ],
  },
  // Dummy sample websites (no real client, no brand names) plus the site's own
  // marketing visuals. Images live in public/images/ad-landing/work.
  portfolio: {
    title: "What We Build",
    subtitle: "A few of the things we design and develop for businesses across 20+ industries.",
    items: [
      { title: "Business Website", tag: "Website", image: "/images/ad-landing/work/corporate-website.webp" },
      { title: "Online Store", tag: "E-commerce", image: "/images/ad-landing/work/online-store.webp" },
      { title: "Hospital & Clinic Website", tag: "Healthcare", image: "/images/ad-landing/work/clinic-website.webp" },
      { title: "Ticket Booking Portal", tag: "Web App", image: "/images/ad-landing/work/booking-portal.webp" },
      { title: "Meta & Google Ad Campaigns", tag: "Digital Marketing", image: "/images/ad-landing/work/ad-campaign-launch.webp" },
      { title: "Growth Reports", tag: "Analytics", image: "/images/ad-landing/work/growth-dashboard.webp" },
    ],
  },
  packages: {
    title: "Clear Starting Prices",
    subtitle: "Every business is different. These are starting points; you get an exact quote after a free call.",
    note: "GST extra. Ad spend extra for marketing plans.",
    items: [
      {
        name: "Website",
        priceLabel: "Starting at",
        price: "₹16,000",
        bestFor: "One-time · business websites",
        featured: true,
        features: [
          "5–7 custom designed pages",
          "100% mobile responsive",
          "WhatsApp & enquiry forms",
          "Basic on-page SEO",
          "E-commerce plans available",
        ],
      },
      {
        name: "Digital Marketing",
        priceLabel: "Starting at",
        price: "₹12,000",
        per: "/month",
        bestFor: "SEO, social media or ads",
        features: [
          "SEO from ₹12,000/month",
          "Social media from ₹16,000/month",
          "Ads management from ₹24,000/month",
          "Monthly performance report",
        ],
      },
      {
        name: "Software & Apps",
        priceLabel: "Starting at",
        price: "₹2,00,000",
        bestFor: "One-time · custom builds",
        features: [
          "Custom CRM / ERP",
          "Automated workflows",
          "API integrations",
          "Android & iOS apps",
        ],
      },
    ],
  },
  process: {
    title: "How We Work With You",
    subtitle: "One process for every project, with you in the loop at each step.",
    steps: [
      {
        title: "Free Consultation",
        description: "We understand your business and what you want to achieve.",
      },
      {
        title: "Plan & Quote",
        description: "You get a clear plan, timeline and fixed quote before we start.",
      },
      {
        title: "Design & Build",
        description: "Our team designs and builds, sharing progress with you along the way.",
      },
      {
        title: "Launch & Grow",
        description: "We launch, support you after go-live, and help you grow further.",
      },
    ],
  },
  whyUs: {
    title: "Why Businesses Choose Fillip",
    subtitle: "13+ years of turning ideas into working websites, apps and campaigns.",
    items: [
      {
        icon: "badgeCheck",
        title: "13+ Years of Experience",
        description: "1000+ projects for businesses, hospitals, colleges and government bodies.",
      },
      {
        icon: "layout",
        title: "Everything Under One Roof",
        description: "Design, development, marketing and AI from one team, so nothing gets lost.",
      },
      {
        icon: "users",
        title: "Dedicated Manager",
        description: "One point of contact who knows your project from start to finish.",
      },
      {
        icon: "headphones",
        title: "Support After Launch",
        description: "We stay with you after go-live for changes, fixes and growth.",
      },
    ],
  },
  faq: [
    {
      question: "What services do you offer?",
      answer:
        "Website and e-commerce development, mobile apps, custom software (CRM, ERP, dashboards), SEO, social media, Google & Meta ads, branding and design, AI chatbots and automation, and business solutions like WhatsApp Business API and bulk SMS.",
    },
    {
      question: "How much will my project cost?",
      answer:
        "Websites start at ₹16,000, marketing plans at ₹12,000/month and custom software at ₹2,00,000. We share an exact quote after understanding your needs on a free call.",
    },
    {
      question: "Can you handle both development and marketing?",
      answer:
        "Yes. Many clients start with a website and then add SEO, social media or ads with the same team, which keeps everything consistent.",
    },
    {
      question: "Do you work with businesses outside Patna?",
      answer: "Yes. We work with clients across India over calls, video meetings and WhatsApp.",
    },
    {
      question: "Do you provide support after the project is delivered?",
      answer: "Yes. Every project includes support after launch, and maintenance plans are available.",
    },
  ],
  finalCta: {
    title: "Let's Build What Your Business Needs Next",
    subtitle: "Tell us your idea. We'll call you with a clear plan and price. No obligation.",
    button: "Get a Free Consultation",
  },
  sections: {
    a: ["logos", "benefits", "portfolio", "packages", "process", "whyUs", "testimonials", "faq", "finalCta"],
    b: ["logos", "stats", "benefits", "portfolio", "packages", "testimonials", "faq", "finalCta"],
  },
};

import type { AdServiceContent } from "../types";

/**
 * Digital Marketing: content for its ad landing pages.
 *
 * Package prices and features are copied from the quote calculator
 * (src/data/pricing.ts: SEO Basic, Social Media Growth, Performance Ads).
 *
 * PLACEHOLDER items to replace before going live are marked below.
 */
export const digitalMarketing: AdServiceContent = {
  key: "digital-marketing",
  name: "Digital Marketing",
  fallbackUrl: "/digital-marketing-company-in-patna",
  theme: {
    primary: "#6D28D9",
    primaryDark: "#4C1D95",
    accent: "#F59E0B",
    tint: "#F5F3FF",
  },
  seo: {
    title: "Digital Marketing That Brings Leads | Fillip Technologies",
    description:
      "Social media management, Google & Meta ads and SEO from Fillip Technologies. More visibility, more enquiries, more customers. Get a free growth plan.",
  },
  hero: {
    badge: "Digital Marketing Agency",
    title: "Get More Leads and Customers",
    highlight: "From Social Media & Google",
    subtitle:
      "Social media management, Google & Meta ads and SEO, run by one team that reports on what matters: enquiries and sales.",
    bullets: [
      "Social media posts & reels",
      "Google & Meta ads management",
      "SEO & Google Business Profile",
      "Monthly performance report",
    ],
    primaryCta: "Get My Free Growth Plan",
  },
  // PLACEHOLDER offer: the Social Media Growth price from pricing.ts.
  offer: {
    label: "Plans starting at",
    price: "₹16,000",
    per: "/month",
    note: "Ad spend extra · GST extra",
  },
  form: {
    title: "Get a Free Growth Plan",
    subtitle: "Tell us about your business and we'll call you with a plan to get more leads.",
    needLabel: "What do you need help with?",
    needOptions: [
      "Social media management",
      "Google / Meta ads",
      "SEO (rank on Google)",
      "Complete digital marketing",
      "Not sure yet",
    ],
    submitLabel: "Get My Free Growth Plan",
  },
  stats: [
    { value: "13+", label: "Years of experience" },
    { value: "1000+", label: "Projects delivered" },
    { value: "20+", label: "Industries served" },
    { value: "4.9/5", label: "Average client rating" },
  ],
  benefits: {
    title: "One Team for All Your Marketing",
    subtitle: "Everything you need to be seen, trusted and chosen online.",
    items: [
      {
        icon: "megaphone",
        title: "Social Media Management",
        description: "Custom posts, reels and stories on Facebook and Instagram, every week.",
      },
      {
        icon: "target",
        title: "Google & Meta Ads",
        description: "Campaigns built to bring enquiries, with pixel and conversion tracking set up.",
      },
      {
        icon: "search",
        title: "SEO",
        description: "Rank for the searches your customers make, with audits, content and backlinks.",
      },
      {
        icon: "palette",
        title: "Creative Design",
        description: "Scroll-stopping graphics and videos that match your brand.",
      },
      {
        icon: "users",
        title: "Community Engagement",
        description: "We reply to comments and DMs so no potential customer is left waiting.",
      },
      {
        icon: "barChart",
        title: "Monthly Reports",
        description: "Clear reports on reach, leads and cost per lead, not vanity numbers.",
      },
    ],
  },
  // Visuals of how campaigns are run (from the site's own marketing images),
  // not client results: swap in real campaign creatives from the admin editor
  // once they're available. Images live in public/images/ad-landing/work.
  portfolio: {
    title: "How We Grow Your Brand",
    subtitle: "Research, creatives, ad campaigns and clear reports, all handled by one team.",
    items: [
      { title: "Meta & Google Ad Campaigns", tag: "Paid Ads", image: "/images/ad-landing/work/ad-campaign-launch.webp" },
      { title: "Audience Research", tag: "Strategy", image: "/images/ad-landing/work/audience-research.webp" },
      { title: "Social Media Creatives", tag: "Creative", image: "/images/ad-landing/work/social-media-creative.webp" },
      { title: "Social Media Management", tag: "Social Media", image: "/images/ad-landing/work/social-media-management.webp" },
      { title: "Google Business Profile", tag: "Local SEO", image: "/images/ad-landing/work/google-business-profile.webp" },
      { title: "Growth Reports", tag: "Reporting", image: "/images/ad-landing/work/growth-dashboard.webp" },
    ],
  },
  packages: {
    title: "Plans That Fit Your Goals",
    subtitle: "Start with one channel or combine them. We'll recommend the right mix on the call.",
    note: "Billed monthly. Ad spend and GST extra.",
    items: [
      {
        name: "SEO",
        price: "₹12,000",
        per: "/month",
        bestFor: "Rank for 10–15 target keywords",
        features: [
          "Website audit & error fixes",
          "Competitor analysis",
          "Meta & header tag optimisation",
          "4 blog posts every month",
          "10 quality backlinks every month",
        ],
      },
      {
        name: "Social Media Growth",
        price: "₹16,000",
        per: "/month",
        bestFor: "Facebook & Instagram",
        featured: true,
        features: [
          "15–20 custom posts + 6 reels",
          "Hashtag & trend research",
          "Profile optimisation",
          "Comment & DM engagement",
          "Monthly report",
        ],
      },
      {
        name: "Ads Management",
        price: "₹24,000",
        per: "/month",
        bestFor: "Google Ads + Meta Ads",
        features: [
          "Pixel & Conversion API setup",
          "A/B testing of ad creatives",
          "Remarketing campaigns",
          "Monthly ROI & conversion analysis",
        ],
      },
    ],
  },
  process: {
    title: "How We Grow Your Business",
    subtitle: "A simple plan, executed every month, measured every week.",
    steps: [
      {
        title: "Free Growth Audit",
        description: "We review your current presence, competitors and goals.",
      },
      {
        title: "Strategy & Plan",
        description: "You get a clear plan: channels, content calendar and budget.",
      },
      {
        title: "Launch Campaigns",
        description: "Our team creates the content and runs the posts and ads.",
      },
      {
        title: "Report & Improve",
        description: "Monthly reports on leads and cost, and we improve what works.",
      },
    ],
  },
  whyUs: {
    title: "Why Businesses Choose Fillip",
    subtitle: "Marketing run by a team that also builds websites and apps, so nothing gets lost between agencies.",
    items: [
      {
        icon: "badgeCheck",
        title: "13+ Years of Experience",
        description: "1000+ projects for businesses, hospitals, colleges and government bodies.",
      },
      {
        icon: "target",
        title: "Focused on Leads",
        description: "We measure success in enquiries and sales, not just likes.",
      },
      {
        icon: "users",
        title: "Dedicated Account Manager",
        description: "One person who knows your business and answers your calls.",
      },
      {
        icon: "barChart",
        title: "Real-Time Reporting",
        description: "See where every rupee goes and what it brought back.",
      },
    ],
  },
  faq: [
    {
      question: "How much does digital marketing cost?",
      answer:
        "Plans start at ₹12,000/month for SEO and ₹16,000/month for social media. Ad spend is paid separately to Google or Meta. We recommend a plan after the free call.",
    },
    {
      question: "How soon will I see results?",
      answer:
        "Ads can bring enquiries within the first weeks. Social media and SEO build steadily over 2–3 months. We share reports every month so you can see the progress.",
    },
    {
      question: "Is ad spend included in the price?",
      answer:
        "No. Our fee covers strategy, creatives and campaign management. Ad spend is paid directly to Google or Meta, and you decide the budget.",
    },
    {
      question: "Do I have to sign a long contract?",
      answer: "Plans are billed monthly. We'll explain the terms clearly on the call before you start.",
    },
    {
      question: "Which platforms do you manage?",
      answer:
        "Facebook, Instagram, Google Search, Google Business Profile and LinkedIn. We'll suggest the ones where your customers are.",
    },
  ],
  finalCta: {
    title: "Let's Get Your Phone Ringing",
    subtitle: "Get a free growth plan for your business. No obligation, just a clear plan and price.",
    button: "Get My Free Growth Plan",
  },
  sections: {
    a: ["logos", "benefits", "packages", "process", "portfolio", "whyUs", "testimonials", "faq", "finalCta"],
    b: ["logos", "stats", "benefits", "portfolio", "packages", "testimonials", "faq", "finalCta"],
  },
};

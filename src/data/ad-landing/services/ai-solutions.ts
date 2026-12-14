import type { AdServiceContent } from "../types";

/**
 * AI Solutions: AI chatbots, WhatsApp bots, AI agents, GPT integration and
 * workflow automation. Content follows the site's AI & Automation pages
 * (src/data/services/ai-automation).
 *
 * There is no AI price list yet, so this page runs as a free-consultation
 * page: no offer and no packages section.
 *
 * PLACEHOLDER items to replace before going live are marked below.
 */
export const aiSolutions: AdServiceContent = {
  key: "ai-solutions",
  name: "AI Solutions",
  fallbackUrl: "/aichatbots",
  theme: {
    primary: "#0E7490",
    primaryDark: "#164E63",
    accent: "#22D3EE",
    tint: "#ECFEFF",
  },
  seo: {
    title: "AI Chatbots & Automation for Business | Fillip Technologies",
    description:
      "AI chatbots for your website and WhatsApp, AI agents and workflow automation from Fillip Technologies. Reply to every customer instantly. Book a free AI consultation.",
  },
  hero: {
    badge: "AI Chatbots & Automation",
    title: "Reply to Every Customer Instantly,",
    highlight: "24/7 With AI",
    subtitle:
      "AI chatbots and automation that answer questions, capture leads and book appointments on your website and WhatsApp, trained on your business.",
    bullets: [
      "Answers customers 24/7",
      "Captures & qualifies leads",
      "Works on website & WhatsApp",
      "Connects to your CRM",
    ],
    primaryCta: "Book a Free AI Consultation",
  },
  form: {
    title: "Book a Free AI Consultation",
    subtitle: "Tell us what you want to automate and our AI team will call you with ideas and a plan.",
    needLabel: "What do you want to automate?",
    needOptions: [
      "Website chatbot",
      "WhatsApp chatbot",
      "Lead qualification & follow-up",
      "Customer support",
      "Workflow / process automation",
      "Not sure yet",
    ],
    submitLabel: "Book My Free Consultation",
  },
  stats: [
    { value: "24/7", label: "Instant replies to customers" },
    { value: "13+", label: "Years of experience" },
    { value: "1000+", label: "Projects delivered" },
    { value: "20+", label: "Industries served" },
  ],
  benefits: {
    title: "AI That Works Like Your Best Team Member",
    subtitle: "Built around your business, trained on your data, connected to the tools you already use.",
    items: [
      {
        icon: "message",
        title: "AI Chatbots",
        description: "Answer questions, capture leads and book appointments on your website, any time of day.",
      },
      {
        icon: "smartphone",
        title: "WhatsApp Automation",
        description: "An AI assistant on WhatsApp Business that replies instantly and hands over to your team.",
      },
      {
        icon: "target",
        title: "Lead Qualification",
        description: "AI asks the right questions, scores leads and sends the best ones straight to sales.",
      },
      {
        icon: "sparkles",
        title: "AI Agents",
        description: "Agents that use your data and tools to complete multi-step tasks, with human approval.",
      },
      {
        icon: "zap",
        title: "Workflow Automation",
        description: "Automate approvals, notifications, data entry and handoffs across your tools.",
      },
      {
        icon: "search",
        title: "GPT Integration",
        description: "Add AI search, summaries and writing help inside your website or software.",
      },
    ],
  },
  // PLACEHOLDER: example use cases drawn as chat mockups. Replace with real
  // screenshots (set `image`) once client chatbots can be shown.
  portfolio: {
    title: "AI Assistants for Every Business",
    subtitle: "Examples of what an AI assistant can handle for you.",
    items: [
      { title: "Lead Qualification Bot", tag: "Website", mockup: "chat" },
      { title: "Appointment Booking", tag: "Healthcare", mockup: "chat" },
      { title: "WhatsApp Support Bot", tag: "WhatsApp", mockup: "chat" },
      { title: "Admission Enquiry Assistant", tag: "Education", mockup: "chat" },
      { title: "Order Status Assistant", tag: "E-commerce", mockup: "chat" },
      { title: "Internal Knowledge Assistant", tag: "Teams", mockup: "chat" },
    ],
  },
  process: {
    title: "From Idea to Live AI in 4 Steps",
    subtitle: "Practical AI, built around how your business already works.",
    steps: [
      {
        title: "Free AI Consultation",
        description: "We find where AI can save time or bring more leads for you.",
      },
      {
        title: "Design the Flow",
        description: "We plan the conversations, questions and actions with your team.",
      },
      {
        title: "Train & Connect",
        description: "We train the AI on your business and connect it to your website, WhatsApp and CRM.",
      },
      {
        title: "Launch & Improve",
        description: "We go live, review real conversations and keep improving the answers.",
      },
    ],
  },
  whyUs: {
    title: "Why Choose Fillip for AI",
    subtitle: "AI built by a team that has shipped software for 13+ years.",
    items: [
      {
        icon: "shield",
        title: "Your Data, Secure",
        description: "Your business data is handled securely and used only for your assistant.",
      },
      {
        icon: "layout",
        title: "Built Around Your Workflow",
        description: "No generic bot. The AI follows your process, tone and rules.",
      },
      {
        icon: "users",
        title: "Human Handover",
        description: "When a customer needs a person, the AI passes the chat to your team.",
      },
      {
        icon: "badgeCheck",
        title: "13+ Years of Software",
        description: "1000+ projects delivered, so your AI connects cleanly to real systems.",
      },
    ],
  },
  faq: [
    {
      question: "What can an AI chatbot do for my business?",
      answer:
        "It can answer common questions, capture and qualify leads, book appointments, share product details and hand over to your team, on your website and WhatsApp, 24/7.",
    },
    {
      question: "How much does an AI chatbot cost?",
      answer:
        "It depends on what the AI needs to do and which tools it connects to. After a free consultation we share a clear, fixed quote.",
    },
    {
      question: "Will it work on WhatsApp?",
      answer: "Yes. We can connect the AI assistant to WhatsApp Business so it replies to customers there too.",
    },
    {
      question: "Can it reply in more than one language?",
      answer: "Yes. The assistant can be set up for multiple languages, based on what your customers use.",
    },
    {
      question: "Is my business data safe?",
      answer:
        "Yes. Your data is handled securely and used only to power your assistant. We explain exactly how data is stored before we start.",
    },
  ],
  finalCta: {
    title: "Never Miss a Customer Again",
    subtitle: "Book a free AI consultation and see what you can automate in your business.",
    button: "Book a Free AI Consultation",
  },
  sections: {
    a: ["logos", "benefits", "portfolio", "process", "whyUs", "testimonials", "faq", "finalCta"],
    b: ["logos", "benefits", "portfolio", "stats", "testimonials", "faq", "finalCta"],
  },
};

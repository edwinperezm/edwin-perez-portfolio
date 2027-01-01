export const designer = {
  name: "Edwin Pérez",
  wordmark: "edwinpérez",
  role: "Product designer",
  location: "Puerto Rico",
  region: "Puerto Rico · Beyond",
  email: "edwinoperez@icloud.com",
  phone: "(787) 341-5402",
  phoneHref: "tel:+17873415402",
  linkedin: "https://www.linkedin.com/in/edwinoperez/",
  linkedinLabel: "linkedin.com/in/edwinoperez",
  availability: "Open for select collaborations",
  calendar: "https://cal.com/edwinperez",
  calendarEmbed: "edwinperez/30min",
  studio: "Win Collective",
  employer: "WorkSimpli",
} as const;

export type CategoryId = "product" | "systems" | "brand";

export const filters = [
  { id: "all", label: "All" },
  { id: "product", label: "Product" },
  { id: "systems", label: "Systems" },
  { id: "brand", label: "Brand" },
] as const;

export type FilterId = (typeof filters)[number]["id"];

export type ProjectSpan = "5" | "6" | "7";
export type ProjectAspect = "portrait" | "square" | "wide";

export type ProjectStat = {
  value: string;
  label: string;
};

export type Project = {
  slug: string;
  title: string;
  year: string;
  category: CategoryId;
  categoryLabel: string;
  client: string;
  role: string;
  team: string;
  image: string;
  alt: string;
  description: string;
  problem: string;
  approach: readonly string[];
  /** Short, honest shipping status — rendered in the case-study meta dl. */
  outcome: string;
  /** Closing narrative — rendered under "What it became". */
  result: string;
  /** Artifact image paths; rendered as a 2-col grid when populated. */
  gallery?: string[];
  stats: readonly ProjectStat[];
  span: ProjectSpan;
  aspect: ProjectAspect;
};

export const projects: Project[] = [
  {
    slug: "pdf-editor",
    title: "PDF Editor Rebirth",
    year: "2025",
    category: "product",
    categoryLabel: "Product · WorkSimpli",
    client: "WorkSimpli / PDFSimpli",
    role: "Product vision · design system",
    team: "Product, engineering, brand, leadership",
    image: "/images/pdf-editor.jpg",
    alt: "Studio still life of a laptop showing a document editor beside printed pages, a cobalt cup, and a yellow marker",
    description:
      "Product vision and functional prototyping across 175 source files and 50+ editor modules. Owned the WorkSimpli / PDFSimpli design system and selected rebrand direction.",
    problem:
      "A mature PDF editor had grown module by module until the system, the product story, and the craft no longer held together. The brief was a rebirth — not a reskin.",
    approach: [
      "Set product vision and led functional prototyping in Figma Make.",
      "Worked across 175 source files and 50+ editor modules with engineering and product.",
      "Owned the WorkSimpli / PDFSimpli design system end to end.",
      "Selected the rebrand direction that the product now ships under.",
    ],
    outcome: "Live — powers PDFSimpli’s web editor.",
    result:
      "A single system and a coherent product story — editor, identity, and handoff moving as one instead of fifty separate decisions.",
    gallery: [],
    stats: [
      { value: "175", label: "Source files" },
      { value: "50+", label: "Editor modules" },
      { value: "1", label: "Design system" },
    ],
    span: "7",
    aspect: "wide",
  },
  {
    slug: "chatsimpli",
    title: "ChatSimpli",
    year: "2025",
    category: "product",
    categoryLabel: "Product · WorkSimpli",
    client: "WorkSimpli",
    role: "Concept · functional POC",
    team: "Product, engineering, AI research, leadership",
    image: "/images/chatsimpli.jpg",
    alt: "Cyan studio still life of a smartphone with a two-bubble chat interface beside geometric objects",
    description:
      "Original concept and functional POC. Shaped the wider AI ecosystem — writing, music, signing, résumés — into development-ready experiences.",
    problem:
      "AI features were arriving faster than a point of view. The work needed an original concept that could hold a family of tools, not a chat skin.",
    approach: [
      "Created the original ChatSimpli concept and a functional proof of concept.",
      "Shaped AI Music Generator, WriteSimpli, and SignSimpli B2B as related products.",
      "Carried ResumeBuild and Collage Maker to development-ready experiences.",
      "Kept each tool specific instead of collapsing everything into one generic assistant.",
    ],
    outcome: "Live — anchor of WorkSimpli’s AI family.",
    result:
      "An AI family with a clear origin story — concept, POC, and sibling products ready for engineering.",
    gallery: [],
    stats: [
      { value: "POC", label: "Original concept" },
      { value: "6+", label: "AI surfaces" },
      { value: "B2B", label: "SignSimpli included" },
    ],
    span: "6",
    aspect: "square",
  },
  {
    slug: "quickwerx",
    title: "QuickWerx",
    year: "2024",
    category: "product",
    categoryLabel: "Product · WorkSimpli",
    client: "WorkSimpli",
    role: "Lead product & identity",
    team: "Product, engineering, marketing, leadership",
    image: "/images/quickwerx.jpg",
    alt: "Colorful studio kit with a tablet dashboard, coral and teal boxes, a tote, and enamel pins",
    description:
      "Led the second-brand platform from zero through identity, design system, responsive behavior, and 34 documented workstreams — acquisition to cover letters.",
    problem:
      "A second brand needed to exist as a real product, not a theme. Identity, system, and every core flow had to be invented together and still feel native to the family.",
    approach: [
      "Built the brand from zero: name-adjacent identity, system, and responsive behavior.",
      "Documented 34 workstreams spanning acquisition, accounts, and dashboards.",
      "Designed PDF tools, forms, résumé, and cover-letter flows as one platform.",
      "Partnered with product and engineering so the system could scale past launch.",
    ],
    outcome: "Live — shipped as WorkSimpli’s second brand.",
    result:
      "A second-brand platform with a complete identity, a living system, and a documented path from first visit to finished documents.",
    gallery: [],
    stats: [
      { value: "34", label: "Workstreams" },
      { value: "0→1", label: "Brand to product" },
      { value: "Full", label: "Responsive system" },
    ],
    span: "5",
    aspect: "square",
  },
  {
    slug: "zitebuilder",
    title: "ZiteBuilder",
    year: "2025",
    category: "systems",
    categoryLabel: "Systems · WorkSimpli",
    client: "WorkSimpli",
    role: "Lead product design",
    team: "Product, engineering",
    image: "/images/zitebuilder.jpg",
    alt: "Lime and charcoal studio set with an iPad showing a visual page builder and printed wireframes",
    description:
      "Foundational design system and product decisions through the platform’s ongoing evolution — structure first, then every surface that follows.",
    problem:
      "A website builder only works if the system is honest. Foundations had to be decided early enough that every later surface could inherit them.",
    approach: [
      "Established the foundational design system and core product decisions.",
      "Designed structure first — types, spacing, components — then the builder surfaces.",
      "Stayed with the platform through ongoing evolution instead of a one-shot launch.",
      "Kept engineering handoff tight so the system survived implementation.",
    ],
    outcome: "Live — evolving with the ResumeBuild platform.",
    result:
      "A builder that can keep growing because the system was designed to be extended, not patched.",
    gallery: [],
    stats: [
      { value: "Kit", label: "Foundational system" },
      { value: "Lead", label: "Product design" },
      { value: "Live", label: "Ongoing evolution" },
    ],
    span: "5",
    aspect: "portrait",
  },
  {
    slug: "legalsimpli",
    title: "LegalSimpli",
    year: "2024",
    category: "product",
    categoryLabel: "Product · WorkSimpli",
    client: "WorkSimpli",
    role: "IA · high-stakes flows",
    team: "Product, engineering, legal, finance",
    image: "/images/legalsimpli.jpg",
    alt: "Warm studio still life of manila folders, a wax seal, a fountain pen, and a tablet with a sparse document form",
    description:
      "Information architecture, funnels, and high-stakes flows across legal documents, subscriptions, billing, refunds, permissions, and validation.",
    problem:
      "Legal documents, money, and permissions do not forgive unclear architecture. The product needed progressive disclosure without hiding the stakes.",
    approach: [
      "Led information architecture, funnels, and progressive disclosure.",
      "Designed high-stakes workflows across legal documents and subscriptions.",
      "Mapped billing, refunds, permissions, filters, and validation as one system.",
      "Extended the same rigor to related CRMSimpli surfaces.",
    ],
    outcome: "Live — powers LegalSimpli’s legal workflows.",
    result:
      "Flows that can carry legal and financial weight — structured, reviewable, and clear at every step.",
    gallery: [],
    stats: [
      { value: "IA", label: "Architecture first" },
      { value: "High-stakes", label: "Legal + billing" },
      { value: "CRM", label: "Related surfaces" },
    ],
    span: "7",
    aspect: "wide",
  },
  {
    slug: "win-collective",
    title: "Win Collective",
    year: "2016–Now",
    category: "brand",
    categoryLabel: "Brand · Win Collective",
    client: "Independent practice",
    role: "Product & brand designer",
    team: "Independent — direct with founders and client teams",
    image: "/images/win-collective.jpg",
    alt: "Tropical studio still life with a cobalt bag, terracotta bottle, cream box, and a plant in sunlight",
    description:
      "Independent practice for brand systems, responsive sites, and conversion-oriented experiences across Puerto Rico and the continental United States.",
    problem:
      "Independent brands needed more than a logo. They needed systems, sites, and conversion paths that could live past the launch week.",
    approach: [
      "Lead brand systems, responsive sites, and product UI as one practice.",
      "Design conversion-oriented experiences, not isolated campaign pages.",
      "Work with brands across Puerto Rico and the continental United States.",
      "Keep the studio running in parallel with in-house product work since 2016.",
    ],
    outcome: "Ongoing independent practice.",
    result:
      "A decade of independent practice — systems and sites for brands that needed to look considered and still perform.",
    gallery: [],
    stats: [
      { value: "2016", label: "Practice opened" },
      { value: "PR + US", label: "Clients" },
      { value: "Brand", label: "Systems + sites" },
    ],
    span: "6",
    aspect: "portrait",
  },
];

export const navItems = [
  { href: "#work", label: "Work", id: "work" },
  { href: "#about", label: "About", id: "about" },
  { href: "#practice", label: "Practice", id: "practice" },
  { href: "#contact", label: "Contact", id: "contact" },
] as const;

export const disciplines = [
  {
    index: "01",
    title: "Product",
    items: [
      "Product strategy",
      "UX / UI design",
      "Interaction design",
      "Growth UX",
      "Complex workflows",
    ],
  },
  {
    index: "02",
    title: "Systems",
    items: [
      "Design systems",
      "Functional prototyping",
      "User flows",
      "Responsive behavior",
      "Engineering handoff",
    ],
  },
  {
    index: "03",
    title: "Delivery",
    items: [
      "User research",
      "Usability testing",
      "Product collaboration",
      "Design QA",
      "Brand systems",
    ],
  },
] as const;

export const tools = [
  "Figma",
  "Figma Make",
  "FigJam",
  "Adobe CC",
  "HTML / CSS / JS",
  "VS Code",
  "Lottie",
] as const;

export const stats = [
  { value: "2016", label: "Independent practice" },
  { value: "2023—", label: "WorkSimpli product" },
  { value: "ES · EN", label: "Native · fluent" },
  { value: "PR", label: "Based in Puerto Rico" },
] as const;

export const experience = [
  {
    org: "WorkSimpli Software",
    role: "UX/UI Designer — Product Design",
    dates: "Sep 2023 — Present",
    place: "Puerto Rico",
    summary:
      "Lead UX/UI across a multi-product B2C SaaS ecosystem, partnering with product, engineering, marketing, and leadership from concept through implementation.",
  },
  {
    org: "Win Collective",
    role: "Freelance Product & Brand Designer",
    dates: "Aug 2016 — Present",
    place: "Puerto Rico",
    summary:
      "Lead brand systems, responsive sites, product UI, and conversion-oriented experiences for brands across Puerto Rico and the continental United States.",
  },
  {
    org: "Promo Express",
    role: "Lead Graphic Designer",
    dates: "Jan 2019 — Sep 2023",
    place: "Puerto Rico",
    summary:
      "Led print and digital delivery, mentored one designer, and reduced production delivery time by 25%.",
  },
  {
    org: "Herrero Graphic Printing",
    role: "Graphic Designer",
    dates: "Jul 2018 — Jan 2019",
    place: "Puerto Rico",
    summary:
      "Produced print and digital assets while streamlining design-to-production workflows for faster, more consistent delivery.",
  },
] as const;

export const education = [
  {
    org: "Huertas Junior College",
    role: "Associate Degree, Graphic Design",
    dates: "2017",
  },
  {
    org: "Terminal 34",
    role: "UI with Figma — professional certification",
    dates: "",
  },
] as const;

export function projectIndex(slug: string) {
  const index = projects.findIndex((project) => project.slug === slug);
  return index >= 0 ? index + 1 : 0;
}

export function adjacentProjects(slug: string) {
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: projects[(index - 1 + projects.length) % projects.length] ?? null,
    next: projects[(index + 1) % projects.length] ?? null,
  };
}

export function padIndex(value: number) {
  return String(value).padStart(2, "0");
}

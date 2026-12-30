import type { Localized } from "../schemas/common.ts";

export interface Profile {
  id: "github" | "huggingface" | "npm" | "x" | "linkedin" | "instagram" | "github-founder" | "linkedin-founder";
  label: string;
  url: string;
  /** Footer and Organization structured data, or the founder page and Person data. */
  scope: "organization" | "founder";
}

/** Only addresses that were opened and checked belong here. See docs/content.md. */
export const profiles: Profile[] = [
  { id: "github", label: "GitHub", url: "https://github.com/kaiwen-technologies", scope: "organization" },
  { id: "huggingface", label: "Hugging Face", url: "https://huggingface.co/kaiwen-technologies", scope: "organization" },
  { id: "x", label: "X", url: "https://x.com/KaiwenTech", scope: "organization" },
  { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/company/kaiwen-technologies/", scope: "organization" },
  { id: "instagram", label: "Instagram", url: "https://www.instagram.com/kaiwentechnologies/", scope: "organization" },
  { id: "github-founder", label: "GitHub", url: "https://github.com/ImtheKaiwen", scope: "founder" },
  { id: "npm", label: "npm", url: "https://www.npmjs.com/~imthekaiwen", scope: "founder" },
  { id: "linkedin-founder", label: "LinkedIn", url: "https://www.linkedin.com/in/kerem-keskino%C4%9Flu-977387299/", scope: "founder" },
];

export interface Channel {
  id: "support" | "collaboration" | "security";
  email: string;
  title: Localized;
  description: Localized;
}

export const channels: Channel[] = [
  {
    id: "support",
    email: "support@kaiwen.com.tr",
    title: { en: "Product support", tr: "Ürün desteği" },
    description: {
      en: "Something does not install, start or behave as documented. Include the product, its version and your operating system.",
      tr: "Bir ürün kurulmuyor, açılmıyor ya da belgelendiği gibi çalışmıyor. Ürünü, sürümünü ve işletim sisteminizi yazın.",
    },
  },
  {
    id: "collaboration",
    email: "contact@kaiwen.com.tr",
    title: { en: "Collaboration and founder", tr: "İş birliği ve kurucu" },
    description: {
      en: "Research, integration work, press or a question for the founder.",
      tr: "Araştırma, entegrasyon, basın ya da kurucuya bir soru.",
    },
  },
  {
    id: "security",
    email: "security@kaiwen.com.tr",
    title: { en: "Security reports", tr: "Güvenlik bildirimleri" },
    description: {
      en: "Report a vulnerability here instead of opening a public issue.",
      tr: "Bir güvenlik açığını herkese açık kayıt açmak yerine buraya bildirin.",
    },
  },
];

/** Add a number only after the owner approves it for publication. */
export const businessPhone: string | null = null;

/** Set to a file in `public/`, such as `/kerem-keskinoglu-cv.pdf`, once the owner approves a CV. */
export const curriculumVitae: string | null = null;

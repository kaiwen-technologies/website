import type { Localized } from "../schemas/common.ts";

/** From the public profile of the kaiwen-technologies organization on GitHub. */
export const principles: { title: Localized; body: Localized }[] = [
  {
    title: { en: "Start simple", tr: "Basit başla" },
    body: {
      en: "Begin with a clear design and add complexity only when a real requirement asks for it.",
      tr: "Anlaşılır bir tasarımla başla, karmaşıklığı yalnızca gerçek bir gereksinim istediğinde ekle.",
    },
  },
  {
    title: { en: "Show the evidence", tr: "Kanıtını göster" },
    body: {
      en: "A technical claim needs a check that someone else can repeat.",
      tr: "Teknik bir iddianın, başkasının da tekrarlayabileceği bir denetimi olmalı.",
    },
  },
  {
    title: { en: "Local when it helps", tr: "Yararlıysa yerel" },
    body: {
      en: "Run on the user's own machine when that improves privacy, speed or resilience.",
      tr: "Gizliliği, hızı ya da dayanıklılığı artırıyorsa kullanıcının kendi makinesinde çalış.",
    },
  },
  {
    title: { en: "Security and privacy from the start", tr: "Baştan güvenlik ve gizlilik" },
    body: { en: "Treat both as part of the foundation, not as a later addition.", tr: "İkisini de sonradan eklenen bir parça değil, temelin bir bölümü say." },
  },
  {
    title: { en: "Open to other tools", tr: "Başka araçlara açık" },
    body: { en: "Prefer interfaces that work with software we did not write.", tr: "Bizim yazmadığımız yazılımlarla da çalışan arayüzleri tercih et." },
  },
  {
    title: { en: "Easy to maintain", tr: "Bakımı kolay" },
    body: { en: "Build things that can still be understood and tested years later.", tr: "Yıllar sonra da anlaşılabilen ve test edilebilen şeyler yap." },
  },
];

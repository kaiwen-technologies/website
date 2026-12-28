import type { Localized } from "../schemas/common.ts";

/** Everything here comes from the founder's public GitHub profile and repositories. */
export const products = ["kaiwen-agent", "kaiwen-gateway", "kaiwen-ui", "kaiwen-quantization", "kaiwen-notify", "kaiwen-drop", "prompt-sidecar"];

export const projects: { name: string; url: string; description: Localized }[] = [
  {
    name: "PixelPath",
    url: "https://github.com/ImtheKaiwen/pixelpath",
    description: {
      en: "A desktop tool that turns voxel models into 3D-printable parts, STL files and an assembly plan.",
      tr: "Voksel modellerini 3B yazıcıda basılabilir parçalara, STL dosyalarına ve montaj planına dönüştüren masaüstü aracı.",
    },
  },
  {
    name: "Campus Meal",
    url: "https://github.com/ImtheKaiwen/campus-meal-mobile",
    description: {
      en: "A React Native app that shows university and dormitory meal menus.",
      tr: "Üniversite ve yurt yemek menülerini gösteren React Native uygulaması.",
    },
  },
  {
    name: "Backgammon",
    url: "https://imthekaiwen.github.io/backgammon/",
    description: {
      en: "A backgammon engine in TypeScript with a board you can play in the browser.",
      tr: "TypeScript ile yazılmış, tarayıcıda oynanabilen bir tavla motoru.",
    },
  },
];

export const experience: { period: Localized; title: Localized; description: Localized; links?: { label: string; url: string }[] }[] = [
  {
    period: { en: "2026 to today", tr: "2026'dan bugüne" },
    title: { en: "Founder, Kaiwen Technologies", tr: "Kurucu, Kaiwen Technologies" },
    description: {
      en: "Design, development and maintenance of every product on this site.",
      tr: "Bu sitedeki tüm ürünlerin tasarımı, geliştirilmesi ve bakımı.",
    },
  },
  {
    period: { en: "Summer 2025", tr: "2025 yazı" },
    title: { en: "Software internship", tr: "Yazılım stajı" },
    description: {
      en: "Built a Spring Boot service for document processing and file management, and React interfaces to use it.",
      tr: "Belge işleme ve dosya yönetimi için bir Spring Boot servisi ve bunu kullanan React arayüzleri geliştirdi.",
    },
    links: [
      { label: "volantx-api", url: "https://github.com/ImtheKaiwen/volantx-api" },
      { label: "volantx-web-ts", url: "https://github.com/ImtheKaiwen/volantx-web-ts" },
    ],
  },
  {
    period: { en: "Ongoing", tr: "Devam ediyor" },
    title: { en: "Software engineering degree", tr: "Yazılım mühendisliği eğitimi" },
    description: { en: "Undergraduate student in Türkiye.", tr: "Türkiye'de lisans öğrencisi." },
  },
];

export const skills: { area: Localized; items: string }[] = [
  { area: { en: "Languages", tr: "Diller" }, items: "Python, Rust, TypeScript, JavaScript, C, C#, Java" },
  { area: { en: "AI and machine learning", tr: "Yapay zekâ ve makine öğrenmesi" }, items: "PyTorch, Transformers, ONNX, scikit-learn, NumPy" },
  { area: { en: "Back end", tr: "Arka uç" }, items: "FastAPI, Flask, Spring, Node.js, WebSockets" },
  { area: { en: "Web, desktop and mobile", tr: "Web, masaüstü ve mobil" }, items: "React, React Native, Expo, Tauri, Electron, Three.js" },
  { area: { en: "Data", tr: "Veri" }, items: "SQLite, Redis, MongoDB" },
  { area: { en: "Delivery and quality", tr: "Yayın ve kalite" }, items: "GitHub Actions, Docker, Linux, Nginx, pytest, Ruff, ESLint" },
];

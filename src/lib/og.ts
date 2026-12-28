import { site } from "../config/site.ts";
import { box, font, mark, tones, toPng, toSvg } from "./canvas.ts";

/** The automatic image of a page: 1200 by 630 PNG. Long titles get a smaller size and at most four lines. */
export async function renderSocialImage({
  title,
  subtitle,
  tone = "default",
}: {
  title: string;
  subtitle?: string;
  tone?: string;
}): Promise<Uint8Array<ArrayBuffer>> {
  const { background, ink } = tones[tone as keyof typeof tones] ?? { background: "#000000", ink: "#ffffff" };
  const size = title.length > 90 ? 52 : title.length > 56 ? 62 : 76;
  const tree = box(
    {
      width: "100%",
      height: "100%",
      boxSizing: "border-box",
      padding: 72,
      background,
      color: ink,
      fontFamily: font.display,
      justifyContent: "space-between",
    },
    [
      box({ flexDirection: "column", justifyContent: "space-between", width: 700 }, [
        box({ fontSize: 30, fontWeight: 500 }, subtitle ?? site.name),
        box({ fontSize: size, fontWeight: 600, lineHeight: 1.08, letterSpacing: "-0.02em", display: "block", lineClamp: 4, wordBreak: "break-word" }, title),
        box({ fontSize: 28, fontWeight: 500 }, "kaiwen.com.tr"),
      ]),
      box({ alignItems: "center" }, mark(400, ink)),
    ],
  );
  return toPng(await toSvg(tree, { width: 1200, height: 630 }), { palette: true });
}

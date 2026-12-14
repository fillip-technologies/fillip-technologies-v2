import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { DEFAULT_CERTIFICATE_SETTINGS, fillTokens, type CertificateSettings } from "./certificate-config";

const GREY = rgb(0.3, 0.33, 0.38);
const GOLD = rgb(0.83, 0.65, 0.2);
const GOLD_DARK = rgb(0.68, 0.49, 0.1);
const GOLD_LIGHT = rgb(0.95, 0.83, 0.45);

export type CertificateData = {
  name: string;
  /** Track title, e.g. "Full Stack Web Development". */
  programme: string;
  certificateId: string;
};

/** Drop characters the standard PDF fonts can't encode, so a stray emoji can't break generation. */
function printable(text: string, font: PDFFont): string {
  const set = new Set(font.getCharacterSet());
  return [...text].filter((ch) => set.has(ch.codePointAt(0)!)).join("").replace(/\s+/g, " ").trim();
}

/** A4-landscape certificate of completion. */
export async function generateCertificatePdf(
  data: CertificateData,
  settings: CertificateSettings = DEFAULT_CERTIFICATE_SETTINGS
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Certificate of Completion - ${data.name}`);
  doc.setAuthor("Fillip Technologies");
  const hex = settings.accentColor.slice(1);
  const BLUE = rgb(...([0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]));
  const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const tokens = { name: data.name, programme: data.programme, date, certificateId: data.certificateId };
  const text = (t: string, font: PDFFont) => printable(fillTokens(t, tokens), font);
  const W = 841.89;
  const H = 595.28;
  const page = doc.addPage([W, H]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const center = (text: string, y: number, font: PDFFont, size: number, color = GREY) =>
    page.drawText(text, { x: (W - font.widthOfTextAtSize(text, size)) / 2, y, size, font, color });

  // Frame
  page.drawRectangle({ x: 18, y: 18, width: W - 36, height: H - 36, borderColor: rgb(0.78, 0.86, 0.92), borderWidth: 1.5 });
  page.drawRectangle({ x: 28, y: 28, width: W - 56, height: H - 56, borderColor: BLUE, borderWidth: 0.6 });

  // Logo
  const logo = await doc.embedPng(await readFile(path.join(process.cwd(), "public/images/logo/fillip-technologies.png")));
  const logoW = 190;
  page.drawImage(logo, { x: 52, y: H - 52 - (logoW * logo.height) / logo.width, width: logoW, height: (logoW * logo.height) / logo.width });

  // Heading
  let titleSize = 38;
  const title = text(settings.title, bold);
  while (titleSize > 16 && bold.widthOfTextAtSize(title, titleSize) > W - 140) titleSize -= 2;
  center(title, H - 170, bold, titleSize, BLUE);
  center(text(settings.preface, regular), H - 215, regular, 17, GREY);

  // Name, shrunk to fit
  const name = (printable(data.name, bold) || "-").toUpperCase();
  let nameSize = 48;
  while (nameSize > 18 && bold.widthOfTextAtSize(name, nameSize) > W - 140) nameSize -= 2;
  center(name, H - 270, bold, nameSize, BLUE);

  // Body: placeholders can be underlined, so lay it out word by word.
  type Word = { text: string; ul: boolean; gap: boolean };
  const words: Word[] = [];
  let gapPending = false;
  for (const [i, part] of settings.body.split(/(\{\w+\})/).entries()) {
    const key = i % 2 ? part.slice(1, -1) : "";
    const isToken = key in tokens;
    const raw = isToken ? tokens[key as keyof typeof tokens] : part;
    const clean = [...raw].filter((ch) => regular.getCharacterSet().includes(ch.codePointAt(0)!)).join("");
    if (/^\s/.test(clean)) gapPending = true;
    for (const w of clean.split(/\s+/).filter(Boolean)) {
      words.push({ text: w, ul: isToken && settings.underline.includes(key), gap: gapPending });
      gapPending = true; // words inside one piece are always space-separated
    }
    if (!/\s$/.test(clean) && clean.trim()) gapPending = false;
    if (/\s$/.test(clean)) gapPending = true;
  }
  const BODY = 16;
  const space = regular.widthOfTextAtSize(" ", BODY);
  const wordW = (w: Word) => regular.widthOfTextAtSize(w.text, BODY);
  const lines: Word[][] = [[]];
  let lineW = 0;
  for (const w of words) {
    const add = wordW(w) + (lines[lines.length - 1].length && w.gap ? space : 0);
    if (lines[lines.length - 1].length && lineW + add > W - 220) {
      lines.push([]);
      lineW = 0;
    }
    const cur = lines[lines.length - 1];
    lineW += wordW(w) + (cur.length && w.gap ? space : 0);
    cur.push(w);
  }
  lines.forEach((line, li) => {
    const y = H - 312 - li * 23;
    const total = line.reduce((n, w, i) => n + wordW(w) + (i && w.gap ? space : 0), 0);
    let x = (W - total) / 2;
    let prev: Word | null = null;
    for (const w of line) {
      if (prev && w.gap) {
        // Keep the underline continuous across the space between two underlined words.
        if (prev.ul && w.ul) page.drawLine({ start: { x, y: y - 3 }, end: { x: x + space, y: y - 3 }, thickness: 0.8, color: GREY });
        x += space;
      }
      page.drawText(w.text, { x, y, size: BODY, font: regular, color: GREY });
      if (w.ul) page.drawLine({ start: { x, y: y - 3 }, end: { x: x + wordW(w), y: y - 3 }, thickness: 0.8, color: GREY });
      x += wordW(w);
      prev = w;
    }
  });

  // Signature lines
  const lineY = 105;
  page.drawLine({ start: { x: 80, y: lineY }, end: { x: 270, y: lineY }, thickness: 1, color: GREY });
  page.drawLine({ start: { x: W - 270, y: lineY }, end: { x: W - 80, y: lineY }, thickness: 1, color: GREY });
  const labels: [string, string, number][] = [
    [text(settings.leftLabel, regular), settings.leftSignature, 175],
    [text(settings.rightLabel, regular), settings.rightSignature, W - 175],
  ];
  for (const [label, signature, cx] of labels) {
    page.drawText(label, { x: cx - regular.widthOfTextAtSize(label, 11) / 2, y: lineY - 16, size: 11, font: regular, color: GREY });
    if (!signature) continue;
    const bytes = Buffer.from(signature.split(",")[1], "base64");
    const img = signature.startsWith("data:image/png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const scale = Math.min(150 / img.width, 55 / img.height);
    page.drawImage(img, { x: cx - (img.width * scale) / 2, y: lineY + 4, width: img.width * scale, height: img.height * scale });
  }

  // Medal (drawSvgPath's y axis points down from the given origin)
  if (settings.showMedal) {
  const mx = W / 2;
  const my = 128;
  const ribbon = (dx: number, color: ReturnType<typeof rgb>) =>
    page.drawSvgPath("M0 0 L22 0 L22 50 L11 40 L0 50 Z", { x: mx + dx, y: my - 8, color });
  ribbon(-26, GOLD_DARK);
  ribbon(4, GOLD);
  page.drawCircle({ x: mx, y: my + 22, size: 38, color: GOLD_DARK });
  page.drawCircle({ x: mx, y: my + 22, size: 34, color: GOLD });
  page.drawCircle({ x: mx, y: my + 22, size: 26, color: GOLD_LIGHT });
  page.drawCircle({ x: mx, y: my + 22, size: 22, borderColor: GOLD_DARK, borderWidth: 1.2 });
  const star = "M0 -15 L4.4 -5 L15 -4.6 L6.8 2.4 L9.4 12.6 L0 7 L-9.4 12.6 L-6.8 2.4 L-15 -4.6 L-4.4 -5 Z";
  page.drawSvgPath(star, { x: mx, y: my + 22, color: GOLD_DARK });
  }

  // Certificate id
  const idText = `${text(settings.idLabel, regular)}: ${printable(data.certificateId, regular)}`;
  page.drawText(idText, { x: (W - regular.widthOfTextAtSize(idText, 10)) / 2, y: 40, size: 10, font: regular, color: GREY });

  return doc.save();
}

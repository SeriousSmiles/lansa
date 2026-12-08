import { Font } from "@react-pdf/renderer";
import extraLight from "@/assets/fonts/Urbanist-ExtraLight.ttf.asset.json";
import medium from "@/assets/fonts/Urbanist-Medium.ttf.asset.json";
import bold from "@/assets/fonts/Urbanist-Bold.ttf.asset.json";
import black from "@/assets/fonts/Urbanist-Black.ttf.asset.json";

export const CERT_FONT = "LansaUrbanist";
let registered = false;

/** Registers the brand typeface for PDF certificates once. `files` overrides the hosted fonts (used when rendering outside the browser). */
export function registerCertificateFonts(files?: { extraLight: string; medium: string; bold: string; black: string }) {
  if (registered) return;
  registered = true;
  const f = files ?? { extraLight: extraLight.url, medium: medium.url, bold: bold.url, black: black.url };
  Font.register({
    family: CERT_FONT,
    fonts: [
      { src: f.extraLight, fontWeight: 200 },
      { src: f.medium, fontWeight: 500 },
      { src: f.bold, fontWeight: 700 },
      { src: f.black, fontWeight: 900 },
    ],
  });
}

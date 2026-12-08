import {
  Document, Page, View, Text, Svg, Circle, Path, Rect, Defs, LinearGradient, RadialGradient, Stop, StyleSheet,
} from "@react-pdf/renderer";
import QRCode from "qrcode";
import { CERT_FONT, registerCertificateFonts } from "@/components/pdf/certificateFonts";
import {
  CERT_COLORS as C, certCategoryBars, certIsHighPerformer, certIssuedOn, certLevelLabel, certNameSize, certScore, certSector,
  certVerifyUrl,
} from "@/lib/certification/certificateModel";

export interface CertificateDocProps {
  candidateName: string;
  sector: string;
  level: string;
  totalScore: number;
  categoryScores: Record<string, number>;
  /** Kept for callers; the private feedback report is not printed on the certificate. */
  aiSummary?: string;
  dateIssued: string;
  verificationCode: string;
}

const W = 841.89;
const H = 594.5; // a hair under A4 height so the background never spills onto a second page

/** Same scalloped outline as the on-screen seal (CertSeals.sealPath), scaled to any centre and size. */
function scallop(cx: number, cy: number, inner: number, outer: number, n = 16) {
  const at = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  const step = (Math.PI * 2) / n;
  let d = `M${at(inner, -Math.PI / 2)}`;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i * step;
    d += ` Q${at(outer, a + step / 2)} ${at(inner, a + step)}`;
  }
  return `${d}Z`;
}

// The settled confetti of the CertBadgeBurst moment: angle, distance, shape, colour.
const PIECES: [number, number, "sq" | "dot", string][] = [
  [-100, .78, "sq", C.coral], [-72, .9, "dot", C.blue], [-38, .82, "sq", C.mango], [-12, .7, "dot", C.lagoon],
  [12, .95, "sq", C.mango], [38, .72, "dot", C.lagoon], [62, .86, "sq", C.coral], [88, .92, "dot", C.blue],
  [116, .8, "sq", C.mango], [142, .88, "dot", C.lagoon], [168, .92, "sq", C.coral], [-166, .76, "dot", C.blue],
  [-142, .86, "sq", C.mango], [-122, .64, "dot", C.lagoon],
];

function SealBurst({ accent, size }: { accent: string; size: number }) {
  const h = size / 2;
  const r = size * 0.3;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {PIECES.map(([deg, dist, shape, color], i) => {
        const a = (deg * Math.PI) / 180;
        const s = size * (shape === "sq" ? 0.062 : 0.05) * (i % 3 === 0 ? 1.25 : 1);
        const x = h + Math.cos(a) * dist * h * 0.92;
        const y = h + Math.sin(a) * dist * h * 0.92;
        if (shape === "dot") return <Circle key={i} cx={x} cy={y} r={s / 2} fill={color} />;
        // A tilted square drawn as a path: rotate transforms are unreliable in PDF output.
        const rot = (((i * 37) % 90) * Math.PI) / 180;
        const k = s * 0.42;
        const pts = [0, 1, 2, 3].map((q) => `${(x + k * Math.SQRT2 * Math.cos(rot + Math.PI / 4 + (q * Math.PI) / 2)).toFixed(2)} ${(y + k * Math.SQRT2 * Math.sin(rot + Math.PI / 4 + (q * Math.PI) / 2)).toFixed(2)}`);
        return <Path key={i} d={`M${pts.join(" L")}Z`} fill={color} stroke={color} strokeWidth={s * 0.16} strokeLinejoin="round" />;
      })}
      <Path d={scallop(h, h + 3, r * 0.8, r * 1.05)} fill={accent} opacity={0.22} />
      <Path d={scallop(h, h, r * 0.8, r * 1.05)} fill={accent} />
      <Circle cx={h} cy={h} r={r * 0.55} fill="none" stroke="#FFFFFF" strokeWidth={r * 0.095} />
      <Path d={`M${h - r * 0.28} ${h + r * 0.025} l${r * 0.2} ${r * 0.2} l${r * 0.375} ${-r * 0.417}`} fill="none" stroke="#FFFFFF" strokeWidth={r * 0.16} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function VerifyQr({ value, size }: { value: string; size: number }) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const data = qr.modules.data;
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[y * n + x]) d += `M${x} ${y}h1v1h-1z`;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${n} ${n}`}>
      <Path d={d} fill={C.ink} />
    </Svg>
  );
}

// The LANSA mark (src/assets/lansa-icon.svg).
const MARK = "M192.24 79.4297C193.315 79.378 194.225 80.1786 194.299 81.2402C198.281 138.256 162.444 200.998 115.64 252.745C114.934 253.525 113.633 252.82 113.889 251.805C117.96 235.652 118.604 221.288 115.821 208.71C93.5583 244.629 41.4624 272.184 3.17969 277.964C0.382 278.386 -1.09487 275.081 0.960938 273.157C53.6288 223.883 72.3362 202.174 90.2139 174.143C63.9967 188.005 42.3342 197.788 22.0967 201.218C19.9215 201.586 18.2139 199.482 18.9463 197.424C51.7491 105.252 130.72 82.3892 192.24 79.4297ZM115.171 0C134.911 0 150.914 16.8916 150.914 37.7285C150.914 58.5656 134.911 75.458 115.171 75.458C95.4306 75.4579 79.4277 58.5655 79.4277 37.7285C79.4279 16.8917 95.4307 0.00010895 115.171 0Z";

const s = StyleSheet.create({
  page: { fontFamily: CERT_FONT, color: C.ink, backgroundColor: C.sky },
  bg: { position: "absolute", top: 0, left: 0 },
  card: { position: "absolute", top: 30, left: 30, right: 30, bottom: 30, borderRadius: 30, backgroundColor: C.paper, flexDirection: "row", padding: 14 },
  main: { flex: 1, paddingTop: 26, paddingBottom: 22, paddingLeft: 34, paddingRight: 30, justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center" },
  brandWord: { fontWeight: 900, fontSize: 15, letterSpacing: 2.4, marginLeft: 8 },
  eyebrow: { fontWeight: 700, fontSize: 8.5, letterSpacing: 1.6, color: C.blue },
  certifies: { fontWeight: 200, fontSize: 17, marginTop: 12 },
  name: { fontWeight: 900, letterSpacing: -1, lineHeight: 1.08, marginTop: 2 },
  earned: { fontWeight: 200, fontSize: 21, letterSpacing: -0.4, lineHeight: 1.2, marginTop: 8 },
  strong: { fontWeight: 900 },
  bars: { flexDirection: "row", flexWrap: "wrap", marginTop: 4 },
  bar: { width: "50%", paddingRight: 22, marginTop: 11 },
  barHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 5 },
  barLabel: { fontWeight: 500, fontSize: 9.5, color: C.inkSoft },
  barScore: { fontWeight: 900, fontSize: 12 },
  track: { height: 6, borderRadius: 3, backgroundColor: C.sky },
  fill: { height: 6, borderRadius: 3 },
  foot: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  footLabel: { fontWeight: 700, fontSize: 7, letterSpacing: 1.2, color: C.inkSoft, marginBottom: 3 },
  footValue: { fontWeight: 700, fontSize: 10.5 },
  side: { width: 232, borderRadius: 20, backgroundColor: C.sky, alignItems: "center", justifyContent: "space-between", paddingTop: 10, paddingBottom: 18 },
  scoreLabel: { fontWeight: 700, fontSize: 7.5, letterSpacing: 1.4, color: C.inkSoft },
  score: { fontWeight: 200, fontSize: 58, letterSpacing: -1.5 },
  pill: { marginTop: 6, paddingVertical: 5, paddingHorizontal: 13, borderRadius: 20, fontWeight: 900, fontSize: 9 },
  qrBox: { flexDirection: "row", alignItems: "center", backgroundColor: C.paper, borderRadius: 14, padding: 9, width: 196 },
  qrText: { marginLeft: 10, flex: 1 },
});

export default function CertificateDoc({ candidateName, sector, level, totalScore, categoryScores, dateIssued, verificationCode }: CertificateDocProps) {
  registerCertificateFonts();
  const sec = certSector(sector);
  const name = (candidateName || "").trim() || "LANSA member";
  const bars = certCategoryBars(categoryScores);
  const high = certIsHighPerformer(level);

  return (
    <Document title={`LANSA ${sec.name} certificate, ${name}`} author="LANSA" subject={`${sec.name} Professional Certification`}>
      <Page size="A4" orientation="landscape" style={s.page}>
        <Svg style={s.bg} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.skyDeep} />
              <Stop offset="0.55" stopColor={C.sky} />
              <Stop offset="1" stopColor={C.skyPale} />
            </LinearGradient>
            <RadialGradient id="lagoon" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={C.lagoon} stopOpacity={0.3} />
              <Stop offset="1" stopColor={C.lagoon} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="mango" cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor={C.mango} stopOpacity={0.26} />
              <Stop offset="1" stopColor={C.mango} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={W} height={H} fill="url(#sky)" />
          <Circle cx={W - 90} cy={0} r={330} fill="url(#lagoon)" />
          <Circle cx={40} cy={H} r={300} fill="url(#mango)" />
        </Svg>

        <View style={s.card}>
          <View style={s.main}>
            <View style={s.brand}>
              <Svg width={13} height={18.5} viewBox="0 0 195 278"><Path d={MARK} fill={C.ink} /></Svg>
              <Text style={s.brandWord}>LANSA</Text>
            </View>

            <View>
              <Text style={s.eyebrow}>{`${sec.name} Professional Certification`.toUpperCase()}</Text>
              <Text style={s.certifies}>This certifies that</Text>
              <Text style={[s.name, { fontSize: certNameSize(name) }]} hyphenationCallback={(w) => [w]}>{name}</Text>
              <Text style={s.earned}>
                is <Text style={s.strong}>LANSA certified</Text> for <Text style={[s.strong, { color: sec.accent }]}>{sec.name.toLowerCase()}</Text> work.
              </Text>
            </View>

            <View>
              <Text style={s.footLabel}>RESULTS BY SKILL AREA</Text>
              <View style={s.bars}>
                {bars.map((b) => (
                  <View key={b.key} style={s.bar}>
                    <View style={s.barHead}>
                      <Text style={s.barLabel}>{b.label}</Text>
                      <Text style={s.barScore}>{b.score}%</Text>
                    </View>
                    <View style={s.track}><View style={[s.fill, { width: `${Math.max(b.score, 3)}%`, backgroundColor: sec.accent }]} /></View>
                  </View>
                ))}
              </View>
            </View>

            <View style={s.foot}>
              <View>
                <Text style={s.footLabel}>ISSUED</Text>
                <Text style={s.footValue}>{certIssuedOn(dateIssued)}</Text>
              </View>
              <View>
                <Text style={s.footLabel}>CERTIFICATE NUMBER</Text>
                <Text style={s.footValue}>{verificationCode}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={s.footLabel}>ISSUED BY</Text>
                <Text style={s.footValue}>LANSA, Curaçao</Text>
              </View>
            </View>
          </View>

          <View style={s.side}>
            <SealBurst accent={sec.accent} size={212} />
            <View style={{ alignItems: "center", marginTop: -14 }}>
              <Text style={s.scoreLabel}>TOTAL SCORE</Text>
              <View style={{ height: 68, width: 200, alignItems: "center", justifyContent: "center" }}><Text style={s.score}>{`${certScore(totalScore)}%`}</Text></View>
              <Text style={[s.pill, high ? { backgroundColor: C.mango, color: C.ink } : { backgroundColor: C.paper, color: C.ink }]}>{certLevelLabel(level)}</Text>
            </View>
            <View style={s.qrBox}>
              <VerifyQr value={certVerifyUrl(verificationCode)} size={52} />
              <View style={s.qrText}>
                <Text style={[s.footLabel, { marginBottom: 2 }]}>SCAN TO VERIFY</Text>
                <Text style={{ fontWeight: 500, fontSize: 7.5, lineHeight: 1.35, color: C.ink }}>lansa.online/verify/</Text>
                <Text style={{ fontWeight: 900, fontSize: 8.5, color: C.ink }}>{verificationCode}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

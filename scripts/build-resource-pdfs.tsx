/**
 * Builds the downloadable LANSA resource PDFs from src/lib/resources/hospitalityResources.ts.
 * Run after any copy change:  bun scripts/build-resource-pdfs.tsx
 * Output: public/downloads/resources/<slug>.pdf (served as fixed same-origin files).
 */
import React from 'react';
import path from 'node:path';
import fs from 'node:fs';
import QRCode from 'qrcode';
import { Document, Page, View, Text, Image, StyleSheet, Font, renderToFile } from '@react-pdf/renderer';
import { HOSPITALITY_RESOURCES, getPillar } from '../src/lib/resources/hospitalityResources';
import type { Block, Resource } from '../src/lib/resources/resourceModel';

const root = path.resolve(import.meta.dir, '..');
const font = (f: string) => path.join(root, 'scripts/fonts', f);
Font.register({ family: 'Urbanist', fonts: [
  { src: font('urbanist-300.ttf'), fontWeight: 300 },
  { src: font('urbanist-700.ttf'), fontWeight: 700 },
  { src: font('urbanist-800.ttf'), fontWeight: 800 },
] });
Font.register({ family: 'Public Sans', fonts: [
  { src: font('public-sans-400.ttf'), fontWeight: 400 },
  { src: font('public-sans-600.ttf'), fontWeight: 600 },
] });
Font.registerHyphenationCallback((w) => [w]);

const NAVY = '#191f71';
const INK = '#23284f';
const MUTED = '#5f6689';
const TONES = {
  blue: { main: '#2b7bee', soft: '#e9f1fe', ink: '#174a9c' },
  mango: { main: '#ff9f1c', soft: '#fff3e0', ink: '#8e4a0b' },
  lagoon: { main: '#1fb5ac', soft: '#e3f6f5', ink: '#0d6660' },
  coral: { main: '#f2667a', soft: '#fdecef', ink: '#a32439' },
} as const;
type Tone = (typeof TONES)[keyof typeof TONES];

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 52, paddingHorizontal: 44, fontFamily: 'Public Sans', fontSize: 9.4, color: INK, lineHeight: 1.36 },
  cover: { marginTop: -40, marginHorizontal: -44, marginBottom: 14 },
  coverImg: { width: '100%', height: 150, objectFit: 'cover' },
  band: { backgroundColor: NAVY, paddingHorizontal: 44, paddingTop: 16, paddingBottom: 18 },
  eyebrow: { fontFamily: 'Urbanist', fontWeight: 700, fontSize: 8.5, letterSpacing: 1.6, textTransform: 'uppercase' },
  title: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 25, lineHeight: 1.1, color: '#ffffff', marginTop: 8 },
  kicker: { fontFamily: 'Urbanist', fontWeight: 300, fontSize: 14, color: '#dfe6ff', marginTop: 6, lineHeight: 1.3 },
  summary: { fontSize: 11, color: MUTED, marginBottom: 12 },
  takeRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  take: { flex: 1, borderRadius: 10, padding: 10 },
  takeNum: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 15 },
  takeText: { fontSize: 9.5, marginTop: 2, fontWeight: 600 },
  h2row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 5 },
  h2dot: { width: 8, height: 8, borderRadius: 4 },
  h2: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 16, color: NAVY },
  intro: { color: MUTED, marginBottom: 6 },
  step: { flexDirection: 'row', gap: 9, marginBottom: 6 },
  stepNum: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 10, color: '#ffffff', lineHeight: 1 },
  stepTitle: { fontWeight: 600, fontSize: 10.5, color: NAVY },
  li: { flexDirection: 'row', gap: 7, marginBottom: 3.5 },
  bullet: { width: 5, height: 5, borderRadius: 2.5, marginTop: 4.5 },
  cols: { flexDirection: 'row', gap: 10, marginVertical: 4 },
  col: { flex: 1, borderRadius: 10, padding: 10 },
  colHead: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 10.5, marginBottom: 5 },
  table: { borderRadius: 8, overflow: 'hidden', marginVertical: 4, borderWidth: 1, borderColor: '#e3e7f5' },
  tr: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#e3e7f5' },
  th: { flex: 1, padding: 6, fontFamily: 'Urbanist', fontWeight: 800, fontSize: 9, color: '#ffffff' },
  td: { flex: 1, padding: 6, fontSize: 9.5 },
  tip: { borderRadius: 10, padding: 10, marginVertical: 5, borderLeftWidth: 4 },
  tipLabel: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 10 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4 },
  fact: { width: '31.5%', borderRadius: 10, padding: 10 },
  factValue: { fontFamily: 'Urbanist', fontWeight: 800, fontSize: 14 },
  practice: { marginTop: 12, borderRadius: 14, backgroundColor: NAVY, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' },
  qr: { width: 78, height: 78, borderRadius: 8, backgroundColor: '#ffffff', padding: 5 },
  note: { marginTop: 10, fontSize: 8.5, color: MUTED },
  footer: { position: 'absolute', left: 44, right: 44, bottom: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#e3e7f5', paddingTop: 8 },
  footText: { fontSize: 8, color: MUTED },
  logo: { width: 52, height: 18, objectFit: 'contain' },
});

function BlockView({ b, tone }: { b: Block; tone: Tone }) {
  switch (b.type) {
    case 'steps':
      return <View>{b.items.map((it, i) => (
        <View key={i} style={s.step} wrap={false}>
          <View style={[s.stepNum, { backgroundColor: tone.main }]}><Text style={s.stepNumText}>{i + 1}</Text></View>
          <View style={{ flex: 1 }}><Text style={s.stepTitle}>{it.title}</Text><Text>{it.text}</Text></View>
        </View>))}</View>;
    case 'list': {
      const two = b.items.length > 8;
      return <View style={{ marginVertical: 2, flexDirection: 'row', flexWrap: 'wrap' }}>{b.items.map((t, i) => (
        <View key={i} style={[s.li, { width: two ? '50%' : '100%', paddingRight: 8 }]} wrap={false}><View style={[s.bullet, { backgroundColor: tone.main }]} /><Text style={{ flex: 1 }}>{t}</Text></View>))}</View>;
    }
    case 'dodont':
      return <View style={s.cols} wrap={false}>
        <View style={[s.col, { backgroundColor: TONES.lagoon.soft }]}><Text style={[s.colHead, { color: TONES.lagoon.ink }]}>Do</Text>
          {b.do.map((t, i) => <View key={i} style={s.li}><View style={[s.bullet, { backgroundColor: TONES.lagoon.main }]} /><Text style={{ flex: 1 }}>{t}</Text></View>)}</View>
        <View style={[s.col, { backgroundColor: TONES.coral.soft }]}><Text style={[s.colHead, { color: TONES.coral.ink }]}>Don't</Text>
          {b.dont.map((t, i) => <View key={i} style={s.li}><View style={[s.bullet, { backgroundColor: TONES.coral.main }]} /><Text style={{ flex: 1 }}>{t}</Text></View>)}</View>
      </View>;
    case 'table':
      return <View style={s.table} wrap={false}>
        <View style={{ flexDirection: 'row', backgroundColor: NAVY }}>{b.head.map((h, i) => <Text key={i} style={s.th}>{h}</Text>)}</View>
        {b.rows.map((r, i) => <View key={i} style={[s.tr, { backgroundColor: i % 2 ? '#f6f8fd' : '#ffffff' }]}>{r.map((c, j) => <Text key={j} style={[s.td, j === 0 ? { fontWeight: 600, color: NAVY } : {}]}>{c}</Text>)}</View>)}
      </View>;
    case 'tip':
      return <View style={[s.tip, { backgroundColor: tone.soft, borderLeftColor: tone.main }]} wrap={false}><Text style={[s.tipLabel, { color: tone.ink }]}>{b.label}</Text><Text>{b.text}</Text></View>;
    case 'facts':
      return <View style={s.facts} wrap={false}>{b.items.map((f, i) => (
        <View key={i} style={[s.fact, { backgroundColor: tone.soft }]}><Text style={[s.factValue, { color: tone.ink }]}>{f.value}</Text><Text style={{ fontSize: 9 }}>{f.label}</Text></View>))}</View>;
    case 'phrases':
      return <View style={s.table}>
        <View style={{ flexDirection: 'row', backgroundColor: NAVY }}>{['English', 'Papiamentu', 'Dutch', 'Spanish'].map((h) => <Text key={h} style={s.th}>{h}</Text>)}</View>
        {b.items.map((p, i) => <View key={i} wrap={false} style={[s.tr, { backgroundColor: i % 2 ? '#f6f8fd' : '#ffffff' }]}>
          <Text style={[s.td, { fontWeight: 600, color: NAVY }]}>{p.en}</Text><Text style={s.td}>{p.pap}</Text><Text style={s.td}>{p.nl}</Text><Text style={s.td}>{p.es}</Text></View>)}
      </View>;
  }
}

function Guide({ r, qr }: { r: Resource; qr: string }) {
  const pillar = getPillar(r.pillar)!;
  const tone = TONES[pillar.tone];
  return (
    <Document title={`${r.title} | LANSA Resources`} author="LANSA" subject={r.summary}>
      <Page size="A4" style={s.page}>
        <View style={s.cover}>
          <Image style={s.coverImg} src={path.join(root, 'src/assets/resources', `${r.slug}.jpg`)} />
          <View style={s.band}>
            <Text style={[s.eyebrow, { color: tone.main }]}>LANSA Resources  ·  Hospitality  ·  {pillar.label}</Text>
            <Text style={s.title}>{r.title}</Text>
            <Text style={s.kicker}>{r.kicker}</Text>
          </View>
        </View>
        <Text style={s.summary}>{r.summary}</Text>
        <View style={s.takeRow}>{r.takeaways.map((t, i) => (
          <View key={i} style={[s.take, { backgroundColor: tone.soft }]}><Text style={[s.takeNum, { color: tone.ink }]}>{i + 1}</Text><Text style={s.takeText}>{t}</Text></View>))}</View>
        {r.sections.map((sec, i) => (
          <View key={i}>
            <View wrap={false} minPresenceAhead={70}>
              <View style={s.h2row}><View style={[s.h2dot, { backgroundColor: tone.main }]} /><Text style={s.h2}>{sec.title}</Text></View>
              {sec.intro ? <Text style={s.intro}>{sec.intro}</Text> : null}
            </View>
            {sec.blocks.map((b, j) => <BlockView key={j} b={b} tone={tone} />)}
          </View>))}
        <View style={s.practice} wrap={false}>
          <Image style={s.qr} src={qr} />
          <View style={{ flex: 1 }}>
            <Text style={[s.eyebrow, { color: tone.main }]}>Now practise it  ·  {r.exercise.minutes} minutes</Text>
            <Text style={{ fontFamily: 'Urbanist', fontWeight: 800, fontSize: 15, color: '#ffffff', marginTop: 4 }}>{r.exercise.title}</Text>
            <Text style={{ color: '#dfe6ff', marginTop: 3 }}>Scan to open the practice in LANSA, or go to lansa.online/resources. Free for every member.</Text>
          </View>
        </View>
        {r.note ? <Text style={s.note}>{r.note}</Text> : null}
        <View style={s.footer} fixed>
          <Image style={s.logo} src={path.join(root, 'src/assets/lansa-logo-blue.png')} />
          <Text style={s.footText}>LANSA Resources  ·  lansa.online</Text>
          <Text style={s.footText} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

const out = path.join(root, 'public/downloads/resources');
fs.mkdirSync(out, { recursive: true });
for (const r of HOSPITALITY_RESOURCES) {
  const qr = await QRCode.toDataURL(`https://lansa.online/resources/${r.slug}?view=practice`, { margin: 0, width: 300, color: { dark: NAVY, light: '#ffffff' } });
  await renderToFile(<Guide r={r} qr={qr} />, path.join(out, `lansa-${r.slug}.pdf`));
  console.log('built', r.slug);
}

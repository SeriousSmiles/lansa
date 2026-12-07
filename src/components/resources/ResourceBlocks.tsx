import type { Block, GuideSection } from '@/lib/resources/resourceModel';
import { LansaIcon } from '@/components/common/LansaIcon';

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'steps':
      return (
        <ol className="rs-steps">
          {block.items.map((it, i) => (
            <li key={i}><span className="rs-step-num" aria-hidden>{i + 1}</span><div><strong>{it.title}</strong><p>{it.text}</p></div></li>
          ))}
        </ol>
      );
    case 'list':
      return <ul className={block.items.length > 8 ? 'rs-list rs-list-two' : 'rs-list'}>{block.items.map((t, i) => <li key={i}>{t}</li>)}</ul>;
    case 'dodont':
      return (
        <div className="rs-dodont">
          <div data-kind="do"><h4><LansaIcon name="check" size={16} strokeWidth={2.6} />Do</h4><ul>{block.do.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
          <div data-kind="dont"><h4><LansaIcon name="close" size={16} strokeWidth={2.6} />Don't</h4><ul>{block.dont.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
        </div>
      );
    case 'table':
      return (
        <div className="rs-table-wrap">
          <table className="rs-table">
            <thead><tr>{block.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{block.rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
          </table>
        </div>
      );
    case 'tip':
      return <aside className="rs-tip"><strong>{block.label}</strong><p>{block.text}</p></aside>;
    case 'facts':
      return <dl className="rs-facts">{block.items.map((f, i) => <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>;
    case 'phrases':
      return (
        <div className="rs-phrases">
          {block.items.map((p) => (
            <div key={p.en} className="rs-phrase">
              <p className="rs-phrase-en">{p.en}</p>
              <dl>
                <div><dt>Papiamentu</dt><dd lang="pap">{p.pap}</dd></div>
                <div><dt>Dutch</dt><dd lang="nl">{p.nl}</dd></div>
                <div><dt>Spanish</dt><dd lang="es">{p.es}</dd></div>
              </dl>
            </div>
          ))}
        </div>
      );
  }
}

export function ResourceSections({ sections }: { sections: GuideSection[] }) {
  return (
    <>
      {sections.map((sec, i) => (
        <section key={sec.title} className="rs-section" id={`section-${i + 1}`}>
          <h2 className="rs-h2"><span aria-hidden>{String(i + 1).padStart(2, '0')}</span>{sec.title}</h2>
          {sec.intro && <p className="rs-intro">{sec.intro}</p>}
          {sec.blocks.map((b, j) => <BlockView key={j} block={b} />)}
        </section>
      ))}
    </>
  );
}

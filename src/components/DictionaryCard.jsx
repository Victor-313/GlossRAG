import React from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { buildHeadwordRegex } from '../engine/corpusEngine.js';

function highlightNodeInText(text, headword) {
  const regex = buildHeadwordRegex(headword);
  if (!regex) return text;
  const parts = [];
  let lastIdx = 0;
  let m;
  let key = 0;
  regex.lastIndex = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIdx) parts.push(text.slice(lastIdx, m.index));
    parts.push(
      <mark key={key++} className="node-hl">
        {m[0]}
      </mark>
    );
    lastIdx = m.index + m[0].length;
    if (m.index === regex.lastIndex) regex.lastIndex += 1;
  }
  if (lastIdx < text.length) parts.push(text.slice(lastIdx));
  return parts;
}

export function DictionaryCard({
  result,
  activeCiteId,
  onCiteClick,
  isSaved,
  onSaveToDictionary,
}) {
  if (!result) return null;
  const { entry, prosody, collocations, retrieval, evidenceChunks, headword, status } = result;

  const diagClass =
    status === 'not_found' ? 'low' : retrieval.confidence;

  return (
    <div>
      {/* Retrieval Confidence & Anti-Hallucination Guardrail Banner (单元10.4) */}
      <div className={`diag-banner ${diagClass}`}>
        {diagClass === 'high' && <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />}
        {diagClass === 'medium' && <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />}
        {diagClass === 'low' && <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />}
        <div>
          <strong>RAG 检索溯源诊断（Top-1 相似度 = {retrieval.top1Score.toFixed(3)}）：</strong>
          {status === 'not_found'
            ? '未在语料库中检出可靠支撑片段，已触发防幻觉拒答机制（绝不凭空编造词条）。'
            : retrieval.diagnosticNote}
        </div>
      </div>

      <div className="dict-layout">
        {/* Left: Structured Learner's Dictionary Entry */}
        <article className="lex-entry-box">
          <div className="lex-head-row">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <h2 className="lex-headword">{entry.headword || headword}</h2>
              {entry.phonetic && <span className="lex-phonetic">{entry.phonetic}</span>}
            </div>

            {status === 'grounded' && (
              <button
                type="button"
                className={isSaved ? 'btn-outline' : 'btn-primary'}
                style={{ padding: '7px 13px', fontSize: 12.5 }}
                onClick={onSaveToDictionary}
              >
                {isSaved ? <Check size={14} color="var(--emerald)" /> : <BookmarkPlus size={14} />}
                {isSaved ? '已收录进自编词典' : '收录进自编词典'}
              </button>
            )}
          </div>

          <div className="lex-meta-row">
            {entry.pos && <span className="meta-tag">{entry.pos}</span>}
            {entry.register && <span className="meta-tag">语域：{entry.register}</span>}
            <span className={`prosody-badge ${prosody.verdictType}`}>{prosody.verdict}</span>
          </div>

          {/* Numbered Senses with Clickable Provenance Citations */}
          {entry.senses?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="kicker" style={{ marginBottom: 8 }}>
                SENSES & CONTROLLED DEFINITIONS · 语料驱动义项划分
              </div>
              {entry.senses.map((sense) => (
                <div key={sense.num} className="sense-item">
                  <div className="sense-zh">
                    <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--emerald)', marginRight: 6 }}>
                      {sense.num}.
                    </strong>
                    {sense.definition}
                  </div>
                  {sense.controlledEn && <div className="sense-en">{sense.controlledEn}</div>}
                  {sense.evidenceIds?.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                      <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>真实语料出处：</span>
                      {sense.evidenceIds.map((id) => (
                        <button
                          key={id}
                          type="button"
                          className="cite-badge"
                          onClick={() => onCiteClick?.(id)}
                          title={`点击定位语料切块 ${id}`}
                        >
                          [{id}] <ExternalLink size={10} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Top Collocations Strip */}
          {collocations.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div className="kicker" style={{ marginBottom: 7 }}>
                ATTESTED COLLOCATIONS · 真实高频搭配
              </div>
              <div className="chip-row">
                {collocations.slice(0, 8).map((c) => (
                  <span
                    key={c.word}
                    className={`prosody-badge ${c.polarity}`}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}
                  >
                    {c.word} (f={c.freq}, PMI {c.pmi})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Lexicographer Usage & Semantic Prosody Note */}
          {entry.usageNote && (
            <div className="usage-note-box">
              <strong>词典用法与语义韵注记：</strong>
              {entry.usageNote}
            </div>
          )}
        </article>

        {/* Right: Verbatim Grounded Corpus Evidence Rail */}
        <aside className="evidence-rail" aria-label="RAG 检索原文出处证据">
          <div className="kicker">
            RETRIEVED EVIDENCE PROVENANCE · 原文例证溯源 ({evidenceChunks.length})
          </div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: -4 }}>
            每条释义均严格绑定下列真实语料原文，点击左侧 [Sxx] 徽标可高亮对应切块
          </div>

          {evidenceChunks.length === 0 ? (
            <div className="evidence-card" style={{ color: 'var(--ink-muted)' }}>
              当前语料库无匹配证据片段。
            </div>
          ) : (
            evidenceChunks.slice(0, 8).map((chunk) => (
              <div
                key={chunk.id}
                id={`evidence-${chunk.id}`}
                className={`evidence-card ${activeCiteId === chunk.id ? 'active' : ''}`}
                onClick={() => onCiteClick?.(chunk.id)}
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="cite-badge">[{chunk.id}]</span>
                    <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)', fontWeight: 500 }}>
                      {chunk.sourceTag}
                    </span>
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--emerald)', fontWeight: 600 }}>
                    cos {chunk.score.toFixed(3)}
                  </span>
                </div>
                <div style={{ lineHeight: 1.6 }}>{highlightNodeInText(chunk.text, headword)}</div>
              </div>
            ))
          )}
        </aside>
      </div>
    </div>
  );
}

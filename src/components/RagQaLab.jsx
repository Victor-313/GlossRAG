import React, { useState } from 'react';
import { HelpCircle, Search, ShieldCheck, ShieldAlert } from 'lucide-react';
import { askCorpusRAG } from '../engine/ragLexicographer.js';

export function RagQaLab({ index, sampleQuestions = [], apiConfig, onCiteClick }) {
  const [question, setQuestion] = useState(sampleQuestions[0] || '');
  const [loading, setLoading] = useState(false);
  const [qaResult, setQaResult] = useState(null);
  const [err, setErr] = useState('');

  const handleAsk = async (overrideQ) => {
    const q = (overrideQ ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setLoading(true);
    setErr('');
    try {
      const res = await askCorpusRAG({ index, question: q, apiConfig, topK: 4 });
      setQaResult(res);
    } catch (e) {
      setErr(e.message || '问答请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="kicker" style={{ marginBottom: 4 }}>
        <HelpCircle size={13} /> RAG 语料溯源问答与检索对比实验室（单元09.5 + 单元10.4）
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginBottom: 14 }}>
        对当前专门语料库自由提问，正面对比「关键词检索 vs. 向量语义检索」，并可点击库外陷阱题验证<strong>防幻觉低分拒答机制</strong>。
      </div>

      <div className="search-row">
        <input
          type="text"
          className="search-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAsk();
          }}
          placeholder="输入针对当前语料库的问题（也可输入无关问题测试低分拒答）…"
        />
        <button type="button" className="btn-primary" onClick={() => handleAsk()} disabled={loading}>
          <Search size={15} /> {loading ? '检索生成中…' : '运行 RAG 溯源问答'}
        </button>
      </div>

      {sampleQuestions.length > 0 && (
        <div className="chip-row" style={{ marginTop: 10 }}>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>一键测试题：</span>
          {sampleQuestions.map((sq, idx) => (
            <button
              key={idx}
              type="button"
              className="word-chip"
              onClick={() => handleAsk(sq)}
            >
              {sq}
            </button>
          ))}
        </div>
      )}

      {err && (
        <div className="diag-banner low" style={{ marginTop: 14 }}>
          {err}
        </div>
      )}

      {qaResult && (
        <div>
          <div className={`qa-answer-box ${qaResult.refused ? 'refused' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
                {qaResult.refused ? <ShieldAlert size={16} /> : <ShieldCheck size={16} color="var(--emerald)" />}
                {qaResult.refused ? '已触发防幻觉低分拒答' : '基于检索证据的溯源回答'}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                Top-1 余弦 = <strong>{qaResult.top1Score.toFixed(3)}</strong> · 模式：{qaResult.mode}
              </span>
            </div>
            <div>{qaResult.answer}</div>
          </div>

          {/* Keyword vs Vector Retrieval Side-by-Side Comparison (单元09.5) */}
          <div className="qa-compare-grid">
            <div className="chart-box">
              <h4 className="chart-title">纯关键词检索（字面重叠）</h4>
              <p className="chart-sub">仅统计查询词与切块的字面匹配数，遇到近义/形态变化易漏检</p>
              {qaResult.comparison.keywordHits.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--prosody-neg)' }}>
                  0 条命中（字面无重叠，关键词检索失效）
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {qaResult.comparison.keywordHits.map((h) => (
                    <div key={h.chunk.id} className="chunk-mini-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                        <button type="button" className="cite-badge" onClick={() => onCiteClick?.(h.chunk.id)}>
                          [{h.chunk.id}]
                        </button>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>重叠词 {h.overlap} 个</span>
                      </div>
                      <div>{h.chunk.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="chart-box">
              <h4 className="chart-title">向量语义检索（TF-IDF + N-gram 余弦）</h4>
              <p className="chart-sub">计算查询向量与全部语料切块的余弦相似度，并按阈值判定知识库缺口</p>
              {qaResult.comparison.vectorHits.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--prosody-neg)' }}>
                  无高于 0.08 的有效向量命中（判定为知识库缺口）
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {qaResult.comparison.vectorHits.map((h) => (
                    <div key={h.chunk.id} className="chunk-mini-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                        <button type="button" className="cite-badge" onClick={() => onCiteClick?.(h.chunk.id)}>
                          [{h.chunk.id}]
                        </button>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--emerald)', fontWeight: 600 }}>
                          cos = {h.score.toFixed(3)}
                        </span>
                      </div>
                      <div>{h.chunk.text}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

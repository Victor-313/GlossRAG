import React, { useState } from 'react';

export function KwicTable({ kwicLines = [], headword, onCiteClick }) {
  const [filter, setFilter] = useState('all');

  const filtered =
    filter === 'all' ? kwicLines : kwicLines.filter((line) => line.prosody === filter);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div>
          <div className="kicker">KWIC CONCORDANCER · 语境共现索引行（AntConc / Sketch Engine 范式）</div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
            共检出 <strong>{kwicLines.length}</strong> 条包含「{headword}」的真实索引行，点击出典编号可定位左侧原文切块
          </div>
        </div>

        <div className="chip-row">
          {[
            { id: 'all', label: `全部 (${kwicLines.length})` },
            { id: 'positive', label: `积极 (${kwicLines.filter((l) => l.prosody === 'positive').length})` },
            { id: 'neutral', label: `中性 (${kwicLines.filter((l) => l.prosody === 'neutral').length})` },
            { id: 'negative', label: `消极 (${kwicLines.filter((l) => l.prosody === 'negative').length})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`word-chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          style={{
            padding: '28px 18px',
            textAlign: 'center',
            border: '1px dashed var(--border-strong)',
            borderRadius: 6,
            color: 'var(--ink-muted)',
            fontSize: 13.5,
          }}
        >
          当前筛选条件下无匹配 KWIC 索引行。
        </div>
      ) : (
        <div className="kwic-table-wrap">
          <table className="kwic-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left', width: 118 }}>出处 / 语域</th>
                <th style={{ textAlign: 'right' }}>左语境 (Left Context)</th>
                <th style={{ textAlign: 'center' }}>节点词</th>
                <th style={{ textAlign: 'left' }}>右语境 (Right Context)</th>
                <th style={{ textAlign: 'center', width: 110 }}>语义韵判定</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((line) => (
                <tr key={line.id}>
                  <td>
                    <button
                      type="button"
                      className="cite-badge"
                      onClick={() => onCiteClick?.(line.chunkId)}
                      title="点击在左侧语料浏览器高亮该出处"
                    >
                      [{line.chunkId}]
                    </button>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 3 }}>
                      {line.sourceTag}
                    </div>
                  </td>
                  <td className="kwic-left">{line.leftContext}</td>
                  <td className="kwic-node">{line.node}</td>
                  <td className="kwic-right">{line.rightContext}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`prosody-badge ${line.prosody}`}>
                      {line.prosody === 'positive'
                        ? '积极 +'
                        : line.prosody === 'negative'
                          ? '消极 −'
                          : '中性 ·'}
                    </span>
                    {(line.negTriggers.length > 0 || line.posTriggers.length > 0) && (
                      <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                        {[...line.negTriggers, ...line.posTriggers].slice(0, 2).join(', ')}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

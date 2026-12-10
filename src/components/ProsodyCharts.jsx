import React from 'react';

/**
 * Semantic Prosody SVG Donut Chart + Polarity Gauge + Trigger Cue Clouds
 */
export function ProsodyCharts({ prosody, collocations, headword }) {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  const posLen = (prosody.positivePct / 100) * circumference;
  const neuLen = (prosody.neutralPct / 100) * circumference;
  const negLen = (prosody.negativePct / 100) * circumference;

  const maxPmi = Math.max(3, ...collocations.map((c) => Math.abs(c.pmi)));

  return (
    <div className="charts-two">
      {/* Left: Semantic Prosody Donut & Evaluative Cues */}
      <div className="chart-box">
        <h4 className="chart-title">语义韵极性分布（Semantic Prosody）</h4>
        <p className="chart-sub">
          基于「{headword}」全部 {prosody.total} 条真实 KWIC 共现语境窗口的褒贬评价统计
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap', justifyContent: 'center' }}>
          <svg viewBox="0 0 176 176" width="168" height="168" aria-label="语义韵分布环形图">
            <circle cx="88" cy="88" r={radius} fill="none" stroke="#ebf0ec" strokeWidth="22" />
            {prosody.total > 0 && (
              <g transform="rotate(-90 88 88)">
                {/* Positive arc */}
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  fill="none"
                  stroke="#0d7a55"
                  strokeWidth="22"
                  strokeDasharray={`${posLen} ${circumference}`}
                  strokeDashoffset="0"
                />
                {/* Neutral arc */}
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  fill="none"
                  stroke="#d19a2e"
                  strokeWidth="22"
                  strokeDasharray={`${neuLen} ${circumference}`}
                  strokeDashoffset={-posLen}
                />
                {/* Negative arc */}
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  fill="none"
                  stroke="#b43442"
                  strokeWidth="22"
                  strokeDasharray={`${negLen} ${circumference}`}
                  strokeDashoffset={-(posLen + neuLen)}
                />
              </g>
            )}
            <text x="88" y="82" textAnchor="middle" fontSize="22" fontWeight="700" fontFamily="JetBrains Mono" fill="#10231c">
              {prosody.polarityIndex > 0 ? `+${prosody.polarityIndex}` : prosody.polarityIndex}
            </text>
            <text x="88" y="102" textAnchor="middle" fontSize="11" fill="#6c7f77">
              极性指数 (-1~+1)
            </text>
          </svg>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, minWidth: 165 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#0d7a55' }} /> 积极语境 (Pos)
              </span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>{prosody.positive} 条 ({prosody.positivePct}%)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#d19a2e' }} /> 中性语境 (Neu)
              </span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>{prosody.neutral} 条 ({prosody.neutralPct}%)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: '#b43442' }} /> 消极语境 (Neg)
              </span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>{prosody.negative} 条 ({prosody.negativePct}%)</strong>
            </div>
            <div style={{ marginTop: 4 }}>
              <span className={`prosody-badge ${prosody.verdictType}`}>{prosody.verdict}</span>
            </div>
          </div>
        </div>

        {/* Evaluative Trigger Cues */}
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px dashed var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--prosody-neg)', marginBottom: 5 }}>
              共现消极评价线索词：
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {prosody.topNegCues.length === 0 ? (
                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>（无显著消极线索词）</span>
              ) : (
                prosody.topNegCues.map((c) => (
                  <span key={c.word} className="prosody-badge negative" style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
                    {c.word} ×{c.count}
                  </span>
                ))
              )}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--prosody-pos)', marginBottom: 5 }}>
              共现积极评价线索词：
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {prosody.topPosCues.length === 0 ? (
                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>（无显著积极线索词）</span>
              ) : (
                prosody.topPosCues.map((c) => (
                  <span key={c.word} className="prosody-badge positive" style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
                    {c.word} ×{c.count}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right: PMI Statistical Collocation Bar Chart */}
      <div className="chart-box">
        <h4 className="chart-title">显著搭配词与点互信息（PMI Collocations）</h4>
        <p className="chart-sub">
          ±4 词窗口共现统计（中文采用原生 Intl.Segmenter 分词），按共现频次与 PMI 联合排序
        </p>

        {collocations.length === 0 ? (
          <div style={{ padding: '24px 0', color: 'var(--ink-muted)', fontSize: 13 }}>
            暂无足够共现数据，请扩大专门语料规模或切换查询词头。
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {collocations.slice(0, 10).map((col) => {
              const barWidth = Math.max(12, Math.min(100, (Math.max(0.4, col.pmi) / maxPmi) * 100));
              const barColor =
                col.polarity === 'negative'
                  ? '#b43442'
                  : col.polarity === 'positive'
                    ? '#0d7a55'
                    : '#1e4e8c';
              return (
                <div
                  key={col.word}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '92px 1fr 142px',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 12.5,
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={col.word}
                  >
                    {col.word}
                  </span>
                  <div style={{ height: 11, background: '#ebf0ec', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${barWidth}%`,
                        height: '100%',
                        background: barColor,
                        borderRadius: 4,
                      }}
                    />
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-secondary)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    f={col.freq} · PMI {col.pmi} · {col.position.slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div
          style={{
            marginTop: 16,
            padding: '10px 12px',
            borderRadius: 6,
            background: 'var(--bg-canvas)',
            fontSize: 12,
            color: 'var(--ink-secondary)',
          }}
        >
          <strong>语言学提示：</strong>PMI（点互信息）越高，说明该词与「{headword}」的绑定越超出随机共现；颜色标示搭配词的情感极性（绿=积极，蓝=中性，红=消极）。
        </div>
      </div>
    </div>
  );
}

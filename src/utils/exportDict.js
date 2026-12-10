// Export utilities for GlossRAG: Printable Specialized Mini-Dictionary (HTML/PDF), Markdown Glossary, JSON Research Data

export function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildDictionaryMarkdown(savedEntries, corpusName = '自建专门语料库') {
  const header = `# ${corpusName} · 语料驱动学习者词典\n\n> 由 **GlossRAG 语料词典通** 基于真实语料检索溯源与语义韵统计编纂（共收录 ${savedEntries.length} 条词目）。\n\n---\n\n`;
  const body = savedEntries
    .map((item, idx) => {
      const sensesMd = (item.senses || [])
        .map(
          (s) =>
            `${s.num}. **${s.definition}**${s.controlledEn ? `\n   - *Controlled Gloss*: ${s.controlledEn}` : ''}\n   - 语料出处：${(s.evidenceIds || []).map((id) => `\`[${id}]\``).join(' ') || '无'}`
        )
        .join('\n');

      const exMd = (item.examples || [])
        .map((ex) => `> - \`[${ex.id} | ${ex.sourceTag}]\` ${ex.text}`)
        .join('\n');

      return `## ${idx + 1}. ${item.headword} ${item.phonetic ? `\`${item.phonetic}\`` : ''}\n\n- **词性**：${item.pos || '-'}\n- **典型语域**：${item.register || '-'}\n- **语义韵统计**：${item.prosodyVerdict || '-'}\n- **高频搭配**：${(item.topCollocates || []).join('、') || '-'}\n\n### 义项划分\n${sensesMd}\n\n### 真实语料例句（零幻觉溯源）\n${exMd || '> （无）'}\n\n**词典编者注记**：${item.usageNote || '-'}\n\n---\n`;
    })
    .join('\n');

  const footer = `\n## 学术诚信与语料溯源声明\n- 本词典所有例句均严格抽取自原始专门语料库，并附 \`[Sxx]\` 切块溯源编号；语义韵与 PMI 搭配指标由确定性语料计算引擎得出，经编者人工复核定稿。\n`;
  return header + body + footer;
}

export function buildDictionaryHtml(savedEntries, corpusName = '专门领域学习者词典') {
  const cards = savedEntries
    .map(
      (item) => `
    <article class="entry">
      <div class="head-row">
        <h2>${item.headword}</h2>
        ${item.phonetic ? `<span class="phon">${item.phonetic}</span>` : ''}
        <span class="pos">${item.pos || ''}</span>
        <span class="reg">${item.register || ''}</span>
      </div>
      <div class="prosody-bar">语义韵判定：<strong>${item.prosodyVerdict || '-'}</strong> ｜ 高频搭配：${(item.topCollocates || []).join(' · ') || '-'}</div>
      <ol class="senses">
        ${(item.senses || [])
          .map(
            (s) =>
              `<li><strong>${s.definition}</strong>${s.controlledEn ? `<div class="en-gloss">${s.controlledEn}</div>` : ''}<div class="cites">出处：${(s.evidenceIds || []).map((id) => `[${id}]`).join(' ')}</div></li>`
          )
          .join('')}
      </ol>
      ${
        item.examples?.length
          ? `<div class="examples"><h4>真实语料例句</h4>${item.examples
              .map((ex) => `<p><span class="cite-id">[${ex.id} · ${ex.sourceTag}]</span> ${ex.text}</p>`)
              .join('')}</div>`
          : ''
      }
      <div class="note"><strong>用法注记：</strong>${item.usageNote || ''}</div>
    </article>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${corpusName} · GlossRAG 词典编纂稿</title>
<style>
  body { font-family: Georgia, "Noto Serif SC", serif; color: #0f241d; max-width: 820px; margin: 36px auto; padding: 0 24px; line-height: 1.7; background: #fff; }
  header { border-bottom: 2.5px solid #0f241d; padding-bottom: 12px; margin-bottom: 28px; display: flex; justify-content: space-between; align-items: baseline; }
  h1 { font-size: 24px; margin: 0; }
  .meta { font-family: monospace; font-size: 12px; color: #0d6e52; }
  .entry { border-bottom: 1px solid #d7dfd9; padding-bottom: 22px; margin-bottom: 24px; page-break-inside: avoid; }
  .head-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; }
  .head-row h2 { margin: 0; font-size: 22px; color: #0d6e52; }
  .phon { font-family: monospace; font-size: 13px; color: #475569; }
  .pos { font-style: italic; font-size: 13px; color: #1e4e8c; }
  .reg { font-size: 12px; background: #eef4f1; padding: 2px 8px; border-radius: 4px; }
  .prosody-bar { margin: 8px 0 12px; font-size: 12.5px; background: #f6f7f4; border-left: 3px solid #0d6e52; padding: 7px 12px; }
  .senses { margin: 0 0 12px 20px; padding: 0; }
  .senses li { margin-bottom: 8px; font-size: 14.5px; }
  .en-gloss { font-style: italic; color: #475569; font-size: 13px; }
  .cites { font-family: monospace; font-size: 11.5px; color: #1e4e8c; }
  .examples h4 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin: 10px 0 6px; }
  .examples p { margin: 0 0 6px; font-size: 13.5px; }
  .cite-id { font-family: monospace; color: #0d6e52; font-weight: 600; }
  .note { font-size: 13px; color: #334155; background: #fdfbf7; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 4px; margin-top: 10px; }
  footer { margin-top: 32px; font-size: 12px; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <header>
    <h1>${corpusName}</h1>
    <span class="meta">GlossRAG 语料驱动词典 · 共 ${savedEntries.length} 词条</span>
  </header>
  ${cards}
  <footer>由 GlossRAG 语料词典通生成 · 所有例句均附真实语料出处编号 · 按 Ctrl/Cmd + P 可打印或保存为 PDF</footer>
</body>
</html>`;
}

import React, { useState } from 'react';
import {
  BookMarked,
  Download,
  Edit3,
  FileCode2,
  KeyRound,
  Printer,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { API_PRESETS } from '../engine/ragLexicographer.js';
import {
  buildDictionaryHtml,
  buildDictionaryMarkdown,
  downloadFile,
} from '../utils/exportDict.js';

export function ApiSettingsModal({ config, onSave, onClose }) {
  const [draft, setDraft] = useState(config);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label="大模型 API 与运行模式配置"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={18} color="var(--emerald)" />
            <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 18 }}>
              大模型 API 与 RAG 运行模式配置
            </h3>
          </div>
          <button type="button" className="btn-outline" style={{ padding: '4px 8px' }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="diag-banner high">
          <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>密钥安全铁律（单元05）：</strong>API Key 仅存储在您的浏览器本地 <code>localStorage</code>，直接从浏览器请求您指定的端点，绝不写入代码仓库或上传第三方中转服务器。
          </div>
        </div>

        <div className="form-field">
          <label>运行模式</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`word-chip ${!draft.enabled ? 'active' : ''}`}
              style={{ flex: 1, padding: '8px 10px' }}
              onClick={() => setDraft((p) => ({ ...p, enabled: false }))}
            >
              离线溯源演示模式（免 Key）
            </button>
            <button
              type="button"
              className={`word-chip ${draft.enabled ? 'active' : ''}`}
              style={{ flex: 1, padding: '8px 10px' }}
              onClick={() => setDraft((p) => ({ ...p, enabled: true }))}
            >
              实时 RAG API 模式（任意语料智能编纂）
            </button>
          </div>
        </div>

        {draft.enabled && (
          <>
            <div className="form-field">
              <label>课程常用端点一键填充</label>
              <div className="chip-row">
                {API_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`word-chip ${draft.baseUrl === p.baseUrl ? 'active' : ''}`}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, enabled: true, baseUrl: p.baseUrl, model: p.model }))
                    }
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label>Base URL（OpenAI 兼容端点）</label>
              <input
                type="text"
                className="form-input"
                value={draft.baseUrl}
                onChange={(e) => setDraft((p) => ({ ...p, baseUrl: e.target.value }))}
                placeholder="https://api.deepseek.com/v1"
              />
            </div>

            <div className="form-field">
              <label>Model ID</label>
              <input
                type="text"
                className="form-input"
                value={draft.model}
                onChange={(e) => setDraft((p) => ({ ...p, model: e.target.value }))}
                placeholder="deepseek-chat"
              />
            </div>

            <div className="form-field">
              <label>API Key（本地 Ollama 可留空）</label>
              <input
                type="password"
                className="form-input"
                value={draft.apiKey}
                onChange={(e) => setDraft((p) => ({ ...p, apiKey: e.target.value }))}
                placeholder="sk-..."
              />
            </div>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="btn-outline" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
          >
            保存配置
          </button>
        </div>
      </div>
    </div>
  );
}

export function MiniDictionaryModal({ entries, corpusName, onUpdateNote, onDelete, onClose }) {
  const [editingKey, setEditingKey] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        style={{ maxWidth: 680 }}
        role="dialog"
        aria-modal="true"
        aria-label="自编专门词典稿"
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookMarked size={18} color="var(--emerald)" />
            <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 18 }}>
              自编专门词典稿（人机协同校验 · 共 {entries.length} 条）
            </h3>
          </div>
          <button type="button" className="btn-outline" style={{ padding: '4px 8px' }} onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {/* Export Action Strip */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '7px 13px', fontSize: 12.5 }}
            disabled={entries.length === 0}
            onClick={() =>
              downloadFile(
                'GlossRAG-MiniDictionary.html',
                buildDictionaryHtml(entries, corpusName),
                'text/html;charset=utf-8'
              )
            }
          >
            <Printer size={14} /> 导出印刷版词典 (HTML/PDF)
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={entries.length === 0}
            onClick={() =>
              downloadFile(
                'GlossRAG-MiniDictionary.md',
                buildDictionaryMarkdown(entries, corpusName),
                'text/markdown;charset=utf-8'
              )
            }
          >
            <Download size={14} /> 导出 Markdown
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={entries.length === 0}
            onClick={() =>
              downloadFile(
                'GlossRAG-MiniDictionary.json',
                JSON.stringify(entries, null, 2),
                'application/json;charset=utf-8'
              )
            }
          >
            <FileCode2 size={14} /> 导出 JSON 词库
          </button>
        </div>

        {entries.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 13.5 }}>
            尚未收录词条。在主工作区编纂任意词头后，点击「收录进自编词典」，即可在此处进行人工润色定稿并一键导出为完整小型词典！
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {entries.map((item) => {
              const isEditing = editingKey === item.key;
              return (
                <div key={item.key} className="evidence-card" style={{ background: '#fff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--emerald)' }}>
                        {item.headword}
                      </strong>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{item.pos}</span>
                      <span className="meta-tag">{item.prosodyVerdict}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        onClick={() => {
                          if (isEditing) {
                            onUpdateNote(item.key, noteDraft);
                            setEditingKey(null);
                          } else {
                            setEditingKey(item.key);
                            setNoteDraft(item.usageNote || '');
                          }
                        }}
                      >
                        <Edit3 size={12} /> {isEditing ? '保存修订' : '人工润色注记'}
                      </button>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '4px 8px', color: 'var(--prosody-neg)' }}
                        onClick={() => onDelete(item.key)}
                        aria-label="删除词条"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {item.senses?.[0] && (
                    <div style={{ fontSize: 13, marginTop: 6 }}>
                      <strong>义项 1：</strong>
                      {item.senses[0].definition}
                    </div>
                  )}

                  {isEditing ? (
                    <textarea
                      className="corpus-editor"
                      style={{ minHeight: 72 }}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                    />
                  ) : (
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 5 }}>
                      <strong>编者注记：</strong>
                      {item.usageNote}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

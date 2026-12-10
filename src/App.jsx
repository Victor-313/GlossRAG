import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  BarChart3,
  BookMarked,
  BookOpen,
  Database,
  HelpCircle,
  Search,
  Settings2,
  Upload,
} from 'lucide-react';
import { BUILTIN_CORPORA } from './data/corpora.js';
import { buildVectorIndex, chunkCorpusText } from './engine/corpusEngine.js';
import { compileDictionaryEntry } from './engine/ragLexicographer.js';
import { DictionaryCard } from './components/DictionaryCard.jsx';
import { KwicTable } from './components/KwicTable.jsx';
import { ProsodyCharts } from './components/ProsodyCharts.jsx';
import { RagQaLab } from './components/RagQaLab.jsx';
import { ApiSettingsModal, MiniDictionaryModal } from './components/Modals.jsx';

const STORAGE_API_KEY = 'glossrag_api_config_v1';
const STORAGE_DICT_KEY = 'glossrag_saved_dictionary_v1';

export default function App() {
  const [selectedCorpusId, setSelectedCorpusId] = useState(BUILTIN_CORPORA[0].id);
  const [corpusName, setCorpusName] = useState(BUILTIN_CORPORA[0].name);
  const [corpusText, setCorpusText] = useState(BUILTIN_CORPORA[0].rawText);
  const [showCorpusEditor, setShowCorpusEditor] = useState(false);

  const [headwordInput, setHeadwordInput] = useState(BUILTIN_CORPORA[0].sampleHeadwords[0]);
  const [activeTab, setActiveTab] = useState('entry');
  const [activeCiteId, setActiveCiteId] = useState(null);

  const [apiConfig, setApiConfig] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_API_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      enabled: false,
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      apiKey: '',
    };
  });

  const [savedDict, setSavedDict] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DICT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [showApiModal, setShowApiModal] = useState(false);
  const [showDictModal, setShowDictModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [compileResult, setCompileResult] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_API_KEY, JSON.stringify(apiConfig));
    } catch {
      // ignore
    }
  }, [apiConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DICT_KEY, JSON.stringify(savedDict));
    } catch {
      // ignore
    }
  }, [savedDict]);

  // Live deterministic chunking & TF-IDF + N-gram vector index whenever corpusText changes
  const vectorIndex = useMemo(() => {
    const chunks = chunkCorpusText(corpusText, corpusName);
    return buildVectorIndex(chunks);
  }, [corpusText, corpusName]);

  const activeCorpusMeta = BUILTIN_CORPORA.find((c) => c.id === selectedCorpusId);

  const runCompile = async (overrideWord, overrideIndex, overrideCorpusId) => {
    const hw = (overrideWord ?? headwordInput).trim();
    if (!hw) return;
    setHeadwordInput(hw);
    setLoading(true);
    setErrorMsg('');
    setActiveCiteId(null);

    try {
      const res = await compileDictionaryEntry({
        index: overrideIndex || vectorIndex,
        corpusId: overrideCorpusId !== undefined ? overrideCorpusId : selectedCorpusId,
        headword: hw,
        apiConfig,
      });
      setCompileResult(res);
    } catch (err) {
      setErrorMsg(err.message || '编纂词条失败，请检查配置后重试。');
    } finally {
      setLoading(false);
    }
  };

  // Auto-compile default showcase word on first mount
  useEffect(() => {
    runCompile(BUILTIN_CORPORA[0].sampleHeadwords[0], vectorIndex, BUILTIN_CORPORA[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCorpus = (corpus) => {
    setSelectedCorpusId(corpus.id);
    setCorpusName(corpus.name);
    setCorpusText(corpus.rawText);
    setShowCorpusEditor(false);
    const nextChunks = chunkCorpusText(corpus.rawText, corpus.name);
    const nextIndex = buildVectorIndex(nextChunks);
    const firstWord = corpus.sampleHeadwords[0];
    setHeadwordInput(firstWord);
    setActiveTab('entry');
    runCompile(firstWord, nextIndex, corpus.id);
  };

  const handleUploadFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || '').trim();
      if (txt) {
        setSelectedCorpusId('custom-upload');
        setCorpusName(file.name.replace(/\.(txt|md)$/i, ''));
        setCorpusText(txt);
        setShowCorpusEditor(true);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleCiteClick = (chunkId) => {
    setActiveCiteId(chunkId);
    const sideEl = document.getElementById(`chunk-${chunkId}`);
    if (sideEl) sideEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const evEl = document.getElementById(`evidence-${chunkId}`);
    if (evEl) evEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const currentEntryKey = compileResult
    ? `${selectedCorpusId || 'custom'}::${compileResult.headword.toLowerCase()}`
    : '';
  const isCurrentSaved = savedDict.some((d) => d.key === currentEntryKey);

  const handleSaveEntry = () => {
    if (!compileResult || compileResult.status !== 'grounded') return;
    if (isCurrentSaved) return;
    const { entry, prosody, collocations, evidenceChunks } = compileResult;
    const examples = evidenceChunks.slice(0, 4).map((c) => ({
      id: c.id,
      sourceTag: c.sourceTag,
      text: c.text,
    }));
    const newItem = {
      key: currentEntryKey,
      headword: entry.headword || compileResult.headword,
      phonetic: entry.phonetic || '',
      pos: entry.pos || '',
      register: entry.register || '',
      prosodyVerdict: prosody.verdict,
      topCollocates: collocations.slice(0, 6).map((c) => c.word),
      senses: entry.senses || [],
      usageNote: entry.usageNote || '',
      examples,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    setSavedDict((prev) => [newItem, ...prev]);
  };

  const isLiveMode = Boolean(
    apiConfig.enabled &&
      apiConfig.baseUrl &&
      (apiConfig.apiKey?.trim() || apiConfig.baseUrl.includes('localhost'))
  );

  return (
    <div>
      {/* ==================== Masthead ==================== */}
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-group">
            <div className="brand-mark">
              <span className="brand-seal" aria-hidden="true">G</span>
              <h1 className="brand-title">GlossRAG</h1>
            </div>
            <span className="brand-cn">语料词典通</span>
            <span className="brand-tagline">Corpus Lexicography × Semantic Prosody RAG</span>
          </div>

          <div className="masthead-actions">
            <button
              type="button"
              className={`mode-pill ${isLiveMode ? 'live' : ''}`}
              onClick={() => setShowApiModal(true)}
            >
              <span className="status-dot" />
              {isLiveMode ? `实时 RAG · ${apiConfig.model}` : '离线向量溯源模式（免 Key）'}
            </button>

            <button type="button" className="btn-outline" onClick={() => setShowDictModal(true)}>
              <BookMarked size={15} />
              自编词典稿
              {savedDict.length > 0 && <span className="count-pill">{savedDict.length}</span>}
            </button>

            <button type="button" className="btn-outline" onClick={() => setShowApiModal(true)}>
              <Settings2 size={15} />
              API 配置
            </button>
          </div>
        </div>
      </header>

      {/* ==================== Two-Column Corpus Workbench ==================== */}
      <main className="app-shell">
        {/* Left Sidebar: Specialized Corpus Manager & Live Chunk Provenance Browser */}
        <aside className="corpus-sidebar" aria-label="专门语料库与切块索引管理">
          <section className="card sidebar-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div className="kicker">
                <Database size={13} /> 01 · 专门语料库
              </div>
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '4px 9px', fontSize: 12 }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={12} /> 导入 TXT/MD
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md"
                style={{ display: 'none' }}
                onChange={handleUploadFile}
              />
            </div>

            <div className="corpus-list">
              {BUILTIN_CORPORA.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`corpus-item ${selectedCorpusId === c.id ? 'active' : ''}`}
                  onClick={() => handleSelectCorpus(c)}
                >
                  <span className="corpus-item-title">{c.name}</span>
                  <span className="corpus-item-tag">{c.tag}</span>
                </button>
              ))}
            </div>

            {/* Live Corpus Vector Index Stats */}
            <div className="corpus-stats-grid">
              <div className="stat-mini">
                <div className="stat-mini-val">{vectorIndex.stats.chunkCount}</div>
                <div className="stat-mini-lbl">语料切块</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-val">{vectorIndex.stats.totalTokens}</div>
                <div className="stat-mini-lbl">总词元</div>
              </div>
              <div className="stat-mini">
                <div className="stat-mini-val">{vectorIndex.vocabSize}</div>
                <div className="stat-mini-lbl">向量维度</div>
              </div>
            </div>

            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--ink-secondary)', fontWeight: 500 }}>
                当前库：{corpusName}
              </span>
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '3px 9px', fontSize: 11.5 }}
                onClick={() => setShowCorpusEditor((v) => !v)}
              >
                {showCorpusEditor ? '收起文本编辑' : '编辑 / 粘贴自建语料'}
              </button>
            </div>

            {showCorpusEditor && (
              <div>
                <textarea
                  className="corpus-editor"
                  value={corpusText}
                  onChange={(e) => {
                    setCorpusText(e.target.value);
                    if (activeCorpusMeta && e.target.value !== activeCorpusMeta.rawText) {
                      setSelectedCorpusId('custom-edited');
                    }
                  }}
                  placeholder="每行一条语料，可用 [来源标签] 开头，例如：[新闻语料] Prolonged drought caused..."
                />
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 4 }}>
                  修改文本后向量索引实时重建，支持任意中英文专门语料。
                </div>
              </div>
            )}
          </section>

          {/* Live Provenance Chunk Browser */}
          <section className="card sidebar-section">
            <div className="kicker">PROVENANCE INDEX · 语料切块溯源列表</div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 3 }}>
              点击右侧词条中的 <code>[Sxx]</code> 徽标可瞬间定位原始语料
            </div>
            <div className="chunk-browser">
              {vectorIndex.chunks.map((c) => (
                <div
                  key={c.id}
                  id={`chunk-${c.id}`}
                  className={`chunk-mini-card ${activeCiteId === c.id ? 'highlighted' : ''}`}
                  onClick={() => setActiveCiteId(c.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span className="cite-badge">[{c.id}]</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{c.sourceTag}</span>
                  </div>
                  <div>{c.text}</div>
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* Right Main Column: Search Deck + 4-Tab Lexicography Studio */}
        <div className="main-column">
          <section className="card search-deck" aria-label="词头检索与词典编纂控制台">
            <div className="kicker">
              <Search size={13} /> 02 · 输入目标词头，启动零幻觉 RAG 词典编纂与语义韵分析
            </div>

            <div className="search-row">
              <input
                type="text"
                className="search-input"
                value={headwordInput}
                onChange={(e) => setHeadwordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runCompile();
                }}
                placeholder="输入英文或中文目标词（如 cause、provide、内卷、松弛感，或库外词测试拒答）…"
                aria-label="目标词头输入框"
              />
              <button
                type="button"
                className="btn-primary"
                onClick={() => runCompile()}
                disabled={loading}
              >
                <Search size={15} />
                {loading ? '检索编纂中…' : '编纂词条并分析语义韵'}
              </button>
            </div>

            <div className="chip-row">
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>本库典型词头：</span>
              {(activeCorpusMeta?.sampleHeadwords || []).map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`word-chip ${compileResult?.headword === w ? 'active' : ''}`}
                  onClick={() => runCompile(w)}
                >
                  {w}
                </button>
              ))}
              <button
                type="button"
                className="word-chip"
                style={{ borderStyle: 'dashed', color: 'var(--prosody-neg)', borderColor: 'rgba(180,52,66,0.45)' }}
                onClick={() => runCompile('quantum_banana')}
                title="点击测试库外不存在的词头，观察防幻觉拒答机制"
              >
                测试库外词拒答
              </button>
            </div>

            {errorMsg && <div className="diag-banner low">{errorMsg}</div>}
          </section>

          {/* 4-Tab Workbench */}
          <section className="card" aria-label="语料词典与语义韵分析工作台">
            <div className="tabs-bar">
              <div className="tab-group" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'entry'}
                  className={`tab-btn ${activeTab === 'entry' ? 'active' : ''}`}
                  onClick={() => setActiveTab('entry')}
                >
                  <BookOpen size={15} /> RAG 词典词条与溯源
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'kwic'}
                  className={`tab-btn ${activeTab === 'kwic' ? 'active' : ''}`}
                  onClick={() => setActiveTab('kwic')}
                >
                  <AlignLeft size={15} /> KWIC 语境索引
                  {compileResult && (
                    <span className="meta-tag" style={{ padding: '1px 6px', fontSize: 11 }}>
                      {compileResult.kwicLines.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'prosody'}
                  className={`tab-btn ${activeTab === 'prosody' ? 'active' : ''}`}
                  onClick={() => setActiveTab('prosody')}
                >
                  <BarChart3 size={15} /> 语义韵与 PMI 搭配
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'qa'}
                  className={`tab-btn ${activeTab === 'qa' ? 'active' : ''}`}
                  onClick={() => setActiveTab('qa')}
                >
                  <HelpCircle size={15} /> RAG 问答与检索对比
                </button>
              </div>

              {compileResult && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--ink-muted)', padding: '6px 0' }}>
                  共现 {compileResult.kwicLines.length} 次 · Top-1 cos {compileResult.retrieval.top1Score.toFixed(3)}
                </span>
              )}
            </div>

            <div className="tab-body" role="tabpanel">
              {activeTab === 'entry' && (
                <DictionaryCard
                  result={compileResult}
                  activeCiteId={activeCiteId}
                  onCiteClick={handleCiteClick}
                  isSaved={isCurrentSaved}
                  onSaveToDictionary={handleSaveEntry}
                />
              )}

              {activeTab === 'kwic' && compileResult && (
                <KwicTable
                  kwicLines={compileResult.kwicLines}
                  headword={compileResult.headword}
                  onCiteClick={handleCiteClick}
                />
              )}

              {activeTab === 'prosody' && compileResult && (
                <ProsodyCharts
                  prosody={compileResult.prosody}
                  collocations={compileResult.collocations}
                  headword={compileResult.headword}
                />
              )}

              {activeTab === 'qa' && (
                <RagQaLab
                  index={vectorIndex}
                  sampleQuestions={activeCorpusMeta?.sampleQuestions || []}
                  apiConfig={apiConfig}
                  onCiteClick={handleCiteClick}
                />
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="footer-bar">
        GlossRAG 语料词典通 · 大语言模型与语言专业应用课程个人项目 · 基于专门语料切块溯源、TF-IDF/N-gram 向量检索、KWIC 索引与语义韵分析
      </footer>

      {showApiModal && (
        <ApiSettingsModal
          config={apiConfig}
          onSave={setApiConfig}
          onClose={() => setShowApiModal(false)}
        />
      )}

      {showDictModal && (
        <MiniDictionaryModal
          entries={savedDict}
          corpusName={corpusName}
          onUpdateNote={(key, newNote) =>
            setSavedDict((prev) => prev.map((item) => (item.key === key ? { ...item, usageNote: newNote } : item)))
          }
          onDelete={(key) => setSavedDict((prev) => prev.filter((item) => item.key !== key))}
          onClose={() => setShowDictModal(false)}
        />
      )}
    </div>
  );
}

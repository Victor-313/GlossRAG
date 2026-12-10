// GlossRAG Orchestrator: Evidence-Grounded Dictionary Compilation + Corpus RAG QA
// Supports Offline Vector+Statistical Grounding Mode (Zero API Key) and Live OpenAI-compatible API Mode.

import { BUILTIN_CORPORA } from '../data/corpora.js';
import {
  analyzeSemanticProsody,
  compareKeywordVsVector,
  extractCollocations,
  extractKWIC,
  retrieveChunks,
} from './corpusEngine.js';

export const API_PRESETS = [
  {
    id: 'deepseek',
    name: 'DeepSeek 官方（课程推荐）',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    id: 'dashscope',
    name: '阿里云通义千问 DashScope',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
  },
  {
    id: 'siliconflow',
    name: '硅基流动 SiliconFlow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen2.5-72B-Instruct',
  },
  {
    id: 'openai',
    name: 'OpenAI 官方',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  {
    id: 'ollama',
    name: '本地 Ollama（单元11）',
    baseUrl: 'http://localhost:11434/v1',
    model: 'qwen2.5:7b',
  },
];

async function callChatCompletion(config, messages, { temperature = 0.2, maxTokens = 1600 } = {}) {
  const cleanBase = config.baseUrl.replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (config.apiKey?.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }

  const res = await fetch(`${cleanBase}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`API 请求失败 (${res.status}): ${errText.slice(0, 180) || res.statusText}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('模型返回为空，请检查模型名或 API 配额。');
  return content.trim();
}

function parseJsonSafe(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    const m = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (m) {
      try {
        return JSON.parse(m[1].trim());
      } catch {
        // continue
      }
    }
    const s = raw.indexOf('{');
    const e = raw.lastIndexOf('}');
    if (s !== -1 && e > s) {
      try {
        return JSON.parse(raw.slice(s, e + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Compile a zero-hallucination, corpus-grounded learner's dictionary entry + semantic prosody + collocations.
 */
export async function compileDictionaryEntry({
  index,
  corpusId,
  headword,
  apiConfig = { enabled: false },
  topK = 8,
}) {
  const hw = (headword || '').trim();
  const startTime = Date.now();

  // 1. Deterministic corpus linguistics computations (100% real, never hallucinated)
  const kwicLines = extractKWIC(index.chunks, hw);
  const prosody = analyzeSemanticProsody(kwicLines);
  const collocations = extractCollocations(kwicLines, index.chunks, hw, 12);
  const retrieval = retrieveChunks(index, hw, Math.max(topK, kwicLines.length));

  // Merge exact KWIC chunks with top vector hits using real retrieval scores (never hardcoded!)
  const evidenceMap = new Map();
  for (const h of retrieval.hits) {
    evidenceMap.set(h.chunk.id, { ...h.chunk, score: h.score, exactMatch: h.exactMatch });
  }
  for (const line of kwicLines) {
    if (!evidenceMap.has(line.chunkId)) {
      const c = index.chunks.find((x) => x.id === line.chunkId);
      if (c) evidenceMap.set(c.id, { ...c, score: retrieval.top1Score, exactMatch: true });
    }
  }
  const evidenceChunks = Array.from(evidenceMap.values()).sort((a, b) => b.score - a.score);

  // Guardrail: Out-of-corpus refusal (Zero Hallucination)
  if (kwicLines.length === 0 && retrieval.top1Score < 0.25) {
    return {
      status: 'not_found',
      headword: hw,
      mode: 'anti-hallucination-guard',
      kwicLines,
      prosody,
      collocations,
      retrieval,
      evidenceChunks,
      entry: {
        headword: hw,
        phonetic: '',
        pos: '未收录',
        register: '当前专门语料库未检出',
        senses: [],
        usageNote: `【防幻觉拒答机制已触发】在当前语料库（共 ${index.chunks.length} 条切块）中未检出「${hw}」的真实共现记录（Top-1 余弦相似度 = ${retrieval.top1Score.toFixed(3)} < 0.25）。按照 RAG 学术规范，系统拒绝凭空编造释义与例句；请先在左侧语料库中补充包含该词的真实文本后再编纂词条。`,
      },
      durationMs: Date.now() - startTime,
    };
  }

  const useLiveApi = Boolean(
    apiConfig?.enabled &&
      apiConfig?.baseUrl &&
      (apiConfig?.apiKey?.trim() || apiConfig.baseUrl.includes('localhost'))
  );

  // 2. Live API RAG Compilation Mode
  if (useLiveApi) {
    const contextBlock = evidenceChunks
      .slice(0, 8)
      .map((c) => `[${c.id} | ${c.sourceTag}] ${c.text}`)
      .join('\n');

    const topCols = collocations
      .slice(0, 6)
      .map((c) => `${c.word}(频次${c.freq}, PMI=${c.pmi})`)
      .join('、');

    const prompt = `你是一名严谨的语料库词典学家（Corpus Lexicographer）。请**严格且仅基于**下方检索到的语料片段，为词头「${hw}」编纂一条零幻觉的学习者词典词条。

要求：
1. 所有义项归纳和例句出典 ID（evidenceIds）必须严格来自下方片段的 [Sxx] 编号，严禁编造任何语料中没有的例句或事实。
2. 结合下方真实统计结果撰写用法说明：共现 ${kwicLines.length} 次；语义韵判定为「${prosody.verdict}」（褒义 ${prosody.positivePct}% / 中性 ${prosody.neutralPct}% / 贬义 ${prosody.negativePct}%）；高频搭配：${topCols || '无'}。
3. 仅返回合法 JSON，格式如下：
{
  "headword": "${hw}",
  "phonetic": "音标或拼音（如可确定，否则留空）",
  "pos": "词性标注",
  "register": "基于语料来源标签归纳的典型语域",
  "senses": [
    {
      "num": 1,
      "definition": "受控清晰中文释义",
      "controlledEn": "concise learner-friendly English gloss",
      "evidenceIds": ["S01", "S02"]
    }
  ],
  "usageNote": "结合搭配、语域与语义韵数据的专业词典用法注记"
}

检索到的真实语料片段：
${contextBlock}`;

    const raw = await callChatCompletion(
      apiConfig,
      [
        {
          role: 'system',
          content: 'You are a rigorous corpus lexicographer. Ground every sense strictly in the provided corpus chunks. Return valid JSON only.',
        },
        { role: 'user', content: prompt },
      ],
      { temperature: 0.2 }
    );

    const parsed = parseJsonSafe(raw);
    if (parsed && Array.isArray(parsed.senses)) {
      // Sanitize evidenceIds to only valid chunk IDs in our index (strict anti-hallucination!)
      const validIds = new Set(index.chunks.map((c) => c.id));
      parsed.senses = parsed.senses.map((s, i) => ({
        num: s.num || i + 1,
        definition: s.definition || '',
        controlledEn: s.controlledEn || '',
        evidenceIds: (s.evidenceIds || []).filter((id) => validIds.has(id)),
      }));

      return {
        status: 'grounded',
        headword: hw,
        mode: 'live-rag-api',
        modelName: apiConfig.model,
        kwicLines,
        prosody,
        collocations,
        retrieval,
        evidenceChunks,
        entry: parsed,
        durationMs: Date.now() - startTime,
      };
    }
  }

  // 3. Offline Mode: Use curated verified entry if built-in corpus & showcase headword match,
  //    OR automatically synthesize a transparent, 100% corpus-grounded draft entry for ANY custom word/corpus!
  const builtinCorpus = BUILTIN_CORPORA.find((c) => c.id === corpusId);
  const curatedMatch =
    builtinCorpus?.curatedEntries?.[hw] ||
    builtinCorpus?.curatedEntries?.[hw.toLowerCase()];

  if (curatedMatch) {
    // Ensure evidenceIds exist in current index (in case user edited the corpus)
    const validIds = new Set(index.chunks.map((c) => c.id));
    const entry = {
      ...curatedMatch,
      senses: curatedMatch.senses.map((s) => ({
        ...s,
        evidenceIds: s.evidenceIds.filter((id) => validIds.has(id)),
      })),
    };
    return {
      status: 'grounded',
      headword: hw,
      mode: 'offline-verified',
      modelName: 'Offline Vector + Lexicography Engine',
      kwicLines,
      prosody,
      collocations,
      retrieval,
      evidenceChunks,
      entry,
      durationMs: Date.now() - startTime,
    };
  }

  // Dynamic deterministic corpus-grounded entry for ANY custom word or uploaded corpus!
  const uniqueSources = [...new Set(kwicLines.map((k) => k.sourceTag))];
  const topColWords = collocations.slice(0, 5).map((c) => c.word);
  const topEvidenceIds = (kwicLines.length > 0 ? kwicLines.map((k) => k.chunkId) : evidenceChunks.map((e) => e.id)).slice(0, 4);
  const uniqueEvIds = [...new Set(topEvidenceIds)];

  const draftEntry = {
    headword: hw,
    phonetic: '',
    pos: '语料归纳词条（离线统计草稿）',
    register: uniqueSources.length > 0 ? uniqueSources.join(' / ') : '自建专门语料',
    senses: [
      {
        num: 1,
        definition: `基于当前语料共 ${kwicLines.length} 次真实出现（覆盖 ${uniqueSources.length || 1} 类来源语域）自动抽取的语境用法；高频共现词包括「${topColWords.join('、') || '暂无显著高频搭配'}」。可在下方“加入自编词典”并开启实时 API 生成精炼释义，或由人工修订定稿。`,
        controlledEn: `Corpus-attested usage (${kwicLines.length} hits); collocates: ${topColWords.join(', ') || 'see KWIC lines'}`,
        evidenceIds: uniqueEvIds,
      },
    ],
    usageNote: `【自动语料诊断】该词在当前语料库中共现 ${kwicLines.length} 次，语义韵判定为「${prosody.verdict}」（褒 ${prosody.positivePct}% / 中 ${prosody.neutralPct}% / 贬 ${prosody.negativePct}%）。点击右上角「API 配置」接入 DeepSeek/通义千问后，可基于上述 ${uniqueEvIds.length} 条真实出处片段自动完成多义项划分与受控词表释义编纂。`,
  };

  return {
    status: 'grounded',
    headword: hw,
    mode: 'offline-statistical',
    modelName: 'Deterministic Corpus Engine',
    kwicLines,
    prosody,
    collocations,
    retrieval,
    evidenceChunks,
    entry: draftEntry,
    durationMs: Date.now() - startTime,
  };
}

/**
 * Interactive RAG Question-Answering over the active corpus with Keyword vs Vector comparison & refusal guard.
 */
export async function askCorpusRAG({ index, question, apiConfig = { enabled: false }, topK = 4 }) {
  const q = (question || '').trim();
  const comparison = compareKeywordVsVector(index, q, topK);
  const retrieval = retrieveChunks(index, q, topK);
  const hits = retrieval.hits;

  // Hallucination refusal threshold (mirrors 单元10.4)
  if (hits.length === 0 || retrieval.top1Score < 0.22) {
    return {
      question: q,
      refused: true,
      top1Score: retrieval.top1Score,
      confidence: 'low',
      comparison,
      hits,
      answer: `【资料中未提及 · 防幻觉拒答】当前问题与语料库所有切块的最高余弦相似度仅为 ${retrieval.top1Score.toFixed(3)}（低于可靠阈值 0.22）。依据 RAG 证据约束原则（单元10.4 知识库缺口诊断），系统拒绝调用通用参数记忆进行猜测，请在语料库补充相关文献后再提问。`,
      mode: 'anti-hallucination-refusal',
    };
  }

  const useLiveApi = Boolean(
    apiConfig?.enabled &&
      apiConfig?.baseUrl &&
      (apiConfig?.apiKey?.trim() || apiConfig.baseUrl.includes('localhost'))
  );

  if (useLiveApi) {
    const context = hits.map((h) => `[${h.chunk.id} | ${h.chunk.sourceTag}] ${h.chunk.text}`).join('\n');
    const prompt = `请严格且仅根据下方检索到的语料片段回答问题。每条结论后面必须用方括号标注出处编号（例如 [S02]）。如果资料不足以回答，请直接说“资料中未提及”，严禁编造。\n\n语料片段：\n${context}\n\n问题：${q}`;
    const answer = await callChatCompletion(
      apiConfig,
      [
        { role: 'system', content: '你是一名严谨的语言学语料库 RAG 助手，只根据给定资料回答并标注 [Sxx] 出处。' },
        { role: 'user', content: prompt },
      ],
      { temperature: 0.15, maxTokens: 700 }
    );
    return {
      question: q,
      refused: false,
      top1Score: retrieval.top1Score,
      confidence: retrieval.confidence,
      comparison,
      hits,
      answer,
      mode: `live-rag (${apiConfig.model})`,
    };
  }

  // Offline extractive evidence synthesis (zero hallucination!)
  const summaryLines = hits.slice(0, 3).map((h, i) => `${i + 1}. [${h.chunk.id} · ${h.chunk.sourceTag}，相似度 ${h.score.toFixed(3)}] ${h.chunk.text}`);
  const answer = `基于当前专门语料库的向量检索结果（Top-1 余弦相似度 = ${retrieval.top1Score.toFixed(3)}），为您定位到以下 ${summaryLines.length} 条最相关的原文证据：\n\n${summaryLines.join('\n\n')}\n\n（当前为离线检索溯源模式，直接呈现原文证据确保零幻觉；配置 DeepSeek / 通义千问等实时 API 后将自动基于上述片段生成综合综述回答。）`;

  return {
    question: q,
    refused: false,
    top1Score: retrieval.top1Score,
    confidence: retrieval.confidence,
    comparison,
    hits,
    answer,
    mode: 'offline-extractive-rag',
  };
}

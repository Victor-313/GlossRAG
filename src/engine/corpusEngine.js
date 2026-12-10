// GlossRAG Deterministic Corpus Linguistics & Vector Retrieval Engine
// Implements: Chunking with Provenance, TF-IDF + Char N-gram Vector Space (Cosine Similarity),
// Keyword vs. Vector Retrieval Comparison, KWIC Concordancer, PMI Collocation Extractor, and Semantic Prosody Analyzer.

const EN_STOPWORDS = new Set([
  'a','an','the','and','or','but','of','in','on','at','to','for','from','by','with','as','is','are','was','were','be','been','being',
  'have','has','had','do','does','did','will','would','could','should','may','might','can','this','that','these','those','it','its',
  'they','them','their','we','our','you','your','he','she','his','her','not','no','so','if','into','over','after','before','more',
  'most','also','than','such','only','very','just','about','which','who','when','where','while','all','some','any','each','other'
]);

const ZH_STOPWORDS = new Set([
  '的','了','在','是','我','有','和','就','不','人','都','一','一个','上','也','很','到','说','要','去','你','会','着','没有','看',
  '好','自己','这','那','而','与','及','或','为','被','把','将','对','于','从','以','但','却','并','且','中','里','等','之','其',
  '什么','为什么','怎么','如何','哪些','是否','通常','经常','真实','使用','出现','同时','两种','语料','语料库','文中','这里',
  '怎么样','多少','关于','有关','提及','提到','问题','可以','能够','应该','需要','进行','作为','通过','以及','或者','因为','所以'
]);

// Bilingual evaluative cues for transparent, deterministic Semantic Prosody analysis
const NEGATIVE_CUES = new Set([
  // English negative evaluative / adverse outcome words
  'damage','damages','damaged','harm','harmful','crisis','crises','disaster','disasters','failure','fail','failed','problem','problems',
  'pain','painful','death','deaths','fatal','deadly','crash','crashes','conflict','conflicts','war','crime','crimes','criminal','fraud',
  'suicide','murder','offense','offence','error','errors','mistake','mistakes','panic','chaos','collapse','loss','losses','delay','delays',
  'pollution','flood','flooding','outbreak','disease','illness','injury','injuries','accident','accidents','risk','risks','threat','severe',
  'serious','terrible','horrible','devastating','destructive','catastrophic','wrong','illegal','violent','violence','abuse','corruption',
  'stress','anxiety','burnout','depression','exhaustion','fatigue','hallucination','hallucinations','bias','biased','distortion','mistaken',
  'false','fabricated','fabricate','inaccurate','misleading','toxic','alarm','alarming','warning','danger','dangerous','breakdown','shortage',
  'deficit','unemployment','recession','inflation','disruption','friction','trouble','distress','suffering','grief','regret','shame','guilt',
  'ruin','ruined','destroy','destroyed','devastated','useless','hopeless','helpless','ridiculous','absurd','bizarre','worse','worst','bad',
  'poor','weak','broken','stuck','trapped','overwhelmed','drained','isolated','lonely','hostile','harsh','bitter','bleak','grim','flawed',
  // Chinese negative evaluative / exhaustion / adverse cues
  '焦虑','内耗','疲惫','痛苦','崩溃','压抑','恶性','竞争','透支','窒息','无奈','困境','危机','风险','失真','编造','虚假','错误',
  '偏差','偏见','幻觉','误导','伤害','损失','破坏','失败','困境','枯竭','僵化','敷衍','敷衍了事','麻木','沉重','压迫','疲倦',
  '消耗','加班','熬夜','卷死','受不了','破防','扎心','泪目','心酸','委屈','无奈','吐槽','抱怨','讽刺','失控','停滞','萎缩','下滑'
]);

const POSITIVE_CUES = new Set([
  // English positive evaluative / beneficial outcome words
  'benefit','benefits','beneficial','support','supports','supported','help','helpful','relief','solution','solutions','opportunity',
  'opportunities','growth','success','successful','progress','improve','improvement','improved','enhance','enhanced','value','valuable',
  'trust','reliable','accurate','accuracy','clear','clarity','safe','safety','secure','security','comfort','comfortable','peace','peaceful',
  'calm','healthy','health','care','service','services','education','training','funding','grant','resources','access','accessible','fair',
  'equitable','freedom','creative','creativity','innovation','innovative','insight','insights','evidence','verified','verifiable','robust',
  'strong','effective','efficient','positive','rewarding','joy','joyful','happy','hope','hopeful','inspire','inspiring','protect','protection',
  'preserve','revitalize','empower','empowering','transparent','authentic','genuine','harmony','balance','resilience','stable','stability',
  // Chinese positive / uplifting / healing cues
  '松弛','自由','治愈','从容','自在','惬意','舒服','舒适','温暖','安心','快乐','开心','幸福','愉悦','赞美','认可','尊重','共鸣',
  '感动','善意','动容','真诚','温情','自信',
  '价值','支持','陪伴','鼓励','赋能','提升','改善','精准','可靠','可溯源','透明','真实','严谨','清晰','高效','优雅','创新','活力',
  '平衡','健康','轻松','释怀','坦然','欣赏','喜爱','迷人','上头','精彩','绝妙','沉浸','满足','充实','收获','突破','进步','助力'
]);

function isChineseText(str) {
  return /[\u4e00-\u9fff]/.test(str || '');
}

const zhSegmenter =
  typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('zh-CN', { granularity: 'word' })
    : null;

function segmentChineseWords(text) {
  if (!text) return [];
  if (zhSegmenter) {
    const out = [];
    for (const seg of zhSegmenter.segment(text)) {
      if (seg.isWordLike && /[\u4e00-\u9fff]/.test(seg.segment)) {
        out.push(seg.segment);
      }
    }
    return out;
  }
  const runs = text.match(/[\u4e00-\u9fff]{2,}/g) || [];
  const out = [];
  for (const r of runs) {
    for (let i = 0; i < r.length - 1; i += 2) {
      out.push(r.slice(i, i + 2));
    }
  }
  return out;
}

/**
 * Tokenize mixed English & Chinese text for vector indexing and collocation stats.
 */
export function tokenizeForStats(text) {
  const tokens = [];
  if (!text) return tokens;

  const enMatches = text.toLowerCase().match(/[a-z]+(?:[-'][a-z]+)*/g) || [];
  for (const w of enMatches) {
    if (w.length >= 2) tokens.push(w);
  }

  for (const w of segmentChineseWords(text)) {
    if (w.length >= 2 && !ZH_STOPWORDS.has(w)) tokens.push(w);
  }
  return tokens;
}

/**
 * Feature extraction for offline vector space: word unigrams + character n-grams (mirrors 单元09-10).
 */
function extractVectorFeatures(text) {
  const feats = new Map();
  const clean = (text || '').toLowerCase().trim();
  if (!clean) return feats;

  const add = (key, weight = 1) => {
    feats.set(key, (feats.get(key) || 0) + weight);
  };

  // Detect explicitly quoted focus terms ("..." or “...” or 「...」) for boosted query weight
  const quotedTerms = new Set();
  const qMatches = clean.match(/["“「]([^"”」]{1,20})["”」]/g) || [];
  for (const qm of qMatches) {
    quotedTerms.add(qm.slice(1, -1).trim());
  }

  // Word tokens (higher weight)
  const words = clean.match(/[a-z]{2,}/g) || [];
  for (const w of words) {
    if (!EN_STOPWORDS.has(w)) {
      const boost = quotedTerms.has(w) ? 2.0 : 1.0;
      add(`w:${w}`, 2.4 * boost);
      const stem = w.replace(/(?:ing|ed|es|s)$/, '');
      if (stem.length >= 3 && stem !== w) add(`s:${stem}`, 1.5 * boost);
    }
    if (w.length >= 4) {
      for (let i = 0; i <= w.length - 3; i++) {
        add(`c3:${w.slice(i, i + 3)}`, 0.4);
      }
    }
  }

  // Chinese ICU-segmented words + sliding char bigrams (robust against OOV linguistic term splits like 用+语义韵)
  const zhWords = segmentChineseWords(clean);
  for (const zw of zhWords) {
    if (ZH_STOPWORDS.has(zw)) continue;
    const boost = quotedTerms.has(zw) ? 2.2 : 1.0;
    if (zw.length >= 2) {
      add(`zw:${zw}`, 2.8 * boost);
    }
  }
  const zhRuns = clean.match(/[\u4e00-\u9fff]+/g) || [];
  for (const run of zhRuns) {
    for (let i = 0; i <= run.length - 2; i++) {
      const bg = run.slice(i, i + 2);
      if (!ZH_STOPWORDS.has(bg) && !ZH_STOPWORDS.has(bg[0]) && !ZH_STOPWORDS.has(bg[1])) {
        add(`z2:${bg}`, 1.3);
      }
    }
  }

  // Also index quoted Chinese terms as whole tokens even if segmenter splits them (e.g. 松弛感)
  for (const qt of quotedTerms) {
    if (isChineseText(qt) && qt.length >= 2) {
      add(`zw:${qt}`, 4.5);
      for (let i = 0; i <= qt.length - 2; i++) {
        add(`z2:${qt.slice(i, i + 2)}`, 2.0);
      }
    }
  }

  return feats;
}

/**
 * Chunk a raw corpus text into provenance-tracked entries.
 * Supports optional line prefix like `[新闻报道] ...` or `【社交语料】...`.
 */
export function chunkCorpusText(rawText, defaultSource = '自建语料') {
  const lines = (rawText || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const chunks = [];
  let idx = 1;

  for (const line of lines) {
    let sourceTag = defaultSource;
    let body = line;

    const tagMatch = line.match(/^(?:\[([^\]]{1,24})\]|【([^】]{1,24})】)\s*(.+)$/);
    if (tagMatch) {
      sourceTag = (tagMatch[1] || tagMatch[2]).trim();
      body = tagMatch[3].trim();
    }

    // If a paragraph is very long (> 420 chars), split further by sentence boundary
    if (body.length > 420) {
      const subSents = body.match(/[^.!?。！？]+[.!?。！？]+|[^.!?。！？]+$/g) || [body];
      let buf = '';
      for (const s of subSents) {
        if ((buf + ' ' + s).trim().length > 260 && buf.trim()) {
          chunks.push({
            id: `S${String(idx).padStart(2, '0')}`,
            index: idx - 1,
            sourceTag,
            text: buf.trim(),
            charLength: buf.trim().length,
          });
          idx += 1;
          buf = s.trim();
        } else {
          buf = (buf + ' ' + s).trim();
        }
      }
      if (buf.trim()) {
        chunks.push({
          id: `S${String(idx).padStart(2, '0')}`,
          index: idx - 1,
          sourceTag,
          text: buf.trim(),
          charLength: buf.trim().length,
        });
        idx += 1;
      }
    } else {
      chunks.push({
        id: `S${String(idx).padStart(2, '0')}`,
        index: idx - 1,
        sourceTag,
        text: body,
        charLength: body.length,
      });
      idx += 1;
    }
  }

  return chunks;
}

/**
 * Build an in-memory TF-IDF + N-gram vector index over all chunks.
 */
export function buildVectorIndex(chunks) {
  const df = new Map();
  const rawFeatMaps = chunks.map((c) => {
    const fm = extractVectorFeatures(c.text);
    for (const key of fm.keys()) {
      df.set(key, (df.get(key) || 0) + 1);
    }
    return fm;
  });

  const N = Math.max(1, chunks.length);
  const idf = new Map();
  for (const [key, count] of df.entries()) {
    idf.set(key, Math.log((N + 1) / (count + 1)) + 1);
  }

  const vectors = rawFeatMaps.map((fm) => {
    const vec = new Map();
    let normSq = 0;
    for (const [k, tf] of fm.entries()) {
      const val = (1 + Math.log(tf)) * (idf.get(k) || 1);
      vec.set(k, val);
      normSq += val * val;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const [k, val] of vec.entries()) {
      vec.set(k, val / norm);
    }
    return vec;
  });

  // Compute corpus overview stats
  let totalTokens = 0;
  const uniqueTokens = new Set();
  const sourceCounts = {};

  for (const c of chunks) {
    const toks = tokenizeForStats(c.text);
    totalTokens += toks.length;
    for (const t of toks) uniqueTokens.add(t);
    sourceCounts[c.sourceTag] = (sourceCounts[c.sourceTag] || 0) + 1;
  }

  return {
    chunks,
    idf,
    vectors,
    vocabSize: df.size,
    stats: {
      chunkCount: chunks.length,
      totalTokens,
      uniqueTokens: uniqueTokens.size,
      sourceCounts,
    },
  };
}

function vectorizeQuery(index, query) {
  const fm = extractVectorFeatures(query);
  const vec = new Map();
  let normSq = 0;
  for (const [k, tf] of fm.entries()) {
    const idfVal = index.idf.get(k) || 1.2;
    const val = (1 + Math.log(tf)) * idfVal;
    vec.set(k, val);
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const [k, val] of vec.entries()) {
    vec.set(k, val / norm);
  }
  return vec;
}

export function cosineSparse(vA, vB) {
  if (!vA || !vB || vA.size === 0 || vB.size === 0) return 0;
  let dot = 0;
  const [smaller, larger] = vA.size <= vB.size ? [vA, vB] : [vB, vA];
  for (const [k, val] of smaller.entries()) {
    const other = larger.get(k);
    if (other) dot += val * other;
  }
  return dot;
}

export function cosineDense(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9);
}

/**
 * Retrieve top-K chunks via offline TF-IDF + N-gram cosine similarity (with exact headword boost).
 */
export function retrieveChunks(index, query, topK = 6) {
  const qClean = (query || '').trim();
  if (!qClean || !index || index.chunks.length === 0) {
    return { hits: [], top1Score: 0, confidence: 'low', diagnosticNote: '语料库为空或检索词为空。' };
  }

  const qVec = vectorizeQuery(index, qClean);
  const headwordRegex = qClean.length <= 24 ? buildHeadwordRegex(qClean) : null;

  // Extract core content terms from natural-language questions (including quoted phrases)
  const quotedFocus = (qClean.match(/["“「]([^"”」]{1,18})["”」]/g) || []).map((s) =>
    s.slice(1, -1).trim().toLowerCase()
  );
  const queryContentTerms = [
    ...quotedFocus,
    ...segmentChineseWords(qClean).filter((w) => w.length >= 2 && !ZH_STOPWORDS.has(w)),
    ...(qClean.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !EN_STOPWORDS.has(w)),
  ];
  const uniqueTerms = [...new Set(queryContentTerms)];

  const scored = index.chunks.map((chunk, i) => {
    const vecSim = cosineSparse(qVec, index.vectors[i]);
    const lowerText = chunk.text.toLowerCase();
    const exactMatch = headwordRegex ? headwordRegex.test(chunk.text) : false;

    // Focus-term hit signal for natural-language queries (still 0 if no core term appears)
    let quotedHit = false;
    for (const qf of quotedFocus) {
      if (qf && lowerText.includes(qf)) quotedHit = true;
    }
    let termHits = 0;
    for (const t of uniqueTerms) {
      if (lowerText.includes(t)) termHits += 1;
    }
    const termRatio = uniqueTerms.length > 0 ? termHits / uniqueTerms.length : 0;

    let hybridScore = vecSim;
    if (exactMatch) {
      hybridScore = Math.min(0.99, vecSim * 0.65 + 0.38);
    } else if (quotedHit) {
      hybridScore = Math.min(0.95, vecSim * 0.7 + 0.32 + termRatio * 0.15);
    } else if (termHits >= 2) {
      hybridScore = Math.min(0.92, vecSim + 0.14 + termRatio * 0.35);
    }

    return {
      chunk,
      vectorScore: Number(vecSim.toFixed(3)),
      exactMatch: exactMatch || quotedHit,
      score: Number(hybridScore.toFixed(3)),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const hits = scored.filter((item) => item.score >= 0.1).slice(0, topK);
  const top1Score = hits[0]?.score || 0;

  let confidence = 'low';
  let diagnosticNote =
    '知识库缺口预警（Top-1 相似度 < 0.25）：当前语料中未检出足够可靠的支撑片段，按 RAG 防幻觉原则应明确拒答「语料中未提及」。';
  if (top1Score >= 0.48) {
    confidence = 'high';
    diagnosticNote = `高置信检索（Top-1 = ${top1Score.toFixed(3)}）：已锁定 ${hits.length} 条直接支撑语料，可直接用于零幻觉词条编纂与溯源问答。`;
  } else if (top1Score >= 0.25) {
    confidence = 'medium';
    diagnosticNote = `中等置信检索（Top-1 = ${top1Score.toFixed(3)}）：检出部分相关片段，建议结合上下文人工复核边界例句或扩充专门语料。`;
  }

  return { hits, top1Score, confidence, diagnosticNote };
}

/**
 * Compare pure keyword matching vs vector retrieval (directly mirrors 单元09.5 experiment).
 */
export function compareKeywordVsVector(index, query, topK = 4) {
  const qLower = (query || '').toLowerCase().trim();
  const quoted = (qLower.match(/["“「]([^"”」]{1,18})["”」]/g) || []).map((s) => s.slice(1, -1).trim());
  const qWords = [
    ...quoted,
    ...(qLower.match(/[a-z]{3,}/g) || []).filter((w) => !EN_STOPWORDS.has(w)),
    ...segmentChineseWords(qLower).filter((w) => w.length >= 2 && !ZH_STOPWORDS.has(w)),
  ];
  const uniqueQ = [...new Set(qWords)];

  const keywordHits = index.chunks
    .map((chunk) => {
      const lower = chunk.text.toLowerCase();
      let overlap = 0;
      for (const w of uniqueQ) {
        if (lower.includes(w)) overlap += 1;
      }
      return { chunk, overlap };
    })
    .filter((x) => x.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, topK);

  const vectorRes = retrieveChunks(index, query, topK);
  return {
    keywordHits,
    vectorHits: vectorRes.hits,
    top1Score: vectorRes.top1Score,
    confidence: vectorRes.confidence,
  };
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build a regex matching the headword and common English inflected forms.
 */
export function buildHeadwordRegex(headword) {
  const raw = (headword || '').trim();
  if (!raw) return null;

  if (isChineseText(raw)) {
    return new RegExp(escapeRegExp(raw), 'g');
  }

  // English headword (allow single word or short phrase)
  const clean = raw.toLowerCase().replace(/[^a-z\s-]/g, '').trim();
  if (!clean) return null;
  if (clean.includes(' ')) {
    return new RegExp(`\\b${escapeRegExp(clean)}\\b`, 'gi');
  }

  const variants = new Set([clean, `${clean}s`, `${clean}es`, `${clean}ed`, `${clean}ing`]);
  if (clean.endsWith('e') && clean.length > 3) {
    const stem = clean.slice(0, -1);
    variants.add(`${stem}ed`);
    variants.add(`${stem}ing`);
    variants.add(`${stem}es`);
  }
  if (clean.endsWith('t') && clean.length >= 4) {
    variants.add(`${clean}ted`);
    variants.add(`${clean}ting`);
  }
  if (clean.endsWith('y') && clean.length > 3) {
    const stem = clean.slice(0, -1);
    variants.add(`${stem}ies`);
    variants.add(`${stem}ied`);
  }

  const pattern = Array.from(variants)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|');
  return new RegExp(`\\b(?:${pattern})\\b`, 'gi');
}

/**
 * Evaluate the semantic prosody (Positive / Neutral / Negative) of a context window.
 */
function scoreContextProsody(contextText, headwordLower) {
  const enWords = (contextText.toLowerCase().match(/[a-z]+/g) || []).filter((w) => w !== headwordLower);
  const posHits = [];
  const negHits = [];

  for (const w of enWords) {
    if (NEGATIVE_CUES.has(w)) negHits.push(w);
    else if (POSITIVE_CUES.has(w)) posHits.push(w);
  }

  // Check Chinese cues inside the context window
  for (const cue of NEGATIVE_CUES) {
    if (isChineseText(cue) && cue !== headwordLower && contextText.includes(cue)) {
      negHits.push(cue);
    }
  }
  for (const cue of POSITIVE_CUES) {
    if (isChineseText(cue) && cue !== headwordLower && contextText.includes(cue)) {
      posHits.push(cue);
    }
  }

  const uniquePos = [...new Set(posHits)];
  const uniqueNeg = [...new Set(negHits)];
  const net = uniquePos.length - uniqueNeg.length;

  let label = 'neutral';
  if (net <= -1) label = 'negative';
  else if (net >= 1) label = 'positive';

  return {
    label,
    score: net,
    posTriggers: uniquePos,
    negTriggers: uniqueNeg,
  };
}

/**
 * Extract aligned KWIC (Key Word In Context) concordance lines across all corpus chunks.
 */
export function extractKWIC(chunks, headword, windowChars = 56) {
  const regex = buildHeadwordRegex(headword);
  if (!regex) return [];
  const hwLower = headword.trim().toLowerCase();
  const lines = [];

  for (const chunk of chunks) {
    regex.lastIndex = 0;
    let m;
    while ((m = regex.exec(chunk.text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      const leftRaw = chunk.text.slice(Math.max(0, start - windowChars), start);
      const rightRaw = chunk.text.slice(end, Math.min(chunk.text.length, end + windowChars));

      const leftContext = (start > windowChars ? '…' : '') + leftRaw;
      const rightContext = rightRaw + (end + windowChars < chunk.text.length ? '…' : '');
      const prosody = scoreContextProsody(chunk.text, hwLower);

      lines.push({
        id: `${chunk.id}-${start}`,
        chunkId: chunk.id,
        sourceTag: chunk.sourceTag,
        leftContext,
        node: m[0],
        rightContext,
        fullText: chunk.text,
        prosody: prosody.label,
        prosodyScore: prosody.score,
        posTriggers: prosody.posTriggers,
        negTriggers: prosody.negTriggers,
      });

      if (m.index === regex.lastIndex) regex.lastIndex += 1;
    }
  }

  return lines;
}

/**
 * Aggregate Semantic Prosody distribution & verdict from KWIC lines.
 */
export function analyzeSemanticProsody(kwicLines) {
  const total = kwicLines.length;
  if (total === 0) {
    return {
      total: 0,
      positive: 0,
      neutral: 0,
      negative: 0,
      positivePct: 0,
      neutralPct: 0,
      negativePct: 0,
      polarityIndex: 0,
      verdict: '未检出语料出现',
      verdictType: 'neutral',
      topNegCues: [],
      topPosCues: [],
    };
  }

  let positive = 0;
  let neutral = 0;
  let negative = 0;
  const negCueFreq = new Map();
  const posCueFreq = new Map();

  for (const line of kwicLines) {
    if (line.prosody === 'positive') positive += 1;
    else if (line.prosody === 'negative') negative += 1;
    else neutral += 1;

    for (const c of line.negTriggers) negCueFreq.set(c, (negCueFreq.get(c) || 0) + 1);
    for (const c of line.posTriggers) posCueFreq.set(c, (posCueFreq.get(c) || 0) + 1);
  }

  const positivePct = Number(((positive / total) * 100).toFixed(1));
  const neutralPct = Number(((neutral / total) * 100).toFixed(1));
  const negativePct = Number(((negative / total) * 100).toFixed(1));
  const polarityIndex = Number(((positive - negative) / total).toFixed(2));

  let verdict = '中性客观语义韵（Neutral）';
  let verdictType = 'neutral';
  if (negativePct >= 58) {
    verdict = `显著消极语义韵（Negative · ${negativePct}% 负面共现）`;
    verdictType = 'negative';
  } else if (positivePct >= 58) {
    verdict = `显著积极语义韵（Positive · ${positivePct}% 正面共现）`;
    verdictType = 'positive';
  } else if (positivePct >= 30 && negativePct >= 30) {
    verdict = '双极语域分化语义韵（Mixed / Polarized）';
    verdictType = 'mixed';
  } else if (negativePct > positivePct + 15) {
    verdict = `偏消极语义韵（Leaning Negative · ${negativePct}%）`;
    verdictType = 'negative';
  } else if (positivePct > negativePct + 15) {
    verdict = `偏积极语义韵（Leaning Positive · ${positivePct}%）`;
    verdictType = 'positive';
  }

  const topNegCues = Array.from(negCueFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  const topPosCues = Array.from(posCueFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  return {
    total,
    positive,
    neutral,
    negative,
    positivePct,
    neutralPct,
    negativePct,
    polarityIndex,
    verdict,
    verdictType,
    topNegCues,
    topPosCues,
  };
}

/**
 * Extract statistically significant collocates (Co-occurrence frequency + PMI score).
 */
export function extractCollocations(kwicLines, allChunks, headword, maxItems = 12) {
  if (!kwicLines || kwicLines.length === 0) return [];

  const hwClean = headword.trim().toLowerCase();
  const isZh = isChineseText(hwClean);

  // Global token frequencies across corpus for PMI denominator
  const globalFreq = new Map();
  let totalGlobalTokens = 0;

  const extractNeighbors = (txt) => {
    if (isZh) {
      return segmentChineseWords(txt).filter(
        (w) => w.length >= 2 && !ZH_STOPWORDS.has(w) && w !== hwClean && !hwClean.includes(w)
      );
    } else {
      return (txt.toLowerCase().match(/[a-z]{3,}/g) || []).filter(
        (w) => !EN_STOPWORDS.has(w) && !w.startsWith(hwClean.slice(0, Math.max(4, hwClean.length - 1)))
      );
    }
  };

  for (const c of allChunks) {
    const toks = extractNeighbors(c.text);
    totalGlobalTokens += toks.length;
    for (const t of toks) {
      globalFreq.set(t, (globalFreq.get(t) || 0) + 1);
    }
  }

  const coMap = new Map();
  let totalCoTokens = 0;

  for (const line of kwicLines) {
    const leftToks = extractNeighbors(line.leftContext).slice(-4);
    const rightToks = extractNeighbors(line.rightContext).slice(0, 4);

    for (const t of leftToks) {
      totalCoTokens += 1;
      const cur = coMap.get(t) || { word: t, freq: 0, left: 0, right: 0 };
      cur.freq += 1;
      cur.left += 1;
      coMap.set(t, cur);
    }
    for (const t of rightToks) {
      totalCoTokens += 1;
      const cur = coMap.get(t) || { word: t, freq: 0, left: 0, right: 0 };
      cur.freq += 1;
      cur.right += 1;
      coMap.set(t, cur);
    }
  }

  const pNode = Math.max(1, kwicLines.length) / Math.max(1, allChunks.length);
  const results = [];

  for (const item of coMap.values()) {
    if (item.freq < 1) continue;
    const pJoint = item.freq / Math.max(1, totalCoTokens);
    const pWord = (globalFreq.get(item.word) || item.freq) / Math.max(1, totalGlobalTokens);
    const pmi = Math.log2(Math.max(0.01, pJoint / (pWord * Math.sqrt(pNode) + 1e-6)));
    const polarity = NEGATIVE_CUES.has(item.word)
      ? 'negative'
      : POSITIVE_CUES.has(item.word)
        ? 'positive'
        : 'neutral';

    results.push({
      word: item.word,
      freq: item.freq,
      left: item.left,
      right: item.right,
      position: item.right > item.left ? '右侧搭配' : item.left > item.right ? '左侧搭配' : '双侧共现',
      pmi: Number(pmi.toFixed(2)),
      polarity,
    });
  }

  return results
    .sort((a, b) => b.freq - a.freq || b.pmi - a.pmi)
    .slice(0, maxItems);
}

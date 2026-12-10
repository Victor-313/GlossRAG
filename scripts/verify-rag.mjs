import { BUILTIN_CORPORA } from '../src/data/corpora.js';
import { buildVectorIndex, chunkCorpusText } from '../src/engine/corpusEngine.js';
import { askCorpusRAG, compileDictionaryEntry } from '../src/engine/ragLexicographer.js';

let errors = 0;

for (const corpus of BUILTIN_CORPORA) {
  const chunks = chunkCorpusText(corpus.rawText, corpus.name);
  const index = buildVectorIndex(chunks);
  console.log(`\n=== ${corpus.id} (${corpus.name}) | chunks=${chunks.length}, vocab=${index.vocabSize} ===`);

  for (const hw of corpus.sampleHeadwords) {
    const res = await compileDictionaryEntry({ index, corpusId: corpus.id, headword: hw });
    console.log(
      `  [${hw}] hits=${res.kwicLines.length}, top1=${res.retrieval.top1Score}, prosody=${res.prosody.verdict} (+${res.prosody.positivePct}% / =${res.prosody.neutralPct}% / -${res.prosody.negativePct}%), cols=${res.collocations.slice(0, 4).map((c) => `${c.word}(${c.freq})`).join(',')}`
    );
    if (res.status !== 'grounded' || res.kwicLines.length === 0) {
      console.error(`  !! ERROR: ${hw} failed grounding!`);
      errors++;
    }
  }

  // Test out-of-corpus hallucination refusal
  const badRes = await compileDictionaryEntry({ index, corpusId: corpus.id, headword: 'quantum_banana_xyz' });
  if (badRes.status !== 'not_found') {
    console.error(`  !! ERROR: out-of-corpus guard failed on ${corpus.id}`);
    errors++;
  }

  // Test all preset RAG QA questions (in-corpus should pass, trap questions must refuse)
  for (const q of corpus.sampleQuestions) {
    const isTrap = q.includes('Hamlet') || q.includes('量子力学');
    const qa = await askCorpusRAG({ index, question: q });
    console.log(`  [QA ${isTrap ? 'TRAP' : 'IN'}] top1=${qa.top1Score.toFixed(3)}, refused=${qa.refused} | ${q}`);
    if (isTrap && !qa.refused) {
      console.error(`  !! ERROR: Trap question failed to refuse: ${q}`);
      errors++;
    }
    if (!isTrap && qa.refused) {
      console.error(`  !! ERROR: In-corpus question falsely refused: ${q}`);
      errors++;
    }
  }
}

// Specific linguistic polarity assertions on classic Sinclair/Stubbs corpus
const enCorpus = BUILTIN_CORPORA[0];
const enIndex = buildVectorIndex(chunkCorpusText(enCorpus.rawText, enCorpus.name));
const causeRes = await compileDictionaryEntry({ index: enIndex, corpusId: enCorpus.id, headword: 'cause' });
const provideRes = await compileDictionaryEntry({ index: enIndex, corpusId: enCorpus.id, headword: 'provide' });
const utterlyRes = await compileDictionaryEntry({ index: enIndex, corpusId: enCorpus.id, headword: 'utterly' });
const hamletQA = await askCorpusRAG({ index: enIndex, question: 'Who wrote the play Hamlet?' });

if (causeRes.prosody.verdictType !== 'negative') {
  console.error('!! Expected "cause" to show negative semantic prosody, got:', causeRes.prosody);
  errors++;
}
if (provideRes.prosody.verdictType !== 'positive') {
  console.error('!! Expected "provide" to show positive semantic prosody, got:', provideRes.prosody);
  errors++;
}
if (utterlyRes.prosody.verdictType !== 'negative') {
  console.error('!! Expected "utterly" to show negative semantic prosody, got:', utterlyRes.prosody);
  errors++;
}
if (!hamletQA.refused) {
  console.error('!! Expected Hamlet QA to trigger anti-hallucination refusal, got top1=', hamletQA.top1Score);
  errors++;
}

if (errors > 0) {
  console.error(`\nRAG verification failed with ${errors} error(s).`);
  process.exit(1);
} else {
  console.log('\nALL GLOSS-RAG LINGUISTIC & ANTI-HALLUCINATION CHECKS PASSED!');
}

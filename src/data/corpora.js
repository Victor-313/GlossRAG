// 3 Specialized Linguistic Corpora for GlossRAG
// Designed around classic Corpus Linguistics (Semantic Prosody), Sociolinguistics (Chinese Neologisms), and Course Domain Lexicography.

export const BUILTIN_CORPORA = [
  {
    id: 'en-semantic-prosody',
    name: '英语语义韵与近义词专门语料库',
    englishName: 'English Semantic Prosody Mini-Corpus',
    tag: '语料库语言学 · 经典 Sinclair/Stubbs 案例',
    description:
      '收录新闻报道、公共政策与科技评论语料，专为检验 cause / utterly（消极语义韵）、provide（积极服务语义韵）及 commit（双义项分化）等经典英语语义韵现象而建。',
    sampleHeadwords: ['cause', 'provide', 'commit', 'utterly'],
    sampleQuestions: [
      'Why does "cause" show negative semantic prosody in this corpus?',
      'What positive services or support does "provide" collocate with?',
      'Who wrote the play Hamlet?', // Deliberate out-of-corpus test for RAG refusal!
    ],
    rawText: `[气候报道] Prolonged drought and record heatwaves have caused severe crop damage across southern farmlands, triggering widespread food price inflation.
[公共卫生] Contaminated drinking water can cause fatal outbreaks of infectious disease when municipal filtration systems fail during heavy flooding.
[财经新闻] Sudden interest-rate hikes caused sharp market panic and painful losses for small family businesses already struggling with debt.
[交通纪实] A signaling breakdown at the central junction caused serious delays and commuter chaos throughout the Monday morning rush hour.
[环境监测] Untreated industrial runoff continues to cause irreversible pollution and habitat destruction along the lower river basin.
[科技评论] Unchecked algorithmic bias in hiring software can cause unfair exclusion and lasting reputational harm to global employers.
[职场研究] Chronic overtime without clear boundaries often causes severe stress, emotional exhaustion, and rapid employee burnout.
[学术摘要] Subtle shifts in prompt phrasing may cause unexpected hallucinations and misleading citation errors in automated literature reviews.
[公共服务] Community health clinics provide accessible primary care and free preventive vaccinations to underserved rural families.
[教育政策] New national scholarships provide vital financial support and mentorship opportunities for first-generation university students.
[城市规划] Connected street trees and shaded parks provide welcome thermal relief and comfortable public spaces during extreme summer heat.
[语言教学] Authentic corpus concordances provide reliable empirical evidence and clear usage guidance for intermediate second-language writers.
[灾害援助] Emergency shelters provide safe temporary housing, warm meals, and steady psychological care for displaced residents.
[科研平台] Open-source benchmark datasets provide transparent evaluation criteria and robust reproducibility for computational linguistics teams.
[企业责任] Flexible childcare subsidies provide meaningful balance and practical relief for working parents across the technology sector.
[法制纪实] Prosecutors presented bank records proving the former director had committed large-scale financial fraud over four consecutive years.
[社会调查] Researchers examined why repeat offenders commit violent crimes even after completing short-term detention programs.
[伦理审查] Automated grading tools can commit subtle scoring errors when evaluating essays written in non-standard regional dialects.
[安全通告] Engineers warned that rushing software releases increases the risk of committing critical security mistakes in production code.
[公共政策] The municipal council committed substantial annual funding to preserve endangered local dialects and support community archives.
[气候峰会] Twelve coastal cities formally committed resources to expand renewable transit and protect vulnerable shoreline neighborhoods.
[书评专栏] After six hours of stalled negotiations, the committee's revised proposal looked utterly hopeless and disconnected from reality.
[影评语料] Critics dismissed the rushed sequel as utterly ridiculous, citing flat dialogue and a broken plot structure.
[心理访谈] Following three weeks of nonstop shift work, the junior nurses felt utterly exhausted and emotionally drained.
[技术评测] Without source provenance or retrieval grounding, the unverified summary proved utterly useless for serious legal verification.
[灾难报道] Entire coastal villages were left utterly devastated after the category-four cyclone tore through the harbor overnight.`,
    curatedEntries: {
      cause: {
        headword: 'cause',
        phonetic: '/kɔːz/',
        pos: 'v. (及物动词)',
        register: '新闻报道 / 学术分析 / 公共政策',
        senses: [
          {
            num: 1,
            definition: '导致、引发（某种不良后果、损害、故障或危机）。在语料库统计中高度偏向消极宾语搭配。',
            controlledEn: 'to make something bad, harmful, or unpleasant happen',
            evidenceIds: ['S01', 'S03', 'S04', 'S07'],
          },
          {
            num: 2,
            definition: '（技术/语言系统语境）诱发异常行为、模型幻觉或系统性偏差。',
            controlledEn: 'to trigger an unexpected system error, bias, or distortion',
            evidenceIds: ['S06', 'S08'],
          },
        ],
        usageNote:
          '【语义韵核心发现】尽管 cause 字面仅表示中性“因果关系”，但在真实语料中几乎总是与 damage、panic、losses、delays、pollution、burnout、hallucinations 等负面名词共现，呈现极强的消极语义韵（Negative Semantic Prosody）。二语学习者若要表达“带来积极成果”，应优先选用 bring about / foster / lead to / provide 而非 cause。',
      },
      provide: {
        headword: 'provide',
        phonetic: '/prəˈvaɪd/',
        pos: 'v. (及物动词)',
        register: '公共政策 / 教育 / 科研规范',
        senses: [
          {
            num: 1,
            definition: '（机构或政策）向特定群体供给急需的公共服务、资金支持、照护或安全保障。',
            controlledEn: 'to give useful help, care, money, or safety to people who need it',
            evidenceIds: ['S09', 'S10', 'S13', 'S15'],
          },
          {
            num: 2,
            definition: '（语料/工具/环境）提供可靠证据、透明评测标准或舒适的自然改善条件。',
            controlledEn: 'to supply reliable evidence, clear rules, or helpful conditions',
            evidenceIds: ['S11', 'S12', 'S14'],
          },
        ],
        usageNote:
          '【语义韵对比】与 cause 形成鲜明镜像，provide 在语料中呈现高度稳定的积极/服务性语义韵，右侧高频搭配集中于 support、relief、care、opportunities、evidence、guidance 等正面或建设性名词，常见句式为 provide + N + for/to + 受益群体。',
      },
      commit: {
        headword: 'commit',
        phonetic: '/kəˈmɪt/',
        pos: 'v. (及物动词)',
        register: '法制新闻 / 伦理技术 / 公共政策（语域分化）',
        senses: [
          {
            num: 1,
            definition: '犯下（罪行、欺诈或严重失误），具有强烈消极与法律谴责色彩。',
            controlledEn: 'to do something illegal, wrong, or seriously mistaken',
            evidenceIds: ['S16', 'S17', 'S18', 'S19'],
          },
          {
            num: 2,
            definition: '（政府/组织）正式承诺投入专项资金或公共资源以推动某项目标。',
            controlledEn: 'to promise money or public resources officially for a useful goal',
            evidenceIds: ['S20', 'S21'],
          },
        ],
        usageNote:
          '【双义项语域分化】commit 是典型的“语义韵随义项/语域切换”案例：当右侧搭配 fraud、crimes、errors、mistakes 时呈强烈消极韵；当搭配 funding / resources + to do 时则转为积极承诺义。词典编纂必须依据共现搭配切分义项，切忌混为一谈。',
      },
      utterly: {
        headword: 'utterly',
        phonetic: '/ˈʌtəli/',
        pos: 'adv. (程度强化副词)',
        register: '评论专栏 / 纪实报道 / 深度访谈',
        senses: [
          {
            num: 1,
            definition: '彻底地、完全地（几乎专门用来修饰负面状态、彻底失败、荒谬或极度精疲力竭的形容词）。',
            controlledEn: 'completely or totally, used almost always before strong negative adjectives',
            evidenceIds: ['S22', 'S23', 'S24', 'S25', 'S26'],
          },
        ],
        usageNote:
          '【副词语义韵经典案例】utterly 在语料中 100% 修饰消极形容词（hopeless、ridiculous、exhausted、useless、devastated），属于经典的“消极强化副词”。二语写作中应避免将其与正面词搭配（如 *utterly happy* 在本族语语料中极不自然）。',
      },
    },
  },
  {
    id: 'zh-neologisms',
    name: '当代中文网络新词与青年俚语语料库',
    englishName: 'Contemporary Chinese Neologisms Corpus',
    tag: '社会语言学 · 网络流行语与构词演变',
    description:
      '采集社交平台、青年访谈与文化观察文本，用于基于真实语料编纂「内卷 / 松弛感 / 破防 / 班味 / 情绪价值」等当代新词词典词条与情感语义韵分析。',
    sampleHeadwords: ['内卷', '松弛感', '破防', '情绪价值', '班味'],
    sampleQuestions: [
      '语料中“松弛感”通常与哪些积极体验和生活场景共现？',
      '“破防”在真实使用中为什么同时出现正面和负面两种语境？',
      '语料库中是否提及“量子力学”的定义？',
    ],
    rawText: `[职场观察] 当团队把无意义的加班时长当成考核标准，整个部门就迅速陷入恶性内卷，员工普遍感到疲惫和焦虑。
[高校访谈] 不少大学生吐槽保研和实习赛道过度内卷，大家都在透支睡眠与健康，却很难获得真正的成长与快乐。
[文化专栏] 学者指出，“内卷”原本是人类学术语，如今在青年语境中演变为对高消耗、低回报恶性竞争的集体疲倦与无奈。
[社交评论] 看着周围人都在熬夜刷履历，我也被卷得有些窒息，感觉这种内卷除了制造内耗和压抑，并没有带来多少创新。
[职场观察] 真正高效的团队靠流程透明与工具赋能来提升产出，而不是靠形式主义的内卷消耗成员的精力。
[文化专栏] 所谓松弛感，并不是敷衍或摆烂，而是面对不确定性依然保持从容、自在与内心平衡的生活态度。
[旅行随笔] 在古城巷口慢悠悠喝茶发呆的下午，没有赶行程的焦虑，让人真切体会到久违的松弛感与惬意。
[社交评论] 很欣赏她上台演讲时的松弛感，表达清晰自然，不紧绷也不刻意迎合，整个人散发着坦然和自信。
[播客转写] 年轻人越来越偏爱松弛感穿搭和轻量化社交，本质上是在高压节奏里寻找一份舒服、自由与喘息空间。
[青年访谈] 当不再拿外界的单一尺子苛责自己，生活反而多了一份温暖、安心和踏实的松弛感。
[社交评论] 看到纪录片里老教师默默资助山区学生三十年的片段，我瞬间破防，屏幕前直接泪目，内心充满温暖与感动。
[文化专栏] 原本源自游戏术语的“破防”，既可以指被真诚善意击中后的动容共鸣，也常用于表达委屈、扎心或情绪崩溃。
[职场观察] 连着改了八版方案又被一句敷衍否定，这位新人终于心态破防，在茶水间委屈得说不出话来。
[青年访谈] 有时候让人破防的并不是巨大的危机，而是深夜加班回家时家人留着的一盏灯带来的安心与心酸交织。
[社交评论] 评论区一句犀利吐槽精准戳中痛点，直接让不少自嘲的打工人集体破防、直呼扎心。
[消费观察] 如今消费者愿意为一杯手冲咖啡或一场治愈系展览买单，很大程度上是在购买陪伴、愉悦与情绪价值。
[播客转写] 好的朋友关系能彼此提供稳定的情绪价值：不急着说教，而是耐心倾听、真诚认可并给予温暖鼓励。
[文化专栏] 社会学者认为，“情绪价值”走红反映了都市人群在快节奏生活中对共鸣、尊重与心理安心感的迫切需求。
[职场观察] 优秀的管理者懂得在关键节点给予正向反馈和情绪价值，这往往比空洞的口号更能激发团队活力。
[社交评论] 连续上了六天班后照镜子，眼神疲惫、脸色沉重，连换上休闲外套都遮不住扑面而来的班味。
[青年访谈] 周末去公园晒太阳、听音乐，就是为了赶紧洗掉一身让人压抑麻木的班味，重新找回轻松与活力。
[文化专栏] “班味”以幽默自嘲的隐喻，精准刻画了高强度职场消耗在人的神态、穿搭与语气上留下的疲倦痕迹。`,
    curatedEntries: {
      内卷: {
        headword: '内卷',
        phonetic: 'nèi juǎn',
        pos: 'n. / v. (名词/动词化)',
        register: '青年社交 / 职场评论 / 文化专栏',
        senses: [
          {
            num: 1,
            definition: '指群体内部陷入高投入、高消耗但整体收益停滞的恶性竞争状态，常伴随焦虑、透支与内耗。',
            controlledEn: 'hyper-competitive, exhausting internal rivalry with diminishing returns',
            evidenceIds: ['S01', 'S02', 'S04'],
          },
          {
            num: 2,
            definition: '（词源引申义）原属人类学概念，经网络语境语义扩展后，用于批评形式主义的低效消耗。',
            controlledEn: 'semantic shift from anthropological involution to futile overwork',
            evidenceIds: ['S03', 'S05'],
          },
        ],
        usageNote:
          '【语义韵与构词分析】语料统计显示“内卷”呈现极强消极语义韵，高频共现词为「焦虑、疲惫、消耗、恶性竞争、内耗、透支」。构词上已完成从专业术语到大众动词/形容词化（如“被卷”“过度内卷”）的演变。',
      },
      松弛感: {
        headword: '松弛感',
        phonetic: 'sōng chí gǎn',
        pos: 'n. (构词：松弛 + 类词缀“感”)',
        register: '生活方式 / 社交媒体 / 青年文化',
        senses: [
          {
            num: 1,
            definition: '在面对压力或不确定性时，不紧绷、不刻意迎合，保持从容、自在与内在平衡的气质与生活状态。',
            controlledEn: 'an effortless sense of calm, ease, and inner balance under pressure',
            evidenceIds: ['S06', 'S08', 'S10'],
          },
          {
            num: 2,
            definition: '（场景修饰义）指惬意、自由、低焦虑的旅行、穿搭或社交氛围。',
            controlledEn: 'relaxed, unhurried vibe in travel, style, or everyday socializing',
            evidenceIds: ['S07', 'S09'],
          },
        ],
        usageNote:
          '【语义韵对比】“松弛感”在语料中呈显著积极语义韵，与「从容、自在、惬意、清晰自然、坦然、温暖、安心」高频共现，在当代话语中常作为“内卷/紧绷”的对立理想状态出现。',
      },
      破防: {
        headword: '破防',
        phonetic: 'pò fáng',
        pos: 'v. (动宾结构隐喻词)',
        register: '网络流行语 / 青年叙事',
        senses: [
          {
            num: 1,
            definition: '（正向动容义）心理防线被真诚、善意或温情瞬间击中，产生强烈共鸣、感动乃至泪目。',
            controlledEn: 'emotionally moved to tears by genuine warmth or kindness',
            evidenceIds: ['S11', 'S12'],
          },
          {
            num: 2,
            definition: '（负向崩溃义）因委屈、挫折或犀利吐槽戳中痛点，导致情绪防线失守、感到扎心或心态崩溃。',
            controlledEn: 'emotionally overwhelmed or stung by frustration, unfairness, or sharp truth',
            evidenceIds: ['S13', 'S15'],
          },
        ],
        usageNote:
          '【双极语义韵范例】“破防”由游戏“破除物理防御”经概念隐喻（心理防线=防御甲）迁移而来，在语料中呈现典型的**正负双极分化**，释义时必须明确区分“感动破防”与“委屈/扎心破防”两种语境。',
      },
      情绪价值: {
        headword: '情绪价值',
        phonetic: 'qíng xù jià zhí',
        pos: 'n. (偏正复合新词)',
        register: '消费评论 / 人际沟通 / 职场管理',
        senses: [
          {
            num: 1,
            definition: '在人际交往、消费体验或团队协作中，通过倾听、共鸣、认可与鼓励为他人带来的积极心理体验与安心感。',
            controlledEn: 'positive emotional resonance, empathy, and reassurance provided to others',
            evidenceIds: ['S16', 'S17', 'S18', 'S19'],
          },
        ],
        usageNote:
          '【语义韵分析】语料中“情绪价值”高度绑定「陪伴、愉悦、温暖、认可、共鸣、尊重、活力」等正面词汇，常见动词搭配为「提供 / 购买 / 给予 + 情绪价值」。',
      },
      班味: {
        headword: '班味',
        phonetic: 'bān wèi',
        pos: 'n. (隐喻构词：班 + 味)',
        register: '职场幽默 / 青年社交',
        senses: [
          {
            num: 1,
            definition: '以通感隐喻指代长期高强度上班在人的神态、穿搭与精神状态上留下的疲惫、沉重与麻木感。',
            controlledEn: 'the visible aura of workplace fatigue and burnout carried off the clock',
            evidenceIds: ['S20', 'S21', 'S22'],
          },
        ],
        usageNote:
          '【认知语言学注记】“班味”将抽象职场消耗映射为可嗅觉感知的“气味”，高频搭配为「遮不住 / 洗掉 / 一身 + 班味」，语用上带有温和自嘲色彩。',
      },
    },
  },
  {
    id: 'llm-linguistics-course',
    name: '大语言模型与语言专业核心术语语料库',
    englishName: 'LLM & Applied Linguistics Course Corpus',
    tag: '课程专属知识库 · 单元05–14 + 应用图谱',
    description:
      '整理自《大语言模型在语言专业中的应用图谱》与课程核心讲义，支持对「幻觉 / RAG / 语义韵 / 搭配 / 语域」等专业术语进行零幻觉溯源查询与课程问答。',
    sampleHeadwords: ['幻觉', 'RAG', '语义韵', '搭配', '语域'],
    sampleQuestions: [
      'RAG 为什么能抑制大语言模型的幻觉？它的三步流程是什么？',
      '如何用语义韵和搭配分析来区分近义词？',
      '为什么说不能轻信模型自动标注的数据？',
    ],
    rawText: `[应用图谱·风险] 幻觉指大语言模型会编造文献、虚构数据或错引原文，这在高度依赖真实引文与例证的语言研究中风险极高，极易导致论证失真或错误。
[单元10·RAG] 当模型缺乏课程专属资料时，直接提问极易产生幻觉；而 RAG 通过“切块入库→向量检索→基于资料生成”三步，让每条结论都能可溯源地回到原文出处。
[单元10·诊断] RAG 质量诊断可采用 badcase 三段法：若检索 top-1 相似度过低，说明存在知识库缺口或检索失败，系统应明确拒答“资料中未提及”，严禁编造。
[应用图谱·10.2] 检索增强（RAG）是语言专业最值得掌握的技术：只要研究者拥有高质量专门语料，就能构建真实、可靠、可溯源的词典问答或语料检索助手。
[单元09·向量] 关键词检索只认字面重叠，遇到近义替换便容易失效；词向量（embedding）将语义映射到高维几何空间，通过余弦相似度实现精准的语义检索。
[应用图谱·语义] 语义韵（Semantic Prosody）揭示词语在真实语境中隐藏的褒贬评价倾向，许多表面中性的词在搭配统计中会呈现显著的积极或消极评价色彩。
[应用图谱·语料库] 搭配（Collocation）指习惯性共现的词语组合，例如英语中说 make a decision 而非 do a decision；结合真实搭配、语域分布与语义韵可科学辨析近义词。
[应用图谱·文体] 语域（Register）分析从场域、基调、方式三个维度刻画语言随交际场景发生的系统变异，是对比学术书面语与日常口语的核心框架。
[应用图谱·10.5] 任何大模型自动标注结果在使用前都必须抽样校验，必要时计算人机一致率（Cohen's Kappa），这是语言学实证研究严谨可靠的基本底线。
[应用图谱·词典学] 基于语料库的词典编纂将语料分析、义项划分、受控释义撰写与真实例句筛选串联起来，能够显著提升学习者词典的清晰度与真实性。`,
    curatedEntries: {
      幻觉: {
        headword: '幻觉 (Hallucination)',
        phonetic: 'huàn jué',
        pos: 'n. (人工智能与计算语言学术语)',
        register: '课程讲义 / 学术规范',
        senses: [
          {
            num: 1,
            definition: '大语言模型在缺乏真实证据支撑时，生成看似流畅但实际编造文献、虚构数据或错引原文的现象。',
            controlledEn: 'confident fabrication of citations, facts, or corpus examples by an LLM',
            evidenceIds: ['S01', 'S02'],
          },
        ],
        usageNote:
          '【课程方法论】语言学研究高度依赖例证真实性。防范幻觉的核心工程手段是 RAG 溯源（强制引用原文片段），并配合低置信度拒答机制与人工核验。',
      },
      RAG: {
        headword: 'RAG (检索增强生成)',
        phonetic: '/ræɡ/',
        pos: 'n. (Retrieval-Augmented Generation)',
        register: '计算语言学 / 工程实践',
        senses: [
          {
            num: 1,
            definition: '通过“语料切块入库 → 向量相似度检索 → 注入提示生成”三步流程，迫使大模型严格依据外部专门语料作答并保留出处溯源的技术架构。',
            controlledEn: 'chunking, vector retrieval, and evidence-grounded generation to prevent hallucination',
            evidenceIds: ['S02', 'S03', 'S04'],
          },
        ],
        usageNote:
          '【教学重点】RAG 的专业价值在于将“语料质量优势”直接转化为可信应用；质量排查遵循“检索失败 / 生成偏离 / 知识库缺口”三段诊断法。',
      },
      语义韵: {
        headword: '语义韵 (Semantic Prosody)',
        phonetic: 'yǔ yì yùn',
        pos: 'n. (语料库语言学核心概念)',
        register: '语料库语言学 / 语义学',
        senses: [
          {
            num: 1,
            definition: '词语由于长期与特定褒贬色彩的搭配词共现，而在语境中习得的隐性积极、消极或中性评价氛围。',
            controlledEn: 'hidden evaluative aura (positive/negative) acquired through habitual collocations',
            evidenceIds: ['S06', 'S07'],
          },
        ],
        usageNote:
          '【研究应用】单靠传统词典释义常难以察觉语义韵，需借助 KWIC 索引行与共现搭配统计（如英语 cause / utterly）方能直观呈现。',
      },
      搭配: {
        headword: '搭配 (Collocation)',
        phonetic: 'dā pèi',
        pos: 'n. (短语学与语料库语言学)',
        register: '语言教学 / 词典编纂',
        senses: [
          {
            num: 1,
            definition: '在自然语言中超出随机概率、习惯性共同出现的词语组合（如 make a decision），是辨析近义词与提升二语地道度的关键依据。',
            controlledEn: 'habitual co-occurrence of words beyond random chance',
            evidenceIds: ['S07'],
          },
        ],
        usageNote:
          '【计量方法】在语料库工具中通常结合共现频次与点互信息（PMI）衡量搭配强度。',
      },
      语域: {
        headword: '语域 (Register)',
        phonetic: 'yǔ yù',
        pos: 'n. (社会语言学与文体学)',
        register: '文体学 / 话语分析',
        senses: [
          {
            num: 1,
            definition: '语言因交际场景、对象与媒介不同而呈现的系统性功能变体，通常从场域（Field）、基调（Tenor）与方式（Mode）三个维度分析。',
            controlledEn: 'situational language variation analyzed across field, tenor, and mode',
            evidenceIds: ['S07', 'S08'],
          },
        ],
        usageNote:
          '【词典标注规范】学习者词典在编纂新词或近义词时，须明确标示语域标签（如书面正式/口语/社交媒体），防止学习者误用。',
      },
    },
  },
];

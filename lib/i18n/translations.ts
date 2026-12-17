export type Lang = "zh" | "en";

export interface Dict {
  // -------- common --------
  common: {
    save: string;
    cancel: string;
    confirm: string;
    delete: string;
    edit: string;
    preview: string;
    close: string;
    download: string;
    export: string;
    refresh: string;
    loading: string;
    saved: string;
    unsaved: string;
    settings: string;
    restoreDefault: string;
    yes: string;
    no: string;
    retry: string;
    next: string;
  };

  // -------- header / nav --------
  nav: {
    brandSub: string; // "Tutor" tail
    dashboard: string;
    quiz: string;
    interview: string;
    library: string;
    bank: string;
    resume: string;
    feedback: string;
    settings: string;
    avatarHint: string;
    hoverExpand: string;
  };

  // -------- feedback --------
  feedback: {
    title: string;
    subtitle: string;
    placeholder: string;
    submit: string;
    submittedAt: (d: string) => string;
    statusOpen: string;
    statusDone: string;
    empty: string;
    count: (n: number, done: number) => string;
    deleteConfirm: string;
    note: string;
    changelogTitle: string;
    currentVersion: string;
    changelogEmpty: string;
  };

  // -------- dashboard --------
  dashboard: {
    welcomeTitle: string;
    statsTpl: (a: { topics: number; total: number; mastered: number; gap: number }) => string;
    actionQuizTitle: string;
    actionQuizDesc: string;
    actionLearnTitle: string;
    actionLearnDesc: string;
    actionInterviewTitle: string;
    actionInterviewDesc: string;
  };

  // -------- categories (labels of the 4 directions) --------
  categories: {
    training: { label: string; description: string };
    inference: { label: string; description: string };
    hardware: { label: string; description: string };
    system: { label: string; description: string };
  };

  // -------- mastery --------
  mastery: {
    unknown: string;
    gap: string;
    learning: string;
    mastered: string;
    progressLabel: (a: { mastered: number; total: number }) => string;
    learningCount: (n: number) => string;
    gapCount: (n: number) => string;
  };

  // -------- learn page --------
  learn: {
    backToDashboard: string;
    checkpointsLabel: (n: number) => string;
    bankQuestionsLabel: (n: number) => string;
    recommendedResources: string;
    myNotes: string;
    relatedMyNotes: string;
    markMastered: string;
    quizMe: string;
    commonMisconceptions: string;
    interviewAngles: string;
    chatHint: (cp: string) => string;
    chatPlaceholder: string;
  };

  // -------- chat panel --------
  chat: {
    emptyHint: string;
    send: string;
    inputPlaceholder: string;
    requestFailed: string;
    networkError: string;
  };

  // -------- quiz --------
  quiz: {
    title: string;
    subtitle: string;
    randomFromWeak: string;
    pickFromTopics: string;
    pickPlaceholder: string;
    nextQuestion: string;
    currentCheckpoint: string;
    generating: string;
    pickToStart: string;
    answerPlaceholder: string;
    submitAnswer: string;
    aiGrading: string;
    score: string;
    correctPoints: string;
    gaps: string;
    misconceptions: string;
    referenceAnswer: string;
    followUp: string;
    retryThis: string;
    reviewTopic: string;
    nextOne: string;
    knowledgeMap: string;
    generateFailed: string;
    netError: string;
    evaluateFailed: string;
    // 多仓库题库
    repoLabel: string;
    pickFromBank: string;
  };

  // -------- interview --------
  interview: {
    title: string;
    subtitle: string;
    level: string;
    focus: string;    duration: string;
    durationMin: (n: number) => string;
    start: string;
    historyAnalytics: (n: number) => string;
    settings: string;
    exportDirLabel: string;
    exportDirPlaceholder: string;
    exportDirHelp: string;
    avgOverall: string;
    basedOnNSessions: (n: number) => string;
    topGaps: string;
    trend: string;
    dimConceptClarity: string;
    dimSystemDesign: string;
    dimPracticalExperience: string;
    dimCommunication: string;
    interviewer: string;
    me: string;
    finishAndScore: string;
    generatingScorecard: string;
    interviewerThinking: string;
    sendShortcutHint: string;
    confirmRemoveHistory: string;
    confirmRemoveHistoryFile: string;
    scoreReport: string;
    restart: string;
    overall: string;
    strengths: string;
    weaknesses: string;
    knowledgeGaps: string;
    knowledgeGapsShort: string;
    nextSteps: string;
    nextStepsShort: string;
    gotoStudy: (name: string) => string;
    quizMeOnIt: string;
    exportMd: string;
    exportedTo: (p: string) => string;
    exportedHint: string;
    exportFailed: string;
    fromHistory: string;
    transcriptCount: (n: number) => string;
    transcriptCountShort: (n: number) => string;
    sessionId: string;
    exportingTo: string;
    libraryRoot: string;
    confirmStartFirstMsg: string;
    levels: { fresh: string; junior: string; mid: string; senior: string };
    saveScorecardFailed: (e: string) => string;
    // 按仓面试
    repoLabel: string;
    repoBuiltin: string;
    repoMissing: string;
    repoHint: string;
    repoCatsLoading: string;
    repoNoCats: string;
    repoFocusHint: string;
    // 语音输入
    voiceStart: string;
    voiceStop: string;
    voiceListening: string;
    voiceUnsupported: string;
    voiceInsecure: string;
    voiceMicDenied: string;
  };

  // -------- library --------
  library: {
    title: string;
    subtitle: string;
    rootHint: string;
    scanning: string;
    libNotFound: string;
    setEnvHint: string;
    newFilePrompt: (parent: string) => string;
    newDirPrompt: (parent: string) => string;
    invalidFilename: string;
    invalidDirname: string;
    createFailed: (e: string) => string;
    newFile: string;
    newDir: string;
    notPreviewable: string;
    clickToOpen: string;
    searchPlaceholder: string;
    searching: string;
    searchEmpty: string;
    pdfIndexing: (p: string) => string;
    pdfIndexingMore: string;
    refreshShortcutKey: string;
    refreshShortcutHint: string;
    // URL 导入 PDF
    importUrlBtn: string;
    importUrlTitle: string;
    importUrlLabel: string;
    importUrlPlaceholder: string;
    importDirLabel: string;
    importNameLabel: string;
    importNamePlaceholder: string;
    importing: string;
    importOk: (name: string) => string;
    importFailed: (e: string) => string;
    confirmDelete: (what: string) => string;
    deleteFailed: (e: string) => string;
    uploading: string;
    collapseAll: string;
    menuRename: string;
    menuDelete: string;
    menuNewFile: string;
    menuNewDir: string;
    moveUnsavedConfirm: string;
    splitBtn: string;
    splitHint: string;
    splitPlaceholder: string;
    // 思维导图（.mm.md）
    menuNewMindMap: string;
    newMindMapPrompt: (parent: string) => string;
    mindBadge: string;
    uploadAcceptTitle: string;
    // 右键复制路径（反馈：md 引用文件时路径容易写错）
    menuCopyPath: string;
    menuCopyRelPath: string;
    copiedToast: (text: string) => string;
    copyFailed: string;
  };

  // -------- DocDrawer --------
  docDrawer: {
    headerLabel: (dir: string) => string;
    rootLabel: string;
    loading: string;
    readFailed: (e: string) => string;
    emptyContent: string;
    confirmCloseUnsaved: string;
    saveOk: string;
    saveExternalConflict: string;
    saveFailed: (e: string) => string;
    reload: string;
    charsCount: (n: number) => string;
    updatedAt: (s: string) => string;
    autoSaved: string;
    insertCodeBlock: string;
    insertTable: string;
    insertTableSize: string;
    insertTableInvalid: string;
    penRed: string;
    penBlue: string;
    pasteImageName: (def: string) => string;
    pasteImageFailed: (e: string) => string;
    pasteImageServerError: (status: number) => string;
    imgPreview: string;
    imgSize: string;
    imgPin: string;
    imgUnpin: string;
    imgApplyWidth: string;
    imgEscHint: string;
    mermaidFailed: string;
    codeCollapse: string;
    codeExpand: string;
    codeCollapseShort: string;
    codeExpandShort: (total: number) => string;
    codeCollapsedMore: (n: number) => string;
    imageAlt: string;
    // PDF 预览与标注
    pdfLoading: string;
    pdfFailed: (e: string) => string;
    pdfRetry: string;
    pdfAnnotationList: string;
    pdfOutline: string;
    pdfNoOutline: string;
    pdfRectQuote: string;
    pdfScanHint: string;
    pdfSaved: string;
    pdfSaveFailed: string;
    pdfClearSelection: string;
    pdfNotePlaceholder: string;
    pdfDeleteAnnotation: string;
    pdfNoAnnotations: string;
    pdfHighlight: string;
    pdfUnderline: string;
    pdfTranslate: string;
    pdfTranslateFailed: string;
    pdfPen: string;
    pdfPenEraser: string;
    pdfPenUndo: string;
    pdfPenWidth: string;
    pdfPenThin: string;
    pdfPenMedium: string;
    pdfPenThick: string;
    pdfPenHint: string;
    pdfPenHintDraw: string;
    pdfPenFingerToggle: string;
    pdfPenFingerDraw: string;
    pdfPenFingerScroll: string;
    pdfInkLabel: string;
    pdfFind: string;
    pdfFindPlaceholder: string;
    pdfFindNone: string;
    pdfFindIndexing: (p: string) => string;
    pdfFindPrev: string;
    pdfFindNext: string;
    mdFind: string;
    mdFindPlaceholder: string;
    livePreview: string;
    // 思维导图
    mmAddChild: string;
    mmAddSibling: string;
    mmDeleteNode: string;
    mmFit: string;
    mmCollapse: string;
    mmExpand: string;
    mmHint: string;
    mmEmptyHint: string;
    mmEmptyRoot: string;
    mmOpenEdit: string;
    mmLoadFailed: (path: string) => string;
    mmOutlineHint: string;
    insertMindMap: string;
    mmPickerTitle: string;
    mmPickerEmpty: string;
    mmNewPlaceholder: string;
    mmCreateBtn: string;
    mmCreateFailed: (e: string) => string;
    typographyHint: string;
    // 网页翻译
    translateBtn: string;
    translating: string;
    originalView: string;
    translatedView: string;
    translateFailed: (e: string) => string;
    translateHint: string;
  };

  // -------- settings（设置页：头像下拉进入） --------
  settings: {
    title: string;
    subtitle: string;
    loading: string;
    saveFailed: (e: string) => string;
    common: { save: string };
    // MD 排版
    typoTitle: string;
    typoDesc: string;
    typoEmptyHint: string;
    typoSaved: string;
    typoReset: string;
    typoDirtyHint: string;
    typoCleanHint: string;
    // 简历
    resumeTitle: string;
    resumeDesc: string;
    resumeOpen: string;
    resumeEmpty: string;
    resumeWorks: (n: number) => string;
    // 笔记库
    libTitle: string;
    libDesc: string;
    libEmpty: string;
    libMissing: string;
    libManage: string;
    libPathLabel: string;
    // API Key / 模型
    apiTitle: string;
    apiDesc: string;
    apiAuthToken: string;
    apiApiKey: string;
    apiBaseUrl: string;
    apiModel: string;
    apiFastModel: string;
    apiKeepHint: string;
    apiNotSet: string;
    apiSaved: string;
    apiNothingToSave: string;
    dataDirLabel: string;
  };

  // -------- question bank --------
  bank: {
    title: string;
    subtitle: string;
    addTab: string;
    browseTab: string;
    category: string;
    categoryPlaceholder: string;
    newCategory: string;
    singleMode: string;
    batchMode: string;
    questionZh: string;
    questionEn: string;
    answerZh: string;
    answerEn: string;
    aiAutoComplete: string;
    aiAutoCompleteAll: string;
    aiCompleting: string;
    save: string;
    saveSuccess: string;
    saveFailed: string;
    batchPlaceholder: string;
    batchFormatHint: string;
    batchParseSuccess: (n: number) => string;
    batchParseFailed: string;
    search: string;
    searchPlaceholder: string;
    allCategories: string;
    exportJson: string;
    exportMarkdown: string;
    edit: string;
    delete: string;
    deleteConfirm: string;
    noQuestions: string;
    expand: string;
    collapse: string;
    copy: string;
    copied: string;
    // 多仓库题库
    repoLabel: string;
    rootHint: (name: string, root: string) => string;
    loadingRepo: string;
    loadFailed: (e: string) => string;
  };

  // -------- resume --------
  resume: {
    title: string;
    subtitle: string;
    personalInfo: string;
    name: string;
    phone: string;
    email: string;
    jobTarget: string;
    summary: string;
    links: string;
    linksHint: string;
    education: string;
    school: string;
    degree: string;
    major: string;
    startDate: string;
    endDate: string;
    gpa: string;
    date: string;
    addEducation: string;
    removeEducation: string;
    workExperience: string;
    company: string;
    department: string;
    position: string;
    addExperience: string;
    removeExperience: string;
    description: string;
    projectExperience: string;
    projectName: string;
    projectLink: string;
    addProject: string;
    removeProject: string;
    skills: string;
    skillsHint: string;
    research: string;
    researchTitle: string;
    researchVenue: string;
    addResearch: string;
    removeResearch: string;
    honors: string;
    honorName: string;
    addHonor: string;
    removeHonor: string;
    settings: string;
    margin: string;
    lineSpacing: string;
    autoFit: string;
    autoFitting: string;
    exportPdf: string;
    fillTip: string;
  };
}

const zh: Dict = {
  common: {
    save: "保存",
    cancel: "取消",
    confirm: "确认",
    delete: "删除",
    edit: "编辑",
    preview: "预览",
    close: "关闭",
    download: "下载",
    export: "导出",
    refresh: "刷新",
    loading: "加载中",
    saved: "已保存",
    unsaved: "未保存",
    settings: "设置",
    restoreDefault: "还原",
    yes: "是",
    no: "否",
    retry: "重试",
    next: "下一步",
  },
  nav: {
    brandSub: "Tutor",
    dashboard: "每日题目",
    quiz: "查漏补缺",
    interview: "模拟面试",
    library: "笔记库",
    bank: "题库",
    resume: "简历",
    feedback: "反馈",
    settings: "设置",
    avatarHint: "账户与设置",
    hoverExpand: "悬浮展开菜单",
  },
  feedback: {
    title: "意见反馈",
    subtitle:
      "写下你对产品的建议、缺陷或想要的改进。每周日系统会自动读取并按反馈润色代码。",
    placeholder: "写下你的想法 — 描述越具体，改进越有针对性",
    submit: "提交反馈",
    submittedAt: (d) => `${d} 提交`,
    statusOpen: "待处理",
    statusDone: "已处理",
    empty: "还没有反馈，写下第一条吧",
    count: (n, done) => `共 ${n} 条，已处理 ${done}`,
    deleteConfirm: "确定删除这条反馈吗？",
    note: "已处理的反馈会在每周日自动润色代码后归档",
    changelogTitle: "版本更新日志",
    currentVersion: "当前版本",
    changelogEmpty: "暂无版本记录",
  },
  dashboard: {
    welcomeTitle: "欢迎，开始你的 AI Infra 学习之旅",
    statsTpl: ({ topics, total, mastered, gap }) =>
      `共 ${topics} 个主题、${total} 个 checkpoint。已掌握 ${mastered}，盲点 ${gap}。`,
    actionQuizTitle: "查漏补缺",
    actionQuizDesc: "挑一个 checkpoint，AI 出题、批改、揭示你的盲点",
    actionLearnTitle: "开始学习",
    actionLearnDesc: "从知识点详情进入，边读边和 AI 导师对话",
    actionInterviewTitle: "模拟面试",
    actionInterviewDesc: "多轮对话式模拟，结束生成可量化的 scorecard",
  },
  categories: {
    training: { label: "训练基础设施", description: "分布式训练、并行策略、通信、显存优化" },
    inference: { label: "推理基础设施", description: "服务化、KV cache、批处理、量化、加速" },
    hardware: { label: "硬件与算子", description: "GPU 架构、CUDA、Triton、算子融合、性能分析" },
    system: { label: "系统工程", description: "调度、监控、存储、服务化、成本" },
  },
  mastery: {
    unknown: "未学",
    gap: "盲点",
    learning: "学习中",
    mastered: "已掌握",
    progressLabel: ({ mastered, total }) => `${mastered}/${total}`,
    learningCount: (n) => `学习中 ${n}`,
    gapCount: (n) => `盲点 ${n}`,
  },
  learn: {
    backToDashboard: "返回每日题目",
    checkpointsLabel: (n) => `CHECKPOINTS（${n}）`,
    bankQuestionsLabel: (n) => `题库题目（${n}）`,
    recommendedResources: "推荐资源",
    myNotes: "我的笔记",
    relatedMyNotes: "相关的我的笔记",
    markMastered: "我已掌握",
    quizMe: "考考我",
    commonMisconceptions: "⚠️ 常见误区",
    interviewAngles: "🎙 面试常见追问",
    chatHint: (cp) => `在「${cp}」上下文中向 AI 导师提问`,
    chatPlaceholder: "试试：「能用最简单的话解释一遍吗」 / 「这里和 X 有什么区别？」",
  },
  chat: {
    emptyHint: "向 AI 导师提问吧 — 比如「能举个例子吗」「这里我没理解」",
    send: "发送",
    inputPlaceholder: "Enter 发送，Shift+Enter 换行",
    requestFailed: "请求失败",
    networkError: "网络错误",
  },
  quiz: {
    title: "查漏补缺",
    subtitle: "挑一个 checkpoint，AI 出一道开放题；写下你的答案，AI 会指出盲点并更新掌握度。",
    randomFromWeak: "从弱项随机一道",
    pickFromTopics: "从主题中选...",
    pickPlaceholder: "从主题中选...",
    nextQuestion: "换一道",
    currentCheckpoint: "当前考点",
    generating: "正在出题...",
    pickToStart: "点击上方按钮开始",
    answerPlaceholder: "把你的想法写下来——长一点更容易暴露盲点，AI 会给你详细反馈",
    submitAnswer: "提交答案",
    aiGrading: "AI 批改中...",
    score: "得分",
    correctPoints: "✓ 答到的点",
    gaps: "× 遗漏或不到位",
    misconceptions: "⚠ 概念误解",
    referenceAnswer: "📘 参考答案",
    followUp: "🔍 进阶追问",
    retryThis: "重答这题",
    reviewTopic: "回顾知识点",
    nextOne: "下一题",
    knowledgeMap: "知识掌握地图",
    generateFailed: "出题失败",
    netError: "网络错误",
    evaluateFailed: "评判失败",
    repoLabel: "题库仓库",
    pickFromBank: "从题库选题…",
  },
  interview: {
    title: "模拟面试",
    subtitle: "配置面试参数 → AI 扮演面试官 → 结束后生成可量化的 scorecard。",
    level: "目标级别",
    focus: "侧重方向（可多选）",
    duration: "计划时长",
    durationMin: (n) => `${n} 分钟`,
    start: "开始面试",
    historyAnalytics: (n) => `历史与复盘（${n}）`,
    settings: "设置",
    exportDirLabel: "面试历史导出目录",
    exportDirPlaceholder: "模拟面试历史",
    exportDirHelp: "相对于笔记库根路径（默认 ~/Documents/knowlege_library）。不存在的子目录会自动创建。",
    avgOverall: "平均总评",
    basedOnNSessions: (n) => `基于 ${n} 次完成的面试`,
    topGaps: "高频盲点（按出现次数）",
    trend: "趋势",
    dimConceptClarity: "概念清晰度",
    dimSystemDesign: "系统设计",
    dimPracticalExperience: "实战经验",
    dimCommunication: "表达",
    interviewer: "🎙 面试官",
    me: "🙋 我",
    finishAndScore: "结束并评分",
    generatingScorecard: "生成报告中...",
    interviewerThinking: "面试官思考中...",
    sendShortcutHint: "说出你的回答（Enter 发送，Shift+Enter 换行）",
    confirmRemoveHistory: "从历史中移除这条记录？",
    confirmRemoveHistoryFile: "从历史中移除这条记录？（已导出的 .md 文件不会被删除）",
    scoreReport: "面试评分报告",
    restart: "再来一场",
    overall: "总评",
    strengths: "💪 亮点",
    weaknesses: "📉 短板",
    knowledgeGaps: "📍 暴露的知识盲点（建议优先复习）",
    knowledgeGapsShort: "知识盲点",
    nextSteps: "🚀 下一步建议",
    nextStepsShort: "下一步建议",
    gotoStudy: (name) => `去学习「${name}」`,
    quizMeOnIt: "针对它做一道练习",
    exportMd: "导出 .md",
    exportedTo: (p) => `已导出到 ${p}`,
    exportedHint: "在「笔记库」里可查看",
    exportFailed: "导出失败",
    fromHistory: "📋 面试历史",
    transcriptCount: (n) => `对话全文（${n} 条）`,
    transcriptCountShort: (n) => `${n} 条对话`,
    sessionId: "会话 ID",
    exportingTo: "导出到",
    libraryRoot: "(library 根)",
    confirmStartFirstMsg: "我准备好了，请开始第一个问题。",
    levels: {
      fresh: "校招/应届",
      junior: "社招初级（1-3 年）",
      mid: "社招中级（3-5 年）",
      senior: "社招资深（5+ 年）",
    },
    saveScorecardFailed: (e) => `生成 scorecard 失败：${e}`,
    repoLabel: "面试内容",
    repoBuiltin: "内置 AI Infra 知识方向",
    repoMissing: "（目录缺失）",
    repoHint: "选择「内置方向」按课程知识体系面试；选择笔记仓库则围绕该仓的题库内容提问，可再勾选侧重分类。",
    repoCatsLoading: "正在读取该仓库的分类…",
    repoNoCats: "该仓库还没有题库分类（先去题库页给对应仓库添加题目）",
    repoFocusHint: "不勾选 = 覆盖该仓库全部分类",
    voiceStart: "语音输入（说话自动填入输入框）",
    voiceStop: "结束语音输入",
    voiceListening: "正在聆听…请对着麦克风说话，内容会实时填入输入框",
    voiceUnsupported: "当前浏览器不支持语音识别（建议 Chrome/Edge/Safari）",
    voiceInsecure: "语音输入需要 HTTPS 或 localhost 环境（浏览器限制麦克风权限）",
    voiceMicDenied: "麦克风权限被拒绝，请在浏览器地址栏允许麦克风后重试",
  },
  library: {
    title: "我的笔记库",
    subtitle: "实时读取本地目录；在网页里编辑会直接写回对应 .md 文件。",
    rootHint: "根路径",
    scanning: "扫描中...",
    libNotFound: "笔记库目录不存在",
    setEnvHint: "可在项目根目录的 .env.local 设置 KNOWLEDGE_LIBRARY_PATH 指向你的笔记目录。",
    newFilePrompt: (parent) => `在「${parent || "(根)"}」下新建笔记。文件名（自动补 .md）：`,
    newDirPrompt: (parent) => `在「${parent || "(根)"}」下新建文件夹：`,
    invalidFilename: '文件名不能包含 / \\ < > : " | ? * 等字符',
    invalidDirname: '文件夹名不能包含 / \\ < > : " | ? * 等字符',
    createFailed: (e) => `创建失败：${e}`,
    newFile: "新建 .md 笔记",
    newDir: "新建子文件夹",
    notPreviewable: "暂不支持预览此类型",
    clickToOpen: "点击查看/编辑",
    searchPlaceholder: "搜索笔记与 PDF 全文…",
    searching: "搜索中…",
    searchEmpty: "无匹配结果",
    pdfIndexing: (p) => `PDF 全文索引中 ${p}（首次搜索会先建索引）`,
    pdfIndexingMore: "其余 PDF 正在建立索引，结果会自动补全…",
    refreshShortcutKey: "Ctrl + R",
    refreshShortcutHint: "刷新笔记列表（Ctrl/Cmd + R）",
    importUrlBtn: "URL 导入",
    importUrlTitle: "从 URL 导入 PDF",
    importUrlLabel: "PDF 链接",
    importUrlPlaceholder: "https://arxiv.org/pdf/xxxx.pdf",
    importDirLabel: "保存位置（留空=笔记库根目录）",
    importNameLabel: "文件名（留空=自动取链接文件名）",
    importNamePlaceholder: "例如：Attention Is All You Need.pdf",
    importing: "正在下载到服务器…（视网速可能需要数十秒）",
    importOk: (name) => `已导入：${name}`,
    importFailed: (e) => `导入失败：${e}`,
    confirmDelete: (what) => `确定删除${what}？此操作不可撤销`,
    deleteFailed: (e) => `删除失败：${e}`,
    uploading: "上传中（大文件请稍候）…",
    collapseAll: "全部收起",
    menuRename: "重命名",
    menuDelete: "删除",
    menuNewFile: "新建笔记",
    menuNewDir: "新建文件夹",
    moveUnsavedConfirm: "该笔记有未保存的修改，移动到另一分屏后将丢失（先保存可避免）。继续移动？",
    splitBtn: "分屏",
    splitHint: "分屏：左右两栏对照阅读（md/pdf/图片任意组合），点击分栏切换聚焦，目录树打开的文件进入聚焦栏",
    splitPlaceholder: "分屏右侧：点击此处聚焦，再在目录树点击文件打开到这一栏（支持 md / pdf / 图片）",
    menuNewMindMap: "新建思维导图",
    newMindMapPrompt: (parent) => `在「${parent || "(根)"}」下新建思维导图。名称（自动补 .mm.md）：`,
    mindBadge: "导图",
    uploadAcceptTitle: "上传 PDF / .xmind 思维导图（自动转为 .mm.md）/ .mm.md，也可直接拖到目录树",
    menuCopyPath: "复制完整路径",
    menuCopyRelPath: "复制相对路径",
    copiedToast: (text) => `已复制：${text}`,
    copyFailed: "复制失败",
  },
  docDrawer: {
    headerLabel: (dir) => `📚 我的笔记 · ${dir || ""}`,
    rootLabel: "(根)",
    loading: "加载中...",
    readFailed: (e) => `⚠️ 无法读取：${e}`,
    emptyContent: "（这个笔记还没有内容，点右上角「编辑」开始写）",
    confirmCloseUnsaved: "有未保存的修改，确定关闭？",
    saveOk: "已保存",
    saveExternalConflict: "⚠️ 外部修改过此文件。点击「重新加载」会丢弃你的编辑内容。",
    saveFailed: (e) => `保存失败：${e}`,
    reload: "重新加载",
    charsCount: (n) => `${n} 字符`,
    updatedAt: (s) => `更新于 ${s}`,
    autoSaved: "已自动保存",
    insertCodeBlock: "插入代码块",
    insertTable: "插入表格",
    insertTableSize: `表格规格（行x列，首行为表头，如 3x4）：`,
    insertTableInvalid: "格式无效，请输入如 3x4",
    penRed: "红笔批注（选中文字一键变红；或开启后直接输入即红色，Esc/再点一次结束）",
    penBlue: "蓝笔批注（选中文字一键变蓝；或开启后直接输入即蓝色，Esc/再点一次结束）",
    pasteImageName: (def) => `图片名称（保存到当前笔记目录的 images/ 下）：`,
    pasteImageFailed: (e) => `图片上传失败：${e}`,
    pasteImageServerError: (status) => `服务返回了无效响应（${status}），通常是大图超出限制或服务繁忙——已自动压缩大图，请重试`,
    imgPreview: "图片预览",
    imgSize: "调整显示宽度",
    imgPin: "固定到桌面",
    imgUnpin: "取消固定",
    imgApplyWidth: "应用宽度到文档",
    imgEscHint: "Esc 或点击空白处关闭",
    mermaidFailed: "mermaid 图表渲染失败",
    codeCollapse: "折叠代码块",
    codeExpand: "展开代码块",
    codeCollapseShort: "折叠",
    codeExpandShort: (total) => `展开（共 ${total} 行）`,
    codeCollapsedMore: (n) => `已折叠 ${n} 行，点上方按钮展开`,
    imageAlt: "图片",
    pdfLoading: "正在加载 PDF…",
    pdfFailed: (e) => `PDF 加载失败：${e}`,
    pdfRetry: "重试",
    pdfAnnotationList: "标注",
    pdfOutline: "目录",
    pdfNoOutline: "该 PDF 没有内置目录。",
    pdfRectQuote: "框选区域",
    pdfScanHint: "扫描版 PDF：按住鼠标左键拖出矩形即可高亮/下划线区域",
    pdfSaved: "标注已保存",
    pdfSaveFailed: "标注保存失败",
    pdfClearSelection: "清除当前选择",
    pdfNotePlaceholder: "给这个高亮添加批注…",
    pdfDeleteAnnotation: "删除标注",
    pdfNoAnnotations: "还没有标注。选中 PDF 文字后右键（或长按）选择高亮/下划线。",
    pdfHighlight: "高亮",
    pdfUnderline: "下划线",
    pdfTranslate: "翻译选中内容",
    pdfTranslateFailed: "翻译失败",
    pdfPen: "手写",
    pdfPenEraser: "橡皮擦",
    pdfPenUndo: "撤销上一笔",
    pdfPenWidth: "笔迹粗细",
    pdfPenThin: "细",
    pdfPenMedium: "中",
    pdfPenThick: "粗",
    pdfPenHint: "手写中：Apple Pencil/鼠标书写，手指滚动页面、双指缩放",
    pdfPenHintDraw: "手写中：手指/Apple Pencil/鼠标均可书写；滚动页面请先关闭",
    pdfPenFingerToggle: "切换手指行为：书写 / 滚动+缩放",
    pdfPenFingerDraw: "手指书写",
    pdfPenFingerScroll: "手指滚动",
    pdfInkLabel: "手写笔迹",
    pdfFind: "文档内搜索",
    pdfFindPlaceholder: "在本文档中搜索…",
    pdfFindNone: "无匹配",
    pdfFindIndexing: (p) => `建立索引 ${p}`,
    pdfFindPrev: "上一个（Shift+Enter）",
    pdfFindNext: "下一个（Enter）",
    mdFind: "搜索",
    mdFindPlaceholder: "在当前笔记中搜索…",
    livePreview: "实时预览",
    mmAddChild: "新增子节点（选中后 Tab，画布上双击可重命名）",
    mmAddSibling: "新增同级节点（选中后 Enter）",
    mmDeleteNode: "删除节点（选中后 Delete）",
    mmFit: "视图回到中心",
    mmCollapse: "折叠分支",
    mmExpand: "展开分支",
    mmHint: "双击节点重命名 · Tab/Enter 加子级/同级 · Delete 删除 · 拖拽平移 · 滚轮缩放",
    mmEmptyHint: "空导图：双击中心主题开始编辑（或切到「编辑」模式输入大纲）",
    mmEmptyRoot: "中心主题",
    mmOpenEdit: "打开编辑",
    mmLoadFailed: (path) => `导图加载失败 ${path}`,
    mmOutlineHint: "一行一个节点，每级缩进 2 空格；右侧实时渲染导图",
    insertMindMap: "插入导图",
    mmPickerTitle: "插入思维导图（引用 .mm.md 文件，实时渲染）",
    mmPickerEmpty: "笔记库还没有 .mm.md 导图，可在下方直接新建",
    mmNewPlaceholder: "新导图名称（保存到当前笔记目录）",
    mmCreateBtn: "新建并插入",
    mmCreateFailed: (e) => `新建导图失败：${e}`,
    typographyHint: "这是全站 markdown 排版配置：保存后立即生效（设置页可可视化编辑此文件）",
    translateBtn: "翻译",
    translating: "翻译中…",
    originalView: "原文",
    translatedView: "译文",
    translateFailed: (e) => `翻译失败：${e}`,
    translateHint: "机器翻译仅供参考（代码块保持原样）",
  },
  settings: {
    title: "设置",
    subtitle: "Markdown 排版、简历、笔记库与 API Key 集中管理；修改即时生效。",
    loading: "加载中…",
    saveFailed: (e) => `保存失败：${e}`,
    common: { save: "保存" },
    typoTitle: "MD 笔记排版（typography.css）",
    typoDesc: "类似 Typora 的 user.css：调整 markdown 渲染的字体、字号、行高；编辑时右侧实时预览，保存后对全站笔记生效。",
    typoEmptyHint: "尚未创建排版配置。当前展示默认模板，保存后会写入笔记库根目录 typography.css。",
    typoSaved: "已保存，全站 markdown 排版已更新",
    typoReset: "重置为默认模板",
    typoDirtyHint: "有未保存修改（当前仅本页预览生效）",
    typoCleanHint: "已与保存内容一致",
    resumeTitle: "简历",
    resumeDesc: "编辑你的简历内容与排版；面试记录会自动引用。",
    resumeOpen: "打开简历编辑器",
    resumeEmpty: "尚未填写简历",
    resumeWorks: (n) => `工作经历 ${n} 段`,
    libTitle: "笔记库管理",
    libDesc: "当前挂载的 git 笔记仓库；完整管理（新增/删除/拉取）在笔记库页进行。",
    libEmpty: "暂无仓库，请到笔记库页添加。",
    libMissing: "目录缺失",
    libManage: "打开笔记库",
    libPathLabel: "笔记库路径（KNOWLEDGE_LIBRARY_PATH）",
    apiTitle: "API Key 与模型",
    apiDesc: "保存在项目根目录 .env.local（与手动编辑等效），保存后立即生效、无需重启。",
    apiAuthToken: "Claude Auth Token（与 API Key 二选一）",
    apiApiKey: "Claude API Key",
    apiBaseUrl: "自定义 API 端点（官方 API 留空）",
    apiModel: "模型名称",
    apiFastModel: "快速模型名称",
    apiKeepHint: "留空表示不修改",
    apiNotSet: "未设置",
    apiSaved: "配置已保存并即时生效",
    apiNothingToSave: "没有填写任何要保存的配置",
    dataDirLabel: "数据目录",
  },
  bank: {
    title: "题库管理",
    subtitle: "维护你的中英双语面试题库",
    addTab: "添加题目",
    browseTab: "浏览题库",
    category: "分类",
    categoryPlaceholder: "选择已有分类...",
    newCategory: "新分类",
    singleMode: "单题录入",
    batchMode: "批量录入",
    questionZh: "问题（中文）",
    questionEn: "问题（English）",
    answerZh: "答案（中文）",
    answerEn: "答案（English）",
    aiAutoComplete: "AI 补全",
    aiAutoCompleteAll: "AI 补全全部",
    aiCompleting: "AI 补全中...",
    save: "保存到题库",
    saveSuccess: "已保存",
    saveFailed: "保存失败",
    batchPlaceholder: "格式：分类 || 问题(zh) || 问题(en) || 答案(zh) || 答案(en)",
    batchFormatHint: "每行一条，用 || 分隔：分类 | 问题(中文) | 问题(English) | 答案(中文) | 答案(English)",
    batchParseSuccess: (n) => `解析成功，共 ${n} 条`,
    batchParseFailed: "解析失败，请检查格式",
    search: "搜索",
    searchPlaceholder: "搜索题目内容...",
    allCategories: "全部分类",
    exportJson: "导出 JSON",
    exportMarkdown: "导出 Markdown",
    edit: "编辑",
    delete: "删除",
    deleteConfirm: "确定删除这道题？",
    noQuestions: "题库为空，去「添加题目」页面录入吧",
    expand: "展开",
    collapse: "收起",
    copy: "复制",
    copied: "已复制",
    repoLabel: "题库仓库",
    rootHint: (name, root) => `「${name}」题库根目录：${root} —— 分类对应文件夹中的 question.md；「其他」对应 data/other_question.md`,
    loadingRepo: "正在读取笔记库题库…",
    loadFailed: (e) => `读取失败：${e}`,
  },
  resume: {
    title: "简历编辑",
    subtitle: "在线编辑并导出单页简历",
    personalInfo: "个人信息",
    name: "姓名",
    phone: "电话",
    email: "邮箱",
    jobTarget: "求职意向",
    summary: "个人简介",
    links: "链接（每行一条）",
    linksHint: "GitHub / 博客 / 作品链接，每行一个",
    education: "学历",
    school: "学校",
    degree: "学位",
    major: "专业",
    startDate: "开始时间",
    endDate: "结束时间",
    gpa: "GPA",
    date: "时间",
    addEducation: "添加学历",
    removeEducation: "移除此学历",
    workExperience: "工作经历",
    company: "公司",
    department: "部门",
    position: "岗位",
    addExperience: "添加工作经历",
    removeExperience: "移除此工作经历",
    description: "工作描述",
    projectExperience: "项目经历",
    projectName: "项目名称",
    projectLink: "项目链接（选填）",
    addProject: "添加项目",
    removeProject: "移除此项目",
    skills: "专业技能",
    skillsHint: "每行一条，以 - 开头生成圆点",
    research: "科研成果",
    researchTitle: "成果名称",
    researchVenue: "发表期刊/会议",
    addResearch: "添加成果",
    removeResearch: "移除此成果",
    honors: "获得荣誉",
    honorName: "荣誉名称",
    addHonor: "添加荣誉",
    removeHonor: "移除此荣誉",
    settings: "排版设置",
    margin: "页边距",
    lineSpacing: "行间距",
    autoFit: "自动排版",
    autoFitting: "正在计算...",
    exportPdf: "导出 PDF",
    fillTip: "填写左侧信息，右侧会实时预览简历效果",
  },
};

const en: Dict = {
  common: {
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    delete: "Delete",
    edit: "Edit",
    preview: "Preview",
    close: "Close",
    download: "Download",
    export: "Export",
    refresh: "Refresh",
    loading: "Loading",
    saved: "Saved",
    unsaved: "Unsaved",
    settings: "Settings",
    restoreDefault: "Reset",
    yes: "Yes",
    no: "No",
    retry: "Retry",
    next: "Next",
  },
  nav: {
    brandSub: "Tutor",
    dashboard: "Daily Questions",
    quiz: "Quiz",
    interview: "Interview",
    library: "Library",
    bank: "Question Bank",
    resume: "Resume",
    feedback: "Feedback",
    settings: "Settings",
    avatarHint: "Account & settings",
    hoverExpand: "Hover to expand",
  },
  feedback: {
    title: "Feedback",
    subtitle:
      "Suggestions, bugs, or improvements you want. Every Friday the system reads them and polishes the code accordingly.",
    placeholder: "Write your thoughts — the more detail, the better",
    submit: "Submit",
    submittedAt: (d) => `submitted ${d}`,
    statusOpen: "open",
    statusDone: "done",
    empty: "No feedback yet — write the first one",
    count: (n, done) => `${n} total, ${done} done`,
    deleteConfirm: "Delete this feedback?",
    note: "Processed items are auto-archived after Friday code polishing",
    changelogTitle: "Version Changelog",
    currentVersion: "Current version",
    changelogEmpty: "No versions yet",
  },
  dashboard: {
    welcomeTitle: "Welcome — start your AI Infra learning journey",
    statsTpl: ({ topics, total, mastered, gap }) =>
      `${topics} topics, ${total} checkpoints. Mastered ${mastered}, gaps ${gap}.`,
    actionQuizTitle: "Quiz",
    actionQuizDesc: "Pick a checkpoint — AI generates a question, grades you, and surfaces gaps",
    actionLearnTitle: "Start Learning",
    actionLearnDesc: "Enter any topic and chat with the AI tutor as you read",
    actionInterviewTitle: "Mock Interview",
    actionInterviewDesc: "Multi-turn simulation ending with a quantitative scorecard",
  },
  categories: {
    training: {
      label: "Training Infrastructure",
      description: "Distributed training, parallelism, communication, memory optimization",
    },
    inference: {
      label: "Inference Infrastructure",
      description: "Serving, KV cache, batching, quantization, acceleration",
    },
    hardware: {
      label: "Hardware & Kernels",
      description: "GPU architecture, CUDA, Triton, kernel fusion, profiling",
    },
    system: {
      label: "System Engineering",
      description: "Scheduling, monitoring, storage, serving, cost",
    },
  },
  mastery: {
    unknown: "Untouched",
    gap: "Gap",
    learning: "Learning",
    mastered: "Mastered",
    progressLabel: ({ mastered, total }) => `${mastered}/${total}`,
    learningCount: (n) => `Learning ${n}`,
    gapCount: (n) => `Gap ${n}`,
  },
  learn: {
    backToDashboard: "Back to Daily Questions",
    checkpointsLabel: (n) => `CHECKPOINTS (${n})`,
    bankQuestionsLabel: (n) => `BANK QUESTIONS (${n})`,
    recommendedResources: "Recommended Resources",
    myNotes: "My Notes",
    relatedMyNotes: "Related Notes",
    markMastered: "Mark Mastered",
    quizMe: "Quiz Me",
    commonMisconceptions: "⚠️ Common Misconceptions",
    interviewAngles: "🎙 Common Interview Angles",
    chatHint: (cp) => `Ask the AI tutor about "${cp}"`,
    chatPlaceholder: 'Try: "Explain it as simply as possible" / "How does this differ from X?"',
  },
  chat: {
    emptyHint: 'Ask the AI tutor — e.g. "Can you give an example?", "I don\'t get this part"',
    send: "Send",
    inputPlaceholder: "Enter to send, Shift+Enter for newline",
    requestFailed: "Request failed",
    networkError: "Network error",
  },
  quiz: {
    title: "Quiz / Gap Analysis",
    subtitle:
      "Pick a checkpoint. AI poses an open question; write your answer and AI grades it, surfacing gaps and updating mastery.",
    randomFromWeak: "Random from weak spots",
    pickFromTopics: "Pick from topics...",
    pickPlaceholder: "Pick from topics...",
    nextQuestion: "Another question",
    currentCheckpoint: "Current checkpoint",
    generating: "Generating question...",
    pickToStart: "Click a button above to start",
    answerPlaceholder:
      "Write your thoughts here — the more detail you give, the more useful the feedback",
    submitAnswer: "Submit answer",
    aiGrading: "AI grading...",
    score: "Score",
    correctPoints: "✓ Points you got",
    gaps: "× Missed / underdeveloped",
    misconceptions: "⚠ Misconceptions",
    referenceAnswer: "📘 Reference answer",
    followUp: "🔍 Follow-up question",
    retryThis: "Retry this",
    reviewTopic: "Review topic",
    nextOne: "Next question",
    knowledgeMap: "Knowledge Mastery Map",
    generateFailed: "Question generation failed",
    netError: "Network error",
    evaluateFailed: "Grading failed",
    repoLabel: "Bank repo",
    pickFromBank: "Pick from bank…",
  },
  interview: {
    title: "Mock Interview",
    subtitle:
      "Configure → AI plays the interviewer → at the end you get a quantitative scorecard.",
    level: "Target Level",
    focus: "Focus Areas (multi-select)",
    duration: "Planned Duration",
    durationMin: (n) => `${n} min`,
    start: "Start Interview",
    historyAnalytics: (n) => `History & Review (${n})`,
    settings: "Settings",
    exportDirLabel: "Interview history export directory",
    exportDirPlaceholder: "interview-history",
    exportDirHelp:
      "Relative to your notes library root (default ~/Documents/knowlege_library). Missing subdirectories are auto-created.",
    avgOverall: "Average Overall",
    basedOnNSessions: (n) => `Based on ${n} completed interviews`,
    topGaps: "Top Recurring Gaps (by frequency)",
    trend: "Trend",
    dimConceptClarity: "Concept Clarity",
    dimSystemDesign: "System Design",
    dimPracticalExperience: "Practical Experience",
    dimCommunication: "Communication",
    interviewer: "🎙 Interviewer",
    me: "🙋 Me",
    finishAndScore: "Finish & Score",
    generatingScorecard: "Generating scorecard...",
    interviewerThinking: "Interviewer thinking...",
    sendShortcutHint: "Type your answer (Enter sends, Shift+Enter for newline)",
    confirmRemoveHistory: "Remove this entry from history?",
    confirmRemoveHistoryFile:
      "Remove this entry from history? (The exported .md file will not be deleted.)",
    scoreReport: "Interview Scorecard",
    restart: "Start Another",
    overall: "Overall",
    strengths: "💪 Strengths",
    weaknesses: "📉 Weaknesses",
    knowledgeGaps: "📍 Knowledge Gaps (review these first)",
    knowledgeGapsShort: "Knowledge Gaps",
    nextSteps: "🚀 Next Steps",
    nextStepsShort: "Next Steps",
    gotoStudy: (name) => `Study "${name}"`,
    quizMeOnIt: "Quiz me on it",
    exportMd: "Export .md",
    exportedTo: (p) => `Exported to ${p}`,
    exportedHint: "View it in the Library tab",
    exportFailed: "Export failed",
    fromHistory: "📋 Interview History",
    transcriptCount: (n) => `Full transcript (${n} messages)`,
    transcriptCountShort: (n) => `${n} messages`,
    sessionId: "Session ID",
    exportingTo: "Export to",
    libraryRoot: "(library root)",
    confirmStartFirstMsg: "I'm ready, please ask your first question.",
    levels: {
      fresh: "New grad",
      junior: "Junior (1-3 yrs)",
      mid: "Mid (3-5 yrs)",
      senior: "Senior (5+ yrs)",
    },
    saveScorecardFailed: (e) => `Scorecard generation failed: ${e}`,
    repoLabel: "Interview scope",
    repoBuiltin: "Built-in AI Infra curriculum",
    repoMissing: " (missing dir)",
    repoHint: "Built-in curriculum interviews the course knowledge; picking a notes repository interviews around that repo's question bank, optionally narrowed to selected categories.",
    repoCatsLoading: "Loading categories of this repo…",
    repoNoCats: "This repo has no bank categories yet (add questions on the Bank page first)",
    repoFocusHint: "Nothing selected = cover all categories of this repo",
    voiceStart: "Voice input (speech fills the box live)",
    voiceStop: "Stop voice input",
    voiceListening: "Listening… speak into your microphone, text fills the input box live",
    voiceUnsupported: "Speech recognition not supported in this browser (try Chrome/Edge/Safari)",
    voiceInsecure: "Voice input requires HTTPS or localhost (browser restricts microphone on plain HTTP)",
    voiceMicDenied: "Microphone permission denied — allow mic access in the browser and retry",
  },
  library: {
    title: "My Notes Library",
    subtitle:
      "Reads your local directory in real time; edits in the browser write back to the .md files.",
    rootHint: "Root",
    scanning: "Scanning...",
    libNotFound: "Notes library directory not found",
    setEnvHint:
      "Set KNOWLEDGE_LIBRARY_PATH in .env.local at the project root to point to your notes directory.",
    newFilePrompt: (parent) =>
      `Create a new note under "${parent || "(root)"}". Filename (auto-appends .md):`,
    newDirPrompt: (parent) => `Create a new folder under "${parent || "(root)"}":`,
    invalidFilename: 'Filename cannot contain / \\ < > : " | ? * characters',
    invalidDirname: 'Folder name cannot contain / \\ < > : " | ? * characters',
    createFailed: (e) => `Create failed: ${e}`,
    newFile: "New .md note",
    newDir: "New subfolder",
    notPreviewable: "Preview not supported for this file type",
    clickToOpen: "Click to view/edit",
    searchPlaceholder: "Search notes & PDF full text…",
    searching: "Searching…",
    searchEmpty: "No matches",
    pdfIndexing: (p) => `Indexing PDF full text ${p} (first search builds the index)`,
    pdfIndexingMore: "Indexing remaining PDFs; results will appear automatically…",
    refreshShortcutKey: "Ctrl/Cmd + R",
    refreshShortcutHint: "Refresh notes list (Ctrl/Cmd + R)",
    importUrlBtn: "Import URL",
    importUrlTitle: "Import PDF from URL",
    importUrlLabel: "PDF link",
    importUrlPlaceholder: "https://arxiv.org/pdf/xxxx.pdf",
    importDirLabel: "Save to folder (empty = library root)",
    importNameLabel: "File name (empty = auto from link)",
    importNamePlaceholder: "e.g. Attention Is All You Need.pdf",
    importing: "Downloading to server… (may take up to a minute)",
    importOk: (name) => `Imported: ${name}`,
    importFailed: (e) => `Import failed: ${e}`,
    confirmDelete: (what) => `Delete ${what}? This cannot be undone`,
    deleteFailed: (e) => `Delete failed: ${e}`,
    uploading: "Uploading (large files may take a while)…",
    collapseAll: "Collapse all",
    menuRename: "Rename",
    menuDelete: "Delete",
    menuNewFile: "New note",
    menuNewDir: "New folder",
    moveUnsavedConfirm: "This note has unsaved changes; moving it to the other pane will lose them (save first to avoid). Continue?",
    splitBtn: "Split",
    splitHint: "Split view: side-by-side reading (md/pdf/images in any combo); click a pane to focus it, files opened from the tree go to the focused pane",
    splitPlaceholder: "Split right pane: click here to focus, then open a file from the tree into this pane (md / pdf / images)",
    menuNewMindMap: "New mind map",
    newMindMapPrompt: (parent) => `Create a mind map under "${parent || "(root)"}". Name (auto-appends .mm.md):`,
    mindBadge: "map",
    uploadAcceptTitle: "Upload PDF / .xmind mind map (auto-converted to .mm.md) / .mm.md; drag onto the tree also works",
    menuCopyPath: "Copy full path",
    menuCopyRelPath: "Copy relative path",
    copiedToast: (text) => `Copied: ${text}`,
    copyFailed: "Copy failed",
  },
  docDrawer: {
    headerLabel: (dir) => `📚 My Notes · ${dir || ""}`,
    rootLabel: "(root)",
    loading: "Loading...",
    readFailed: (e) => `⚠️ Failed to read: ${e}`,
    emptyContent: '(This note is empty — click "Edit" on the top right to start writing)',
    confirmCloseUnsaved: "You have unsaved changes. Close anyway?",
    saveOk: "Saved",
    saveExternalConflict:
      '⚠️ This file was modified externally. Clicking "Reload" will discard your edits.',
    saveFailed: (e) => `Save failed: ${e}`,
    reload: "Reload",
    charsCount: (n) => `${n} chars`,
    updatedAt: (s) => `Updated ${s}`,
    autoSaved: "Auto-saved",
    insertCodeBlock: "Insert code block",
    insertTable: "Insert table",
    insertTableSize: `Table size (rows x cols, first row is header, e.g. 3x4):`,
    insertTableInvalid: "Invalid format, e.g. 3x4",
    penRed: "Red pen (select text to make it red; or turn on and type in red, Esc or click again to stop)",
    penBlue: "Blue pen (select text to make it blue; or turn on and type in blue, Esc or click again to stop)",
    pasteImageName: (def) => `Image name (saved under images/ next to this note):`,
    pasteImageFailed: (e) => `Image upload failed: ${e}`,
    pasteImageServerError: (status) => `Server returned an invalid response (${status}); usually the image exceeded limits or the service is busy — large images are auto-compressed, please retry`,
    imgPreview: "Image preview",
    imgSize: "Adjust display width",
    imgPin: "Pin to screen",
    imgUnpin: "Unpin",
    imgApplyWidth: "Apply width to document",
    imgEscHint: "Esc or click outside to close",
    mermaidFailed: "Failed to render mermaid diagram",
    codeCollapse: "Collapse code",
    codeExpand: "Expand code",
    codeCollapseShort: "Collapse",
    codeExpandShort: (total) => `Expand (${total} lines)`,
    codeCollapsedMore: (n) => `${n} more lines collapsed — use the toggle above to expand`,
    imageAlt: "Image",
    pdfLoading: "Loading PDF…",
    pdfFailed: (e) => `Failed to load PDF: ${e}`,
    pdfRetry: "Retry",
    pdfAnnotationList: "Annotations",
    pdfOutline: "Outline",
    pdfNoOutline: "This PDF has no embedded outline.",
    pdfRectQuote: "Selected area",
    pdfScanHint: "Scanned PDF: drag with the left mouse button to highlight/underline an area",
    pdfSaved: "Annotations saved",
    pdfSaveFailed: "Failed to save annotations",
    pdfClearSelection: "Clear current selection",
    pdfNotePlaceholder: "Add a note to this highlight…",
    pdfDeleteAnnotation: "Delete annotation",
    pdfNoAnnotations: "No annotations yet. Select text, then right-click (or long-press) to highlight/underline.",
    pdfHighlight: "Highlight",
    pdfUnderline: "Underline",
    pdfTranslate: "Translate selection",
    pdfTranslateFailed: "Translation failed",
    pdfPen: "Pen",
    pdfPenEraser: "Eraser",
    pdfPenUndo: "Undo last stroke",
    pdfPenWidth: "Stroke width",
    pdfPenThin: "Thin",
    pdfPenMedium: "Medium",
    pdfPenThick: "Thick",
    pdfPenHint: "Pen on: stylus/mouse draws; finger scrolls, pinch to zoom",
    pdfPenHintDraw: "Pen on: finger/stylus/mouse all draw; turn off to scroll",
    pdfPenFingerToggle: "Toggle finger behavior: draw / scroll+zoom",
    pdfPenFingerDraw: "Finger draws",
    pdfPenFingerScroll: "Finger scrolls",
    pdfInkLabel: "Handwritten stroke",
    pdfFind: "Find in document",
    pdfFindPlaceholder: "Search in this document…",
    pdfFindNone: "No matches",
    pdfFindIndexing: (p) => `Indexing ${p}`,
    pdfFindPrev: "Previous (Shift+Enter)",
    pdfFindNext: "Next (Enter)",
    mdFind: "Find",
    mdFindPlaceholder: "Search in this note…",
    livePreview: "Live preview",
    mmAddChild: "Add child node (Tab once selected; double-click to rename)",
    mmAddSibling: "Add sibling node (Enter once selected)",
    mmDeleteNode: "Delete node (Delete once selected)",
    mmFit: "Recenter view",
    mmCollapse: "Collapse branch",
    mmExpand: "Expand branch",
    mmHint: "Double-click to rename · Tab/Enter add child/sibling · Delete removes · drag to pan · wheel to zoom",
    mmEmptyHint: "Empty map: double-click the central topic to start (or switch to Edit and type the outline)",
    mmEmptyRoot: "Central topic",
    mmOpenEdit: "Open & edit",
    mmLoadFailed: (path) => `Failed to load mind map ${path}`,
    mmOutlineHint: "One node per line, 2-space indent per level; live-rendered on the right",
    insertMindMap: "Insert map",
    mmPickerTitle: "Insert a mind map (references a .mm.md file, rendered live)",
    mmPickerEmpty: "No .mm.md maps in the library yet — create one below",
    mmNewPlaceholder: "New map name (saved next to the current note)",
    mmCreateBtn: "Create & insert",
    mmCreateFailed: (e) => `Failed to create mind map: ${e}`,
    typographyHint: "This is the app-wide markdown typography config: changes apply live once saved (editable visually in Settings)",
    translateBtn: "Translate",
    translating: "Translating…",
    originalView: "Original",
    translatedView: "Translation",
    translateFailed: (e) => `Translation failed: ${e}`,
    translateHint: "Machine translation for reference only (code blocks kept as-is)",
  },
  settings: {
    title: "Settings",
    subtitle: "Markdown typography, resume, notes libraries and API keys in one place; changes apply immediately.",
    loading: "Loading…",
    saveFailed: (e) => `Save failed: ${e}`,
    common: { save: "Save" },
    typoTitle: "MD note typography (typography.css)",
    typoDesc: "Like Typora's user.css: tune fonts, sizes and line-height of markdown rendering; live preview while editing, applies app-wide once saved.",
    typoEmptyHint: "No typography config yet. The default template is shown; saving writes typography.css to the library root.",
    typoSaved: "Saved — app-wide markdown typography updated",
    typoReset: "Reset to default template",
    typoDirtyHint: "Unsaved changes (preview applies only on this page)",
    typoCleanHint: "In sync with the saved file",
    resumeTitle: "Resume",
    resumeDesc: "Edit your resume content and layout; interview records reference it automatically.",
    resumeOpen: "Open resume editor",
    resumeEmpty: "Resume not filled in yet",
    resumeWorks: (n) => `${n} work experience entries`,
    libTitle: "Notes libraries",
    libDesc: "Mounted git note repositories; full management (add/delete/pull) lives on the Library page.",
    libEmpty: "No repositories yet — add one on the Library page.",
    libMissing: "missing dir",
    libManage: "Open Library",
    libPathLabel: "Library path (KNOWLEDGE_LIBRARY_PATH)",
    apiTitle: "API key & model",
    apiDesc: "Stored in .env.local at the project root (equivalent to editing it manually); applies immediately, no restart needed.",
    apiAuthToken: "Claude auth token (either this or the API key)",
    apiApiKey: "Claude API key",
    apiBaseUrl: "Custom API endpoint (leave empty for official API)",
    apiModel: "Model name",
    apiFastModel: "Fast model name",
    apiKeepHint: "Leave empty to keep unchanged",
    apiNotSet: "not set",
    apiSaved: "Saved and applied",
    apiNothingToSave: "Nothing filled in to save",
    dataDirLabel: "Data dir",
  },
  bank: {
    title: "Question Bank",
    subtitle: "Manage your bilingual interview questions",
    addTab: "Add Questions",
    browseTab: "Browse Questions",
    category: "Category",
    categoryPlaceholder: "Select existing category...",
    newCategory: "New Category",
    singleMode: "Single Entry",
    batchMode: "Batch Entry",
    questionZh: "Question (中文)",
    questionEn: "Question (English)",
    answerZh: "Answer (中文)",
    answerEn: "Answer (English)",
    aiAutoComplete: "AI Complete",
    aiAutoCompleteAll: "AI Complete All",
    aiCompleting: "AI completing...",
    save: "Save to Bank",
    saveSuccess: "Saved",
    saveFailed: "Save failed",
    batchPlaceholder: "Format: category || question(zh) || question(en) || answer(zh) || answer(en)",
    batchFormatHint: "One per line, separated by || : category | question(zh) | question(en) | answer(zh) | answer(en)",
    batchParseSuccess: (n) => `Parsed successfully: ${n} items`,
    batchParseFailed: "Parse failed, check format",
    search: "Search",
    searchPlaceholder: "Search questions...",
    allCategories: "All Categories",
    exportJson: "Export JSON",
    exportMarkdown: "Export Markdown",
    edit: "Edit",
    delete: "Delete",
    deleteConfirm: "Delete this question?",
    noQuestions: "No questions yet. Go to 'Add Questions' tab to start.",
    expand: "Expand",
    collapse: "Collapse",
    copy: "Copy",
    copied: "Copied",
    repoLabel: "Bank repo",
    rootHint: (name, root) => `"${name}" bank root: ${root} — categories map to question.md files in folders; "Other" maps to data/other_question.md`,
    loadingRepo: "Reading the notes library bank…",
    loadFailed: (e) => `Load failed: ${e}`,
  },
  resume: {
    title: "Resume Editor",
    subtitle: "Edit and export a one-page resume",
    personalInfo: "Personal Info",
    name: "Name",
    phone: "Phone",
    email: "Email",
    jobTarget: "Job Target",
    summary: "Summary",
    links: "Links (one per line)",
    linksHint: "GitHub / Blog / portfolio links, one per line",
    education: "Education",
    school: "School",
    degree: "Degree",
    major: "Major",
    startDate: "Start",
    endDate: "End",
    gpa: "GPA",
    date: "Date",
    addEducation: "Add Education",
    removeEducation: "Remove",
    workExperience: "Work Experience",
    company: "Company",
    department: "Department",
    position: "Position",
    addExperience: "Add Experience",
    removeExperience: "Remove",
    description: "Description",
    projectExperience: "Projects",
    projectName: "Project Name",
    projectLink: "Project Link (optional)",
    addProject: "Add Project",
    removeProject: "Remove",
    skills: "Skills",
    skillsHint: "One per line, start with - for bullets",
    research: "Research",
    researchTitle: "Title",
    researchVenue: "Venue",
    addResearch: "Add Research",
    removeResearch: "Remove",
    honors: "Honors",
    honorName: "Honor",
    addHonor: "Add Honor",
    removeHonor: "Remove",
    settings: "Layout",
    margin: "Margin",
    lineSpacing: "Line Spacing",
    autoFit: "Auto Fit",
    autoFitting: "Optimizing...",
    exportPdf: "Export PDF",
    fillTip: "Fill in the editor on the left; preview updates in real time on the right.",
  },
};

export const DICT: Record<Lang, Dict> = { zh, en };

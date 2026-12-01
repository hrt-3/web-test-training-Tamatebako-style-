(() => {
  const STORAGE_KEY = "tamatebako_logical_reading_history_v1";
  const SUBJECT_PREF_KEY = "tamatebako_active_subject_v1";

  const JP_CHOICE_TEXTS = {
    A: "本文の論理から考えて、設問文は正しい。",
    B: "文脈の論理から明らかに間違っている。または間違った内容を含んでいる。",
    C: "問題文の内容だけからは、設問文は論理的に導けない。"
  };

  const JP_CHOICE_LABELS = {
    A: "A（正しい）",
    B: "B（誤っている）",
    C: "C（判断できない）"
  };

  const SUBJECTS = {
    japanese: {
      id: "japanese",
      shortLabel: "言語",
      titleLabel: "論理的読解 トレーナー",
      pool: window.PASSAGE_POOL || [],
      seenKey: "tamatebako_seen_passages_v1",
      timeLimitSeconds: 900,
      timeLimitMinutes: 15,
      warningSeconds: 180,
      dangerSeconds: 60,
      passagesPerExam: 8,
      questionsPerPassage: 4,
      choices: ["A", "B", "C"],
      heroBadge: "言語分野｜GAB形式（論理的読解）",
      heroTitleHtml: "本番と同じ「8長文・32問・15分」で<br>論理的読解力を徹底攻略",
      heroDescHtml:
        "長文の内容に対して、各設問が<strong>「A：正しい」「B：誤っている」「C：判断できない」</strong>のいずれに該当するかを判定します。本番は1問あたり約28秒のスピード勝負です。時間配分と「BとCの見分け方」を体得しましょう。",
      specQuestionsHtml: "32問 <small>(8長文 × 各4問)</small>",
      specTimeHtml: "15分 <small>(1問あたり約28秒)</small>",
      specFormatHtml: "3択 <small>(A / B / C)</small>",
      examModeTitle: "本番モード（15分・32問）",
      examModeDesc:
        "実際の玉手箱形式と同じ制限時間15分で32問に挑戦します。終了後にスコア・弱点傾向・全問解説を確認できます。",
      examModeNote:
        "毎回、全ストックから8長文をランダム抽選し、各長文の設問プールから4問をランダム出題します。",
      practiceModeDesc:
        "時間無制限で、1問ごとに正解と論理的根拠を確認しながら進められます。苦手な長文テーマの克服に最適です。",
      practiceDefaultCountLabel: "4問（ランダム抽出）",
      practiceAllCountLabel: "全問（6〜8問）",
      tipsTitle: "webテスト対策（玉手箱形式）「論理的読解」攻略のポイント",
      tipsHtml: `
        <div class="tip-card">
          <span class="tip-choice badge-a">A：論理的に正しい</span>
          <p>本文に書かれている内容そのもの、または本文の記述から確実に導き出せる内容（言い換えを含む）。</p>
        </div>
        <div class="tip-card">
          <span class="tip-choice badge-b">B：論理的に誤っている</span>
          <p>本文の内容と明確に矛盾する記述。「すべて」「必ず」「〜だけ」などの極端な限定表現に注意。</p>
        </div>
        <div class="tip-card">
          <span class="tip-choice badge-c">C：判断できない</span>
          <p>本文に言及がない情報、因果関係の飛躍、一般常識では正しくても本文に根拠がない記述。</p>
        </div>
      `,
      instruction:
        "次の文章を読み、設問文1つ1つについて以下のA、B、Cのいずれにあたるか答えなさい。",
      shortcutHint: "ショートカット：[A/B/C] または [1/2/3] で選択、[Enter] で次へ",
      analysisLeftTitle: "選択肢別（A / B / C）正答率と誤答傾向"
    },
    english: {
      id: "english",
      shortLabel: "英語",
      titleLabel: "英語長文読解 トレーナー",
      pool: window.ENGLISH_PASSAGE_POOL || [],
      seenKey: "tamatebako_seen_english_passages_v1",
      timeLimitSeconds: 600,
      timeLimitMinutes: 10,
      warningSeconds: 120,
      dangerSeconds: 60,
      passagesPerExam: 8,
      questionsPerPassage: 3,
      choices: ["A", "B", "C", "D", "E"],
      heroBadge: "英語分野｜IMAGES形式（長文読解）",
      heroTitleHtml: "本番と同じ「8長文・24問・10分」で<br>英語長文読解をスピード攻略",
      heroDescHtml:
        "200語前後の英文を読み、各設問に対して<strong>A〜Eの5択</strong>から最も適切な解答を選びます。本番は1長文あたり約1分15秒（1問あたり約25秒）のスピード勝負です。設問先読みとスキャニングを体得しましょう。",
      specQuestionsHtml: "24問 <small>(8長文 × 各3問)</small>",
      specTimeHtml: "10分 <small>(1問あたり約25秒)</small>",
      specFormatHtml: "5択 <small>(A〜E)</small>",
      examModeTitle: "本番モード（10分・24問）",
      examModeDesc:
        "実際の玉手箱形式（英語）と同じ制限時間10分で24問に挑戦します。終了後にスコア・設問タイプ別分析・全問解説を確認できます。",
      examModeNote:
        "毎回、全ストックから8長文（各200語前後）をランダム抽選し、各長文から3問をランダム出題します。",
      practiceModeDesc:
        "時間無制限で、1問ごとに正解・日本語解説・本文の根拠・全文和訳を確認しながら進められます。",
      practiceDefaultCountLabel: "3問（本番形式・ランダム抽出）",
      practiceAllCountLabel: "全問（4問）",
      tipsTitle: "webテスト対策（玉手箱形式）「英語長文読解」攻略のポイント",
      tipsHtml: `
        <div class="tip-card">
          <span class="tip-choice badge-a">1. 設問を先に読む</span>
          <p>200語を精読する前に設問のキーワードを確認し、本文から該当箇所を素早くスキャニングしましょう。</p>
        </div>
        <div class="tip-card">
          <span class="tip-choice badge-b">2. 1長文＝1分15秒のペース</span>
          <p>10分で8長文（24問）を解くにはテンポが命。迷う問題はフラグを付けて次へ進む判断も重要です。</p>
        </div>
        <div class="tip-card">
          <span class="tip-choice badge-c">3. 言い換え（パラフレーズ）に注目</span>
          <p>正解選択肢は本文の表現を別の英語に言い換えていることが多く、本文と逆の内容や極端な語を含む選択肢を消去できます。</p>
        </div>
      `,
      instruction:
        "次の英文を読み、設問に対する最も適切な答えをA〜Eの中から1つ選びなさい。",
      shortcutHint: "ショートカット：[A〜E] または [1〜5] で選択、[Enter] で次へ",
      analysisLeftTitle: "設問タイプ別 正答率と弱点分析"
    },
    numerical: {
      id: "numerical",
      shortLabel: "計数",
      titleLabel: "図表の読み取り トレーナー",
      pool: [],
      isDynamic: true,
      seenKey: "tamatebako_seen_numerical_v1",
      timeLimitSeconds: 900,
      timeLimitMinutes: 15,
      warningSeconds: 180,
      dangerSeconds: 60,
      passagesPerExam: 29,
      questionsPerPassage: 1,
      choices: ["A", "B", "C", "D", "E"],
      heroBadge: "計数分野｜図表の読み取り",
      heroTitleHtml: "本番と同じ「29問・15分」で<br>図表の読み取りを徹底攻略",
      heroDescHtml:
        "就業者数・サービス業構成比・売上高推移・海外投資額・研究費・出荷台数・放送時間などの白黒図表を読み取り、<strong>割合・増減率・文字式・実数計算・正誤判定</strong>を解きます。本番同様、<strong>1問ごとに新しい図表・数値</strong>が出題されます。",
      specQuestionsHtml: "29問 <small>(1問1図表・毎問変化)</small>",
      specTimeHtml: "15分 <small>(1問あたり約31秒)</small>",
      specFormatHtml: "5択 <small>(A〜E / 白黒図表)</small>",
      examModeTitle: "本番モード（15分・29問）",
      examModeDesc:
        "実際の玉手箱形式と同じ制限時間15分で29問に挑戦します。1問ごとに新しい図表と数値がランダム生成され、終了後にタイプ別分析と全問計算解説を確認できます。",
      examModeNote:
        "毎回、29問すべて異なる図表・数値・グラフ形式で生成し、5種の設問タイプをバランスよく出題します。",
      practiceModeTitle: "練習モード（1問ごとに計算解説付き）",
      practiceModeDesc:
        "時間無制限で、1問ごとに正解と計算式を確認しながら進められます。1問ずつ新しい図表と数値が生成されるため何度でも反復できます。",
      practiceSelectLabel: "図表テーマを選択：",
      practiceCountLabel: "出題数：",
      practiceDefaultCountLabel: "標準（ランダム10問 / テーマ別5問）",
      practiceAllCountLabel: "たっぷり（ランダム29問 / テーマ別10問）",
      tipsTitle: "webテスト対策（玉手箱形式）「図表の読み取り」攻略のポイント",
      tipsHtml: `
        <div class="tip-card">
          <span class="tip-choice badge-a">1. 単位と基準年を先に確認</span>
          <p>「千人→万人」「億円÷千人→10万円」「構成比(%)×総数」など単位換算と基準年の取り違えに注意しましょう。</p>
        </div>
        <div class="tip-card">
          <span class="tip-choice badge-b">2. 概算と電卓を使い分ける</span>
          <p>1問あたり約31秒のスピード勝負です。選択肢の差が大きい問題は概算で見当をつけ、接戦の問題だけ正確に計算しましょう。</p>
        </div>
        <div class="tip-card">
          <span class="tip-choice badge-c">3. 文字式は具体的な数で検算</span>
          <p>割合や増減率の文字式で迷ったら、x=100 などの簡単な数値を代入して検算するとミスを防げます。</p>
        </div>
      `,
      instruction:
        "下の図表を読み取り、設問に対する最も適切な答えをA〜Eの中から1つ選びなさい。",
      shortcutHint: "ショートカット：[A〜E] または [1〜5] で選択、[Enter] で次へ",
      analysisLeftTitle: "設問タイプ別 正答率と弱点分析"
    }
  };

  function getInitialSubject() {
    try {
      const saved = localStorage.getItem(SUBJECT_PREF_KEY);
      if (saved && SUBJECTS[saved]) return saved;
    } catch (_) {}
    return "japanese";
  }

  // アプリ状態
  const state = {
    subject: getInitialSubject(), // "japanese" | "english"
    mode: "exam", // "exam" | "practice" | "review"
    strictNav: false,
    items: [], // [{ passage, question, passageIndexInRun, totalPassagesInRun, subIndex, totalInPassage }]
    currentIndex: 0,
    answers: {}, // { [questionId]: "A".."E" }
    flags: {}, // { [questionId]: boolean }
    timerId: null,
    remainingSeconds: 900,
    elapsedSeconds: 0,
    passageFontSize: 13.5,
    reviewFilter: "all"
  };

  function currentSubject() {
    return SUBJECTS[state.subject];
  }

  function loadSeen(cfg) {
    try {
      return JSON.parse(localStorage.getItem(cfg.seenKey) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveSeen(cfg, ids) {
    try {
      const keep = Math.max(0, cfg.pool.length - cfg.passagesPerExam - 1);
      localStorage.setItem(cfg.seenKey, JSON.stringify(ids.slice(-keep)));
    } catch (_) {}
  }

  // 長文を抽選（最近出題したものは後回し）
  function pickPassages(cfg, count) {
    const seen = loadSeen(cfg);
    const fresh = shuffleArray(cfg.pool.filter((p) => !seen.includes(p.id)));
    const old = shuffleArray(cfg.pool.filter((p) => seen.includes(p.id)));
    const picked = fresh.concat(old).slice(0, Math.min(count, cfg.pool.length));
    saveSeen(
      cfg,
      seen.filter((id) => !picked.some((p) => p.id === id)).concat(picked.map((p) => p.id))
    );
    return picked;
  }

  // 1長文から n 問をランダム抽出
  function pickQuestions(passage, n, subjectId) {
    const qs = passage.questions;
    if (n >= qs.length) return shuffleArray(qs);
    if (subjectId === "japanese") {
      let best = null;
      for (let t = 0; t < 60; t++) {
        const sub = shuffleArray(qs).slice(0, n);
        const kinds = new Set(sub.map((q) => q.answer)).size;
        if (!best || kinds > best.kinds) best = { sub, kinds };
        if (kinds === 3) break;
      }
      return best.sub;
    }
    // 英語は設問タイプがなるべく多様になるように抽出
    let best = null;
    for (let t = 0; t < 40; t++) {
      const sub = shuffleArray(qs).slice(0, n);
      const types = new Set(sub.map((q) => q.type || "")).size;
      if (!best || types > best.types) best = { sub, types };
      if (types === n) break;
    }
    return best.sub;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatChoiceLabel(question, choiceKey, subjectId) {
    if (!choiceKey) return "未解答";
    if (subjectId === "japanese") {
      return JP_CHOICE_LABELS[choiceKey] || choiceKey;
    }
    const text = question.choices && question.choices[choiceKey];
    return text ? `${choiceKey}：${text}` : choiceKey;
  }

  // DOM 要素参照
  const el = {
    screens: {
      home: document.getElementById("screen-home"),
      quiz: document.getElementById("screen-quiz"),
      result: document.getElementById("screen-result")
    },
    appTitle: document.getElementById("app-title"),
    headerStatus: document.getElementById("header-status"),

    subjectTabs: Array.from(document.querySelectorAll(".subject-tab")),
    heroCard: document.getElementById("hero-card"),
    heroBadge: document.getElementById("hero-badge"),
    heroTitle: document.getElementById("hero-title"),
    heroDesc: document.getElementById("hero-desc"),
    specQuestions: document.getElementById("spec-questions"),
    specTime: document.getElementById("spec-time"),
    specFormat: document.getElementById("spec-format"),
    examModeTitle: document.getElementById("exam-mode-title"),
    examModeDesc: document.getElementById("exam-mode-desc"),
    examModeNote: document.getElementById("exam-mode-note"),
    practiceModeTitle: document.getElementById("practice-mode-title"),
    practiceModeDesc: document.getElementById("practice-mode-desc"),
    labelSelectPassage: document.getElementById("label-select-passage"),
    labelSelectCount: document.getElementById("label-select-count"),
    tipsTitle: document.getElementById("tips-title"),
    tipsGrid: document.getElementById("tips-grid"),

    selectPassage: document.getElementById("select-passage"),
    selectCount: document.getElementById("select-count"),
    optStrict: document.getElementById("opt-strict-nav"),
    btnStartExam: document.getElementById("btn-start-exam"),
    btnStartPractice: document.getElementById("btn-start-practice"),
    btnViewHistory: document.getElementById("btn-view-history"),

    examInstruction: document.getElementById("exam-instruction"),
    quizModeBadge: document.getElementById("quiz-mode-badge"),
    quizPassageIndicator: document.getElementById("quiz-passage-indicator"),
    quizQuestionIndicator: document.getElementById("quiz-question-indicator"),
    quizProgressBar: document.getElementById("quiz-progress-bar"),
    quizProgressText: document.getElementById("quiz-progress-text"),
    quizTimerLabel: document.getElementById("quiz-timer-label"),
    quizTimerText: document.getElementById("quiz-timer-text"),
    quizTimerBar: document.getElementById("quiz-timer-bar"),
    examNoteLeft: document.getElementById("exam-note-left"),
    examNoteRight: document.getElementById("exam-note-right"),
    btnToggleNav: document.getElementById("btn-toggle-nav"),
    btnFinishEarly: document.getElementById("btn-finish-early"),

    passageBox: document.querySelector(".exam-passage-box"),
    passageCategory: document.getElementById("passage-category"),
    passageTitle: document.getElementById("passage-title"),
    passageBody: document.getElementById("passage-body"),
    btnFontDec: document.getElementById("btn-font-dec"),
    btnFontInc: document.getElementById("btn-font-inc"),

    questionSubLabel: document.getElementById("question-sub-label"),
    btnFlagQuestion: document.getElementById("btn-flag-question"),
    questionStatement: document.getElementById("question-statement"),
    choicesList: document.getElementById("exam-choices-list"),
    practiceFeedback: document.getElementById("practice-feedback"),
    btnPrevQ: document.getElementById("btn-prev-q"),
    btnNextQ: document.getElementById("btn-next-q"),

    navModal: document.getElementById("nav-modal"),
    btnCloseNav: document.getElementById("btn-close-nav"),
    navGrid: document.getElementById("nav-grid"),

    resultSubjectBadge: document.getElementById("result-subject-badge"),
    resultTitle: document.getElementById("result-title"),
    analysisLeftTitle: document.getElementById("analysis-left-title"),
    analysisRightTitle: document.getElementById("analysis-right-title"),
    btnRetryWrong: document.getElementById("btn-retry-wrong"),
    btnBackHome: document.getElementById("btn-back-home"),
    resScore: document.getElementById("res-score"),
    resTotal: document.getElementById("res-total"),
    resAccuracy: document.getElementById("res-accuracy"),
    resTime: document.getElementById("res-time"),
    resPace: document.getElementById("res-pace"),
    resRank: document.getElementById("res-rank"),
    resRankComment: document.getElementById("res-rank-comment"),
    resChoiceBreakdown: document.getElementById("res-choice-breakdown"),
    resTendencyAdvice: document.getElementById("res-tendency-advice"),
    resPassageBreakdown: document.getElementById("res-passage-breakdown"),
    filterTabs: Array.from(document.querySelectorAll(".filter-tab")),
    reviewList: document.getElementById("review-list"),

    historyModal: document.getElementById("history-modal"),
    btnCloseHistory: document.getElementById("btn-close-history"),
    historyList: document.getElementById("history-list"),
    btnClearHistory: document.getElementById("btn-clear-history")
  };

  // 初期化
  function init() {
    applySubjectUI(state.subject);
    bindEvents();
  }

  function applySubjectUI(subjectId) {
    state.subject = subjectId;
    try {
      localStorage.setItem(SUBJECT_PREF_KEY, subjectId);
    } catch (_) {}

    const cfg = currentSubject();
    el.appTitle.textContent = cfg.titleLabel;

    el.subjectTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.subject === subjectId);
    });

    el.heroCard.classList.toggle("theme-english", subjectId === "english");
    el.heroCard.classList.toggle("theme-numerical", subjectId === "numerical");
    el.heroBadge.textContent = cfg.heroBadge;
    el.heroTitle.innerHTML = cfg.heroTitleHtml;
    el.heroDesc.innerHTML = cfg.heroDescHtml;
    el.specQuestions.innerHTML = cfg.specQuestionsHtml;
    el.specTime.innerHTML = cfg.specTimeHtml;
    el.specFormat.innerHTML = cfg.specFormatHtml;

    el.examModeTitle.textContent = cfg.examModeTitle;
    el.examModeDesc.textContent = cfg.examModeDesc;
    el.examModeNote.textContent = cfg.examModeNote;
    el.practiceModeTitle.textContent = cfg.practiceModeTitle || "練習モード（1長文ずつ / 解説付き）";
    el.practiceModeDesc.textContent = cfg.practiceModeDesc;
    el.labelSelectPassage.textContent = cfg.practiceSelectLabel || "長文を選択：";
    el.labelSelectCount.textContent = cfg.practiceCountLabel || "1長文あたりの設問数：";
    el.tipsTitle.textContent = cfg.tipsTitle;
    el.tipsGrid.innerHTML = cfg.tipsHtml;

    populatePassageSelect(cfg);
    populateCountSelect(cfg);
  }

  function populatePassageSelect(cfg) {
    el.selectPassage.innerHTML = "";
    if (cfg.id === "numerical") {
      const randomOpt = document.createElement("option");
      randomOpt.value = "random";
      randomOpt.textContent = "ランダム出題（毎問新規図表）";
      el.selectPassage.appendChild(randomOpt);

      const templates = (window.ChartProblemGenerator && window.ChartProblemGenerator.templates) || [];
      templates.forEach((t, idx) => {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = `図表${idx + 1}：${t.title}（${t.category}）`;
        el.selectPassage.appendChild(opt);
      });
      return;
    }

    const randomOpt = document.createElement("option");
    randomOpt.value = "random";
    randomOpt.textContent = `ランダムに${cfg.passagesPerExam}長文`;
    el.selectPassage.appendChild(randomOpt);

    cfg.pool.forEach((p, idx) => {
      const opt = document.createElement("option");
      opt.value = String(p.id);
      opt.textContent = `長文${idx + 1}：${p.title}（${p.category}）`;
      el.selectPassage.appendChild(opt);
    });
  }

  function populateCountSelect(cfg) {
    el.selectCount.innerHTML = "";
    const optDefault = document.createElement("option");
    optDefault.value = "default";
    optDefault.textContent = cfg.practiceDefaultCountLabel;
    el.selectCount.appendChild(optDefault);

    const optAll = document.createElement("option");
    optAll.value = "all";
    optAll.textContent = cfg.practiceAllCountLabel;
    el.selectCount.appendChild(optAll);
  }

  function bindEvents() {
    el.subjectTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        if (tab.dataset.subject !== state.subject) {
          applySubjectUI(tab.dataset.subject);
        }
      });
    });

    el.btnStartExam.addEventListener("click", () => startQuiz("exam"));
    el.btnStartPractice.addEventListener("click", () => startQuiz("practice"));

    el.btnPrevQ.addEventListener("click", () => moveQuestion(-1));
    el.btnNextQ.addEventListener("click", () => {
      if (state.currentIndex === state.items.length - 1) {
        confirmFinish();
      } else {
        moveQuestion(1);
      }
    });

    el.btnFlagQuestion.addEventListener("click", toggleFlag);
    el.btnFinishEarly.addEventListener("click", confirmFinish);

    el.btnFontDec.addEventListener("click", () => adjustFontSize(-1));
    el.btnFontInc.addEventListener("click", () => adjustFontSize(1));

    el.btnToggleNav.addEventListener("click", openNavModal);
    el.btnCloseNav.addEventListener("click", closeNavModal);
    el.navModal.querySelector(".modal-backdrop").addEventListener("click", closeNavModal);

    el.btnBackHome.addEventListener("click", () => showScreen("home"));
    el.btnRetryWrong.addEventListener("click", startWrongReview);

    el.filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        el.filterTabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        state.reviewFilter = tab.dataset.filter;
        renderReviewList();
      });
    });

    el.btnViewHistory.addEventListener("click", openHistoryModal);
    el.btnCloseHistory.addEventListener("click", () => el.historyModal.classList.add("hidden"));
    el.historyModal.querySelector(".modal-backdrop").addEventListener("click", () => {
      el.historyModal.classList.add("hidden");
    });
    el.btnClearHistory.addEventListener("click", () => {
      if (confirm("これまでの学習履歴をすべて削除しますか？")) {
        localStorage.removeItem(STORAGE_KEY);
        renderHistoryList();
      }
    });

    document.addEventListener("keydown", handleKeyDown);
  }

  function showScreen(name) {
    Object.entries(el.screens).forEach(([key, node]) => {
      node.classList.toggle("active", key === name);
    });
    document.body.classList.toggle("in-quiz", name === "quiz");
    if (name !== "quiz") {
      stopTimer();
      el.headerStatus.innerHTML = "";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildRunItems(passages, perPassage, subjectId) {
    const items = [];
    passages.forEach((p, pIdx) => {
      const qs = pickQuestions(p, perPassage, subjectId);
      qs.forEach((q, qIdx) => {
        items.push({
          passage: p,
          question: q,
          passageIndexInRun: pIdx,
          totalPassagesInRun: passages.length,
          subIndex: qIdx,
          totalInPassage: qs.length
        });
      });
    });
    return items;
  }

  function startQuiz(mode, customItems = null) {
    const cfg = currentSubject();
    if (!customItems) {
      if (cfg.isDynamic) {
        if (!window.ChartProblemGenerator) {
          alert("図表読み取りの問題生成エンジンが読み込まれていません。");
          return;
        }
      } else if (cfg.pool.length === 0) {
        alert("問題データが読み込まれていません。");
        return;
      }
    }

    state.mode = mode;
    state.strictNav = mode === "exam" && el.optStrict.checked;
    state.answers = {};
    state.flags = {};
    state.currentIndex = 0;
    state.elapsedSeconds = 0;
    state.remainingSeconds = cfg.timeLimitSeconds;

    if (customItems) {
      state.items = customItems;
    } else if (cfg.isDynamic) {
      state.items =
        mode === "exam"
          ? window.ChartProblemGenerator.generateExamSet()
          : window.ChartProblemGenerator.generatePracticeSet(
              el.selectPassage.value,
              el.selectCount.value
            );
    } else if (mode === "exam") {
      state.items = buildRunItems(
        pickPassages(cfg, cfg.passagesPerExam),
        cfg.questionsPerPassage,
        cfg.id
      );
    } else {
      const selected = el.selectPassage.value;
      const passages =
        selected === "random"
          ? pickPassages(cfg, cfg.passagesPerExam)
          : cfg.pool.filter((p) => String(p.id) === selected);
      const per = el.selectCount.value === "all" ? 99 : cfg.questionsPerPassage;
      state.items = buildRunItems(passages, per, cfg.id);
    }

    const modeNames = {
      exam: "本番",
      practice: "練習",
      review: "復習"
    };
    el.quizModeBadge.textContent = `${cfg.shortLabel}・${modeNames[mode]}`;
    el.examInstruction.textContent = cfg.instruction;
    el.btnToggleNav.disabled = state.strictNav;

    el.examNoteLeft.textContent =
      mode === "exam"
        ? `制限時間は ${cfg.timeLimitMinutes} 分です。`
        : "練習モード（時間無制限・1問ごとに解説を表示）";
    if (state.strictNav) {
      el.examNoteRight.textContent = "※次の問題へ進むと戻れません。";
      el.examNoteRight.className = "exam-note-right strict";
    } else {
      el.examNoteRight.textContent = cfg.shortcutHint;
      el.examNoteRight.className = "exam-note-right";
    }

    const isEnglish = cfg.id === "english";
    const isNumerical = cfg.id === "numerical";
    el.passageBox.classList.toggle("is-numerical", isNumerical);
    el.passageBody.classList.toggle("is-english", isEnglish);
    el.passageBody.classList.toggle("is-numerical", isNumerical);
    el.questionStatement.classList.toggle("is-english", isEnglish);
    el.choicesList.classList.toggle("is-5choices", isEnglish || isNumerical);

    showScreen("quiz");
    startTimer();
    renderCurrentQuestion();
  }

  function startWrongReview() {
    const wrongItems = state.items.filter(
      (item) => state.answers[item.question.id] !== item.question.answer
    );
    if (wrongItems.length === 0) return;
    startQuiz("review", wrongItems);
  }

  function startTimer() {
    stopTimer();
    updateHeaderTimer();
    state.timerId = setInterval(() => {
      state.elapsedSeconds += 1;
      if (state.mode === "exam") {
        state.remainingSeconds -= 1;
        updateHeaderTimer();
        if (state.remainingSeconds <= 0) {
          stopTimer();
          const cfg = currentSubject();
          alert(`制限時間（${cfg.timeLimitMinutes}分）が終了しました。結果画面へ移動します。`);
          finishQuiz();
        }
      } else {
        updateHeaderTimer();
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function formatTime(sec) {
    const safe = Math.max(0, sec);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updateHeaderTimer() {
    const cfg = currentSubject();
    if (state.mode === "exam") {
      const limit = cfg.timeLimitSeconds;
      const elapsedPct = Math.max(0, Math.min(100, (state.elapsedSeconds / limit) * 100));
      let level = "";
      if (state.remainingSeconds <= cfg.dangerSeconds) level = "danger";
      else if (state.remainingSeconds <= cfg.warningSeconds) level = "warning";

      el.quizTimerLabel.textContent = "時間";
      el.quizTimerText.textContent = `残り ${formatTime(state.remainingSeconds)}`;
      el.quizTimerText.className = level ? `exam-bar-value ${level}` : "exam-bar-value";
      el.quizTimerBar.style.width = `${elapsedPct}%`;
      el.quizTimerBar.className = level
        ? `exam-bar-fill exam-timer-fill ${level}`
        : "exam-bar-fill exam-timer-fill";
    } else {
      el.quizTimerLabel.textContent = "時間";
      el.quizTimerText.textContent = formatTime(state.elapsedSeconds);
      el.quizTimerText.className = "exam-bar-value";
      el.quizTimerBar.style.width = "0%";
      el.quizTimerBar.className = "exam-bar-fill exam-timer-fill";
    }
  }

  function renderCurrentQuestion() {
    const cfg = currentSubject();
    const item = state.items[state.currentIndex];
    const { passage, question } = item;
    const total = state.items.length;
    const answeredCount = Object.keys(state.answers).length;
    const progressPct = Math.round((answeredCount / total) * 100);

    el.quizPassageIndicator.textContent =
      cfg.id === "numerical"
        ? `図表 ${item.passageIndexInRun + 1}/${item.totalPassagesInRun}`
        : `長文 ${item.passageIndexInRun + 1}/${item.totalPassagesInRun}`;
    el.quizQuestionIndicator.textContent = `問 ${state.currentIndex + 1}`;
    el.quizProgressBar.style.width = `${progressPct}%`;
    el.quizProgressText.textContent = `${answeredCount}/${total} 問`;

    el.passageCategory.textContent = passage.category;
    el.passageTitle.textContent = passage.title;
    if (passage.chartHtml) {
      el.passageBody.innerHTML = passage.chartHtml;
    } else {
      el.passageBody.innerHTML = passage.body
        .split(/\n+/)
        .filter((para) => para.trim().length > 0)
        .map((para) => `<p>${escapeHtml(para)}</p>`)
        .join("");
    }
    el.passageBody.style.fontSize = `${state.passageFontSize}px`;

    el.questionSubLabel.textContent =
      cfg.id === "numerical"
        ? question.type || ""
        : `設問 ${item.subIndex + 1}/${item.totalInPassage}`;
    el.questionStatement.textContent = question.statement;

    const isFlagged = Boolean(state.flags[question.id]);
    el.btnFlagQuestion.classList.toggle("flagged", isFlagged);
    el.btnFlagQuestion.textContent = isFlagged ? "⚑済" : "⚑";

    const selectedChoice = state.answers[question.id];
    const showFeedback =
      (state.mode === "practice" || state.mode === "review") && Boolean(selectedChoice);

    // 選択肢を動的生成（言語3択 / 英語5択）
    el.choicesList.innerHTML = "";
    cfg.choices.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn exam-choice-row";
      btn.dataset.choice = ch;

      if (selectedChoice === ch) btn.classList.add("selected");
      if (showFeedback) {
        if (ch === question.answer) btn.classList.add("correct");
        else if (ch === selectedChoice) btn.classList.add("incorrect");
      }

      const choiceText =
        cfg.id === "japanese"
          ? JP_CHOICE_TEXTS[ch]
          : (question.choices && question.choices[ch]) || "";

      const radio = document.createElement("span");
      radio.className = "exam-radio";
      radio.setAttribute("aria-hidden", "true");

      const textSpan = document.createElement("span");
      textSpan.className = "choice-text";
      textSpan.innerHTML = `<strong>${escapeHtml(ch)}：</strong>${escapeHtml(choiceText)}`;

      btn.appendChild(radio);
      btn.appendChild(textSpan);
      btn.addEventListener("click", () => handleSelectChoice(ch));
      el.choicesList.appendChild(btn);
    });

    if (showFeedback) {
      const isCorrect = selectedChoice === question.answer;
      const correctLabel = formatChoiceLabel(question, question.answer, cfg.id);
      el.practiceFeedback.classList.remove("hidden", "is-correct", "is-wrong");
      el.practiceFeedback.classList.add(isCorrect ? "is-correct" : "is-wrong");

      let html = `
        <h4>${isCorrect ? "◎ 正解です！" : `✕ 不正解（正解：${escapeHtml(correctLabel)}）`}</h4>
        <div>${escapeHtml(question.explanation)}</div>
        <div class="evidence-quote"><strong>根拠：</strong>${escapeHtml(question.evidence)}</div>
      `;

      if (cfg.id === "english" && passage.translation) {
        html += `
          <button type="button" class="translation-toggle-btn" id="btn-toggle-translation">本文の和訳を見る</button>
          <div class="translation-box hidden" id="practice-translation-box">${escapeHtml(passage.translation)}</div>
        `;
      }

      el.practiceFeedback.innerHTML = html;

      const toggleBtn = document.getElementById("btn-toggle-translation");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          const box = document.getElementById("practice-translation-box");
          const isHidden = box.classList.toggle("hidden");
          toggleBtn.textContent = isHidden ? "本文の和訳を見る" : "本文の和訳を隠す";
        });
      }
    } else {
      el.practiceFeedback.classList.add("hidden");
      el.practiceFeedback.innerHTML = "";
    }

    el.btnPrevQ.disabled = state.currentIndex === 0 || state.strictNav;
    el.btnNextQ.textContent = state.currentIndex === total - 1 ? "採点する" : "次へ進む";
  }

  function handleSelectChoice(choice) {
    const item = state.items[state.currentIndex];
    state.answers[item.question.id] = choice;
    renderCurrentQuestion();
  }

  function moveQuestion(delta) {
    const next = state.currentIndex + delta;
    if (next < 0 || next >= state.items.length) return;
    if (delta < 0 && state.strictNav) return;
    const prevPassageId = state.items[state.currentIndex].passage.id;
    state.currentIndex = next;
    renderCurrentQuestion();
    if (state.items[state.currentIndex].passage.id !== prevPassageId) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function toggleFlag() {
    const qId = state.items[state.currentIndex].question.id;
    state.flags[qId] = !state.flags[qId];
    renderCurrentQuestion();
  }

  function adjustFontSize(delta) {
    state.passageFontSize = Math.min(18, Math.max(11.5, state.passageFontSize + delta * 0.5));
    el.passageBody.style.fontSize = `${state.passageFontSize}px`;
  }

  function openNavModal() {
    if (state.strictNav) return;
    el.navGrid.innerHTML = "";
    state.items.forEach((item, idx) => {
      const qId = item.question.id;
      const ans = state.answers[qId];
      const btn = document.createElement("button");
      btn.className = "nav-item";
      if (ans) btn.classList.add("answered");
      if (idx === state.currentIndex) btn.classList.add("current");
      if (state.flags[qId]) btn.classList.add("flagged");
      btn.innerHTML = `<span>問${idx + 1}</span><span>${ans || "-"}</span>`;
      btn.addEventListener("click", () => {
        state.currentIndex = idx;
        closeNavModal();
        renderCurrentQuestion();
      });
      el.navGrid.appendChild(btn);
    });
    el.navModal.classList.remove("hidden");
  }

  function closeNavModal() {
    el.navModal.classList.add("hidden");
  }

  function handleKeyDown(e) {
    if (!el.screens.quiz.classList.contains("active")) return;
    if (!el.navModal.classList.contains("hidden")) {
      if (e.key === "Escape") closeNavModal();
      return;
    }

    const cfg = currentSubject();
    const key = e.key.toUpperCase();
    const letterIdx = cfg.choices.indexOf(key);
    const numIdx = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;

    if (letterIdx !== -1) {
      handleSelectChoice(cfg.choices[letterIdx]);
    } else if (numIdx >= 0 && numIdx < cfg.choices.length) {
      handleSelectChoice(cfg.choices[numIdx]);
    } else if (e.key === "ArrowRight" || e.key === "Enter") {
      e.preventDefault();
      if (state.currentIndex === state.items.length - 1) {
        confirmFinish();
      } else {
        moveQuestion(1);
      }
    } else if (e.key === "ArrowLeft") {
      moveQuestion(-1);
    }
  }

  function confirmFinish() {
    const unanswered = state.items.length - Object.keys(state.answers).length;
    if (unanswered > 0) {
      const ok = confirm(`未解答の問題が ${unanswered} 問あります。このまま終了して採点しますか？`);
      if (!ok) return;
    }
    finishQuiz();
  }

  function finishQuiz() {
    stopTimer();
    const cfg = currentSubject();
    const total = state.items.length;
    let correctCount = 0;

    state.items.forEach((item) => {
      if (state.answers[item.question.id] === item.question.answer) {
        correctCount += 1;
      }
    });

    const accuracy = Math.round((correctCount / total) * 100);
    const avgSec = total > 0 ? Math.round(state.elapsedSeconds / total) : 0;

    // 履歴保存（review モード以外）
    if (state.mode !== "review") {
      saveHistory({
        date: new Date().toLocaleString("ja-JP"),
        subject: cfg.id,
        mode: state.mode === "exam" ? "本番モード" : "練習モード",
        correct: correctCount,
        total,
        accuracy,
        elapsedSeconds: state.elapsedSeconds
      });
    }

    renderResultScreen(correctCount, total, accuracy, avgSec);
    showScreen("result");
  }

  function getRank(accuracy, subjectId) {
    if (accuracy >= 90) {
      return {
        rank: "S",
        comment:
          subjectId === "english"
            ? "難関外資・大手通過レベル！高い速読力と精読力です"
            : subjectId === "numerical"
            ? "難関企業通過レベル！正確な計数処理とスピードです"
            : "難関企業通過レベル！圧倒的な論理性です"
      };
    }
    if (accuracy >= 75) {
      return {
        rank: "A",
        comment:
          subjectId === "numerical"
            ? "合格圏内！安定した図表読解・計算力があります"
            : "合格圏内！安定した読解力があります"
      };
    }
    if (accuracy >= 60) {
      return {
        rank: "B",
        comment:
          subjectId === "english"
            ? "あと一歩。言い換え表現と時間配分を磨きましょう"
            : subjectId === "numerical"
            ? "あと一歩。単位換算・増減率の計算精度とスピードを磨きましょう"
            : "あと一歩。BとCの識別を磨きましょう"
      };
    }
    if (accuracy >= 45) {
      return {
        rank: "C",
        comment:
          subjectId === "numerical"
            ? "基礎固め段階。解説の計算式で解き方の型を確認しましょう"
            : "基礎固め段階。解説で根拠の読み方を確認"
      };
    }
    return {
      rank: "D",
      comment:
        subjectId === "numerical"
          ? "練習モードで1図表ずつ丁寧に計算手順に慣れましょう"
          : "練習モードで1長文ずつ丁寧に慣れましょう"
    };
  }

  function renderResultScreen(correctCount, total, accuracy, avgSec) {
    const cfg = currentSubject();
    el.resultSubjectBadge.textContent = `${cfg.shortLabel}｜結果レポート`;
    el.resultTitle.textContent =
      state.mode === "exam"
        ? `${cfg.shortLabel} 本番シミュレーション結果`
        : `${cfg.shortLabel} 練習モード結果`;
    el.analysisLeftTitle.textContent = cfg.analysisLeftTitle;
    el.analysisRightTitle.textContent =
      cfg.id === "numerical" ? "図表テーマ別 正答率" : "長文テーマ別 正答率";

    el.resScore.textContent = String(correctCount);
    el.resTotal.textContent = `/ ${total}問`;
    el.resAccuracy.textContent = `正答率 ${accuracy}%`;
    el.resTime.textContent = formatTime(state.elapsedSeconds);
    el.resPace.textContent = `1問平均 ${avgSec}秒`;

    const rankInfo = getRank(accuracy, cfg.id);
    el.resRank.textContent = rankInfo.rank;
    el.resRankComment.textContent = rankInfo.comment;

    const wrongCount = total - correctCount;
    el.btnRetryWrong.disabled = wrongCount === 0;
    el.btnRetryWrong.textContent =
      wrongCount === 0 ? "全問正解！（復習不要）" : `間違えた ${wrongCount} 問を復習`;

    if (cfg.id === "japanese") {
      renderJapaneseChoiceBreakdown();
    } else if (cfg.id === "numerical") {
      renderNumericalTypeBreakdown();
    } else {
      renderEnglishTypeBreakdown();
    }
    renderPassageBreakdown();

    state.reviewFilter = "all";
    el.filterTabs.forEach((t) => t.classList.toggle("active", t.dataset.filter === "all"));
    renderReviewList();
  }

  function renderJapaneseChoiceBreakdown() {
    const stats = {
      A: { total: 0, correct: 0 },
      B: { total: 0, correct: 0 },
      C: { total: 0, correct: 0 }
    };
    let cAsAorB = 0;
    let abAsC = 0;

    state.items.forEach((item) => {
      const ans = item.question.answer;
      const user = state.answers[item.question.id];
      if (!stats[ans]) return;
      stats[ans].total += 1;
      if (user === ans) {
        stats[ans].correct += 1;
      } else if (user) {
        if (ans === "C" && (user === "A" || user === "B")) cAsAorB += 1;
        if ((ans === "A" || ans === "B") && user === "C") abAsC += 1;
      }
    });

    el.resChoiceBreakdown.innerHTML = ["A", "B", "C"]
      .map((ch) => {
        const s = stats[ch];
        const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span>${JP_CHOICE_LABELS[ch]}</span>
              <span>${s.correct} / ${s.total}問 (${pct}%)</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    let advice =
      "各選択肢のバランスを確認し、本文に書かれている事実だけで判断する癖をつけましょう。";
    if (cAsAorB > abAsC && cAsAorB >= 2) {
      advice = `「C（判断できない）」をAまたはBと誤認するミスが ${cAsAorB} 問ありました。一般常識や推測を混ぜず、「本文に明記されていない＝C」と割り切るのが得点アップの鍵です。`;
    } else if (abAsC > cAsAorB && abAsC >= 2) {
      advice = `本文に根拠があるのに「C（判断できない）」と選んでしまうミスが ${abAsC} 問ありました。言い換え表現に注意して本文の根拠を丁寧に拾いましょう。`;
    } else if (state.elapsedSeconds > 840 && state.mode === "exam") {
      advice =
        "制限時間ギリギリまでかかっています。1長文あたり1分50秒を目安に、迷ったらフラグを付けて次へ進むリズムを意識しましょう。";
    }
    el.resTendencyAdvice.textContent = advice;
  }

  function renderEnglishTypeBreakdown() {
    const order = ["詳細一致", "主旨把握", "理由・因果", "推論・語彙"];
    const map = new Map();
    order.forEach((t) => map.set(t, { total: 0, correct: 0 }));

    state.items.forEach((item) => {
      const type = item.question.type || "その他";
      if (!map.has(type)) map.set(type, { total: 0, correct: 0 });
      const entry = map.get(type);
      entry.total += 1;
      if (state.answers[item.question.id] === item.question.answer) {
        entry.correct += 1;
      }
    });

    const entries = Array.from(map.entries()).filter(([, s]) => s.total > 0);
    el.resChoiceBreakdown.innerHTML = entries
      .map(([type, s]) => {
        const pct = Math.round((s.correct / s.total) * 100);
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span>${escapeHtml(type)}</span>
              <span>${s.correct} / ${s.total}問 (${pct}%)</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    let weakest = null;
    entries.forEach(([type, s]) => {
      const pct = s.correct / s.total;
      if (!weakest || pct < weakest.pct) weakest = { type, pct };
    });

    let advice =
      "本番は10分で8長文（1長文あたり1分15秒）が目安です。設問のキーワードを先に確認し、該当箇所を素早く照合する習慣をつけましょう。";
    if (weakest && weakest.pct < 0.7) {
      const tips = {
        詳細一致: "「詳細一致」での失点が目立ちます。本文の具体例・数値・条件を正確に照合し、極端な限定語（always / only など）を含む誤答を消去しましょう。",
        主旨把握: "「主旨把握」での失点が目立ちます。各段落の最初と最後の文、特に最終段落の結論表現（therefore / ultimately / experts conclude など）に注目しましょう。",
        "理由・因果": "「理由・因果」での失点が目立ちます。because / as a result / leads to などの因果マーカー周辺を丁寧に読むと正答率が上がります。",
        "推論・語彙": "「推論・語彙」での失点が目立ちます。引用符やダッシュ（—）の直後に用語の定義が書かれていることが多いので文脈から根拠を拾いましょう。"
      };
      advice = tips[weakest.type] || advice;
    } else if (state.elapsedSeconds > 560 && state.mode === "exam") {
      advice =
        "制限時間（10分）ギリギリまでかかっています。1長文あたり1分15秒・1問あたり25秒を意識し、設問先読みで読む範囲を絞りましょう。";
    }
    el.resTendencyAdvice.textContent = advice;
  }

  function renderNumericalTypeBreakdown() {
    const order = ["割合", "増減率", "実数計算", "文字式", "正しいのはどれか"];
    const map = new Map();
    order.forEach((t) => map.set(t, { total: 0, correct: 0 }));

    state.items.forEach((item) => {
      const type = item.question.type || "その他";
      if (!map.has(type)) map.set(type, { total: 0, correct: 0 });
      const entry = map.get(type);
      entry.total += 1;
      if (state.answers[item.question.id] === item.question.answer) {
        entry.correct += 1;
      }
    });

    const entries = Array.from(map.entries()).filter(([, s]) => s.total > 0);
    el.resChoiceBreakdown.innerHTML = entries
      .map(([type, s]) => {
        const pct = Math.round((s.correct / s.total) * 100);
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span>${escapeHtml(type)}</span>
              <span>${s.correct} / ${s.total}問 (${pct}%)</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    let weakest = null;
    entries.forEach(([type, s]) => {
      const pct = s.correct / s.total;
      if (!weakest || pct < weakest.pct) weakest = { type, pct };
    });

    let advice =
      "本番は15分で29問（1問あたり約31秒）が目安です。単位と基準年を素早く確認し、概算で選択肢を絞る習慣をつけましょう。";
    if (weakest && weakest.pct < 0.7) {
      const tips = {
        割合: "「割合」での失点が目立ちます。何を分母（全体・比較対象）に取るかを設問文の「〜の何%」「〜に占める」から正確に確認しましょう。",
        増減率: "「増減率」での失点が目立ちます。（新 − 旧）÷ 旧 × 100 の基準年（旧）を分母に置くこと、構成比ポイント差と実数増減率を混同しないことがポイントです。",
        実数計算: "「実数計算」での失点が目立ちます。表の単位（千人・万人・億円・千円など）と設問の単位の換算ルールを最初にメモしてから計算しましょう。",
        文字式: "「文字式」での失点が目立ちます。迷ったら x=100 や A=100, B=10 など具体的な数を代入して検算すると一発で見抜けます。",
        正しいのはどれか: "「正しいのはどれか」での失点が目立ちます。計算が簡単な選択肢（最大・最小や50%超など）から先に真偽を判定して消去すると時短になります。"
      };
      advice = tips[weakest.type] || advice;
    } else if (state.elapsedSeconds > 840 && state.mode === "exam") {
      advice =
        "制限時間（15分）ギリギリまでかかっています。計算量が多い問題は後回しにし、概算で解ける割合・正誤問題から確実に得点しましょう。";
    }
    el.resTendencyAdvice.textContent = advice;
  }

  function renderPassageBreakdown() {
    const cfg = currentSubject();
    const map = new Map();
    state.items.forEach((item) => {
      const p = item.passage;
      const key = cfg.id === "numerical" ? (p.templateId || p.title) : p.id;
      if (!map.has(key)) {
        map.set(key, { title: p.title, category: p.category, total: 0, correct: 0 });
      }
      const entry = map.get(key);
      entry.total += 1;
      if (state.answers[item.question.id] === item.question.answer) {
        entry.correct += 1;
      }
    });

    el.resPassageBreakdown.innerHTML = Array.from(map.values())
      .map((entry) => {
        const pct = Math.round((entry.correct / entry.total) * 100);
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span>[${escapeHtml(entry.category)}] ${escapeHtml(entry.title)}</span>
              <span>${entry.correct}/${entry.total} (${pct}%)</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderReviewList() {
    const cfg = currentSubject();
    const filtered = state.items.filter((item) => {
      const qId = item.question.id;
      const isCorrect = state.answers[qId] === item.question.answer;
      if (state.reviewFilter === "wrong") return !isCorrect;
      if (state.reviewFilter === "flagged") return Boolean(state.flags[qId]);
      return true;
    });

    if (filtered.length === 0) {
      el.reviewList.innerHTML = `<p style="color:#64748b;font-size:14px;">該当する問題はありません。</p>`;
      return;
    }

    el.reviewList.innerHTML = filtered
      .map((item) => {
        const { passage, question } = item;
        const userAns = state.answers[question.id];
        const isCorrect = userAns === question.answer;
        const globalNo = state.items.indexOf(item) + 1;
        const typeTag = question.type ? ` [${escapeHtml(question.type)}]` : "";
        const userLabel = formatChoiceLabel(question, userAns, cfg.id);
        const correctLabel = formatChoiceLabel(question, question.answer, cfg.id);

        const translationPart =
          cfg.id === "english" && passage.translation
            ? `<details style="margin-top:8px;">
                 <summary style="cursor:pointer;font-weight:700;color:#0f766e;font-size:12.5px;">本文の和訳を表示</summary>
                 <div class="translation-box">${escapeHtml(passage.translation)}</div>
               </details>`
            : cfg.id === "numerical" && passage.chartHtml
            ? `<details style="margin-top:8px;">
                 <summary style="cursor:pointer;font-weight:700;color:#5b21b6;font-size:12.5px;">この問題の図表を表示</summary>
                 <div class="review-chart-box">${passage.chartHtml}</div>
               </details>`
            : "";

        const evidenceLabel = cfg.id === "numerical" ? "参照データ" : "本文の根拠";

        return `
          <article class="review-item ${isCorrect ? "correct" : "wrong"}">
            <div class="review-item-head">
              <span>問${globalNo}｜${escapeHtml(passage.title)}（${escapeHtml(passage.category)}）${typeTag}</span>
              <span class="status-pill ${isCorrect ? "ok" : "ng"}">${isCorrect ? "正解" : "不正解"}</span>
            </div>
            <div class="review-statement">${escapeHtml(question.statement)}</div>
            <div class="review-answers">
              <span>あなたの解答：<strong>${escapeHtml(userLabel)}</strong></span>
              <span>正解：<strong>${escapeHtml(correctLabel)}</strong></span>
            </div>
            <div class="review-explanation">
              <div><strong>解説：</strong>${escapeHtml(question.explanation)}</div>
              <div style="margin-top:6px;color:#475569;"><strong>${evidenceLabel}：</strong>${escapeHtml(question.evidence)}</div>
              ${translationPart}
            </div>
          </article>
        `;
      })
      .join("");
  }

  function saveHistory(record) {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      list.unshift(record);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
    } catch (_) {
      // localStorage が使えない環境では無視
    }
  }

  function openHistoryModal() {
    renderHistoryList();
    el.historyModal.classList.remove("hidden");
  }

  function renderHistoryList() {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (_) {
      list = [];
    }

    if (list.length === 0) {
      el.historyList.innerHTML = `<p style="color:#64748b;font-size:14px;">まだ学習履歴がありません。テストを完了すると自動で記録されます。</p>`;
      return;
    }

    el.historyList.innerHTML = list
      .map((r) => {
        const subj =
          r.subject === "english"
            ? "english"
            : r.subject === "numerical"
            ? "numerical"
            : "japanese";
        const subjLabel =
          subj === "english" ? "英語" : subj === "numerical" ? "計数" : "言語";
        return `
          <div class="history-row">
            <div>
              <span class="history-subject-pill ${subj}">${subjLabel}</span>
              <strong>${escapeHtml(r.mode)}</strong>
              <div style="font-size:12px;color:#64748b;">${escapeHtml(r.date)}</div>
            </div>
            <div style="text-align:right;">
              <strong>${r.correct} / ${r.total}問（${r.accuracy}%）</strong>
              <div style="font-size:12px;color:#64748b;">所要時間 ${formatTime(r.elapsedSeconds)}</div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  init();
})();

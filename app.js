
const API_URL = "https://tabayyun-api.elhaponyabdo66.workers.dev";

const $ = id => document.getElementById(id);

let latestArticles = [];
let isAnalyzing = false;

function safeText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return "";
  return String(value);
}

function showView(id, button) {
  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("show");
  });

  const view = $(id);
  if (view) view.classList.add("show");

  document.querySelectorAll("nav button").forEach(item => {
    item.classList.remove("active");
  });

  if (button) button.classList.add("active");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setPrompt(text) {
  const input = $("claim");
  if (!input) return;

  input.value = text;
  input.focus();
}

function safeUrl(value) {
  try {
    const url = new URL(String(value));

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch {}

  return "";
}

function element(tag, className, text) {
  const node = document.createElement(tag);

  if (className) node.className = className;

  if (text !== undefined && text !== null) {
    node.textContent = safeText(text);
  }

  return node;
}

function isObject(value) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);
}

const FIELD_LABELS = {
  date: "التاريخ",
  date_precision: "دقة التاريخ",
  title: "العنوان",
  name: "الاسم",
  event: "الحدث",
  description: "التفاصيل",
  details: "التفاصيل",
  similarity: "أوجه الشبه",
  similarities: "أوجه الشبه",
  differences: "أوجه الاختلاف",
  outcome: "النتائج",
  outcomes: "النتائج",
  lessons: "الدروس المستفادة",
  significance: "الأهمية",
  context: "السياق",
  source_ids: "معرفات المصادر",
  source_id: "معرف المصدر",
  expert: "الخبير",
  institution: "المؤسسة",
  view: "وجهة النظر",
  assessment: "التقييم",
  methodology: "المنهج",
  school: "المدرسة الفكرية",
  argument: "الحجة",
  evidence: "الأدلة",
  confidence: "مستوى الثقة",
  limitations: "الحدود",
  causes: "الأسباب",
  trigger: "المحفز المباشر",
  mechanism: "آلية التأثير",
  contributing_factors: "العوامل المساعدة",
  containment_factors: "عوامل الاحتواء",
  consequences: "العواقب",
  current_event: "الحدث الحالي",
  historical_event: "الحدث التاريخي",
  comparison: "المقارنة",
  indicator: "المؤشر",
  indicators: "المؤشرات",
  probability: "الاحتمالية التقديرية",
  conditions: "الشروط",
  risks: "المخاطر",
  implications: "التداعيات",
  statement: "المعلومة",
  support: "الدليل",
  point: "النقطة",
  publisher: "الجهة الناشرة",
  url: "الرابط",
  role: "الدور",
  interests: "المصالح",
  position: "الموقف",
  background: "الخلفية",
  impact: "الأثر",
  markets: "الأسواق",
  trade: "التجارة",
  financial_implications: "الآثار المالية",
  actor: "الطرف",
  countries: "الدول",
  power_dynamics: "توازن القوى",
  strategic_implications: "التداعيات الاستراتيجية",
  expert_consensus: "توافق الخبراء",
  disagreements: "نقاط الاختلاف",
  analytical_schools: "المدارس التحليلية",
  political_analysis: "التحليل السياسي",
  geopolitical_analysis: "التحليل الجيوسياسي",
  economic_analysis: "التحليل الاقتصادي",
  legal_analysis: "التحليل القانوني",
  conclusion: "الخلاصة",
  explanation: "التفسير",
  label: "التصنيف",
  status: "الحالة",
  reason: "السبب",
  source: "المصدر",
  relevance: "مدى الصلة",
  type: "النوع",
  region: "المنطقة",
  country: "الدولة",
  year: "السنة"
};

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (Array.isArray(value)) {
    return value.map(displayValue).filter(Boolean).join("، ");
  }

  if (isObject(value)) {
    return Object.entries(value)
      .map(([key, val]) => {
        const label = FIELD_LABELS[key] || key;
        const content = displayValue(val);

        return content ? `${label}: ${content}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }

  return String(value);
}

function addParagraph(container, value, className = "") {
  const text = displayValue(value);

  if (!text) return;

  const p = element("p", className, text);
  container.append(p);
}

function addTextSection(container, title, value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return;
  }

  if (Array.isArray(value) && !value.length) return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", title));

  if (Array.isArray(value)) {
    const list = document.createElement("ul");

    value.forEach(item => {
      const li = document.createElement("li");
      li.textContent = displayValue(item);
      list.append(li);
    });

    section.append(list);

  } else if (isObject(value)) {
    const list = element("div", "structured-details");

    Object.entries(value).forEach(([key, val]) => {
      if (
        val === null ||
        val === undefined ||
        val === ""
      ) {
        return;
      }

      const row = element("div", "detail-row");

      row.append(
        element("strong", "", FIELD_LABELS[key] || key),
        element("span", "", displayValue(val))
      );

      list.append(row);
    });

    section.append(list);

  } else {
    addParagraph(section, value);
  }

  container.append(section);
}

function renderObjectList(container, title, items, fields = []) {
  if (!Array.isArray(items) || !items.length) return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", title));

  items.forEach(item => {
    const card = element("article", "verdict");

    if (!isObject(item)) {
      addParagraph(card, item);
    } else {
      const used = new Set();

      fields.forEach(([key, label]) => {
        const value = item[key];

        if (
          value === undefined ||
          value === null ||
          value === ""
        ) {
          return;
        }

        used.add(key);

        const row = element("div", "detail-row");

        row.append(
          element("strong", "", label),
          element("span", "", displayValue(value))
        );

        card.append(row);
      });

      Object.entries(item).forEach(([key, value]) => {
        if (
          used.has(key) ||
          value === null ||
          value === undefined ||
          value === ""
        ) {
          return;
        }

        const row = element("div", "detail-row");

        row.append(
          element("strong", "", FIELD_LABELS[key] || key),
          element("span", "", displayValue(value))
        );

        card.append(row);
      });
    }

    section.append(card);
  });

  container.append(section);
}

function renderVerdict(container, verdict) {
  if (!verdict) return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", "تقييم المعلومات"));

  const box = element("div", "verdict");

  if (isObject(verdict)) {
    box.append(
      element(
        "div",
        "verdict-label",
        verdict.label || verdict.status || "تقييم التحليل"
      )
    );

    addParagraph(box, verdict.explanation);
    addParagraph(box, verdict.limitations);
  } else {
    addParagraph(box, verdict);
  }

  section.append(box);
  container.append(section);
}

function renderSources(container, sources) {
  if (!Array.isArray(sources) || !sources.length) {
    addTextSection(
      container,
      "المصادر والمراجع",
      "لم يقدم الخادم مصادر محددة مرتبطة بهذا التحليل. لا تعتبر المعلومات الواردة موثقة حتى يتم فحص مصادرها الأصلية."
    );

    return;
  }

  const section = element("section", "analysis-section");
  section.append(element("h4", "", "المصادر والمراجع"));

  sources.forEach(source => {
    const item = element("div", "source-item");

    if (!isObject(source)) {
      addParagraph(item, source);

    } else {
      const title = safeText(
        source.title ||
        source.name ||
        source.publisher ||
        "مصدر"
      );

      const url = safeUrl(source.url);

      if (url) {
        const link = element("a", "", title);

        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        item.append(link);
      } else {
        item.append(element("strong", "", title));
      }

      addParagraph(item, source.publisher);
      addParagraph(item, source.description);
      addParagraph(item, source.source_id || source.id);
      addParagraph(item, source.relevance);
    }

    section.append(item);
  });

  container.append(section);
}

function renderTimeline(container, timeline) {
  if (!Array.isArray(timeline) || !timeline.length) {
    addTextSection(
      container,
      "الخط الزمني",
      "لم يقدم الخادم أحداثاً زمنية كافية لبناء خط زمني موثق."
    );

    return;
  }

  const section = element("section", "analysis-section");
  section.append(element("h4", "", "الخط الزمني للأحداث"));

  const list = element("div", "timeline");

  timeline.forEach(item => {
    const entry = element("article", "timeline-item");

    if (isObject(item)) {
      entry.append(
        element(
          "strong",
          "timeline-date",
          item.date || item.year || "تاريخ غير محدد"
        )
      );

      entry.append(
        element("h5", "", item.title || item.event || "حدث")
      );

      addParagraph(entry, item.description || item.details);
      addParagraph(entry, item.significance);

      if (item.source_ids) {
        addParagraph(
          entry,
          "المصادر: " + displayValue(item.source_ids)
        );
      }

    } else {
      addParagraph(entry, item);
    }

    list.append(entry);
  });

  section.append(list);
  container.append(section);
}

function renderHistoricalCases(container, cases) {
  if (!Array.isArray(cases) || !cases.length) {
    addTextSection(
      container,
      "المقارنة التاريخية",
      "لم تتوفر سوابق تاريخية موثقة وكافية في نتائج البحث. لن نخترع حوادث أو تواريخ لإكمال المقارنة."
    );

    return;
  }

  renderObjectList(
    container,
    "السوابق التاريخية والحوادث المشابهة",
    cases,
    [
      ["title", "الحادثة"],
      ["event", "الحدث"],
      ["date", "تاريخ الحادثة"],
      ["date_precision", "دقة التاريخ"],
      ["context", "السياق التاريخي"],
      ["similarity", "أوجه الشبه"],
      ["similarities", "أوجه الشبه"],
      ["differences", "أوجه الاختلاف"],
      ["outcome", "النتائج"],
      ["lessons", "الدروس المستفادة"],
      ["source_ids", "معرفات المصادر"]
    ]
  );
}

function renderExperts(container, experts) {
  if (!Array.isArray(experts) || !experts.length) {
    addTextSection(
      container,
      "تحليل الخبراء",
      "لم تتوفر آراء خبراء منسوبة إلى أشخاص محددين في المصادر المسترجعة. يجب عدم نسبة آراء أو اقتباسات إلى خبراء دون توثيق."
    );

    return;
  }

  renderObjectList(
    container,
    "وجهات نظر الخبراء",
    experts,
    [
      ["expert", "اسم الخبير"],
      ["name", "الاسم"],
      ["institution", "المؤسسة"],
      ["view", "وجهة النظر"],
      ["assessment", "التقييم"],
      ["evidence", "الأدلة"],
      ["methodology", "المنهج التحليلي"],
      ["source_ids", "معرفات المصادر"]
    ]
  );
}

function renderComparativeMatrix(container, matrix) {
  if (!Array.isArray(matrix) || !matrix.length) return;

  const section = element("section", "analysis-section");

  section.append(
    element("h4", "", "مصفوفة المقارنة التاريخية")
  );

  const table = element("div", "comparison-table");

  matrix.forEach(row => {
    const card = element("div", "comparison-row");

    if (isObject(row)) {
      Object.entries(row).forEach(([key, value]) => {
        if (
          value === null ||
          value === undefined ||
          value === ""
        ) {
          return;
        }

        const cell = element("div", "comparison-cell");

        cell.append(
          element("strong", "", FIELD_LABELS[key] || key),
          element("p", "", displayValue(value))
        );

        card.append(cell);
      });

    } else {
      addParagraph(card, row);
    }

    table.append(card);
  });

  section.append(table);
  container.append(section);
}

function renderConfidence(container, confidence) {
  if (!confidence) return;

  const section = element("section", "analysis-section");

  section.append(
    element("h4", "", "تقييم الثقة وحدود الأدلة")
  );

  if (isObject(confidence)) {
    Object.entries(confidence).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") {
        return;
      }

      const row = element("div", "detail-row");

      row.append(
        element("strong", "", FIELD_LABELS[key] || key),
        element("span", "", displayValue(value))
      );

      section.append(row);
    });

  } else {
    addParagraph(section, confidence);
  }

  container.append(section);
}

function renderAnalysis(data, target) {
  target.replaceChildren();

  const box = element("div", "analysis-box");

  box.append(
    element("h3", "analysis-heading", "✦ تقرير تبيّن التحليلي")
  );

  if (typeof data === "string") {
    addParagraph(box, data);
    target.append(box);
    return;
  }

  if (!isObject(data)) {
    addParagraph(box, "لم تصل نتيجة تحليل قابلة للعرض.");
    target.append(box);
    return;
  }

  // استجابة Worker v8.0.0 تحتوي على التحليل داخل data.analysis
  const analysis = isObject(data.analysis)
    ? data.analysis
    : data;

  // بيانات الخبراء في Worker v8 موجودة داخل expert_analysis
  const expert = isObject(analysis.expert_analysis)
    ? analysis.expert_analysis
    : {};

  if (analysis.headline) {
    box.append(
      element("h2", "analysis-title", analysis.headline)
    );
  }

  addTextSection(box, "العنوان الفرعي", analysis.subtitle);
  addTextSection(box, "الإجابة المباشرة", analysis.direct_answer);
  addTextSection(box, "الملخص التنفيذي", analysis.executive_summary);

  renderVerdict(box, analysis.verdict);

  renderObjectList(box, "الحقائق", analysis.facts, [
    ["statement", "الحقيقة"],
    ["support", "الدليل"],
    ["source_ids", "المصادر"]
  ]);

  renderObjectList(box, "الأدلة المؤيدة", analysis.supporting_evidence, [
    ["point", "الدليل"],
    ["source_ids", "المصادر"]
  ]);

  renderObjectList(box, "الأدلة المعارضة", analysis.opposing_evidence, [
    ["point", "الدليل المعارض"],
    ["source_ids", "المصادر"]
  ]);

  addTextSection(box, "المعلومات غير المحسومة", analysis.unknowns);

  addTextSection(box, "التحليل السببي", analysis.causal_analysis);

  // المقارنات التاريخية: اسم الحقل الصحيح في Worker v8
  const historicalCases =
    analysis.historical_comparisons ||
    analysis.historical_cases ||
    analysis.historical_context;

  renderHistoricalCases(box, historicalCases);

  // الخط الزمني
  renderTimeline(box, analysis.timeline);

  // آراء الخبراء الموثقين
  renderExperts(
    box,
    expert.verified_experts ||
    analysis.expert_views ||
    analysis.expert_assessment
  );

  // توافق الخبراء واختلافاتهم
  addTextSection(
    box,
    "التوافق بين الخبراء",
    expert.expert_consensus
  );

  addTextSection(
    box,
    "نقاط الاختلاف بين الخبراء",
    expert.disagreements
  );

  // المدارس التحليلية
  addTextSection(
    box,
    "المدارس الفكرية والتحليلية",
    expert.analytical_schools ||
    analysis.analytical_frameworks ||
    analysis.schools_of_thought
  );

  // مصفوفة المقارنة
  renderComparativeMatrix(
    box,
    analysis.comparative_matrix
  );

  // التحليل السياسي
  if (analysis.political_analysis) {
    const political = analysis.political_analysis;

    const section = element("section", "analysis-section");

    section.append(
      element("h4", "", "التحليل السياسي")
    );

    addTextSection(
      section,
      "الخلفية السياسية",
      political.background
    );

    addTextSection(
      section,
      "تحليل القوى",
      political.power_dynamics
    );

    renderObjectList(
      section,
      "الأطراف المعنية",
      political.actors,
      [
        ["actor", "الطرف"],
        ["role", "الدور"],
        ["interests", "المصالح"],
        ["position", "الموقف"]
      ]
    );

    addTextSection(
      section,
      "الدول المعنية",
      political.countries
    );

    addTextSection(
      section,
      "التداعيات الاستراتيجية",
      political.strategic_implications
    );

    box.append(section);
  }

  // التحليل الجيوسياسي
  addTextSection(
    box,
    "التحليل الجيوسياسي",
    analysis.geopolitical_analysis
  );

  // التحليل الاقتصادي
  if (analysis.economic_analysis) {
    const economic = analysis.economic_analysis;

    const section = element("section", "analysis-section");

    section.append(
      element("h4", "", "التحليل الاقتصادي")
    );

    addTextSection(
      section,
      "الأثر الاقتصادي",
      economic.impact
    );

    addTextSection(
      section,
      "الأسواق والقطاعات",
      economic.markets
    );

    addTextSection(
      section,
      "التجارة",
      economic.trade
    );

    addTextSection(
      section,
      "الآثار المالية",
      economic.financial_implications
    );

    box.append(section);
  }

  // التحليل القانوني
  addTextSection(
    box,
    "التحليل القانوني",
    analysis.legal_analysis
  );

  // السيناريوهات
  renderObjectList(
    box,
    "السيناريوهات المحتملة",
    analysis.scenarios,
    [
      ["name", "السيناريو"],
      ["description", "التفاصيل"],
      ["conditions", "الشروط"],
      ["indicators", "المؤشرات"],
      ["risks", "المخاطر"]
    ]
  );

  // الثقة والقيود
  renderConfidence(
    box,
    analysis.confidence_assessment
  );

  addTextSection(
    box,
    "الاعتراضات والتفسيرات البديلة",
    analysis.counterarguments
  );

  addTextSection(
    box,
    "الخلاصة",
    analysis.conclusion
  );

  // المصادر
  renderSources(box, analysis.sources);

  // معلومات البحث التي أرجعها الخادم
  if (data.search) {
    addTextSection(
      box,
      "معلومات البحث",
      data.search
    );
  }

  // عدد الأخبار والنتائج التاريخية
  if (isObject(data.news)) {
    addTextSection(
      box,
      "نتائج الأخبار المسترجعة",
      {
        "عدد الأخبار": data.news.count,
        "عدد النتائج التاريخية": data.news.historical_count
      }
    );
  }

  // جودة البحث إن أرسلها الخادم
  if (data.search_quality) {
    addTextSection(
      box,
      "جودة البحث",
      data.search_quality
    );
  }

  target.append(box);
}

async function requestAnalysis(text, url = "") {
  const response = await fetch(`${API_URL}/analyze`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },

    body: JSON.stringify({
      text,
      url,
      language: "ar",
      mode: "political_economic"
    })
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "استجابة الخادم ليست بصيغة JSON صالحة."
    );
  }

  if (!response.ok || data.ok === false) {
    throw new Error(
      data.error ||
      data.message ||
      "تعذر إكمال التحليل."
    );
  }

  return data;
}

async function analyzeClaim() {
  if (isAnalyzing) return;

  const claim = $("claim")?.value.trim();
  const sourceUrl = $("sourceUrl")?.value.trim() || "";

  const result = $("analysisResult");
  const button = $("analyzeButton");

  if (!result) return;

  if (!claim) {
    result.textContent = "اكتب الخبر أو السؤال أولاً.";
    return;
  }

  if (sourceUrl && !safeUrl(sourceUrl)) {
    result.textContent =
      "رابط المصدر غير صالح. استخدم رابطاً يبدأ بـ https:// أو http://";

    return;
  }

  isAnalyzing = true;

  if (button) {
    button.disabled = true;
    button.textContent = "جارٍ التحليل...";
  }

  result.replaceChildren(
    element(
      "div",
      "analysis-box",
      "جارٍ البحث والتحقق وإعداد التقرير..."
    )
  );

  try {
    const data = await requestAnalysis(claim, sourceUrl);

    renderAnalysis(data, result);

    result.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    result.textContent =
      "تعذر إكمال التحليل: " + error.message;

  } finally {
    isAnalyzing = false;

    if (button) {
      button.disabled = false;
      button.textContent = "✦ ابدأ التحليل";
    }
  }
}

async function analyzeArticle(article, target, button) {
  if (isAnalyzing) {
    target.textContent =
      "هناك عملية تحليل أخرى قيد التنفيذ.";

    return;
  }

  const title = articleTitle(article);
  const description = articleDescription(article);

  const url = safeUrl(article.url || article.link);

  const text = [
    title,
    description
  ].filter(Boolean).join("\n\n");

  if (!text.trim()) {
    target.textContent =
      "لا توجد معلومات كافية لتحليل هذا الخبر.";

    return;
  }

  isAnalyzing = true;

  button.disabled = true;
  button.textContent = "جارٍ التحليل...";

  target.textContent =
    "يقوم تبيّن بفحص الخبر وإعداد التقرير...";

  try {
    const data = await requestAnalysis(text, url);

    renderAnalysis(data, target);

    target.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });

  } catch (error) {
    target.textContent =
      "تعذر تحليل الخبر: " + error.message;

  } finally {
    isAnalyzing = false;

    button.disabled = false;
    button.textContent = "✦ إعادة التحليل";
  }
}

function classifyArticle(article) {
  const text = [
    article.title,
    article.description,
    article.summary,
    article.category,
    article.topic
  ].join(" ").toLowerCase();

  const economicWords = [
    "اقتصاد",
    "اقتصادي",
    "اقتصادية",
    "نفط",
    "أسعار",
    "تجارة",
    "مالية",
    "مصرف",
    "بنك",
    "طاقة",
    "دولار",
    "استثمار",
    "سوق",
    "economic",
    "economy",
    "oil",
    "market",
    "finance",
    "trade",
    "business",
    "energy"
  ];

  const libyaWords = [
    "ليبيا",
    "الليبي",
    "الليبية",
    "libya",
    "libyan"
  ];

  if (libyaWords.some(word => text.includes(word))) {
    return "ليبيا";
  }

  if (economicWords.some(word => text.includes(word))) {
    return "اقتصاد";
  }

  return "سياسة وأحداث";
}

function articleTitle(article) {
  return safeText(
    article.title ||
    article.headline ||
    article.name ||
    "خبر إخباري"
  ) || "خبر إخباري";
}

function articleDescription(article) {
  return safeText(
    article.description ||
    article.summary ||
    article.subtitle ||
    ""
  );
}

function articleDate(article) {
  return safeText(
    article.publishedAt ||
    article.published_at ||
    article.date ||
    article.pubDate ||
    ""
  );
}

function articleSource(article) {
  return safeText(
    article.source ||
    article.publisher ||
    article.domain ||
    ""
  );
}

function renderArticle(article) {
  const card = element("article", "card news-card");

  const imageUrl = safeUrl(
    article.image_url || article.image
  );

  if (imageUrl) {
    const image = document.createElement("img");

    image.className = "news-image";
    image.src = imageUrl;
    image.alt = articleTitle(article);
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";

    image.addEventListener("error", () => {
      image.replaceWith(
        element("div", "news-placeholder", "تبيّن")
      );
    });

    card.append(image);

  } else {
    card.append(
      element("div", "news-placeholder", "تبيّن")
    );
  }

  const content = element("div", "news-content");

  content.append(
    element(
      "span",
      "news-category",
      classifyArticle(article)
    )
  );

  content.append(
    element(
      "h3",
      "news-title",
      articleTitle(article)
    )
  );

  const description = articleDescription(article);

  if (description) {
    content.append(
      element("p", "news-summary", description)
    );
  }

  const metadata = [
    articleSource(article),
    articleDate(article)
  ].filter(Boolean).join(" • ");

  if (metadata) {
    content.append(
      element("div", "news-meta", metadata)
    );
  }

  const actions = element("div", "news-actions");

  const analyzeButton = element(
    "button",
    "analyze-news",
    "✦ حلّل هذا الخبر"
  );

  const result = element(
    "div",
    "article-analysis result"
  );

  analyzeButton.addEventListener("click", () => {
    analyzeArticle(article, result, analyzeButton);
  });

  actions.append(analyzeButton);

  const link = safeUrl(
    article.url || article.link
  );

  if (link) {
    const sourceLink = element(
      "a",
      "read-source",
      "قراءة المصدر"
    );

    sourceLink.href = link;
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";

    actions.append(sourceLink);
  }

  content.append(actions, result);
  card.append(content);

  return card;
}

async function loadLatest() {
  const containers = [
    $("homeEvents"),
    $("eventsList")
  ].filter(Boolean);

  if (!containers.length) return;

  containers.forEach(container => {
    container.replaceChildren(
      element("div", "empty", "جارٍ تحميل الأخبار...")
    );
  });

  try {
    const response = await fetch(`${API_URL}/latest`, {
      method: "GET",
      headers: {
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(
        "فشل جلب الأخبار. رمز الاستجابة: " + response.status
      );
    }

    const data = await response.json();

    const articles = Array.isArray(data)
      ? data
      : data.articles ||
        data.events ||
        data.results ||
        [];

    if (!Array.isArray(articles)) {
      throw new Error(
        "صيغة الأخبار التي وصلت من الخادم غير متوقعة."
      );
    }

    latestArticles = articles;

    if (!articles.length) {
      containers.forEach(container => {
        container.replaceChildren(
          element(
            "div",
            "empty",
            "لا توجد أخبار متاحة حالياً."
          )
        );
      });

      return;
    }

    containers.forEach(container => {
      container.replaceChildren();

      articles.forEach(article => {
        container.append(renderArticle(article));
      });
    });

  } catch (error) {
    containers.forEach(container => {
      container.replaceChildren(
        element(
          "div",
          "empty",
          "تعذر تحميل الأخبار: " + error.message
        )
      );
    });
  }
}

function searchHistory() {
  const result = $("historyResult");

  if (!result) return;

  const query = $("historySearch")?.value.trim();
  const date = $("historyDate")?.value;

  if (!query && !date) {
    result.textContent =
      "أدخل تاريخاً أو موضوعاً للبحث.";

    return;
  }

  const searchText = [
    "أجرِ تحليلاً تاريخياً موثقاً حول:",
    query,
    date ? "التاريخ المطلوب: " + date : "",
    "ابحث عن حوادث تاريخية مشابهة، مع تواريخها الدقيقة أو مستوى دقة التاريخ، وأوجه الشبه والاختلاف والنتائج والدروس والمصادر.",
    "افصل الوقائع الموثقة عن التفسيرات والتحليلات.",
    "لا تنسب آراء إلى خبراء دون أسماء ومصادر محددة.",
    "إذا لم تتوفر أدلة كافية، صرّح بذلك بوضوح."
  ].filter(Boolean).join("\n");

  const input = $("claim");

  if (input) {
    input.value = searchText;

    showView("analyzerView");

    input.focus();

    return;
  }

  result.textContent =
    "تم إعداد طلب البحث التاريخي، لكن لم يتم العثور على حقل المحلل.";

  result.append(
    element("p", "", searchText)
  );
}

window.showView = showView;
window.setPrompt = setPrompt;
window.analyzeClaim = analyzeClaim;
window.searchHistory = searchHistory;
window.loadLatest = loadLatest;

document.addEventListener("DOMContentLoaded", () => {
  loadLatest();
});

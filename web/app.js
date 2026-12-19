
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

function classifyArticle(article) {
  const text = [
    article.title,
    article.description,
    article.summary,
    article.category,
    article.topic
  ].join(" ").toLowerCase();

  const economicWords = [
    "اقتصاد", "اقتصادي", "اقتصادية", "نفط", "أسعار",
    "تجارة", "مالية", "مصرف", "بنك", "طاقة",
    "دولار", "استثمار", "سوق", "economic",
    "economy", "oil", "market", "finance",
    "trade", "business", "energy"
  ];

  const libyaWords = ["ليبيا", "الليبي", "الليبية", "libya", "libyan"];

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
    article.title || article.headline || article.name || "خبر إخباري"
  ) || "خبر إخباري";
}

function articleDescription(article) {
  return safeText(
    article.description || article.summary || article.subtitle || ""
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

  const imageUrl = safeUrl(article.image_url || article.image);

  if (imageUrl) {
    const image = document.createElement("img");
    image.className = "news-image";
    image.src = imageUrl;
    image.alt = articleTitle(article);
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";

    image.addEventListener("error", () => {
      const placeholder = element("div", "news-placeholder", "تبيّن");
      image.replaceWith(placeholder);
    });

    card.append(image);
  } else {
    card.append(element("div", "news-placeholder", "تبيّن"));
  }

  const content = element("div", "news-content");

  content.append(
    element("span", "news-category", classifyArticle(article))
  );

  content.append(
    element("h3", "news-title", articleTitle(article))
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
    content.append(element("div", "news-meta", metadata));
  }

  const actions = element("div", "news-actions");

  const analyzeButton = element(
    "button",
    "analyze-news",
    "✦ حلّل هذا الخبر"
  );

  const result = element("div", "article-analysis result");

  analyzeButton.addEventListener("click", () => {
    analyzeArticle(article, result, analyzeButton);
  });

  actions.append(analyzeButton);

  const link = safeUrl(article.url || article.link);

  if (link) {
    const sourceLink = element("a", "read-source", "قراءة المصدر");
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
      headers: { "Accept": "application/json" }
    });

    if (!response.ok) {
      throw new Error("فشل جلب الأخبار. رمز الاستجابة: " + response.status);
    }

    const data = await response.json();

    const articles = Array.isArray(data)
      ? data
      : data.articles || data.events || data.results || [];

    if (!Array.isArray(articles)) {
      throw new Error("صيغة الأخبار التي وصلت من الخادم غير متوقعة.");
    }

    latestArticles = articles;

    if (!articles.length) {
      containers.forEach(container => {
        container.replaceChildren(
          element("div", "empty", "لا توجد أخبار متاحة حالياً.")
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
        element("div", "empty", "تعذر تحميل الأخبار: " + error.message)
      );
    });
  }
}

function addTextSection(container, title, value) {
  if (value === null || value === undefined || value === "") return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", title));

  if (Array.isArray(value)) {
    const list = document.createElement("ul");

    value.forEach(item => {
      const text = typeof item === "object"
        ? JSON.stringify(item, null, 2)
        : safeText(item);

      list.append(element("li", "", text));
    });

    section.append(list);
  } else if (typeof value === "object") {
    const pre = element("pre", "", JSON.stringify(value, null, 2));
    section.append(pre);
  } else {
    section.append(element("p", "", value));
  }

  container.append(section);
}

function renderVerdict(container, verdict) {
  if (!verdict) return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", "نتيجة التحقق"));

  const box = element("div", "verdict");

  if (typeof verdict === "object") {
    box.append(
      element(
        "div",
        "verdict-label",
        safeText(verdict.label || "نتيجة التقييم")
      )
    );

    if (verdict.explanation) {
      box.append(element("p", "", verdict.explanation));
    }

    if (verdict.limitations) {
      box.append(
        element("p", "", "حدود التحقق: " + verdict.limitations)
      );
    }
  } else {
    box.append(element("p", "", verdict));
  }

  section.append(box);
  container.append(section);
}

function renderObjectList(container, title, items, fields) {
  if (!Array.isArray(items) || !items.length) return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", title));

  items.forEach(item => {
    const box = element("div", "verdict");

    if (typeof item !== "object" || item === null) {
      box.append(element("p", "", item));
    } else {
      fields.forEach(([key, label]) => {
        const value = item[key];

        if (value === undefined || value === null || value === "") return;

        if (Array.isArray(value)) {
          addTextSection(box, label, value);
        } else if (typeof value === "object") {
          addTextSection(box, label, value);
        } else {
          const paragraph = document.createElement("p");
          const strong = document.createElement("strong");
          strong.textContent = label + ": ";
          paragraph.append(strong, document.createTextNode(safeText(value)));
          box.append(paragraph);
        }
      });
    }

    section.append(box);
  });

  container.append(section);
}

function renderSources(container, sources) {
  if (!Array.isArray(sources) || !sources.length) return;

  const section = element("section", "analysis-section");
  section.append(element("h4", "", "المصادر"));

  sources.forEach(source => {
    const item = element("div", "source-item");

    if (typeof source !== "object" || source === null) {
      item.append(element("p", "", source));
    } else {
      const title = safeText(source.title || source.publisher || "مصدر");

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

      if (source.publisher) {
        item.append(element("small", "", source.publisher));
      }
    }

    section.append(item);
  });

  container.append(section);
}

function renderAnalysis(data, target) {
  target.replaceChildren();

  const box = element("div", "analysis-box");

  box.append(
    element("h3", "analysis-heading", "✦ تقرير تبيّن التحليلي")
  );

  if (typeof data === "string") {
    box.append(element("p", "", data));
    target.append(box);
    return;
  }

  if (!data || typeof data !== "object") {
    box.append(
      element("p", "", "لم تصل نتيجة تحليل قابلة للعرض.")
    );
    target.append(box);
    return;
  }

  if (data.headline) {
    addTextSection(box, "عنوان التحليل", data.headline);
  }

  if (data.subtitle) {
    addTextSection(box, "التفاصيل", data.subtitle);
  }

  if (data.executive_summary) {
    addTextSection(box, "الملخص التنفيذي", data.executive_summary);
  }

  renderVerdict(box, data.verdict);

  renderObjectList(box, "الحقائق والأدلة", data.facts, [
    ["statement", "الحقيقة"],
    ["support", "الدليل"],
    ["source_ids", "أرقام المصادر"]
  ]);

  renderObjectList(box, "الأدلة المؤيدة", data.supporting_evidence, [
    ["point", "الدليل"],
    ["source_ids", "المصادر"]
  ]);

  renderObjectList(box, "الأدلة المعارضة", data.opposing_evidence, [
    ["point", "الدليل المعارض"],
    ["source_ids", "المصادر"]
  ]);

  addTextSection(box, "المعلومات غير المحسومة", data.unknowns);

  if (data.political_analysis) {
    const political = data.political_analysis;

    const section = element("section", "analysis-section");
    section.append(element("h4", "", "التحليل السياسي"));

    addTextSection(section, "الخلفية", political.background);

    renderObjectList(section, "الأطراف السياسية", political.actors, [
      ["actor", "الطرف"],
      ["role", "الدور"],
      ["interests", "المصالح"],
      ["position", "الموقف"]
    ]);

    addTextSection(section, "الدول المعنية", political.countries);
    addTextSection(section, "توازن القوى", political.power_dynamics);
    addTextSection(section, "التداعيات الاستراتيجية", political.strategic_implications);

    box.append(section);
  }

  if (data.economic_analysis) {
    const economic = data.economic_analysis;

    const section = element("section", "analysis-section");
    section.append(element("h4", "", "التحليل الاقتصادي"));

    addTextSection(section, "الأثر الاقتصادي", economic.impact);
    addTextSection(section, "الأسواق والقطاعات", economic.markets);
    addTextSection(section, "التجارة", economic.trade);
    addTextSection(section, "الآثار المالية", economic.financial_implications);

    box.append(section);
  }

  renderObjectList(box, "السيناريوهات المحتملة", data.scenarios, [
    ["name", "السيناريو"],
    ["description", "الوصف"],
    ["conditions", "الشروط"],
    ["indicators", "المؤشرات"],
    ["risks", "المخاطر"]
  ]);

  addTextSection(box, "الاعتراضات والتحديات", data.counterarguments);
  addTextSection(box, "الخلاصة", data.conclusion);

  renderSources(box, data.sources);

  const knownFields = [
    "status", "topic", "headline", "subtitle",
    "executive_summary", "verdict", "facts",
    "supporting_evidence", "opposing_evidence",
    "unknowns", "political_analysis",
    "economic_analysis", "scenarios",
    "counterarguments", "conclusion", "sources"
  ];

  const extraFields = Object.keys(data).filter(
    key => !knownFields.includes(key)
  );

  if (extraFields.length) {
    const details = document.createElement("details");
    details.append(element("summary", "", "بيانات إضافية"));

    const pre = element(
      "pre",
      "",
      JSON.stringify(
        Object.fromEntries(extraFields.map(key => [key, data[key]])),
        null,
        2
      )
    );

    details.append(pre);
    box.append(details);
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
    throw new Error("استجابة الخادم ليست بصيغة JSON صالحة.");
  }

  if (!response.ok) {
    throw new Error(
      data.error || data.message || "تعذر إكمال التحليل."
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
    result.textContent = "رابط المصدر غير صالح. استخدم رابطاً يبدأ بـ https:// أو http://";
    return;
  }

  isAnalyzing = true;

  if (button) {
    button.disabled = true;
    button.textContent = "جارٍ التحليل...";
  }

  result.replaceChildren(
    element("div", "analysis-box", "جارٍ فحص المعلومات وإعداد التقرير...")
  );

  try {
    const data = await requestAnalysis(claim, sourceUrl);
    renderAnalysis(data, result);

    result.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    result.textContent = "تعذر إكمال التحليل: " + error.message;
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
    target.textContent = "هناك عملية تحليل أخرى قيد التنفيذ.";
    return;
  }

  const title = articleTitle(article);
  const description = articleDescription(article);
  const url = safeUrl(article.url || article.link);
  const text = [title, description].filter(Boolean).join("\n\n");

  if (!text.trim()) {
    target.textContent = "لا توجد معلومات كافية لتحليل هذا الخبر.";
    return;
  }

  isAnalyzing = true;
  button.disabled = true;
  button.textContent = "جارٍ التحليل...";

  target.textContent = "يقوم تبيّن بفحص الخبر وإعداد التقرير...";

  try {
    const data = await requestAnalysis(text, url);
    renderAnalysis(data, target);

    target.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });

  } catch (error) {
    target.textContent = "تعذر تحليل الخبر: " + error.message;
  } finally {
    isAnalyzing = false;
    button.disabled = false;
    button.textContent = "✦ إعادة التحليل";
  }
}

function searchHistory() {
  const result = $("historyResult");

  if (!result) return;

  const query = $("historySearch")?.value.trim();
  const date = $("historyDate")?.value;

  if (!query && !date) {
    result.textContent = "أدخل تاريخاً أو موضوعاً للبحث.";
    return;
  }

  result.textContent =
    "الأرشيف التاريخي غير مربوط حالياً بقاعدة بيانات. " +
    "لم يتم إجراء بحث تاريخي فعلي.";
}

window.showView = showView;
window.setPrompt = setPrompt;
window.analyzeClaim = analyzeClaim;
window.searchHistory = searchHistory;
window.loadLatest = loadLatest;

document.addEventListener("DOMContentLoaded", () => {
  loadLatest();
});

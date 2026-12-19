
const API_URL = "https://tabayyun-api.elhaponyabdo66.workers.dev";

const $ = id => document.getElementById(id);

function safeText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function showView(id) {
  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("show");
  });

  const view = $(id);
  if (view) view.classList.add("show");

  window.scrollTo({ top: 0, behavior: "smooth" });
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

function createElement(tag, className, content) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (content !== undefined) element.textContent = safeText(content);

  return element;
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
    "اقتصاد", "اقتصادي", "نفط", "أسعار", "تجارة",
    "مالية", "مصرف", "بنك", "طاقة", "دولار",
    "economic", "economy", "oil", "market",
    "finance", "trade", "business"
  ];

  if (economicWords.some(word => text.includes(word))) {
    return "اقتصاد";
  }

  return "سياسة وأحداث";
}

function renderAnalysis(data, container) {
  container.replaceChildren();

  const heading = createElement("h3", "", "نتيجة التحليل");
  container.append(heading);

  if (typeof data === "string") {
    container.append(createElement("p", "", data));
    return;
  }

  if (!data || typeof data !== "object") {
    container.append(createElement("p", "", "لم تصل نتيجة قابلة للعرض."));
    return;
  }

  const preferredFields = [
    ["summary", "الملخص"],
    ["analysis", "التحليل"],
    ["claim", "الادعاء"],
    ["verdict", "النتيجة"],
    ["assessment", "التقييم"],
    ["evidence", "الأدلة"],
    ["sources", "المصادر"],
    ["context", "السياق"],
    ["limitations", "حدود التحقق"],
    ["conclusion", "الخلاصة"]
  ];

  const used = new Set();

  preferredFields.forEach(([key, label]) => {
    const value = data[key];

    if (value === undefined || value === null || value === "") return;

    used.add(key);

    const section = createElement("section", "analysis-section");
    section.append(createElement("h4", "", label));

    if (Array.isArray(value)) {
      const list = document.createElement("ul");

      value.forEach(item => {
        list.append(createElement("li", "", safeText(item)));
      });

      section.append(list);
    } else if (typeof value === "object") {
      section.append(
        createElement("pre", "", JSON.stringify(value, null, 2))
      );
    } else {
      section.append(createElement("p", "", value));
    }

    container.append(section);
  });

  const remaining = Object.keys(data).filter(key => !used.has(key));

  if (remaining.length) {
    const details = document.createElement("details");
    const summary = createElement("summary", "", "تفاصيل إضافية");

    const pre = createElement(
      "pre",
      "",
      JSON.stringify(
        Object.fromEntries(remaining.map(key => [key, data[key]])),
        null,
        2
      )
    );

    details.append(summary, pre);
    container.append(details);
  }
}

async function requestAnalysis(text, url = "") {
  const response = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text,
      url,
      language: "ar",
      mode: "political_economic"
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.message || "تعذر إكمال التحليل.");
  }

  return data;
}

async function analyzeClaim() {
  const claim = $("claim")?.value.trim();
  const sourceUrl = $("sourceUrl")?.value.trim() || "";
  const result = $("analysisResult");

  if (!result) return;

  if (!claim) {
    result.textContent = "يرجى إدخال الخبر أو التصريح أولاً.";
    return;
  }

  result.textContent = "جارٍ تحليل الخبر ومقارنة المعلومات...";

  try {
    const data = await requestAnalysis(claim, sourceUrl);
    renderAnalysis(data, result);
  } catch (error) {
    result.textContent = "تعذر الاتصال بمحرك التحليل: " + error.message;
  }
}

async function analyzeArticle(article, resultContainer, button) {
  const title = safeText(article.title || article.headline || article.name);
  const description = safeText(
    article.description || article.summary || ""
  );
  const url = safeUrl(article.url || article.link);

  const text = [title, description].filter(Boolean).join("\n\n");

  if (!text.trim()) {
    resultContainer.textContent = "لا توجد معلومات كافية لتحليل هذا الخبر.";
    return;
  }

  button.disabled = true;
  button.textContent = "جارٍ التحليل...";

  resultContainer.textContent = "يرجى الانتظار، يجري تحليل الخبر...";

  try {
    const data = await requestAnalysis(text, url);
    renderAnalysis(data, resultContainer);
    resultContainer.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  } catch (error) {
    resultContainer.textContent = "فشل التحليل: " + error.message;
  } finally {
    button.disabled = false;
    button.textContent = "إعادة تحليل الخبر";
  }
}

function renderArticle(article) {
  const card = createElement("article", "card");

  const category = classifyArticle(article);
  card.append(createElement("span", "meta", category));

  const title = createElement(
    "h3",
    "",
    article.title || article.headline || article.name || "خبر إخباري"
  );

  card.append(title);

  const imageUrl = safeUrl(article.image_url || article.image);

  if (imageUrl) {
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = safeText(article.title || "صورة الخبر");
    image.loading = "lazy";
    image.className = "news-image";

    image.addEventListener("error", () => image.remove());

    card.append(image);
  }

  const description = safeText(
    article.description || article.summary || ""
  );

  if (description) {
    card.append(createElement("p", "", description));
  }

  const metadata = createElement("div", "meta");

  const source = safeText(
    article.source || article.publisher || article.domain || ""
  );

  const date = safeText(
    article.publishedAt || article.published_at ||
    article.date || article.pubDate || ""
  );

  metadata.textContent = [source, date].filter(Boolean).join(" • ");

  if (metadata.textContent) card.append(metadata);

  const actions = createElement("div", "article-actions");

  const analyzeButton = createElement(
    "button",
    "analyze-article-btn",
    "حلّل هذا الخبر"
  );

  const result = createElement("div", "article-analysis");

  analyzeButton.addEventListener("click", () => {
    analyzeArticle(article, result, analyzeButton);
  });

  actions.append(analyzeButton);

  const link = safeUrl(article.url || article.link);

  if (link) {
    const anchor = createElement("a", "source-link", "قراءة المصدر");
    anchor.href = link;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    actions.append(anchor);
  }

  card.append(actions, result);

  return card;
}

async function loadLatest() {
  const containers = [
    $("homeEvents"),
    $("eventsList")
  ].filter(Boolean);

  if (!containers.length) return;

  containers.forEach(container => {
    container.textContent = "جارٍ تحميل الأحداث العالمية...";
  });

  try {
    const response = await fetch(`${API_URL}/latest`);

    if (!response.ok) {
      throw new Error("فشل جلب الأخبار. رمز الاستجابة: " + response.status);
    }

    const data = await response.json();

    const events = Array.isArray(data)
      ? data
      : data.articles || data.events || data.results || [];

    if (!Array.isArray(events) || !events.length) {
      containers.forEach(container => {
        container.textContent = "لا توجد أخبار متاحة حالياً.";
      });
      return;
    }

    containers.forEach(container => {
      container.replaceChildren();

      events.forEach(article => {
        container.append(renderArticle(article));
      });
    });

  } catch (error) {
    containers.forEach(container => {
      container.textContent = "تعذر تحميل الأخبار: " + error.message;
    });
  }
}

function searchHistory() {
  const result = $("historyResult");

  if (!result) return;

  result.textContent =
    "الأرشيف التاريخي غير مربوط حالياً. ستتم إضافته في مرحلة لاحقة.";
}

window.showView = showView;
window.analyzeClaim = analyzeClaim;
window.searchHistory = searchHistory;
window.loadLatest = loadLatest;

document.addEventListener("DOMContentLoaded", loadLatest);

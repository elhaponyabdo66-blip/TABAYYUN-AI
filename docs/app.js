
const API_URL = "https://tabayyun-api.elhaponyabdo66.workers.dev";

const $ = id => document.getElementById(id);

let latestArticles = [];
let isAnalyzing = false;

function safeText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return "";
  return String(value);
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

function showView(id) {
  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("show");
  });

  const view = $(id);
  if (view) view.classList.add("show");

  const composer = $("composerWrap");
  if (composer) {
    composer.style.display = id === "analysis" ? "block" : "none";
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setPrompt(text) {
  showView("analysis");
  const input = $("claim");
  if (!input) return;
  input.value = text;
  input.focus();
  resizeInput();
}

function toggleSource() {
  const area = $("sourceArea");
  if (!area) return;
  area.classList.toggle("show");
  if (area.classList.contains("show")) {
    $("sourceUrl")?.focus();
  }
}

function resizeInput() {
  const input = $("claim");
  if (!input) return;
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 160) + "px";
}

function newChat() {
  if (isAnalyzing) return;

  const messages = $("chatMessages");
  if (messages) messages.replaceChildren();

  const welcome = $("chatWelcome");
  if (welcome) welcome.style.display = "block";

  if ($("claim")) $("claim").value = "";
  if ($("sourceUrl")) $("sourceUrl").value = "";

  $("sourceArea")?.classList.remove("show");

  showView("analysis");
  $("claim")?.focus();
}

function addUserMessage(text) {
  const row = element("div", "message user");
  const body = element("div", "message-body");
  const bubble = element("div", "user-bubble", text);

  body.append(bubble);
  row.append(body);

  $("chatMessages")?.append(row);
  scrollToBottom();

  return row;
}

function addAssistantMessage() {
  const row = element("div", "message assistant");
  const avatar = element("div", "avatar", "✦");
  const body = element("div", "message-body");
  const name = element("div", "message-name", "تبيّن");
  const content = element("div", "assistant-content");

  body.append(name, content);
  row.append(avatar, body);

  $("chatMessages")?.append(row);
  return content;
}

function addTypingMessage() {
  const row = element("div", "message assistant");
  row.id = "typingMessage";

  const avatar = element("div", "avatar", "✦");
  const body = element("div", "message-body");
  const name = element("div", "message-name", "تبيّن");
  const typing = element("div", "typing");

  typing.append(
    document.createTextNode("يفحص المعلومات ويعد الإجابة "),
    element("span"),
    element("span"),
    element("span")
  );

  body.append(name, typing);
  row.append(avatar, body);
  $("chatMessages")?.append(row);

  scrollToBottom();
  return row;
}

function scrollToBottom() {
  setTimeout(() => {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth"
    });
  }, 80);
}

function addParagraph(container, text) {
  if (text === null || text === undefined || text === "") return;

  if (Array.isArray(text)) {
    const list = document.createElement("ul");

    text.forEach(item => {
      const value = typeof item === "object"
        ? item.statement || item.point || item.description || JSON.stringify(item)
        : item;

      list.append(element("li", "", value));
    });

    container.append(list);
    return;
  }

  if (typeof text === "object") {
    const pre = element("pre", "", JSON.stringify(text, null, 2));
    container.append(pre);
    return;
  }

  container.append(element("p", "", text));
}

function addSection(container, title, value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && !value.length)
  ) return;

  const section = element("section", "answer-section");
  section.append(element("h4", "", title));
  addParagraph(section, value);
  container.append(section);
}

function addObjectList(container, title, items, fields) {
  if (!Array.isArray(items) || !items.length) return;

  const section = element("section", "answer-section");
  section.append(element("h4", "", title));

  items.forEach(item => {
    const card = element("div", "answer-card");

    if (typeof item !== "object" || item === null) {
      addParagraph(card, item);
    } else {
      fields.forEach(([key, label]) => {
        if (item[key] === undefined || item[key] === null || item[key] === "") return;

        const line = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = label + ": ";
        line.append(strong);

        const value = item[key];

        if (Array.isArray(value)) {
          line.append(document.createTextNode(value.map(safeText).join("، ")));
        } else if (typeof value === "object") {
          line.append(document.createTextNode(JSON.stringify(value)));
        } else {
          line.append(document.createTextNode(safeText(value)));
        }

        card.append(line);
      });
    }

    if (card.childNodes.length) section.append(card);
  });

  container.append(section);
}

function addSources(container, sources) {
  if (!Array.isArray(sources) || !sources.length) return;

  const section = element("div", "source-list");
  section.append(element("h4", "", "المصادر التي استند إليها التحليل"));

  sources.forEach(source => {
    const item = element("div", "source-link");

    if (typeof source === "string") {
      item.append(element("span", "", source));
    } else if (source && typeof source === "object") {
      const title = safeText(
        source.title || source.headline || source.publisher || "مصدر إخباري"
      );

      const url = safeUrl(source.url || source.link);

      if (url) {
        const link = element("a", "", title);
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
      } else {
        item.append(element("span", "", title));
      }

      const metadata = [
        source.publisher || source.source,
        source.publishedAt || source.date || source.published_at
      ].filter(Boolean).join(" • ");

      if (metadata) {
        item.append(element("small", "", metadata));
      }

      if (source.description || source.summary) {
        item.append(element("small", "", source.description || source.summary));
      }
    }

    section.append(item);
  });

  container.append(section);
}

function getAnalysisObject(data) {
  if (!data || typeof data !== "object") return data;

  if (data.analysis && typeof data.analysis === "object") {
    if (data.analysis.report && typeof data.analysis.report === "object") {
      return data.analysis.report;
    }
    return data.analysis;
  }

  if (data.result && typeof data.result === "object") {
    return data.result;
  }

  if (data.report && typeof data.report === "object") {
    return data.report;
  }

  return data;
}

function renderAnalysis(data, target) {
  target.replaceChildren();

  if (typeof data === "string") {
    addParagraph(target, data);
    return;
  }

  const report = getAnalysisObject(data);

  if (!report || typeof report !== "object") {
    addParagraph(target, "لم تصل إجابة قابلة للعرض من الخادم.");
    return;
  }

  const headline = report.headline || report.title;
  const summary = report.executive_summary ||
    report.summary ||
    report.subtitle;

  if (headline) {
    const heading = element("h3", "", headline);
    target.append(heading);
  }

  if (summary) {
    addParagraph(target, summary);
  }

  if (report.verdict) {
    const verdict = report.verdict;
    const section = element("section", "answer-section");
    section.append(element("h4", "", "تقييم المعلومات"));

    const card = element("div", "answer-card");

    if (typeof verdict === "object") {
      if (verdict.label) {
        const label = element("strong", "", verdict.label);
        label.style.color = "var(--gold)";
        card.append(label);
      }

      addParagraph(card, verdict.explanation);

      if (verdict.limitations) {
        addParagraph(card, "حدود التحقق: " + verdict.limitations);
      }
    } else {
      addParagraph(card, verdict);
    }

    section.append(card);
    target.append(section);
  }

  addObjectList(target, "الحقائق والأدلة", report.facts, [
    ["statement", "المعلومة"],
    ["support", "الدليل"],
    ["source_ids", "المصادر"]
  ]);

  addObjectList(target, "الأدلة المؤيدة", report.supporting_evidence, [
    ["point", "الدليل"],
    ["source_ids", "المصادر"]
  ]);

  addObjectList(target, "الأدلة المعارضة", report.opposing_evidence, [
    ["point", "الدليل المعارض"],
    ["source_ids", "المصادر"]
  ]);

  addSection(target, "ما الذي لا نعرفه بعد؟", report.unknowns);

  if (report.political_analysis) {
    const political = report.political_analysis;

    addSection(target, "التحليل السياسي", political.background);
    addObjectList(target, "الأطراف المعنية", political.actors, [
      ["actor", "الطرف"],
      ["role", "الدور"],
      ["interests", "المصالح"],
      ["position", "الموقف"]
    ]);
    addSection(target, "الدول المعنية", political.countries);
    addSection(target, "توازن القوى", political.power_dynamics);
    addSection(target, "التداعيات الاستراتيجية", political.strategic_implications);
  }

  if (report.economic_analysis) {
    const economic = report.economic_analysis;

    addSection(target, "التحليل الاقتصادي", economic.impact);
    addSection(target, "الأسواق والقطاعات", economic.markets);
    addSection(target, "التجارة", economic.trade);
    addSection(target, "الآثار المالية", economic.financial_implications);
  }

  addObjectList(target, "السيناريوهات المحتملة", report.scenarios, [
    ["name", "السيناريو"],
    ["description", "التفاصيل"],
    ["conditions", "الشروط"],
    ["indicators", "المؤشرات"],
    ["risks", "المخاطر"]
  ]);

  addSection(target, "الاعتراضات والتحديات", report.counterarguments);
  addSection(target, "الخلاصة", report.conclusion);

  const sources = report.sources || data.sources || [];
  addSources(target, sources);

  if (!target.childNodes.length) {
    addParagraph(
      target,
      report.message || report.text || "وصل رد من الخادم، لكن تنسيق تفاصيله غير معروف."
    );
  }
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

  if (data && data.ok === false) {
    throw new Error(data.error || data.message || "لم ينجح التحليل.");
  }

  return data;
}

async function analyzeClaim() {
  if (isAnalyzing) return;

  const input = $("claim");
  const sourceInput = $("sourceUrl");

  const claim = input?.value.trim();
  const sourceUrl = sourceInput?.value.trim() || "";

  if (!claim) {
    input?.focus();
    return;
  }

  if (sourceUrl && !safeUrl(sourceUrl)) {
    alert("رابط المصدر غير صالح. استخدم رابطاً يبدأ بـ https:// أو http://");
    sourceInput?.focus();
    return;
  }

  showView("analysis");

  const welcome = $("chatWelcome");
  if (welcome) welcome.style.display = "none";

  addUserMessage(claim);

  input.value = "";
  resizeInput();

  isAnalyzing = true;

  const sendButton = $("sendButton");
  if (sendButton) sendButton.disabled = true;

  const typing = addTypingMessage();

  try {
    const data = await requestAnalysis(claim, sourceUrl);
    typing.remove();

    const answer = addAssistantMessage();
    renderAnalysis(data, answer);

    const tools = element("div", "message-tools");
    const copyButton = element("button", "tool-btn", "نسخ الإجابة");

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(answer.innerText);
        copyButton.textContent = "تم النسخ";
      } catch {
        copyButton.textContent = "تعذر النسخ";
      }
    });

    tools.append(copyButton);
    answer.append(tools);

  } catch (error) {
    typing.remove();

    const answer = addAssistantMessage();
    addParagraph(answer, "تعذر إكمال التحليل: " + error.message);

    const retry = element("button", "tool-btn", "إعادة المحاولة");
    retry.addEventListener("click", () => {
      input.value = claim;
      if (sourceInput) sourceInput.value = sourceUrl;
      analyzeClaim();
    });

    answer.append(retry);
  } finally {
    isAnalyzing = false;
    if (sendButton) sendButton.disabled = false;
    input?.focus();
    scrollToBottom();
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
    "اقتصاد", "اقتصادي", "نفط", "أسعار", "تجارة",
    "مالية", "مصرف", "بنك", "طاقة", "دولار",
    "استثمار", "سوق", "economic", "economy", "oil",
    "market", "finance", "trade", "energy"
  ];

  const libyaWords = ["ليبيا", "الليبي", "الليبية", "libya", "libyan"];

  if (libyaWords.some(word => text.includes(word))) return "ليبيا";
  if (economicWords.some(word => text.includes(word))) return "اقتصاد";
  return "سياسة وأحداث";
}

function articleTitle(article) {
  return safeText(
    article.title || article.headline || article.name || "خبر إخباري"
  );
}

function articleDescription(article) {
  return safeText(
    article.description || article.summary || article.subtitle || ""
  );
}

function renderArticle(article) {
  const card = element("article", "card");
  card.append(element("div", "news-meta", classifyArticle(article)));
  card.append(element("h3", "news-title", articleTitle(article)));

  const description = articleDescription(article);
  if (description) {
    card.append(element("p", "news-summary", description));
  }

  const metadata = [
    article.source || article.publisher || article.domain,
    article.publishedAt || article.published_at || article.date || article.pubDate
  ].filter(Boolean).join(" • ");

  if (metadata) card.append(element("div", "news-meta", metadata));

  const actions = element("div", "news-actions");

  const analyzeButton = element("button", "", "حلّل هذا الخبر");
  analyzeButton.addEventListener("click", () => {
    const title = articleTitle(article);
    const text = [title, description].filter(Boolean).join("\n\n");

    showView("analysis");
    $("claim").value = text;

    const url = safeUrl(article.url || article.link);
    if (url) {
      $("sourceUrl").value = url;
      $("sourceArea").classList.add("show");
    }

    analyzeClaim();
  });

  actions.append(analyzeButton);

  const url = safeUrl(article.url || article.link);
  if (url) {
    const link = element("a", "", "قراءة الخبر الأصلي");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    actions.append(link);
  }

  card.append(actions);
  return card;
}

async function loadLatest() {
  const container = $("eventsList");
  if (!container) return;

  container.replaceChildren(element("div", "empty", "جارٍ تحميل الأخبار..."));

  try {
    const response = await fetch(`${API_URL}/latest`, {
      headers: { "Accept": "application/json" }
    });

    if (!response.ok) {
      throw new Error("رمز الاستجابة: " + response.status);
    }

    const data = await response.json();

    const articles = Array.isArray(data)
      ? data
      : data.articles ||
        data.events ||
        data.results ||
        data.news ||
        [];

    if (!Array.isArray(articles) || !articles.length) {
      container.replaceChildren(
        element("div", "empty", "لا توجد أخبار متاحة حالياً.")
      );
      return;
    }

    latestArticles = articles;
    container.replaceChildren();

    articles.forEach(article => {
      container.append(renderArticle(article));
    });

  } catch (error) {
    container.replaceChildren(
      element("div", "empty", "تعذر تحميل الأخبار: " + error.message)
    );
  }
}

function searchHistory() {
  const query = $("historySearch")?.value.trim();
  const date = $("historyDate")?.value;
  const result = $("historyResult");

  if (!query && !date) {
    result.textContent = "أدخل تاريخاً أو موضوعاً للبحث.";
    return;
  }

  result.textContent =
    "الأرشيف التاريخي غير مربوط حالياً بقاعدة بيانات. لم يتم إجراء بحث تاريخي فعلي.";
}

document.addEventListener("DOMContentLoaded", () => {
  const input = $("claim");

  if (input) {
    input.addEventListener("input", resizeInput);

    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        analyzeClaim();
      }
    });
  }

  loadLatest();
});

window.showView = showView;
window.setPrompt = setPrompt;
window.analyzeClaim = analyzeClaim;
window.loadLatest = loadLatest;
window.newChat = newChat;
window.toggleSource = toggleSource;
window.searchHistory = searchHistory;

const API_URL = "https://tabayyun-api.elhaponyabdo66.workers.dev";

const $ = id => document.getElementById(id);
let isAnalyzing = false;

function safeUrl(value) {
  try {
    const url = new URL(String(value));
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {}
  return "";
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function linkTo(href, text) {
  const url = safeUrl(href);
  if (!url) return element("span", "", text);
  const link = element("a", "", text);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

const formatDate = value =>
  value ? new Date(value).toLocaleDateString("ar-EG", { dateStyle: "medium" }) : "";

/* ---------- التنقل ---------- */

function showView(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("show"));
  $(id)?.classList.add("show");
  const composer = $("composerWrap");
  if (composer) composer.style.display = id === "analysis" ? "block" : "none";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resizeInput() {
  const input = $("claim");
  if (!input) return;
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 160) + "px";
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
  if (area.classList.contains("show")) $("sourceUrl")?.focus();
}

function newChat() {
  if (isAnalyzing) return;
  $("chatMessages")?.replaceChildren();
  if ($("chatWelcome")) $("chatWelcome").style.display = "block";
  if ($("claim")) $("claim").value = "";
  if ($("sourceUrl")) $("sourceUrl").value = "";
  $("sourceArea")?.classList.remove("show");
  showView("analysis");
  $("claim")?.focus();
}

/* ---------- المحادثة ---------- */

function scrollToBottom() {
  setTimeout(() => window.scrollTo({
    top: document.body.scrollHeight, behavior: "smooth"
  }), 80);
}

function addUserMessage(text) {
  const row = element("div", "message user");
  const body = element("div", "message-body");
  body.append(element("div", "user-bubble", text));
  row.append(body);
  $("chatMessages")?.append(row);
  scrollToBottom();
}

function addAssistantMessage() {
  const row = element("div", "message assistant");
  const body = element("div", "message-body");
  const content = element("div", "assistant-content");
  body.append(element("div", "message-name", "تبيّن"), content);
  row.append(element("div", "avatar", "✦"), body);
  $("chatMessages")?.append(row);
  return { row, content };
}

function addTypingMessage() {
  const { row, content } = addAssistantMessage();
  const typing = element("div", "typing", "يجمع المصادر ويفحص الأدلة ");
  typing.append(element("span"), element("span"), element("span"));
  content.append(typing);
  scrollToBottom();
  return row;
}

/* ---------- عرض التقرير ---------- */

function section(target, title, cards) {
  if (!cards.length) return;
  const node = element("section", "answer-section");
  node.append(element("h4", "", title), ...cards);
  target.append(node);
}

function card(...children) {
  const node = element("div", "answer-card");
  node.append(...children.filter(Boolean));
  return node;
}

const line = (label, value) =>
  value ? element("p", "", `${label}: ${value}`) : null;

const STANCES = {
  supports: "يؤيد",
  contradicts: "ينفي",
  misleading_context: "يكشف تحريف السياق",
  outdated: "يبيّن أن الخبر قديم"
};

function claimCard(claim) {
  const verdict = element("strong", "", claim.verdict);
  verdict.style.color = "var(--gold)";

  const evidence = (claim.evidence || []).map(e => {
    const item = element("div", "source-link");
    item.append(
      element("p", "", `${STANCES[e.stance] || e.stance}: «${e.quote}»`),
      linkTo(e.url, e.publisher),
      element("small", "", [e.official ? "مصدر رسمي" : "", formatDate(e.date)]
        .filter(Boolean).join(" • "))
    );
    return item;
  });

  return card(
    element("p", "", claim.claim),
    verdict,
    line("درجة الثقة", claim.confidence),
    element("p", "", `ناشرون مؤيدون: ${claim.supportingPublishers || 0} • ` +
      `ناشرون نافون: ${claim.contradictingPublishers || 0}`),
    ...evidence
  );
}

function sourceList(target, title, sources) {
  if (!sources?.length) return;
  const list = element("div", "source-list");
  list.append(element("h4", "", title));
  sources.forEach(source => {
    const item = element("div", "source-link");
    item.append(
      linkTo(source.url, `[${source.id}] ${source.title}`),
      element("small", "", [source.publisher, formatDate(source.date)]
        .filter(Boolean).join(" • "))
    );
    list.append(item);
  });
  target.append(list);
}

function renderAnalysis(data, target) {
  target.replaceChildren();
  const ids = item => line("المصادر", item.sourceIds?.join("، "));

  if (data.verdict) target.append(element("h3", "", "النتيجة: " + data.verdict));
  if (data.note) target.append(element("p", "", data.note));

  const article = data.article;
  if (article) {
    target.append(element("h3", "", article.headline), element("p", "", article.lede));
    article.sections.forEach(s => {
      const node = element("section", "answer-section");
      node.append(element("h4", "", s.heading), ...s.paragraphs.map(p =>
        element("p", "", `${p.text} [${p.sourceIds.join("، ")}]`)));
      target.append(node);
    });
  }

  section(target, "الادعاءات والأدلة", (data.claims || []).map(claimCard));
  section(target, "العوامل المفسرة", (data.drivers || []).map(d =>
    card(element("p", "", d.text), ids(d))));
  section(target, "مقارنات تاريخية", (data.historical || []).map(h =>
    card(element("strong", "", h.case), line("أوجه الشبه", h.similarities),
      line("أوجه الاختلاف", h.differences), ids(h))));
  section(target, "السيناريوهات المحتملة", (data.scenarios || []).map(s =>
    card(element("p", "", s.scenario), line("مؤشرات المراقبة", s.watchFor), ids(s))));
  section(target, "ما لم تحسمه المصادر", (data.unknowns || []).map(u =>
    element("p", "", u)));

  sourceList(target, "المصادر الحالية التي فُحصت", data.sources?.current);
  sourceList(target, "المصادر التاريخية", data.sources?.historical);

  const failed = (data.audit?.providers || []).filter(p => !p.ok || !p.count);
  if (failed.length) {
    target.append(element("p", "", "مزودون لم يعيدوا نتائج: " +
      failed.map(p => p.provider).join("، ")));
  }

  if (data.method) target.append(element("small", "", data.method));
}

/* ---------- الطلبات ---------- */

async function requestAnalysis(payload) {
  const response = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("استجابة الخادم ليست بصيغة JSON صالحة.");
  }
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "تعذر إكمال التحليل.");
  }
  return data;
}

async function analyzeClaim() {
  if (isAnalyzing) return;
  const input = $("claim");
  let claim = input?.value.trim() || "";
  let url = $("sourceUrl")?.value.trim() || "";

  // رابط ملصق وحده في خانة النص يُعامل كرابط خبر
  if (/^https?:\/\/\S+$/i.test(claim)) {
    url = claim;
    claim = "";
  }

  if (!claim && !url) {
    input?.focus();
    return;
  }
  if (url && !safeUrl(url)) {
    alert("رابط المصدر غير صالح. استخدم رابطاً يبدأ بـ https:// أو http://");
    return;
  }

  showView("analysis");
  if ($("chatWelcome")) $("chatWelcome").style.display = "none";
  addUserMessage(claim || url);

  isAnalyzing = true;
  if ($("sendButton")) $("sendButton").disabled = true;
  if (input) input.value = "";
  if ($("sourceUrl")) $("sourceUrl").value = "";
  resizeInput();

  const typing = addTypingMessage();
  try {
    // الخادم يقرأ الرابط فقط إذا لم يُرسل نص
    const data = await requestAnalysis(claim ? { text: claim } : { url });
    typing.remove();
    const { content } = addAssistantMessage();
    renderAnalysis(data, content);

    const copy = element("button", "tool-btn", "نسخ الإجابة");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(content.innerText);
        copy.textContent = "تم النسخ";
      } catch {
        copy.textContent = "تعذر النسخ";
      }
    });
    const tools = element("div", "message-tools");
    tools.append(copy);
    content.append(tools);
  } catch (error) {
    typing.remove();
    const { content } = addAssistantMessage();
    content.append(element("p", "", "تعذر إكمال التحليل: " + error.message));
    const retry = element("button", "tool-btn", "إعادة المحاولة");
    retry.addEventListener("click", () => {
      input.value = claim || url;
      analyzeClaim();
    });
    content.append(retry);
  } finally {
    isAnalyzing = false;
    if ($("sendButton")) $("sendButton").disabled = false;
    scrollToBottom();
  }
}

/* ---------- آخر الأخبار ---------- */

function classifyArticle(article) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  if (/ليبيا|الليبي|libya/.test(text)) return "ليبيا";
  if (/اقتصاد|نفط|أسعار|تجارة|مصرف|بنك|طاقة|econom|\boil\b|market|trade/.test(text)) {
    return "اقتصاد";
  }
  return "سياسة وأحداث";
}

function renderArticle(article) {
  const node = element("article", "card");
  node.append(
    element("div", "news-meta", classifyArticle(article)),
    element("h3", "news-title", article.title)
  );
  if (article.summary) node.append(element("p", "news-summary", article.summary));
  node.append(element("div", "news-meta",
    [article.publisher, formatDate(article.date)].filter(Boolean).join(" • ")));

  const analyze = element("button", "", "حلّل هذا الخبر");
  analyze.addEventListener("click", () => {
    if (isAnalyzing) return;
    setPrompt([article.title, article.summary].filter(Boolean).join("\n\n"));
    analyzeClaim();
  });

  const actions = element("div", "news-actions");
  actions.append(analyze);
  if (safeUrl(article.url)) actions.append(linkTo(article.url, "قراءة الخبر الأصلي"));
  node.append(actions);
  return node;
}

async function loadLatest() {
  const container = $("eventsList");
  if (!container) return;
  const message = text => container.replaceChildren(element("div", "empty", text));
  message("جارٍ تحميل الأخبار...");
  try {
    const response = await fetch(`${API_URL}/latest`);
    if (!response.ok) throw new Error("رمز الاستجابة: " + response.status);
    const { items = [] } = await response.json();
    if (!items.length) return message("لا توجد أخبار متاحة حالياً.");
    container.replaceChildren(...items.map(renderArticle));
  } catch (error) {
    message("تعذر تحميل الأخبار: " + error.message);
  }
}

function searchHistory() {
  const result = $("historyResult");
  if (!result) return;
  const has = $("historySearch")?.value.trim() || $("historyDate")?.value;
  result.textContent = has
    ? "الأرشيف التاريخي غير مربوط بعد. لم يُجرَ بحث فعلي."
    : "أدخل تاريخاً أو موضوعاً للبحث.";
}

document.addEventListener("DOMContentLoaded", () => {
  const input = $("claim");
  input?.addEventListener("input", resizeInput);
  input?.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      analyzeClaim();
    }
  });
  loadLatest();
});

Object.assign(window, {
  showView, setPrompt, analyzeClaim, loadLatest,
  newChat, toggleSource, searchHistory
});

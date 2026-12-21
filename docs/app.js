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

/* ---------- أيقونة التطبيق ---------- */
(() => {
  const small = "data:image/png;base64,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";
  const large = "data:image/png;base64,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";
  const site = new URL("./", location.href).href;
  const manifest = {
    name: "تبيّن | TABAYYUN AI", short_name: "تبيّن", lang: "ar", dir: "rtl",
    start_url: site, scope: site, display: "standalone",
    background_color: "#0b1426", theme_color: "#0b1426",
    icons: [
      { src: small, sizes: "192x192", type: "image/png" },
      { src: large, sizes: "512x512", type: "image/png" }
    ]
  };
  const add = (rel, href) =>
    document.head.append(Object.assign(document.createElement("link"), { rel, href }));
  add("icon", small);
  add("apple-touch-icon", small);
  add("manifest", "data:application/manifest+json," +
    encodeURIComponent(JSON.stringify(manifest)));
})();

/* ---------- زر المشاركة ---------- */
(() => {
  const box = document.querySelector(".header-actions");
  if (!box) return;
  const button = document.createElement("button");
  button.className = "header-btn";
  button.title = "مشاركة التطبيق";
  button.setAttribute("aria-label", "مشاركة التطبيق");
  button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>';
  button.onclick = async () => {
    const url = new URL("./", location.href).href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "تبيّن", text: "جرّب تبيّن للتحقق من الأخبار", url });
      } else {
        await navigator.clipboard.writeText(url);
        alert("تم نسخ الرابط");
      }
    } catch {}
  };
  box.append(button);
})();

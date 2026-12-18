
const API_URL = "https://tabayyun-api.elhaponyabdo66.workers.dev";

const $ = id => document.getElementById(id);

function showView(id) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("show"));
  const view = $(id);
  if (view) view.classList.add("show");
  window.scrollTo({top:0,behavior:"smooth"});
}

function safeText(value) {
  return String(value ?? "");
}

async function loadLatest() {
  const containers = [$("homeEvents"), $("eventsList")].filter(Boolean);

  containers.forEach(el => {
    el.textContent = "جارٍ تحميل الأحداث العالمية...";
  });

  try {
    const response = await fetch(`${API_URL}/latest`);
    if (!response.ok) throw new Error("فشل جلب الأحداث");

    const data = await response.json();

    const events = Array.isArray(data)
      ? data
      : data.events || data.results || data.articles || [];

    if (!events.length) {
      containers.forEach(el => {
        el.textContent = "لا توجد أحداث متاحة حاليًا.";
      });
      return;
    }

    containers.forEach(container => {
      container.replaceChildren();

      events.forEach(event => {
        const card = document.createElement("article");
        card.className = "card";

        const title = document.createElement("h3");
        title.textContent = safeText(
          event.title || event.name || event.headline || "حدث إخباري"
        );

        const description = document.createElement("p");
        description.textContent = safeText(
          event.description || event.summary || event.source || "لا يتوفر ملخص."
        );

        const date = document.createElement("div");
        date.className = "meta";
        date.textContent = safeText(event.publishedAt || event.date || "");

        card.append(title, description, date);

        const link = event.url || event.link;
        if (link) {
          try {
            const parsed = new URL(link);
            if (parsed.protocol === "https:" || parsed.protocol === "http:") {
              const a = document.createElement("a");
              a.href = parsed.href;
              a.target = "_blank";
              a.rel = "noopener noreferrer";
              a.textContent = "قراءة المصدر";
              card.append(a);
            }
          } catch {}
        }

        container.append(card);
      });
    });

  } catch (error) {
    containers.forEach(el => {
      el.textContent = "تعذر تحميل الأحداث: " + error.message;
    });
  }
}

async function analyzeClaim() {
  const claim = $("claim")?.value.trim();
  const sourceUrl = $("sourceUrl")?.value.trim();
  const result = $("analysisResult");

  if (!claim) {
    result.textContent = "يرجى إدخال الخبر أو التصريح أولاً.";
    return;
  }

  result.textContent = "جارٍ التحقق والتحليل...";

  try {
    const response = await fetch(`${API_URL}/analyze`, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        text: claim,
        url: sourceUrl,
        language: "ar",
        mode: "political_economic"
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "تعذر إكمال التحليل.");
    }

    result.textContent = typeof data === "string"
      ? data
      : JSON.stringify(data, null, 2);

  } catch (error) {
    result.textContent = "تعذر الاتصال بمحرك التحليل: " + error.message;
  }
}

function searchHistory() {
  $("historyResult").textContent =
    "سيتم ربط الأرشيف التاريخي بقاعدة البيانات في المرحلة القادمة.";
}

window.showView = showView;
window.analyzeClaim = analyzeClaim;
window.searchHistory = searchHistory;

document.addEventListener("DOMContentLoaded", loadLatest);

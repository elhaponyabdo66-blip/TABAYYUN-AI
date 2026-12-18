
const API_URL = "https://tabayyun-api.elhaponyabdo66.workers.dev";

const $ = (id) => document.getElementById(id);

function showView(id) {
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.remove("show");
  });

  const target = $(id);
  if (target) target.classList.add("show");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function analyzeClaim() {
  const claim = $("claim")?.value.trim();
  const sourceUrl = $("sourceUrl")?.value.trim();
  const result = $("analysisResult");

  if (!claim) {
    result.textContent = "يرجى إدخال الخبر أو التصريح أولاً.";
    return;
  }

  result.textContent = "جارٍ إرسال الادعاء للتحليل والتحقق...";

  try {
    const response = await fetch(`${API_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

    result.textContent =
      typeof data === "string"
        ? data
        : JSON.stringify(data, null, 2);

  } catch (error) {
    result.textContent =
      "تعذر الاتصال بمحرك التحليل: " + error.message;
  }
}

function searchHistory() {
  const date = $("historyDate")?.value;
  const query = $("historySearch")?.value.trim();

  $("historyResult").textContent =
    "الأرشيف التاريخي لم يُربط بقاعدة البيانات بعد. " +
    "التاريخ: " + (date || "غير محدد") +
    " | البحث: " + (query || "غير محدد");
}

window.showView = showView;
window.analyzeClaim = analyzeClaim;
window.searchHistory = searchHistory;

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "GEMINI_API_KEY ortam değişkeni bulunamadı." }),
      };
    }

    const body = JSON.parse(event.body || "{}");
    const rawImage = body.image || body.imageBase64 || body.dataUrl || "";
    const mimeType = body.mimeType || "image/jpeg";
    const mode = body.mode || "milk";

    if (!rawImage) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Fotoğraf verisi (image) alınamadı." }),
      };
    }

    const base64Data = rawImage.includes(",") ? rawImage.split(",")[1] : rawImage;

    const prompt =
      mode === "espresso"
        ? `Bu bir espresso kalibrasyon fotoğrafıdır (tartı, süre veya shot). Görselde okuyabiliyorsan SADECE şu JSON formatında yanıt ver:
{"dose": sayı veya null, "yield": sayı veya null, "time": sayı veya null, "note": "kısa Türkçe gözlem"}`
        : `Bu bir süt & krema kalibrasyon fotoğrafıdır (tartı veya termometre). Görselde okuyabiliyorsan SADECE şu JSON formatında yanıt ver:
{"temp": sayı veya null, "totalMilk": sayı veya null, "leftoverMilk": sayı veya null, "note": "kısa Türkçe gözlem"}`;

    // 1. Önce API anahtarının erişebildiği güncel generateContent destekli modelleri çek
    let modelsToTry = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        const available = (listData.models || [])
          .filter(
            (m) =>
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes("generateContent") &&
              m.name.includes("flash")
          )
          .map((m) => m.name.replace("models/", ""));

        if (available.length > 0) {
          // Önce lite/flash güncel modelleri dene
          modelsToTry = [...new Set([...modelsToTry.filter((x) => available.includes(x)), ...available])].slice(0, 5);
        }
      }
    } catch {}

    let lastError = "Gemini API yoğun, yanıt alınamadı.";

    for (const model of modelsToTry) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              response_mime_type: "application/json",
            },
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        let parsed = {};
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = { note: text };
        }
        return {
          statusCode: 200,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...parsed, model }),
        };
      }

      lastError = data?.error?.message || lastError;

      if (![404, 429, 500, 503].includes(response.status)) {
        return {
          statusCode: response.status,
          body: JSON.stringify({ error: lastError }),
        };
      }
    }

    return {
      statusCode: 503,
      body: JSON.stringify({ error: lastError }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Analiz başarısız",
        detail: err.message,
      }),
    };
  }
}

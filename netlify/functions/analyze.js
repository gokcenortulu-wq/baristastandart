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

    // Eğer data:image/...;base64, ön eki varsa temizle
    const base64Data = rawImage.includes(",") ? rawImage.split(",")[1] : rawImage;

    const prompt =
      mode === "espresso"
        ? `Bu bir espresso kalibrasyon fotoğrafıdır (tartı, süre veya shot). Görselde okuyabiliyorsan SADECE şu JSON formatında yanıt ver:
{"dose": sayı veya null, "yield": sayı veya null, "time": sayı veya null, "note": "kısa Türkçe gözlem"}`
        : `Bu bir süt & krema kalibrasyon fotoğrafıdır (tartı veya termometre). Görselde okuyabiliyorsan SADECE şu JSON formatında yanıt ver:
{"temp": sayı veya null, "totalMilk": sayı veya null, "leftoverMilk": sayı veya null, "note": "kısa Türkçe gözlem"}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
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

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: data?.error?.message || "Gemini API hatası",
        }),
      };
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { note: text };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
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

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { imageBase64, mode } = JSON.parse(event.body || "{}");
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "GEMINI_API_KEY tanımlı değil." })
      };
    }

    const base64Data = imageBase64.includes(",")
      ? imageBase64.split(",")[1]
      : imageBase64;

    const prompt = mode === "milk"
      ? `Bu bir kahve barı fotoğrafıdır. Varsa tartıdaki gramajı (grams), termometredeki sıcaklığı (temp) ve bardaktaki/pottaki süt köpüğü kalitesini (foam: "İnce", "İdeal" veya "Kalın") tespit et. Okunamayan değerlere null ver. Sadece şu JSON formatında yanıt ver: {"grams": number|null, "temp": number|null, "foam": "İnce"|"İdeal"|"Kalın"|null, "note": "kısa Türkçe değerlendirme"}`
      : `Bu bir espresso kalibrasyon fotoğrafıdır. Varsa tartıdaki çıktı gramajını (yield) ve kronometredeki süreyi (time) oku. Okunamayan değerlere null ver. Sadece şu JSON formatında yanıt ver: {"yield": number|null, "time": number|null, "note": "kısa Türkçe değerlendirme"}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: "image/jpeg",
                  data: base64Data
                }
              }
            ]
          }],
          generationConfig: {
            response_mime_type: "application/json"
          }
        })
      }
    );

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: text
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Analiz başarısız", detail: err.message })
    };
  }
}

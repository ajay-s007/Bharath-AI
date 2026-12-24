const OPENAI_URL = "https://api.openai.com/v1/responses";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

function cleanText(value) {
  return typeof value === "string" ? value.trim().slice(0, 20000) : "";
}

function toOpenAIInput(messages) {
  return messages.slice(-20).map((message) => {
    const content = [];
    if (message.text) content.push({ type: "input_text", text: message.text });
    if (message.image && typeof message.image === "string" && message.image.startsWith("data:image/")) {
      content.push({ type: "input_image", image_url: message.image });
    }
    return { role: message.role === "assistant" ? "assistant" : "user", content };
  });
}

function toGeminiContents(messages) {
  return messages.slice(-20).map((message) => {
    const parts = [];
    if (message.text) parts.push({ text: message.text });
    if (message.image && typeof message.image === "string" && message.image.startsWith("data:image/")) {
      const match = message.image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (match) parts.push({ inline_data: { mime_type: match[1], data: match[2] } });
    }
    return { role: message.role === "assistant" ? "model" : "user", parts };
  }).filter((item) => item.parts.length);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { provider, messages } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Please send at least one message." });
    }

    const safeMessages = messages.slice(-20).map((m) => ({
      role: m?.role === "assistant" ? "assistant" : "user",
      text: cleanText(m?.text),
      image: typeof m?.image === "string" ? m.image : null
    }));

    let answer = "";

    if (provider === "openai") {
      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({ error: "OpenAI API key is missing. Add OPENAI_API_KEY in Vercel Environment Variables." });
      }

      const response = await fetch(OPENAI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          instructions: "You are Bharath AI, a helpful, accurate assistant. Reply in the language used by the user. Be clear and respectful.",
          input: toOpenAIInput(safeMessages),
          max_output_tokens: 1200
        })
      });

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data?.error?.message || "OpenAI request failed." });
      }
      answer = (data.output || [])
        .flatMap((item) => item.content || [])
        .filter((item) => item.type === "output_text")
        .map((item) => item.text)
        .join("\n")
        .trim();
    } else if (provider === "gemini") {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "Gemini API key is missing. Add GEMINI_API_KEY in Vercel Environment Variables." });
      }

      const response = await fetch(`${GEMINI_BASE}/gemini-2.5-flash:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: "You are Bharath AI, a helpful, accurate assistant. Reply in the language used by the user. Be clear and respectful." }]
          },
          contents: toGeminiContents(safeMessages),
          generationConfig: { maxOutputTokens: 1200, temperature: 0.7 }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ error: data?.error?.message || "Gemini request failed." });
      }
      answer = (data.candidates?.[0]?.content?.parts || [])
        .map((part) => part.text || "")
        .join("")
        .trim();
    } else {
      return res.status(400).json({ error: "Choose either ChatGPT or Gemini." });
    }

    if (!answer) return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
    return res.status(200).json({ answer });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Unexpected server error." });
  }
}
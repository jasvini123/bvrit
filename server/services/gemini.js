const API_BASE = "https://generativelanguage.googleapis.com/v1beta2";

async function getFetch() {
  if (typeof globalThis.fetch === "function") return globalThis.fetch.bind(globalThis);
  try {
    const mod = await import("node-fetch");
    return mod.default || mod;
  } catch (err) {
    throw new Error(
      "Fetch API is not available. Use Node 18+ or install node-fetch (npm install node-fetch)"
    );
  }
}

export async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "models/gemini-1.5-mini";

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not set in env");
  }

  const url = `${API_BASE}/${model}:generateText`;
  const body = {
    prompt: {
      text: prompt
    },
    maxOutputTokens: 800
  };

  const fetchFn = await getFetch();
  const res = await fetchFn(url + `?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini API error: ${res.status} ${txt}`);
  }

  const data = await res.json();
  // Google GenAI returns candidates with output
  const candidate = data?.candidates?.[0]?.output || data?.candidates?.[0]?.content?.[0]?.text;
  if (!candidate) {
    // fallback to top-level text
    return data?.output?.[0]?.content?.map((c) => c.text).join("") || JSON.stringify(data);
  }
  return candidate;
}

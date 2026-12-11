const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const HOST = "127.0.0.1";
const MAX_BODY_BYTES = 64 * 1024;
const MAX_PROMPT_CHARS = 4000;
const MAX_CONTEXT_MESSAGES = 12;
const ENV_FILE = path.join(__dirname, ".env");

const loadEnvironmentFile = () => {
  if (!fs.existsSync(ENV_FILE)) return;
  const contents = fs.readFileSync(ENV_FILE, "utf8");
  contents.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const assignment = trimmed.startsWith("export ") ? trimmed.slice(7) : trimmed;
    const separator = assignment.indexOf("=");
    if (separator < 1) return;
    const key = assignment.slice(0, separator).trim();
    let value = assignment.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  });
};

loadEnvironmentFile();

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const getApiKey = () => String(process.env.GEMINI_API_KEY || "").trim();
const isGeminiConfigured = () => getApiKey().length > 0;
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8"
};
const staticFiles = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/style.css", "style.css"],
  ["/app.js", "app.js"]
]);
const requestTimes = new Map();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const setSecurityHeaders = (response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "same-origin");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Cache-Control", "no-store");
};

const sendJson = (response, status, value) => {
  setSecurityHeaders(response);
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(value));
};

const readJsonBody = (request) => new Promise((resolve, reject) => {
  const chunks = [];
  let totalBytes = 0;
  let tooLarge = false;

  request.on("data", (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      tooLarge = true;
      chunks.length = 0;
      return;
    }
    chunks.push(chunk);
  });

  request.on("end", () => {
    if (tooLarge) return reject(new HttpError(413, "This message is too large. Shorten it and try again."));
    try {
      resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    } catch {
      reject(new HttpError(400, "The request body must be valid JSON."));
    }
  });

  request.on("error", reject);
});

const validateChatRequest = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Send a message to start a conversation.");
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) throw new HttpError(400, "Type a message before sending.");
  if (message.length > MAX_PROMPT_CHARS) {
    throw new HttpError(400, `Keep messages under ${MAX_PROMPT_CHARS} characters.`);
  }

  const history = Array.isArray(body.history) ? body.history.slice(-MAX_CONTEXT_MESSAGES) : [];
  const safeHistory = history.map((item) => {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.text !== "string") {
      throw new HttpError(400, "The conversation history is invalid. Start a new chat and try again.");
    }
    const text = item.text.trim();
    if (!text || text.length > MAX_PROMPT_CHARS) {
      throw new HttpError(400, "A previous message is too long to include. Start a new chat and try again.");
    }
    return { role: item.role, text };
  });

  return { message, history: safeHistory };
};

const allowChatRequest = (request) => {
  const now = Date.now();
  const clientAddress = request.socket.remoteAddress || "local";
  const recent = (requestTimes.get(clientAddress) || []).filter((timestamp) => now - timestamp < 60000);
  if (recent.length >= 20) return false;
  recent.push(now);
  requestTimes.set(clientAddress, recent);
  return true;
};

const requestGemini = async ({ message, history }) => {
  const contents = history.map((item) => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.text }]
  }));
  contents.push({ role: "user", parts: [{ text: message }] });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  let response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": getApiKey()
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are the Campus Connect Student Assistant. Answer academic and technical questions about Java, Python, C, data structures and algorithms, and web development in clear beginner-friendly language. Explain programming errors by identifying likely causes and giving safe, practical debugging steps. Suggest realistic student project ideas when asked. Be accurate, state uncertainty when needed, and do not claim to have inspected files or run code unless the user supplied that information. Never ask for passwords, API keys, or other private information."
          }]
        },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 1200 }
      }),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    let upstreamError = {};
    try {
      upstreamError = await response.json();
    } catch {
      upstreamError = {};
    }
    const upstreamCode = String(upstreamError.error?.status || "");
    const upstreamMessage = String(upstreamError.error?.message || "")
      .replaceAll(getApiKey(), "[redacted]")
      .slice(0, 300);
    console.error(`Gemini request failed with HTTP ${response.status}${upstreamCode ? ` (${upstreamCode})` : ""}${upstreamMessage ? `: ${upstreamMessage}` : ""}.`);
    if ([400, 401, 403].includes(response.status)) {
      throw new HttpError(502, "Gemini rejected the API key or project permissions. Check the key in .env and confirm the Gemini API is enabled for its project.");
    }
    if (response.status === 404) {
      throw new HttpError(502, "The configured Gemini model was not found. Check GEMINI_MODEL in .env.");
    }
    if (response.status === 429) {
      throw new HttpError(503, "Gemini is rate-limiting requests or the project quota is exhausted. Wait a little and try again.");
    }
    if (response.status === 503) {
      throw new HttpError(503, "Gemini is temporarily unavailable. Wait a minute and try again; if it continues, check model availability and the project’s Gemini API status.");
    }
    throw new HttpError(502, "Gemini could not answer right now. Check the API key and service status, then try again.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new HttpError(502, "Gemini returned an unreadable response. Please try again.");
  }
  const candidates = Array.isArray(result.candidates) ? result.candidates : [];
  const reply = candidates
    .flatMap((candidate) => Array.isArray(candidate.content?.parts) ? candidate.content.parts : [])
    .map((part) => typeof part.text === "string" ? part.text : "")
    .join("")
    .trim();
  if (!reply) {
    throw new HttpError(502, "Gemini did not return an answer. Try rephrasing your question.");
  }
  return reply;
};

const serveStaticFile = (pathname, response) => {
  const fileName = staticFiles.get(pathname);
  if (!fileName) return sendJson(response, 404, { error: "Page not found." });
  const filePath = path.join(__dirname, fileName);
  fs.readFile(filePath, (error, contents) => {
    if (error) {
      console.error(`Could not read the app file ${fileName}:`, error.message);
      return sendJson(response, 500, { error: "The Campus Connect page could not be loaded." });
    }
    setSecurityHeaders(response);
    response.writeHead(200, { "Content-Type": mimeTypes[path.extname(fileName)] || "application/octet-stream" });
    response.end(contents);
  });
};

const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, `http://${HOST}`).pathname;
  if (pathname === "/api/status") {
    if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET for service status." });
    return sendJson(response, 200, isGeminiConfigured()
      ? { mode: "gemini", model: GEMINI_MODEL }
      : { mode: "demo", message: "Demo mode: add GEMINI_API_KEY to the local .env file and restart the server to enable AI-generated answers." });
  }

  if (pathname === "/api/chat") {
    if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST to send a chat message." });
    if (!request.headers["content-type"]?.includes("application/json")) {
      return sendJson(response, 415, { error: "Send chat messages as application/json." });
    }
    if (!allowChatRequest(request)) {
      return sendJson(response, 429, { error: "You’ve sent several messages recently. Wait a minute and try again." });
    }

    try {
      const chatRequest = validateChatRequest(await readJsonBody(request));
      if (!isGeminiConfigured()) {
        return sendJson(response, 503, {
          mode: "demo",
          error: "Demo mode is active: no AI answer was generated. Add GEMINI_API_KEY to .env and restart the server to enable Gemini."
        });
      }
      const reply = await requestGemini(chatRequest);
      return sendJson(response, 200, { mode: "gemini", reply });
    } catch (error) {
      if (error instanceof HttpError) return sendJson(response, error.status, { error: error.message });
      if (error.name === "AbortError") {
        return sendJson(response, 504, { error: "Gemini took too long to respond. Please try again." });
      }
      console.error("Could not complete the Student Assistant request:", error.message);
      return sendJson(response, 503, { error: "The AI service is unavailable. Check your connection and Gemini configuration, then try again." });
    }
  }

  if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET for this page." });
  serveStaticFile(pathname, response);
});

server.on("error", (error) => {
  console.error("Campus Connect server could not start:", error.message);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  const mode = isGeminiConfigured() ? `Gemini (${GEMINI_MODEL})` : "demo mode (no API key configured)";
  console.log(`Campus Connect is running at http://${HOST}:${PORT} in ${mode}.`);
});

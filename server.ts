import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

// Dedicated v1beta client for Nano Banana 3 layered SVG generation.
const imageBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    timeout: 300_000,
    headers: { "User-Agent": "aistudio-build" },
  },
});

type SvgPresetStyle = "character" | "emblem" | "prop";

interface UpstreamErrorLike {
  status?: number;
  code?: number | string;
  message?: string;
}

function classifyGeminiError(err: unknown): { status: number; message: string } {
  const e = (err ?? {}) as UpstreamErrorLike;
  const rawMessage = e.message || String(err || "Bilinmeyen hata");
  const lower = rawMessage.toLowerCase();

  if (
    e.status === 403 ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid")
  ) {
    return {
      status: 403,
      message:
        "API anahtarı doğrulanamadı. Lütfen Settings > Secrets panelinden geçerli bir ücretli Gemini API anahtarı seçin.",
    };
  }

  if (e.status === 429 || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Kota sınırı aşıldı. Nano Banana 3 için faturalandırması etkin bir API anahtarı kullanın (Settings > Secrets).",
    };
  }

  if (e.status === 404 || lower.includes("not_found")) {
    return {
      status: 404,
      message: "Seçilen model (gemini-nano-banana-3) bu anahtarla erişilebilir bulunamadı.",
    };
  }

  if (e.status === 400 || lower.includes("invalid_argument")) {
    return {
      status: 400,
      message: `İstek parametreleri geçersiz: ${rawMessage}`,
    };
  }

  return {
    status: 500,
    message: `Katmanlı SVG üretimi başarısız oldu: ${rawMessage}`,
  };
}

function buildLayeredSvgPrompt(userPrompt: string, style: SvgPresetStyle): string {
  const styleHint: Record<SvgPresetStyle, string> = {
    character:
      "Flat clean 2D game character portrait or front-facing explorer crest with clearly separated semantic <g> layers (shadow, cloak, body, face, hair, accessory, label).",
    emblem:
      "Clean geometric Mediterranean courtyard game emblem with separated semantic <g> layers (backdrop, border, symbol, foliage, highlights, title text).",
    prop:
      "Clean stylized 2D game prop icon with separated semantic <g> layers (shadow, base, main body, glass/detail, glow, label).",
  };

  return `${userPrompt}. ${styleHint[style]} Output clean layered vector SVG with clearly named <g id="..."> groups and editable <text> label where natural. Keep colors harmonious in sunlit teal, warm amber, limestone cream, and sage green.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post("/api/svg/generate", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(400).json({
          error:
            "GEMINI_API_KEY tanımlı değil. Lütfen Settings > Secrets panelinden ücretli API anahtarınızı ekleyin.",
        });
        return;
      }

      const rawPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      const rawStyle = req.body?.style;
      const style: SvgPresetStyle =
        rawStyle === "emblem" || rawStyle === "prop" ? rawStyle : "character";

      if (!rawPrompt) {
        res.status(400).json({ error: "Lütfen üretilecek katmanlı SVG için kısa bir açıklama yazın." });
        return;
      }
      if (rawPrompt.length > 600) {
        res.status(400).json({ error: "Açıklama en fazla 600 karakter olabilir." });
        return;
      }

      const interaction = await imageBetaAi.interactions.create({
        model: "gemini-nano-banana-3",
        input: buildLayeredSvgPrompt(rawPrompt, style),
        generation_config: {
          image_config: {
            task: "svg_layering",
          },
          thinking_level: "medium",
        },
        store: false,
      });

      let svgMarkup = "";
      let previewUrl = "";

      for (const step of interaction.steps ?? []) {
        if (step.type === "model_output") {
          for (const block of step.content ?? []) {
            if (block.type === "image" && block.data) {
              const mime = block.mime_type || "";
              if (mime === "image/svg+xml") {
                svgMarkup = Buffer.from(block.data, "base64").toString("utf-8");
              } else if (mime.startsWith("image/") && !previewUrl) {
                previewUrl = `data:${mime};base64,${block.data}`;
              }
            } else if (block.type === "text" && block.text && !svgMarkup) {
              const trimmed = block.text.trim();
              if (trimmed.includes("<svg") && trimmed.includes("</svg>")) {
                const start = trimmed.indexOf("<svg");
                const end = trimmed.lastIndexOf("</svg>") + 6;
                svgMarkup = trimmed.slice(start, end);
              }
            }
          }
        }
      }

      if (!svgMarkup) {
        const outImg = interaction.output_image;
        if (outImg?.data && outImg.mime_type === "image/svg+xml") {
          svgMarkup = Buffer.from(outImg.data, "base64").toString("utf-8");
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          error:
            "Model geçerli bir katmanlı SVG verisi döndürmedi. Lütfen açıklamanızı biraz daha netleştirip tekrar deneyin.",
        });
        return;
      }

      res.json({
        svg: svgMarkup,
        previewUrl: previewUrl || null,
        mimeType: "image/svg+xml",
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ error: classified.message });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);

    const indexPath = path.resolve(__dirname, "index.html");
    app.use(async (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      try {
        const raw = fs.readFileSync(indexPath, "utf-8");
        const html = await vite.transformIndexHtml(req.originalUrl, raw);
        res.status(200).set({ "Content-Type": "text/html" }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Avlu Yolcusu server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});

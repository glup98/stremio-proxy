import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.raw({ type: "*/*", limit: "10mb" }));

function b64urlToBuf(b64) {
  const s = b64.replace(/-/g,"+").replace(/_/g,"/");
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  return Buffer.from(s + pad, "base64");
}

app.all("/p/*", async (req, res) => {
  try {
    const parts = req.path.split("/").slice(1); // ["p", "<b64>", ...path]
    const b64 = parts[1];
    if (!b64) return res.status(400).send("Usage: /p/<b64_of_origin_base>/<path>");

    const originBase = b64urlToBuf(b64).toString().trim(); // ej https://torrentio.strem.fun
    const restPath = parts.slice(2).join("/");
    const url = new URL(originBase + "/" + restPath);
    if (req.url.includes("?")) url.search = "?" + req.url.split("?")[1];

    const r = await fetch(url.toString(), {
      method: req.method,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Referer": "https://app.strem.io/",
        "Origin": "https://app.strem.io"
      },
      body: ["GET","HEAD"].includes(req.method) ? undefined : req.body
    });

    res.set("Access-Control-Allow-Origin","*");
    res.status(r.status);
    r.body.pipe(res);
  } catch (e) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

app.options("*", (_req, res) => {
  res.set({
    "Access-Control-Allow-Origin":"*",
    "Access-Control-Allow-Methods":"GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers":"*",
    "Access-Control-Max-Age":"86400"
  }).status(204).end();
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log("proxy up on " + port));

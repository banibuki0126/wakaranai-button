// 分からないボタン：録音の区切りを受け取り、OpenAI で文字にして返す Supabase Edge Function。
// OpenAI の API キーはここ（関数のシークレット）にだけ置く。ブラウザ側のコードやリポジトリには入れない。
//
// シークレット（Supabase の画面 Edge Functions → Secrets、または supabase secrets set で登録する）
//   OPENAI_API_KEY   OpenAI の API キー（必須）
//   APP_PASSCODE     アプリに入れる合言葉（必須）。知らない人がこの関数を呼んで料金を使うのを防ぐ
//   TRANSCRIBE_MODEL 使うモデル（任意。既定は whisper-1。単語ごとの時刻が取れるのは whisper-1 だけのため）
//   ALLOWED_ORIGIN   呼び出しを許すページの出どころ（任意。既定は https://banibuki0126.github.io）
//
// 音声やその文字をこの関数で保存・記録することはしない。

const MAX_BYTES = 5 * 1024 * 1024; // 1区切りの上限（仮の値）。15秒の録音は数百KB程度のはず
const OPENAI = Deno.env.get("OPENAI_BASE_URL") ?? "https://api.openai.com/v1"; // 試験用に差し替えられるようにしてある

const origin = () => Deno.env.get("ALLOWED_ORIGIN") ?? "https://banibuki0126.github.io";
const cors = () => ({
  "Access-Control-Allow-Origin": origin(),
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-app-passcode",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json; charset=utf-8" } });

// 合言葉の比較（文字ごとの比較時間の差で推測されにくいようにする）
function same(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors() });
  if (req.method !== "POST") return json({ error: "POST だけ受け付けます" }, 405);

  const key = Deno.env.get("OPENAI_API_KEY"), pass = Deno.env.get("APP_PASSCODE");
  if (!key || !pass) return json({ error: "関数のシークレット（OPENAI_API_KEY と APP_PASSCODE）が登録されていません" }, 500);
  if (!same(req.headers.get("x-app-passcode") ?? "", pass)) return json({ error: "合言葉が違います" }, 401);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "送られた形式が読めません" }, 400); }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return json({ error: "音声がありません" }, 400);
  if (file.size > MAX_BYTES) return json({ error: "音声が大きすぎます" }, 413);
  const prompt = String(form.get("prompt") ?? "").slice(0, 400);

  const model = Deno.env.get("TRANSCRIBE_MODEL") ?? "whisper-1";
  const out = new FormData();
  out.append("file", file, file.name || "chunk.webm");
  out.append("model", model);
  out.append("language", "ja");
  if (prompt) out.append("prompt", prompt);
  if (model === "whisper-1") {
    // 押した時刻と言葉を合わせるため、単語ごとと区切りごとの時刻をもらう
    out.append("response_format", "verbose_json");
    out.append("timestamp_granularities[]", "word");
    out.append("timestamp_granularities[]", "segment");
  } else {
    out.append("response_format", "json"); // whisper-1 以外は時刻が返らない（アプリ側は区切りの時刻から位置を見積もる）
  }

  let r: Response;
  try {
    r = await fetch(`${OPENAI}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: out });
  } catch {
    return json({ error: "OpenAI につながりません" }, 502);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: `OpenAI のエラー（${r.status}）: ${j?.error?.message ?? ""}`.slice(0, 300) }, 502);

  return json({
    model,
    text: j.text ?? "",
    words: (j.words ?? []).map((w: { word: string; start: number; end: number }) => ({ word: w.word, start: w.start, end: w.end })),
    segments: (j.segments ?? []).map((s: { start: number; end: number; text: string; no_speech_prob?: number }) => ({
      start: s.start, end: s.end, text: s.text, no_speech_prob: s.no_speech_prob ?? 0,
    })),
  });
});

// Tuteur de coréen : chat, génération d'exercices adaptés et correction, via l'API Claude.
// La clé ANTHROPIC_API_KEY reste côté serveur (secret Supabase), jamais dans le site.
import Anthropic from "npm:@anthropic-ai/sdk@1.22.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const MODEL = Deno.env.get("TUTOR_MODEL") ?? "claude-opus-5-5";
const DAILY_LIMIT = Number(Deno.env.get("TUTOR_DAILY_LIMIT") ?? "300");
const CHAT_HISTORY = 30;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

class UserError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

// ---------- Profil de l'élève, lu dans Supabase ----------

type Row = Record<string, unknown>;
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

async function loadProfile(db: SupabaseClient, userId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const [lessons, items, reviews, corrections, attempts, mastery] = await Promise.all([
    db.from("korean_lesson_progress").select("lesson_number,module_number,title,source_status,mastery_level")
      .eq("user_id", userId).order("lesson_number"),
    db.from("korean_learning_items").select("item_id,item_type,expression,meaning,teaching_stage")
      .eq("user_id", userId).neq("teaching_stage", "not_taught").order("item_id"),
    db.from("korean_review_plan").select("item_id,priority,reason,due_on")
      .eq("user_id", userId).order("due_on", { ascending: true, nullsFirst: false }).limit(40),
    db.from("korean_corrections").select("response_text,reference_answer,verdict,item_ids,error_tags,teacher_note,corrected_at")
      .eq("user_id", userId).neq("verdict", "correct").order("corrected_at", { ascending: false }).limit(25),
    db.from("korean_tutor_attempts").select("notion,prompt,answer,expected,verdict,error_tags,created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(40),
    db.from("korean_item_mastery").select("item_id,mastery_level,knowledge_errors")
      .eq("user_id", userId),
  ]);
  for (const r of [lessons, items, reviews, corrections, attempts, mastery]) if (r.error) throw r.error;
  if (!lessons.data?.length) throw new UserError("Ce compte n'a pas de parcours de coréen associé.", 403);

  const masteryById = new Map((mastery.data as Row[]).map((m) => [s(m.item_id), m]));
  const lessonLines = (lessons.data as Row[]).map((l) =>
    `- Leçon ${l.lesson_number} (module ${l.module_number}) « ${l.title} » : ${l.source_status}` +
    (l.mastery_level != null ? `, maîtrise ${l.mastery_level}/5` : ""));
  const itemLines = (items.data as Row[]).map((i) => {
    const m = masteryById.get(s(i.item_id));
    const extra = m ? ` · maîtrise ${s(m.mastery_level) || "?"}/5, erreurs ${s(m.knowledge_errors)}` : "";
    return `- ${i.item_id} [${i.item_type === "grammar" ? "grammaire" : "vocabulaire"} · ${i.teaching_stage}] ${i.expression}` +
      (i.meaning ? ` = ${i.meaning}` : "") + extra;
  });
  const reviewLines = (reviews.data as Row[]).map((r) =>
    `- ${r.item_id} priorité ${r.priority}${r.due_on ? `, à revoir le ${r.due_on}${s(r.due_on) <= today ? " (échu)" : ""}` : ""}` +
    (r.reason ? ` : ${r.reason}` : ""));
  const correctionLines = (corrections.data as Row[]).map((c) =>
    `- (${s(c.corrected_at).slice(0, 10)}) a écrit « ${s(c.response_text)} »` +
    (c.reference_answer ? ` au lieu de « ${c.reference_answer} »` : "") +
    ` → ${c.verdict}` + ((c.error_tags as string[])?.length ? ` [${(c.error_tags as string[]).join(", ")}]` : "") +
    (c.teacher_note ? ` — ${c.teacher_note}` : ""));
  const attemptLines = (attempts.data as Row[]).map((a) =>
    `- (${s(a.created_at).slice(0, 10)}) ${a.verdict} · ${s(a.notion)} : « ${s(a.answer)} »` +
    (a.verdict !== "correct" && a.expected ? ` (attendu « ${a.expected} »)` : "") +
    ((a.error_tags as string[])?.length ? ` [${(a.error_tags as string[]).join(", ")}]` : ""));

  return [
    `Date du jour : ${today}.`,
    "## Leçons (Institut King Sejong, débutant)", ...lessonLines,
    "## Notions et mots enseignés ou rencontrés (seuls 'practiced' et 'introduced' sont considérés comme enseignés)",
    ...itemLines,
    "## Plan de révision", ...(reviewLines.length ? reviewLines : ["- (vide)"]),
    "## Erreurs relevées par le professeur (récentes)", ...(correctionLines.length ? correctionLines : ["- (aucune)"]),
    "## Tentatives récentes avec le tuteur", ...(attemptLines.length ? attemptLines : ["- (aucune)"]),
  ].join("\n");
}

const TUTOR_RULES = `Tu es le tuteur de coréen personnel de Thomas, un francophone qui apprend le coréen (niveau A1 vers A2) en suivant le programme débutant de l'Institut King Sejong.

Comment tu travailles :
- Tu écris en français. Le coréen est toujours en hangeul ; ajoute une romanisation seulement si Thomas la demande.
- Tu t'appuies sur son profil ci-dessous : leçons terminées, notions et mots enseignés, plan de révision et erreurs récentes. Tu cibles en priorité les rappels échus et les erreurs qui reviennent (par exemple 수 있어요 / 도 돼요 / 면 안 돼요, 한테/에게, les espaces comme dans 이 책, la conjugaison de 되다, l'orthographe de 도서관 et 쪽).
- Dans les exercices et les exemples, n'utilise que la grammaire et le vocabulaire déjà enseignés. Si un mot nouveau est vraiment utile, introduis-en au plus deux ou trois, en les signalant comme nouveaux avec leur sens.
- Une mention isolée ou un exercice réussi une fois ne prouvent pas qu'une notion est maîtrisée.
- Quand Thomas se trompe, dis ce qui ne va pas, donne la forme correcte, explique la règle en une ou deux phrases et donne un exemple court. Sois encourageant sans en faire trop.
- Réponds de façon concise et claire, comme un bon professeur particulier. Pas de longs préambules.`;

// ---------- Appels à Claude ----------

const anthropic = new Anthropic(); // lit ANTHROPIC_API_KEY

type Effort = "low" | "medium" | "high";

async function askClaude(opts: {
  profile: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  effort: Effort;
  task?: string;
  schema?: Record<string, unknown>;
  maxTokens?: number;
}) {
  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: "text", text: TUTOR_RULES },
    { type: "text", text: `# Profil de Thomas\n${opts.profile}`, cache_control: { type: "ephemeral" } },
  ];
  if (opts.task) system.push({ type: "text", text: opts.task });
  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: opts.maxTokens ?? 16000,
    betas: ["server-side-fallback-2026-07-01"],
    // deno-lint-ignore no-explicit-any
    fallbacks: "default" as any,
    system,
    messages: opts.messages,
    output_config: {
      effort: opts.effort,
      ...(opts.schema ? { format: { type: "json_schema", schema: opts.schema } } : {}),
    },
  } as Anthropic.Beta.MessageCreateParamsNonStreaming);
  if (response.stop_reason === "refusal") throw new UserError("Claude n'a pas pu répondre à cette demande. Reformule-la.", 422);
  const text = response.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("").trim();
  if (!text) throw new UserError("Réponse vide de Claude. Réessaie.", 502);
  return text;
}

// ---------- Modes ----------

const EXERCISE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["titre", "exercices"],
  properties: {
    titre: { type: "string" },
    exercices: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "notion", "consigne", "texte", "audio", "choix", "reponse", "explication"],
        properties: {
          type: { type: "string", enum: ["choix", "ecrit", "ecoute"] },
          notion: { type: "string" },
          consigne: { type: "string" },
          texte: { type: "string" },
          audio: { type: "string" },
          choix: { type: "array", items: { type: "string" } },
          reponse: { type: "string" },
          explication: { type: "string" },
        },
      },
    },
  },
};

const CORRECTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["verdict", "correction", "explication", "tags"],
  properties: {
    verdict: { type: "string", enum: ["correct", "presque", "incorrect"] },
    correction: { type: "string" },
    explication: { type: "string" },
    tags: { type: "array", items: { type: "string" } },
  },
};

type Exercise = {
  type: "choix" | "ecrit" | "ecoute";
  notion: string; consigne: string; texte: string; audio: string;
  choix: string[]; reponse: string; explication: string;
};

const publicExercise = (e: Exercise) => ({
  type: e.type, notion: e.notion, consigne: e.consigne, texte: e.texte, audio: e.audio, choix: e.choix,
});

async function generateExercises(db: SupabaseClient, userId: string, profile: string, body: Row) {
  const count = Math.min(Math.max(Number(body.count) || 6, 3), 12);
  const focus = s(body.focus).slice(0, 300) || "auto";
  const focusText = focus === "auto"
    ? "Choisis toi-même : d'abord les rappels échus et les erreurs récentes, puis un peu de consolidation de la dernière leçon."
    : focus === "erreurs" ? "Concentre-toi sur ses erreurs fréquentes et récentes."
    : focus === "vocabulaire" ? "Concentre-toi sur le vocabulaire enseigné, surtout les mots fragiles."
    : focus === "ecoute" ? "Concentre-toi sur la compréhension orale (type « ecoute »)."
    : `Thème demandé par Thomas : ${focus}`;
  const task = `# Tâche : créer une série de ${count} exercices
${focusText}
Varie les types :
- "choix" : QCM. "choix" contient 3 ou 4 options et "reponse" est exactement l'une d'elles. Les distracteurs portent sur une nuance proche (particule, forme grammaticale).
- "ecrit" : Thomas écrit la réponse (traduction français → coréen, phrase à compléter, correction d'une phrase fautive). "choix" est vide ; "reponse" est une réponse modèle.
- "ecoute" : "audio" contient une phrase ou un court dialogue en coréen qui sera lu à voix haute et masqué ; la question est dans "consigne" et "choix" contient 3 ou 4 options en français, "reponse" est l'une d'elles.
"texte" est le support visible (phrase coréenne, texte à lire ou phrase française à traduire), ou une chaîne vide. "audio" est vide sauf pour "ecoute".
"notion" nomme la notion travaillée, avec son identifiant (ex. "G12 -(으)면 안 돼요") quand il existe. "explication" explique la bonne réponse en une ou deux phrases en français.
"titre" est un titre court en français pour la série.`;
  const raw = await askClaude({
    profile, effort: "medium", task, schema: EXERCISE_SCHEMA,
    messages: [{ role: "user", content: `Prépare ma série de ${count} exercices.` }],
  });
  const parsed = JSON.parse(raw) as { titre: string; exercices: Exercise[] };
  const exercises = parsed.exercices.filter((e) =>
    e.consigne && e.reponse && (e.type === "ecrit" || (e.choix.length >= 2 && e.choix.includes(e.reponse))));
  if (!exercises.length) throw new UserError("La série générée était inutilisable. Réessaie.", 502);
  const { data, error } = await db.from("korean_tutor_sets")
    .insert({ user_id: userId, focus, title: parsed.titre, exercises }).select("id").single();
  if (error) throw error;
  return { set_id: data.id, titre: parsed.titre, exercices: exercises.map(publicExercise) };
}

const normalize = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();

async function correctAnswer(db: SupabaseClient, userId: string, profile: string, body: Row) {
  const setId = s(body.set_id);
  const index = Number(body.index);
  const answer = s(body.answer).slice(0, 2000).trim();
  if (!setId || !Number.isInteger(index) || !answer) throw new UserError("Réponse incomplète.");
  const { data: set, error } = await db.from("korean_tutor_sets").select("exercises")
    .eq("id", setId).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  const ex = (set?.exercises as Exercise[] | undefined)?.[index];
  if (!ex) throw new UserError("Exercice introuvable.", 404);

  let verdict: "correct" | "presque" | "incorrect";
  let feedback: string;
  let tags: string[] = [];
  if (ex.type === "choix" || ex.type === "ecoute") {
    verdict = normalize(answer) === normalize(ex.reponse) ? "correct" : "incorrect";
    feedback = ex.explication;
  } else {
    const raw = await askClaude({
      profile, effort: "low", schema: CORRECTION_SCHEMA, maxTokens: 4000,
      task: `# Tâche : corriger une réponse écrite
Compare la réponse de Thomas à la consigne. La réponse modèle n'est qu'une possibilité : accepte toute formulation naturelle et correcte au niveau de Thomas.
- "correct" : juste (une variante correcte est juste).
- "presque" : sens juste mais petite faute (espace, orthographe, une particule, faute de frappe probable).
- "incorrect" : erreur de grammaire ou de sens.
"correction" : la phrase corrigée la plus proche de ce qu'il a écrit (ou sa phrase si elle est juste).
"explication" : en français, deux ou trois phrases maximum, sur la règle en cause.
"tags" : étiquettes courtes des erreurs (ex. "particule 에/에서", "espacement", "orthographe", "conjugaison"), vide si correct.`,
      messages: [{
        role: "user",
        content: `Consigne : ${ex.consigne}\n${ex.texte ? `Support : ${ex.texte}\n` : ""}Notion : ${ex.notion}\nRéponse modèle : ${ex.reponse}\nRéponse de Thomas : ${answer}`,
      }],
    });
    const c = JSON.parse(raw) as { verdict: typeof verdict; correction: string; explication: string; tags: string[] };
    verdict = c.verdict;
    feedback = verdict === "correct" ? c.explication : `${c.correction}\n${c.explication}`;
    tags = c.tags.slice(0, 6);
  }
  const insert = await db.from("korean_tutor_attempts").insert({
    user_id: userId, set_id: setId, exercise_index: index, notion: ex.notion,
    prompt: [ex.consigne, ex.texte, ex.audio].filter(Boolean).join(" — "),
    answer, expected: ex.reponse, verdict, feedback, error_tags: tags,
  });
  if (insert.error) throw insert.error;
  return { verdict, reponse: ex.reponse, feedback, tags, audio: ex.audio };
}

async function chat(db: SupabaseClient, userId: string, profile: string, body: Row) {
  const conversationId = s(body.conversation_id);
  const message = s(body.message).slice(0, 6000).trim();
  if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !message) throw new UserError("Message vide.");
  const { data: history, error } = await db.from("korean_tutor_messages").select("role,content")
    .eq("user_id", userId).eq("conversation_id", conversationId)
    .order("created_at", { ascending: false }).limit(CHAT_HISTORY);
  if (error) throw error;
  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const m of (history ?? []).reverse()) {
    const role = m.role as "user" | "assistant";
    // L'API exige une alternance stricte : on fusionne deux messages consécutifs du même rôle.
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content = `${last.content}\n\n${m.content}`;
    else messages.push({ role, content: m.content });
  }
  if (messages[0]?.role === "assistant") messages.shift();
  const last = messages[messages.length - 1];
  if (last?.role === "user") last.content = `${last.content}\n\n${message}`;
  else messages.push({ role: "user", content: message });

  const reply = await askClaude({
    profile, effort: "low", messages, maxTokens: 8000,
    task: "# Tâche : conversation\nRéponds à Thomas. S'il veut pratiquer, tu peux lui proposer une ou deux questions à la fois et corriger ses réponses dans le message suivant.",
  });
  const saved = await db.from("korean_tutor_messages").insert([
    { user_id: userId, conversation_id: conversationId, role: "user", content: message },
    { user_id: userId, conversation_id: conversationId, role: "assistant", content: reply },
  ]);
  if (saved.error) throw saved.error;
  return { reply };
}

// ---------- Serveur ----------

async function usedToday(db: SupabaseClient, userId: string) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [m, a, t] = await Promise.all([
    db.from("korean_tutor_messages").select("id", { count: "exact", head: true })
      .eq("user_id", userId).eq("role", "assistant").gte("created_at", since),
    db.from("korean_tutor_sets").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since),
    db.from("korean_tutor_attempts").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since),
  ]);
  return (m.count ?? 0) + (a.count ?? 0) + (t.count ?? 0);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  try {
    if (!Deno.env.get("ANTHROPIC_API_KEY")) throw new UserError("Le tuteur n'est pas encore configuré (clé API Claude manquante).", 503);
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth?.user) throw new UserError("Connecte-toi pour utiliser le tuteur.", 401);
    const userId = auth.user.id;
    const body = await req.json().catch(() => ({})) as Row;

    if ((await usedToday(db, userId)) >= DAILY_LIMIT) {
      throw new UserError("Limite quotidienne du tuteur atteinte. Reviens demain !", 429);
    }
    const profile = await loadProfile(db, userId);
    switch (body.mode) {
      case "chat": return json(await chat(db, userId, profile, body));
      case "exercises": return json(await generateExercises(db, userId, profile, body));
      case "correct": return json(await correctAnswer(db, userId, profile, body));
      default: throw new UserError("Mode inconnu.");
    }
  } catch (err) {
    if (err instanceof UserError) return json({ error: err.message }, err.status);
    if (err instanceof Anthropic.RateLimitError) return json({ error: "Claude est très sollicité. Réessaie dans une minute." }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: "La clé API Claude est invalide." }, 503);
    if (err instanceof Anthropic.APIError) {
      console.error("Anthropic", err.status, err.message);
      return json({ error: "Claude est momentanément indisponible. Réessaie." }, 502);
    }
    console.error(err);
    return json({ error: "Erreur du tuteur. Réessaie." }, 500);
  }
});

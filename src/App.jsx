/*
  AI Handoff Evaluator — Production Redesign
  ─────────────────────────────────────────────
  Typography:  DM Serif Display (headings) + DM Sans (UI/body)
  Theme:       Deep slate dark foundation · warm off-white surfaces
  Accent:      Single indigo-blue — one accent, used with intent
  Motion:      Card entrance stagger + score button pulse only
               (respects prefers-reduced-motion)
  Accessibility: ARIA labels, aria-pressed, focus-visible rings
  Layout:      Mobile-first · max-width 720 · sticky nav header
*/

import { useState, useEffect } from "react";

/* ──────────────────────────────────────────────
   DESIGN TOKENS
   One source of truth. Change here, changes everywhere.
────────────────────────────────────────────── */
const T = {
  // Foundation surfaces (dark → light)
  bg:        "#0d1117",
  surface:   "#161b22",
  raised:    "#1c2330",
  border:    "#2a3444",
  borderHov: "#3d4f63",

  // Typography scale
  textPrimary:   "#e8edf3",
  textSecondary: "#8b98a9",
  textMuted:     "#515e6e",
  textInverse:   "#0d1117",

  // Single accent — indigo-blue
  accent:     "#4f8ef7",
  accentDark: "#3d7ef4",
  accentSoft: "#1a2d4a",
  accentGlow: "rgba(79,142,247,0.18)",

  // Zone colors — muted, not garish
  zoneAI:       { text:"#34d399", bg:"#0a2318", border:"#1a4a35" },
  zoneAssisted: { text:"#60a5fa", bg:"#0a1929", border:"#1a3558" },
  zoneHumanLed: { text:"#fbbf24", bg:"#1f1509", border:"#4a3010" },
  zoneHuman:    { text:"#f87171", bg:"#1f0a0a", border:"#4a1a1a" },

  // Axis colors
  ambColor: "#fbbf24",
  accColor: "#f87171",

  // Shape
  r:   "10px",
  rLg: "16px",
  rXl: "22px",
};

/* ──────────────────────────────────────────────
   GLOBAL STYLES INJECTION
   We inject fonts + keyframes once on mount.
   This keeps the component fully self-contained.
────────────────────────────────────────────── */
function GlobalStyles() {
  useEffect(() => {
    // Google Fonts
    const link = document.createElement("link");
    link.rel  = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap";
    document.head.appendChild(link);

    // Keyframes + utility classes
    const style = document.createElement("style");
    style.textContent = `
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      body { background: ${T.bg}; }

      /* Focus ring — visible, not ugly */
      :focus-visible {
        outline: 2px solid ${T.accent};
        outline-offset: 3px;
        border-radius: 6px;
      }

      /* Score button select pulse */
      @keyframes scorePulse {
        0%   { transform: scale(1); }
        40%  { transform: scale(1.2); }
        100% { transform: scale(1); }
      }
      .score-pulse { animation: scorePulse 0.22s ease-out; }

      /* Card entrance — staggered via animation-delay */
      @keyframes cardIn {
        from { opacity: 0; transform: translateY(8px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      .enter { animation: cardIn 0.28s ease-out both; }

      /* Loading spinner */
      @keyframes spin { to { transform: rotate(360deg); } }
      .spin { animation: spin 0.7s linear infinite; }

      /* Honour reduced motion — disable all animations */
      @media (prefers-reduced-motion: reduce) {
        .score-pulse, .enter, .spin { animation: none !important; }
      }

      /* Scrollbar */
      ::-webkit-scrollbar       { width: 5px; }
      ::-webkit-scrollbar-track { background: ${T.bg}; }
      ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }

      /* Hover states via classes — avoids inline style duplication */
      .dim-card  { transition: border-color 0.16s, background 0.16s; cursor: default; }
      .dim-card:hover { border-color: ${T.borderHov} !important; background: ${T.raised} !important; }

      .score-btn { transition: background 0.14s, border-color 0.14s, color 0.14s; cursor: pointer; }
      .score-btn:not(.is-active):hover {
        border-color: ${T.borderHov} !important;
        background: ${T.raised} !important;
        color: ${T.textPrimary} !important;
      }

      .cta     { transition: background 0.16s, transform 0.16s, box-shadow 0.16s; }
      .cta:not(:disabled):hover {
        background: ${T.accentDark} !important;
        transform: translateY(-1px);
        box-shadow: 0 6px 22px ${T.accentGlow} !important;
      }

      .ghost   { transition: border-color 0.16s, color 0.16s; cursor: pointer; }
      .ghost:hover { border-color: ${T.borderHov} !important; color: ${T.textPrimary} !important; }

      .tab-step { transition: color 0.14s, background 0.14s, border-color 0.14s; cursor: pointer; }
      .tab-step:hover { color: ${T.textPrimary} !important; }

      .text-link { transition: color 0.14s; cursor: pointer; background: none; border: none; }
      .text-link:hover { color: ${T.accent} !important; }
    `;
    document.head.appendChild(style);
  }, []);
  return null;
}

/* ──────────────────────────────────────────────
   DIMENSIONS
────────────────────────────────────────────── */
const AMB_DIMS = [
  { id:"problem_framing",      label:"Problem Framing",              desc:"Is the problem well-defined with clear success criteria, or does it require interpretation?" },
  { id:"system_architecture",  label:"System Architecture",          desc:"Does this involve long-term structural decisions whose consequences compound over time?" },
  { id:"product_judgment",     label:"Product Judgment",             desc:"Does it require taste, strategic intuition, or sensing latent user needs?" },
  { id:"distributed_thinking", label:"Distributed Systems Thinking", desc:"Does emergent or non-linear behavior across interconnected components matter here?" },
  { id:"messy_requirements",   label:"Messy Requirements",           desc:"Are there conflicting, incomplete, or ambiguous inputs that need human navigation?" },
  { id:"ambiguity_meta",       label:"Decision Under Uncertainty",   desc:"Must someone make a consequential judgment call without clear ground truth?" },
];

const ACC_DIMS = [
  { id:"security_reliability", label:"Security & Reliability",       desc:"Are contextual risk judgments required that depend on threat model and org context?" },
  { id:"infrastructure",       label:"Infrastructure Strategy",      desc:"Is this infra strategy (human territory) vs. execution (automatable)?" },
  { id:"human_coordination",   label:"Human Coordination",           desc:"Does it require aligning people, managing conflict, or building trust across teams?" },
  { id:"domain_expertise",     label:"Domain Expertise",             desc:"Does correctness require deep, field-specific knowledge not easily approximated?" },
  { id:"business_constraints", label:"Business Constraints",         desc:"Does it depend on org dynamics, budget realities, or strategic and political history?" },
  { id:"verifying_correctness",label:"Verifying Correctness",        desc:"Is there a clear, non-expert way to confirm the output is actually right?" },
];

const ALL_DIMS = [...AMB_DIMS, ...ACC_DIMS];

/* ──────────────────────────────────────────────
   LOGIC
────────────────────────────────────────────── */
function calcAvg(dims, scores) {
  const vals = dims.map(d => scores[d.id]).filter(Boolean);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

function getZone(amb, acc) {
  if (amb <= 2.5 && acc <= 2.5) return { key:"ai",       emoji:"🤖", label:"AI Zone",          colors:T.zoneAI,       desc:"Well-defined and low-stakes. AI can execute reliably. Human involvement should be light review, not active execution." };
  if (amb <= 2.5 && acc > 2.5)  return { key:"assisted", emoji:"🤝", label:"AI-Assisted Zone", colors:T.zoneAssisted, desc:"AI does the heavy lifting, but a named human must verify the output and own the outcome before consequential use." };
  if (amb > 2.5 && acc <= 2.5)  return { key:"humanled", emoji:"🧭", label:"Human-Led Zone",   colors:T.zoneHumanLed, desc:"Exploratory and judgment-heavy, but lower stakes. Humans should drive direction. AI is a thought partner, not the decision-maker." };
  return                                { key:"human",   emoji:"👤", label:"Human Zone",       colors:T.zoneHuman,    desc:"High ambiguity and high accountability — entirely human territory. AI may provide information, but a human must own, decide, and be answerable." };
}

function getProtocol(key) {
  return {
    ai:       ["Assign the task to AI with a clear, specific prompt.", "Set automated validation rules where possible.", "Human spot-checks 10–20% of outputs — not every one.", "No formal sign-off needed unless the output is customer-facing."],
    assisted: ["AI generates the first draft, analysis, or pass.", "Assign a named human reviewer before work begins.", "Reviewer verifies correctness against ground truth or domain knowledge.", "Human formally signs off before any consequential use.", "Document who reviewed and which criteria were applied."],
    humanled: ["Human defines scope and success criteria before any AI involvement.", "Use AI as a brainstorming and exploration partner.", "Human curates, critiques, and refines all AI-generated options.", "Final direction is a human judgment — not an AI selection."],
    human:    ["Name a specific human owner before work begins — no owner means no work.", "AI may be consulted for information retrieval only.", "Human makes all decisions; AI does not draft conclusions.", "Document the reasoning trail explicitly for accountability.", "Define an escalation path if the named owner is unavailable."],
  }[key];
}

/* ──────────────────────────────────────────────
   GROQ API
   Temperature 0.3: low enough for stable, reproducible
   scoring; high enough to avoid degenerate outputs.
   We defensively strip markdown fences before JSON.parse.
────────────────────────────────────────────── */
async function callGroq(task, apiKey) {
  const systemPrompt = `You are an expert AI product manager specializing in human-AI task delegation.
Analyze a task and score 12 dimensions on a 1–5 scale.
Ambiguity dimensions: 1=very clear/defined, 5=very ambiguous/judgment-heavy.
Accountability dimensions: 1=low stakes/reversible, 5=high stakes/irreversible.
Return ONLY valid JSON with no markdown, preamble, or explanation:
{
  "scores": {
    "problem_framing":N,"system_architecture":N,"product_judgment":N,
    "distributed_thinking":N,"messy_requirements":N,"ambiguity_meta":N,
    "security_reliability":N,"infrastructure":N,"human_coordination":N,
    "domain_expertise":N,"business_constraints":N,"verifying_correctness":N
  },
  "rationale":"2–3 sentences on the most important scoring decisions",
  "key_risk":"The single most important handoff risk for this task"
}`;

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model:       "llama-3.3-70b-versatile",
      temperature: 0.3,
      max_tokens:  600,
      messages: [
        { role:"system", content: systemPrompt },
        { role:"user",   content: `Analyze this task: "${task}"` },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || "Groq API error");
  }

  const data = await res.json();
  const raw  = data.choices[0].message.content.trim().replace(/```json|```/g, "").trim();
  return JSON.parse(raw);
}

/* ──────────────────────────────────────────────
   REUSABLE UI ATOMS
────────────────────────────────────────────── */

// 5-segment score bar — used in results view
function ScoreBar({ value, color, segW = 14 }) {
  return (
    <div style={{ display:"flex", gap:3 }} aria-label={`${value} out of 5`}>
      {[1,2,3,4,5].map(i => (
        <div key={i} style={{
          width: segW, height: 4, borderRadius: 2,
          background: i <= value ? color : T.border,
          transition: "background 0.2s",
        }} />
      ))}
    </div>
  );
}

// Interactive 1–5 score buttons with pulse animation
function ScoreRow({ dimId, value, color, onChange }) {
  const [pulse, setPulse] = useState(null);

  const handle = (v) => {
    setPulse(v);
    onChange(dimId, v);
    setTimeout(() => setPulse(null), 280);
  };

  return (
    <div style={{ display:"flex", gap:5 }}>
      {[1,2,3,4,5].map(v => {
        const active = value === v;
        return (
          <button
            key={v}
            className={`score-btn${active ? " is-active" : ""}${pulse===v ? " score-pulse" : ""}`}
            onClick={() => handle(v)}
            aria-label={`Score ${v}`}
            aria-pressed={active}
            style={{
              width:34, height:34, borderRadius:8,
              background: active ? color : "transparent",
              border:     `1.5px solid ${active ? color : T.border}`,
              color:      active ? T.textInverse : T.textSecondary,
              fontWeight: 600, fontSize: 13,
              fontFamily: "DM Sans, sans-serif",
            }}
          >{v}</button>
        );
      })}
    </div>
  );
}

// Section label with a colored left-rule accent
function SectionLabel({ children, color }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
      <div style={{ width:3, height:16, borderRadius:2, background:color, flexShrink:0 }} />
      <span style={{
        fontFamily:"DM Sans, sans-serif", fontSize:11, fontWeight:700,
        letterSpacing:"0.14em", color, textTransform:"uppercase",
      }}>{children}</span>
    </div>
  );
}

// Card wrapping a single dimension for the scoring tab
function DimCard({ dim, score, color, onChange, index }) {
  return (
    <div
      className="dim-card enter"
      style={{
        background:    T.surface,
        border:        `1px solid ${T.border}`,
        borderRadius:  T.r,
        padding:       "16px 18px",
        display:       "flex",
        justifyContent:"space-between",
        alignItems:    "flex-start",
        gap:           16,
        animationDelay:`${index * 0.035}s`,
      }}
    >
      {/* Label + description */}
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:14, fontWeight:600, color:T.textPrimary, marginBottom:4, lineHeight:1.4 }}>
          {dim.label}
        </p>
        <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:12.5, color:T.textSecondary, lineHeight:1.55 }}>
          {dim.desc}
        </p>
      </div>

      {/* Score buttons */}
      <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:5, flexShrink:0 }}>
        <ScoreRow dimId={dim.id} value={score} color={color} onChange={onChange} />
        <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:10.5, color:T.textMuted }}>
          1 · · · 5
        </span>
      </div>
    </div>
  );
}

// Primary CTA button — the one blue button per screen
function CtaBtn({ onClick, disabled, children }) {
  return (
    <button
      className="cta"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled}
      style={{
        background:  disabled ? T.border : T.accent,
        color:       disabled ? T.textMuted : T.textInverse,
        border:      "none",
        borderRadius:10,
        padding:     "13px 28px",
        fontFamily:  "DM Sans, sans-serif",
        fontSize:    14,
        fontWeight:  700,
        cursor:      disabled ? "not-allowed" : "pointer",
        boxShadow:   disabled ? "none" : `0 4px 16px ${T.accentGlow}`,
        letterSpacing:"0.01em",
      }}
    >{children}</button>
  );
}

// Ghost / secondary button
function GhostBtn({ onClick, children }) {
  return (
    <button
      className="ghost"
      onClick={onClick}
      style={{
        background:  "transparent",
        border:      `1.5px solid ${T.border}`,
        borderRadius:9,
        padding:     "11px 22px",
        fontFamily:  "DM Sans, sans-serif",
        fontSize:    13,
        fontWeight:  500,
        color:       T.textSecondary,
      }}
    >{children}</button>
  );
}

/* ──────────────────────────────────────────────
   STICKY HEADER + STEP INDICATOR
   Lives outside the tabs so it persists throughout.
────────────────────────────────────────────── */
function Header({ tab, setTab }) {
  const steps = [
    { key:"input",  label:"Describe" },
    { key:"score",  label:"Score"    },
    { key:"result", label:"Plan"     },
  ];
  const idx = steps.findIndex(s => s.key === tab);

  return (
    <header style={{
      position:     "sticky",
      top:          0,
      zIndex:       100,
      background:   T.bg,
      borderBottom: `1px solid ${T.border}`,
      padding:      "0 28px",
      height:       54,
      display:      "flex",
      alignItems:   "center",
      justifyContent:"space-between",
    }}>
      {/* Wordmark */}
      <div style={{ display:"flex", alignItems:"center", gap:9 }}>
        <div style={{
          width:26, height:26, borderRadius:7,
          background:T.accentSoft, border:`1px solid ${T.accent}`,
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:13, userSelect:"none",
        }}>⇌</div>
        <span style={{ fontFamily:"DM Serif Display, serif", fontSize:15, color:T.textPrimary, letterSpacing:"-0.01em" }}>
          Handoff Evaluator
        </span>
      </div>

      {/* Step pills */}
      <nav aria-label="Evaluation steps" style={{ display:"flex", alignItems:"center", gap:4 }}>
        {steps.map((s, i) => {
          const done   = i < idx;
          const active = s.key === tab;
          return (
            <button
              key={s.key}
              className="tab-step"
              onClick={() => setTab(s.key)}
              aria-current={active ? "step" : undefined}
              style={{
                display:    "flex",
                alignItems: "center",
                gap:        6,
                padding:    "5px 11px",
                borderRadius:20,
                border:     active ? `1px solid ${T.accent}` : "1px solid transparent",
                background: active ? T.accentSoft : "transparent",
                color:      active ? T.accent : done ? T.textSecondary : T.textMuted,
                fontSize:   12.5,
                fontWeight: active ? 600 : 400,
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              {/* Step number / checkmark */}
              <span style={{
                width:18, height:18, borderRadius:"50%", flexShrink:0,
                background: done ? T.accent : active ? T.accentSoft : T.border,
                color:      done ? T.textInverse : active ? T.accent : T.textMuted,
                fontSize:10, fontWeight:700,
                display:"flex", alignItems:"center", justifyContent:"center",
              }}>{done ? "✓" : i + 1}</span>
              {s.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

/* ──────────────────────────────────────────────
   PAGE SHELL
   Wraps all three tabs. Provides the max-width
   content column and consistent vertical padding.
────────────────────────────────────────────── */
function Shell({ tab, setTab, children }) {
  return (
    <div style={{ fontFamily:"DM Sans, sans-serif", background:T.bg, minHeight:"100vh", color:T.textPrimary }}>
      <GlobalStyles />
      <Header tab={tab} setTab={setTab} />
      <main style={{ maxWidth:720, margin:"0 auto", padding:"40px 24px 100px" }}>
        {children}
      </main>
    </div>
  );
}

/* ──────────────────────────────────────────────
   CONTROLLED TEXT INPUT — handles focus border
────────────────────────────────────────────── */
function Field({ id, label, hint, type="text", value, onChange, placeholder, rows, mono }) {
  const [focused, setFocused] = useState(false);
  const active = focused || !!value;

  const shared = {
    width:       "100%",
    background:  T.raised,
    border:      `1.5px solid ${active ? T.accent : T.border}`,
    borderRadius:9,
    padding:     "11px 14px",
    fontFamily:  mono ? "monospace" : "DM Sans, sans-serif",
    fontSize:    14,
    color:       T.textPrimary,
    outline:     "none",
    transition:  "border-color 0.18s",
  };

  return (
    <div>
      <label htmlFor={id} style={{ display:"block", fontFamily:"DM Sans, sans-serif", fontSize:11, fontWeight:700, letterSpacing:"0.12em", color:T.textMuted, textTransform:"uppercase", marginBottom:9 }}>
        {label}
      </label>
      {rows ? (
        <textarea
          id={id} value={value} onChange={e=>onChange(e.target.value)}
          placeholder={placeholder} rows={rows}
          onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
          style={{ ...shared, lineHeight:1.7, resize:"vertical", minHeight:120 }}
        />
      ) : (
        <input
          id={id} type={type} value={value} onChange={e=>onChange(e.target.value)}
          placeholder={placeholder} autoComplete="off"
          onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
          style={shared}
        />
      )}
      {hint && (
        <p style={{ marginTop:7, fontFamily:"DM Sans, sans-serif", fontSize:12, color:T.textMuted, lineHeight:1.5 }}>
          {hint}
        </p>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════ */
export default function App() {
  const [apiKey,   setApiKey]   = useState("");
  const [task,     setTask]     = useState("");
  const [scores,   setScores]   = useState({});
  const [analysis, setAnalysis] = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [tab,      setTab]      = useState("input");

  const handleScore = (id, v) => setScores(p => ({ ...p, [id]: v }));

  const ambScore = calcAvg(AMB_DIMS, scores);
  const accScore = calcAvg(ACC_DIMS, scores);
  const scored   = Object.keys(scores).length;
  const zone     = getZone(ambScore, accScore);
  const protocol = getProtocol(zone.key);
  const progress = Math.round((scored / 12) * 100);

  const handleAnalyze = async () => {
    if (!task.trim())   return setError("Please describe the task before analyzing.");
    if (!apiKey.trim()) return setError("Please enter your Groq API key.");
    setError("");
    setLoading(true);
    try {
      const result = await callGroq(task, apiKey);
      setScores(result.scores);
      setAnalysis({ rationale: result.rationale, key_risk: result.key_risk });
      setTab("score");
    } catch (e) {
      setError(`Analysis failed: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setScores({}); setTask(""); setAnalysis(null);
    setError(""); setTab("input");
  };

  /* ════════════════════
     TAB 1 — DESCRIBE
  ════════════════════ */
  if (tab === "input") return (
    <Shell tab={tab} setTab={setTab}>

      {/* Hero — sets the problem clearly before asking for input */}
      <div className="enter" style={{ marginBottom:40 }}>
        <h1 style={{
          fontFamily:    "DM Serif Display, serif",
          fontSize:      "clamp(26px, 5vw, 40px)",
          fontWeight:    400,
          lineHeight:    1.18,
          color:         T.textPrimary,
          letterSpacing: "-0.02em",
          marginBottom:  12,
        }}>
          Where should AI stop,<br/>
          <em style={{ color:T.accent }}>and humans take over?</em>
        </h1>
        <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:15, color:T.textSecondary, lineHeight:1.72, maxWidth:500 }}>
          Describe a task. Groq's LLaMA 3.3 70B will score it across 12 dimensions of ambiguity and accountability, then generate a precise handoff protocol.
        </p>
      </div>

      {/* Input cards */}
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

        {/* API Key */}
        <div className="enter" style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.rLg, padding:"22px 24px", animationDelay:"0.04s" }}>
          <Field
            id="apikey" label="Groq API Key" type="password"
            value={apiKey} onChange={setApiKey}
            placeholder="gsk_···" mono
            hint={<>Free at <span style={{ color:T.accent }}>console.groq.com</span> — sent only to Groq's API, never stored.</>}
          />
        </div>

        {/* Task */}
        <div className="enter" style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.rLg, padding:"22px 24px", animationDelay:"0.08s" }}>
          <Field
            id="task" label="Task Description"
            value={task} onChange={setTask} rows={5}
            placeholder={"Examples:\n• Design the auth architecture for a healthcare platform\n• Generate unit tests for the payments module\n• Decide which features to cut for the Q3 release"}
            hint="Be specific — the more context, the more accurate the analysis."
          />
        </div>

        {/* Error */}
        {error && (
          <div className="enter" style={{ background:"#1f0a0a", border:`1px solid ${T.zoneHuman.border}`, borderRadius:9, padding:"13px 16px", fontFamily:"DM Sans, sans-serif", fontSize:13.5, color:T.zoneHuman.text, lineHeight:1.55 }}>
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="enter" style={{ display:"flex", alignItems:"center", gap:16, flexWrap:"wrap", animationDelay:"0.12s" }}>
          <CtaBtn onClick={handleAnalyze} disabled={loading}>
            {loading ? (
              <span style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span className="spin" style={{ display:"inline-block", width:13, height:13, border:`2px solid rgba(0,0,0,0.25)`, borderTopColor:"#000", borderRadius:"50%" }} />
                Analyzing with Groq…
              </span>
            ) : "Analyze Task →"}
          </CtaBtn>
          <button
            className="text-link"
            onClick={() => setTab("score")}
            style={{ fontFamily:"DM Sans, sans-serif", fontSize:13, color:T.textMuted, padding:"4px 0" }}
          >
            or score manually →
          </button>
        </div>
      </div>
    </Shell>
  );

  /* ════════════════════
     TAB 2 — SCORE
  ════════════════════ */
  if (tab === "score") return (
    <Shell tab={tab} setTab={setTab}>

      {/* Page heading */}
      <div className="enter" style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"DM Serif Display, serif", fontSize:28, fontWeight:400, color:T.textPrimary, letterSpacing:"-0.02em", marginBottom:8 }}>
          Review Scores
        </h2>
        <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:14.5, color:T.textSecondary, lineHeight:1.65, maxWidth:520 }}>
          The AI has pre-scored all 12 dimensions. Adjust any that don't match your context — you know details it doesn't.
        </p>

        {/* Scoring progress bar */}
        <div style={{ display:"flex", alignItems:"center", gap:12, marginTop:16 }}>
          <div style={{ flex:1, height:3, background:T.border, borderRadius:2, overflow:"hidden" }}>
            <div style={{ height:"100%", width:`${progress}%`, background:T.accent, borderRadius:2, transition:"width 0.3s" }} />
          </div>
          <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:11.5, color:T.textMuted, whiteSpace:"nowrap" }}>
            {scored}/12 scored
          </span>
        </div>
      </div>

      {/* AI rationale card — only shown after Groq analysis */}
      {analysis && (
        <div className="enter" style={{ background:T.accentSoft, border:`1px solid ${T.accent}28`, borderRadius:T.r, padding:"16px 20px", marginBottom:28 }}>
          <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:11, fontWeight:700, letterSpacing:"0.13em", color:T.accent, textTransform:"uppercase", marginBottom:9 }}>
            AI Rationale
          </p>
          <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:13.5, color:T.textPrimary, lineHeight:1.7, marginBottom:11 }}>
            {analysis.rationale}
          </p>
          <div style={{ display:"flex", alignItems:"flex-start", gap:9 }}>
            <span style={{ background:"#1f0a0a", color:T.zoneHuman.text, fontFamily:"DM Sans, sans-serif", fontSize:9.5, fontWeight:800, letterSpacing:"0.1em", padding:"3px 8px", borderRadius:5, whiteSpace:"nowrap", flexShrink:0, marginTop:2 }}>
              KEY RISK
            </span>
            <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:13.5, color:T.textSecondary, lineHeight:1.65, margin:0 }}>
              {analysis.key_risk}
            </p>
          </div>
        </div>
      )}

      {/* Ambiguity dimensions */}
      <div style={{ marginBottom:30 }}>
        <SectionLabel color={T.ambColor}>Ambiguity — How judgment-heavy is this?</SectionLabel>
        <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
          {AMB_DIMS.map((dim, i) => (
            <DimCard key={dim.id} dim={dim} score={scores[dim.id]} color={T.ambColor} onChange={handleScore} index={i} />
          ))}
        </div>
      </div>

      {/* Accountability dimensions */}
      <div style={{ marginBottom:34 }}>
        <SectionLabel color={T.accColor}>Accountability — How high are the stakes?</SectionLabel>
        <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
          {ACC_DIMS.map((dim, i) => (
            <DimCard key={dim.id} dim={dim} score={scores[dim.id]} color={T.accColor} onChange={handleScore} index={i + 6} />
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={{ display:"flex", alignItems:"center", gap:14, flexWrap:"wrap" }}>
        <CtaBtn onClick={() => setTab("result")} disabled={scored < 8}>
          Generate Handoff Plan →
        </CtaBtn>
        {scored < 8 && (
          <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:12.5, color:T.textMuted }}>
            Score at least 8 dimensions to continue
          </span>
        )}
      </div>
    </Shell>
  );

  /* ════════════════════
     TAB 3 — RESULT
  ════════════════════ */
  return (
    <Shell tab={tab} setTab={setTab}>

      {/* Page heading */}
      <div className="enter" style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"DM Serif Display, serif", fontSize:28, fontWeight:400, color:T.textPrimary, letterSpacing:"-0.02em", marginBottom:8 }}>
          Handoff Plan
        </h2>
        {task && (
          <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:13.5, color:T.textSecondary, lineHeight:1.65, maxWidth:560 }}>
            For: <em style={{ color:T.textPrimary, fontStyle:"italic" }}>"{task.length > 110 ? task.slice(0,110)+"…" : task}"</em>
          </p>
        )}
      </div>

      {/* ── Zone hero card ── */}
      <div className="enter" style={{
        background:   zone.colors.bg,
        border:       `1.5px solid ${zone.colors.border}`,
        borderRadius: T.rXl,
        padding:      "26px 28px",
        marginBottom: 18,
      }}>
        <div style={{ display:"flex", alignItems:"center", gap:13, marginBottom:13 }}>
          <span style={{ fontSize:30 }}>{zone.emoji}</span>
          <div>
            <p style={{ fontFamily:"DM Serif Display, serif", fontSize:22, color:zone.colors.text, letterSpacing:"-0.01em", lineHeight:1.2 }}>
              {zone.label}
            </p>
            <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:11.5, color:zone.colors.text, opacity:0.65, marginTop:2 }}>
              Recommended ownership model
            </p>
          </div>
        </div>
        <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:14.5, color:T.textPrimary, lineHeight:1.72, margin:0 }}>
          {zone.desc}
        </p>
      </div>

      {/* ── Score pair — bento grid ── */}
      <div className="enter" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:18, animationDelay:"0.05s" }}>
        {[
          { label:"Ambiguity",      val:ambScore, color:T.ambColor, bg:"#1a1408", sub:"How judgment-heavy" },
          { label:"Accountability", val:accScore, color:T.accColor, bg:"#1a0a0a", sub:"How high the stakes" },
        ].map(({ label, val, color, bg, sub }) => (
          <div key={label} style={{ background:bg, border:`1px solid ${T.border}`, borderRadius:T.rLg, padding:"20px 22px" }}>
            <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:10.5, fontWeight:700, letterSpacing:"0.13em", color, textTransform:"uppercase", marginBottom:10 }}>
              {label}
            </p>
            <p style={{ fontFamily:"DM Serif Display, serif", fontSize:38, color, letterSpacing:"-0.03em", lineHeight:1 }}>
              {val.toFixed(1)}
              <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:14, fontWeight:400, color:T.textMuted }}>/5</span>
            </p>
            <div style={{ marginTop:12 }}>
              <ScoreBar value={Math.round(val)} color={color} segW={16} />
            </div>
            <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:11.5, color:T.textMuted, marginTop:8 }}>{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Handoff protocol ── */}
      <div className="enter" style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.rLg, padding:"22px 24px", marginBottom:16, animationDelay:"0.1s" }}>
        <SectionLabel color={T.accent}>Recommended Handoff Protocol</SectionLabel>
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {protocol.map((step, i) => (
            <div key={i} style={{ display:"flex", gap:13, alignItems:"flex-start" }}>
              <div style={{
                minWidth:25, height:25, borderRadius:"50%", flexShrink:0,
                background: zone.colors.bg,
                border:     `1.5px solid ${zone.colors.border}`,
                color:      zone.colors.text,
                fontFamily: "DM Sans, sans-serif", fontSize:12, fontWeight:700,
                display:"flex", alignItems:"center", justifyContent:"center",
              }}>{i+1}</div>
              <p style={{ fontFamily:"DM Sans, sans-serif", fontSize:14, color:T.textPrimary, lineHeight:1.7, margin:0, paddingTop:3 }}>
                {step}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Dimension breakdown ── */}
      <div className="enter" style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:T.rLg, padding:"22px 24px", marginBottom:30, animationDelay:"0.15s" }}>
        <SectionLabel color={T.textSecondary}>Dimension Breakdown</SectionLabel>
        {ALL_DIMS
          .filter(d => scores[d.id])
          .sort((a, b) => scores[b.id] - scores[a.id])
          .map((dim, i, arr) => {
            const isAmb = AMB_DIMS.some(d => d.id === dim.id);
            const clr   = isAmb ? T.ambColor : T.accColor;
            return (
              <div key={dim.id} style={{
                display:       "flex",
                justifyContent:"space-between",
                alignItems:    "center",
                padding:       "10px 0",
                borderBottom:  i < arr.length - 1 ? `1px solid ${T.border}` : "none",
              }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:13.5, color:T.textPrimary }}>
                    {dim.label}
                  </span>
                  <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:9.5, fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:clr, opacity:0.6 }}>
                    {isAmb ? "amb" : "acc"}
                  </span>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <ScoreBar value={scores[dim.id]} color={clr} segW={12} />
                  <span style={{ fontFamily:"DM Sans, sans-serif", fontSize:13, fontWeight:600, color:T.textSecondary, minWidth:14, textAlign:"right" }}>
                    {scores[dim.id]}
                  </span>
                </div>
              </div>
            );
          })}
      </div>

      {/* Actions */}
      <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
        <CtaBtn onClick={() => setTab("score")}>← Adjust Scores</CtaBtn>
        <GhostBtn onClick={reset}>Start Over</GhostBtn>
      </div>
    </Shell>
  );
}

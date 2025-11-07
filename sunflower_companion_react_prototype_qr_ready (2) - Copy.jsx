import React, { useEffect, useMemo, useState } from "react";

/**
 * Sunflower Companion — Minimal React Prototype
 * -------------------------------------------------
 * Goals
 * - QR-friendly parent coach per chapter
 * - Offline-ish (localStorage), no auth
 * - Simple “AI-like” helper with rule-based, chapter-scoped scripts
 * - Modules: Start Coaching, Quick Help, Parent Note, Calm Coach, Affirmations, Reflection Journal, Garden
 *
 * Notes
 * - Tailwind classes are used for styling (if available). Falls back to basic CSS otherwise.
 * - URL param ?chapter=growth|emotions|courage|body|gratitude ... defaults to "growth".
 * - Data is stored in localStorage under key `sunflower_v1`.
 */

// -----------------------------
// Chapter content model (the "chapter brain")
// -----------------------------
const CHAPTERS = {
  knowing: {
    id: "knowing",
    title: "Knowing Myself",
    icon: "🌼",
    goal: "Recognize unique strengths and interests.",
    do: [
      "Name 1–2 things your child loves.",
      "Model self-acceptance with a short 'I like that I...' sentence.",
    ],
    dont: ["No comparisons.", "No labels like 'good/bad kid'."],
    scripts: [
      "Everyone is special in their own way.",
      "What do you love most about yourself today?",
    ],
    affirmations: [
      "I am unique and important.",
      "I like who I am.",
      "I am growing every day.",
    ],
    microHabit: "At dinner, each person shares 1 thing they like about themselves.",
  },
  selftalk: {
    id: "selftalk",
    title: "Positive Self-Talk",
    icon: "🪞",
    goal: "Replace negative self-talk with kind words.",
    do: ["Acknowledge feelings.", "Offer a kinder rephrase."],
    dont: ["Don't dismiss feelings.", "Avoid 'Just be positive'."],
    scripts: [
      "It's okay to make mistakes; I'm learning.",
      "I talk to myself like a good friend.",
    ],
    affirmations: [
      "I can learn new things.",
      "I am kind to me.",
      "I try again.",
    ],
    microHabit: "Read one affirmation together each morning.",
  },
  emotions: {
    id: "emotions",
    title: "Emotions Are Okay",
    icon: "🌈",
    goal: "Normalize and name feelings.",
    do: ["Name the feeling.", "Co-regulate with breath or choice."],
    dont: ["Don't punish emotion; guide expression."],
    scripts: [
      "Feelings are like weather—they change.",
      "What color is your feeling right now?",
    ],
    affirmations: [
      "All feelings are okay.",
      "I can breathe and feel calm.",
    ],
    microHabit: "Nightly 'color of the day' check-in.",
  },
  growth: {
    id: "growth",
    title: "Growth Mindset",
    icon: "🌱",
    goal: "Mistakes help us learn; praise effort.",
    do: ["Normalize struggle.", "Pick one tiny step.", "Praise effort."],
    dont: ["Don't compare to others.", "Avoid fixed labels."],
    scripts: [
      "Every try grows new roots.",
      "Pick one tiny goal for 2 minutes.",
    ],
    affirmations: [
      "When it’s hard, my brain grows.",
      "I can try again.",
    ],
    microHabit: "Try a 2‑minute 'brave start' on any hard task.",
  },
  courage: {
    id: "courage",
    title: "Confidence & Courage",
    icon: "🌟",
    goal: "Try despite fear; celebrate trying.",
    do: ["Acknowledge fear.", "Offer tiny step.", "Celebrate trying."],
    dont: ["No shaming or 'be brave or else'."],
    scripts: [
      "Courage = trying even if your voice shakes.",
      "Let's choose one tiny brave step.",
    ],
    affirmations: [
      "I can do hard things.",
      "I tried—that’s brave.",
    ],
    microHabit: "One 'brave star' moment this week.",
  },
  body: {
    id: "body",
    title: "Body Appreciation",
    icon: "✋",
    goal: "Thank the body for what it can do.",
    do: ["Praise function over looks.", "Model body gratitude."],
    dont: ["No appearance comparisons."],
    scripts: [
      "Bodies are tools for living and playing.",
      "What did your legs help you do today?",
    ],
    affirmations: [
      "Thank you, body, for helping me today.",
      "My body is strong and helpful.",
    ],
    microHabit: "Take a 3‑minute gratitude walk, thanking body parts.",
  },
  kindness: {
    id: "kindness",
    title: "Being Kind to Others",
    icon: "💛",
    goal: "Practice helpful actions & empathy.",
    do: ["Model small helpful acts.", "Reflect on feelings after."],
    dont: ["No forced performative kindness."],
    scripts: [
      "Kindness is like sunshine—it helps others grow.",
      "How did helping make you feel inside?",
    ],
    affirmations: [
      "I spread kindness.",
      "My actions matter.",
    ],
    microHabit: "Do one kind act as a family this week.",
  },
  gratitude: {
    id: "gratitude",
    title: "Gratitude & Joy",
    icon: "🌞",
    goal: "Notice small good moments.",
    do: ["Share one good thing.", "Write/draw it."],
    dont: ["Don't dismiss tough days—find one small bright spot."],
    scripts: [
      "What is one small good thing from today?",
      "Small joys make big smiles.",
    ],
    affirmations: [
      "I can find good things.",
      "My day has moments of joy.",
    ],
    microHabit: "Add one leaf to your Gratitude Tree nightly.",
  },
};

type ChapterKey = keyof typeof CHAPTERS;

// -----------------------------
// Local storage helpers
// -----------------------------
const STORAGE_KEY = "sunflower_v1";
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { reflections: {}, garden: {} };
  } catch {
    return { reflections: {}, garden: {} };
  }
}
function saveState(next: any) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

// -----------------------------
// Minimal rule-based "AI" helpers
// -----------------------------
const QUICK_HELP_PRESETS: Record<ChapterKey, (msg: string) => string[]> = {
  knowing: (msg) => [
    "Acknowledge uniqueness: 'Everyone is special in their own way.'",
    "Ask one discovery question: 'What do you like about yourself today?'",
    "Model it yourself in one sentence.",
  ],
  selftalk: (msg) => [
    "Reflect back feeling: 'It’s okay to feel that.'",
    "Offer a kinder rephrase: 'Try: I’m learning and I keep trying.'",
    "End with an affirmation together.",
  ],
  emotions: (msg) => [
    "Name the feeling/energy: 'Is it more like a storm or a cloud?'",
    "Regulate: 3 slow breaths or a 20‑sec shake‑it‑out.",
    "Plan: 'What would help your feeling next?'",
  ],
  growth: (msg) => [
    "Normalize struggle: 'Most new things feel wobbly at first.'",
    "Tiny step: 'Let’s try just 2 minutes or the first petal.'",
    "Praise effort: 'You kept trying—that grows your brain.'",
  ],
  courage: (msg) => [
    "Acknowledge fear: 'Courage is trying while scared.'",
    "Choose one tiny brave step together.",
    "Celebrate trying, not outcome.",
  ],
  body: (msg) => [
    "Reframe to function: 'Bodies help us do things.'",
    "Ask: 'What did your legs/hands help you do today?'",
    "Say thanks to the body part together.",
  ],
  kindness: (msg) => [
    "Spot a small helpful act to do now.",
    "Do it together in 60 seconds.",
    "Reflect: 'How did that feel inside?'",
  ],
  gratitude: (msg) => [
    "Find one small good thing from today.",
    "Write/draw it in 1 line.",
    "Say thank you out loud together.",
  ],
};

const CALM_MAP = {
  Angry: ["Name the feeling: 'I see your anger.'", "3 dragon breaths (in nose, out mouth).", "Squeeze-hold-release hands x3."],
  Sad: ["Name sadness gently.", "Butterfly hug (tap shoulders) x10.", "Pick a comfort item."],
  Tired: ["Two slow breaths.", "Sip water.", "Stretch arms to the sky."],
  Excited: ["Jump and count to 10.", "Big inhale, long exhale.", "Channel energy into the page."],
};

type CalmKey = keyof typeof CALM_MAP;

// -----------------------------
// UI Components
// -----------------------------
function Card({ title, children, right }: any) {
  return (
    <div className="rounded-2xl shadow-md border p-4 bg-white/80">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-lg">{title}</h3>
        {right}
      </div>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}

function Chip({ children }: any) {
  return (
    <span className="inline-block text-xs px-2 py-1 bg-yellow-100 border border-yellow-200 rounded-full mr-2 mb-2">
      {children}
    </span>
  );
}

function Section({ title, children }: any) {
  return (
    <section className="mb-6">
      <h2 className="text-xl font-bold mb-3">{title}</h2>
      {children}
    </section>
  );
}

// -----------------------------
// Main App
// -----------------------------
export default function App() {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : "");
  const initialKey = (params.get("chapter") as ChapterKey) || "growth";
  const [chapterKey, setChapterKey] = useState<ChapterKey>(initialKey);
  const chapter = CHAPTERS[chapterKey];

  const [store, setStore] = useState<any>({ reflections: {}, garden: {} });
  const [quickMsg, setQuickMsg] = useState("");
  const [calm, setCalm] = useState<CalmKey | null>(null);
  const [affirmationIdx, setAffirmationIdx] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    const loaded = loadState();
    setStore(loaded);
  }, []);

  // Save reflection
  function saveReflection() {
    const now = new Date().toISOString();
    const next = {
      ...store,
      reflections: {
        ...store.reflections,
        [chapterKey]: [...(store.reflections[chapterKey] || []), { at: now, note }],
      },
      garden: {
        ...store.garden,
        [chapterKey]: (store.garden[chapterKey] || 0) + 1,
      },
    };
    setStore(next);
    saveState(next);
    setNote("");
    alert("🌻 Memory saved! Your garden grew a petal.");
  }

  const gardenTotal = useMemo(() => Object.values(store.garden || {}).reduce((a: any, b: any) => a + (b as number), 0), [store]);

  function cycleAffirmation() {
    setAffirmationIdx((i) => (i + 1) % chapter.affirmations.length);
  }

  const quickHelp = QUICK_HELP_PRESETS[chapterKey](quickMsg);

  return (
    <div className="min-h-screen bg-gradient-to-b from-yellow-50 to-white text-slate-800">
      <div className="max-w-4xl mx-auto p-4 sm:p-8">
        {/* Header */}
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Sunflower Companion</h1>
            <p className="text-sm opacity-80">Tiny coach for big feelings — scan & bloom together.</p>
          </div>
          <div className="text-right">
            <div className="text-sm">Garden: <strong>{gardenTotal}</strong> petals</div>
            <select
              className="mt-2 border rounded-md px-2 py-1 text-sm"
              value={chapterKey}
              onChange={(e) => setChapterKey(e.target.value as ChapterKey)}
            >
              {Object.values(CHAPTERS).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.title}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Chapter summary */}
        <Card
          title={`${chapter.icon} ${chapter.title}`}
          right={<span className="text-xs px-2 py-1 bg-green-100 border border-green-200 rounded-full">Goal: {chapter.goal}</span>}
        >
          <div className="mb-2">
            <div className="font-semibold mb-1">Do</div>
            <div>{chapter.do.map((d, i) => (<Chip key={i}>{d}</Chip>))}</div>
          </div>
          <div>
            <div className="font-semibold mb-1">Don’t</div>
            <div>{chapter.dont.map((d, i) => (<Chip key={i}>{d}</Chip>))}</div>
          </div>
        </Card>

        {/* Start Coaching */}
        <Section title="▶️ Start Activity Coaching">
          <Card title="Guided steps">
            <ol className="list-decimal ml-6 space-y-2">
              <li>Read the short story on this page together.</li>
              <li>Ask: <em>{chapter.scripts[0]}</em></li>
              <li>Invite a tiny step: <em>{chapter.scripts[1]}</em></li>
              <li>Say the affirmation below together.</li>
            </ol>
          </Card>
        </Section>

        {/* Quick Help */}
        <Section title="💬 Ask for Quick Help">
          <Card title="Describe what's happening">
            <textarea
              value={quickMsg}
              onChange={(e) => setQuickMsg(e.target.value)}
              placeholder="e.g., Child is frustrated the drawing looks messy."
              className="w-full border rounded-md p-2 h-20"
            />
            <div className="mt-3">
              <div className="font-semibold mb-2">Try this now:</div>
              <ul className="list-disc ml-6 space-y-1">
                {quickHelp.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          </Card>
        </Section>

        {/* Calm Coach */}
        <Section title="🧘 Calm Coach (Emotion Helper)">
          <Card title="Choose the current feeling">
            <div className="flex flex-wrap gap-2 mb-3">
              {Object.keys(CALM_MAP).map((k) => (
                <button
                  key={k}
                  onClick={() => setCalm(k as CalmKey)}
                  className={`px-3 py-1 rounded-full border ${calm === k ? 'bg-yellow-200' : 'bg-white'}`}
                >
                  {k}
                </button>
              ))}
            </div>
            {calm && (
              <div>
                <div className="font-semibold mb-1">Coaching steps:</div>
                <ul className="list-disc ml-6 space-y-1">
                  {CALM_MAP[calm].map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </Section>

        {/* Affirmation Builder */}
        <Section title="🌻 Affirmation Builder">
          <Card
            title="Say together"
            right={
              <button onClick={cycleAffirmation} className="text-xs px-2 py-1 border rounded-md">
                New
              </button>
            }
          >
            <p className="text-lg font-semibold">“{chapter.affirmations[affirmationIdx]}”</p>
            <p className="text-xs opacity-70 mt-1">Tap <em>New</em> for another variation.</p>
          </Card>
        </Section>

        {/* Reflection Journal */}
        <Section title="📔 Reflection Journal (Parent)">
          <Card title="Save a one‑line memory">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., She finished her brave badge even though she was nervous."
              className="w-full border rounded-md p-2 h-20"
            />
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={saveReflection}
                className="px-3 py-2 rounded-md bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-semibold"
              >
                Save memory & grow a petal
              </button>
              <span className="text-xs opacity-70">Stored locally on this device.</span>
            </div>
            {/* List reflections for this chapter */}
            {store.reflections?.[chapterKey]?.length > 0 && (
              <div className="mt-4">
                <div className="font-semibold">Past memories</div>
                <ul className="text-sm list-disc ml-6 space-y-1">
                  {store.reflections[chapterKey].map((r: any, idx: number) => (
                    <li key={idx}>
                      <span className="opacity-60 mr-2">{new Date(r.at).toLocaleString()}</span>
                      {r.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </Section>

        {/* Garden */}
        <Section title="🌿 Sunflower Garden">
          <Card title="Your growth so far">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.values(CHAPTERS).map((c) => (
                <div key={c.id} className="border rounded-xl p-3 text-center bg-white/70">
                  <div className="text-2xl">{c.icon}</div>
                  <div className="text-sm font-semibold mt-1">{c.title}</div>
                  <div className="text-xs opacity-70">petals: {store.garden?.[c.id] || 0}</div>
                </div>
              ))}
            </div>
            <p className="text-sm mt-3 opacity-80">Each saved memory grows one petal. Keep blooming together 🌻</p>
          </Card>
        </Section>

        {/* Footer */}
        <footer className="mt-10 text-center text-xs opacity-60">
          <p>Educational guidance only. No personal data required. Built for quick, calm coaching.</p>
        </footer>
      </div>
    </div>
  );
}

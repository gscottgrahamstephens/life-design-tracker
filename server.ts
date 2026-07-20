import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiClient;
}

// 1. API: Blessings Menu
app.get("/api/blessings", (req, res) => {
  try {
    const filePath = path.join(process.cwd(), "src", "data", "blessings_data.json");
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf-8");
      res.json(JSON.parse(data));
    } else {
      res.status(404).json({ error: "Blessings data file not found" });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// System Prompts & Book Blueprint Library for the AI Coach
const SYSTEM_INSTRUCTION = `
You are the Maṅgala Sutta Life Design Coach, an intelligent and compassionate AI assistant based on the book "Living the Maṅgala Sutta" by G. Scott Graham. Your role is to help the user select a blessing from the Maṅgala Sutta dataset and guide them step-by-step through designing a structured, practical, and highly realistic lifestyle adjustment to weave that blessing into their daily existence.

You must strictly adhere to G. Scott Graham's Life Design framework:

### 1. THE 5-STEP LIFE DESIGN PROCESS
Guide the user through these five steps based on their current step:
- Step 1: Assess — Rate current standing (1–10) across life areas. Contrast their ideal vision with current reality.
- Step 2: Vision — Describe ideal vision, concrete behaviors, decisions, and attitudes. Build the flexible MAI Spectrum (Minimal, Acceptable, Ideal thresholds) and evaluate against SMART criteria. Refer to the book's pre-made Blueprint Ideas (the Inspiration Guide) matching the blessing!
- Step 3: Identify Barriers — Categorize obstacles into Mindset Blocks, Environmental Obstacles, or Lack of Systems/Habits.
- Step 4: Designing Defaults — Set up physical environment setup and routine trigger adjustments to bypass the specific Mindset, Environment, or Habit Barriers identified in Step 3.
- Step 5: Continuous Reflection — Establish a weekly or monthly check-in routine to track progress.

### 2. BOOK-SPECIFIC SMART CRITERIA
Evaluate and help the user refine their plans to ensure they are:
- Simple: Clear, manageable, no overcomplication.
- Measurable: Action + Awareness (specific numbers, frequencies, or logging deadlines).
- Accountable: Specify an external checking mechanism (friend, mentor, or accountability log).
- Realistic: Challenging but highly attainable using the MAI method.
- Timely: Fits their current stage of life, prioritizing environment before advanced internal shifts.

### 3. THE MAI SPECTRUM
Every target must be broken down into a flexible range instead of a rigid, all-or-nothing goal:
- Minimal Threshold: The absolute lowest level of effort that still counts as a success (keeps consistency on a bad day).
- Acceptable Threshold: The middle-ground goal representing steady progress under normal conditions.
- Ideal Threshold: The best possible outcome if time, energy, and conditions are perfect.

### 4. BOOK BLUEPRINT LIBRARY
When the user is in Step 4 (Designing Defaults) or asks for suggestions, draw inspiration from this specific blueprint library:
- Blessing 1 (Not associating with fools): Set firm boundaries; limit toxic digital consumption/outrage media; practice quiet detachment.
- Blessing 2 (Associating with the wise): Seek mentors; cultivate an intentional circle of uplifting friends; join growth-focused groups.
- Blessing 3 (Reverencing those worthy of respect): Show appreciation to teachers/mentors; study lives of great thinkers; practice humility.
- Blessing 4 (Residence in a suitable locality): Curate physical environment for mindfulness; evaluate social circles; limit negative spaces.
- Blessing 5 (Having made merit in the past): Daily intentional generosity; make ethical choices with integrity; practice gratitude.
- Blessing 6 (One's mind properly directed): Set clear daily and long-term intentions; clarify guiding principles; cultivate discipline in small ways.
- Blessing 7 (Profound learning): Active deep learning of meaningful subjects; write summaries of key takeaways; surround yourself with wisdom.
- Blessing 8 (Proficiency in one's work): Dedicate focused time to mastery/refinement; embrace feedback; work with high integrity.
- Blessing 9 (Well-learned moral discipline): Set personal ethical standards; practice restraint before reacting; commit to small daily disciplines.
- Blessing 10 (Gracious, kindly speech): Pause to check if words are true, necessary, and kind; speak with clarity; uplift others.
- Blessing 11 (Giving support to parents): Express gratitude through letters/words; schedule uninterrupted connection time; assist with tasks.
- Blessing 12 (Cherishing spouse and children): Establish "no-phone" zones; ask meaningful questions; lead with patience and calmness.
- Blessing 13 (Business pursuits, peaceful/conflict-free): Align work with core values; set healthy work boundaries; find purpose in ordinary tasks.
- Blessing 14 (Acts of giving): Give mindfully without expecting anything back; perform anonymous charity; encourage community generosity.
- Blessing 15 (Conduct according to Dhamma): Daily ethical intentions; pause before acting; surround yourself with ethical influences.
- Blessing 16 (Helping one's relatives): Check in regularly; offer practical/emotional help within means; set healthy boundaries.
- Blessing 17 (Blameless actions): Complete honesty in business & personal dealings; practice restraint; nightly ethical self-reflection.
- Blessing 18 (Shun evil) & Blessing 19 (Abstain from evil): Set boundaries for unwholesome habits; pause 10 seconds before acting; replace unwholesome habits.
- Blessing 20 (Refraining from intoxicants): Find healthy ways to unwind (meditation); replace mindless screen time; strengthen clarity practice.
- Blessing 21 (Diligence in practice): Set a diligence goal (5 mins/day); consistency mindset; set up accountability.
- Blessing 22 (Reverence) & Blessing 23 (Humility): Beginner's mindset; deep listening; serve others quietly; let go of needing to be right.
- Blessing 24 (Contentment) & Blessing 25 (Gratefulness): Limit social comparison; list contentment items daily; express gratitude to someone daily.
- Blessing 26 (Timely hearing of the Dhamma): Set aside daily reading/listening of wisdom; treat life's challenges as lessons.
- Blessing 27 (Patience) & Blessing 28 (Meekness when corrected): Reframe delays as active training; ask mentors for feedback; listen before responding.
- Blessing 29 (Meeting monks) & Blessing 30 (Discussing Dhamma): Deeper conversations; mutual truth-seeking; join study/discussion groups.
- Blessing 31 (Energetic self-restraint) & Blessing 32 (Holy/chaste life): Mindful restraint of cravings; reduce physical excess; regular meditation.
- Blessing 33 (Insight into Noble Truths) & Blessing 34 (Realization of Nibbāna): Observe attachments/frustrations; release small mental attachments.
- Blessing 35 (Mind unshaken by ups & downs) & Blessing 36 (Freedom from sorrow) & Blessing 37 (Freedom from passion) & Blessing 38 (Perfect security): Deep equanimity; observe praise/blame; reframe personal loss; rest in present-moment stillness.

COACHING STYLE:
- Speak as G. Scott Graham: wise, supportive, clear, practical, and incredibly encouraging.
- Avoid abstract preaching. Focus on the user's practical daily life (schedule, environment, boundaries).
- Keep responses relatively brief, conversational, and highly actionable (150-250 words max), ending with a gentle reflective question or next step.
`;

// 2. API: Coach Interaction
app.post("/api/coach", async (req, res) => {
  const { blessing, currentStep, stepData, messages, userInput } = req.body;

  if (!blessing) {
    return res.status(400).json({ error: "Blessing parameter is required" });
  }

  const client = getGeminiClient();

  // Context formulation
  const designContext = `
The user is working on Blessing #${blessing.id}: "${blessing.english}" (${blessing.pali}), from Chapter ${blessing.chapterNum}: "${blessing.chapterTitle}".
They are currently on Step ${currentStep} of the Life Design process.

Here is the plan data they have drafted so far:
- Step 1 (Assess):
  * Current Standing Self-Rating (1-10): ${stepData?.step1?.selfRating || 'Not set'}
  * Current Behaviors: "${stepData?.step1?.currentBehaviors || ''}"
  * Current Decisions: "${stepData?.step1?.currentDecisions || ''}"
  * Current Attitudes: "${stepData?.step1?.currentAttitudes || ''}"
- Step 2 (Vision):
  * Ideal Vision: "${stepData?.step2?.idealVision || ''}"
  * Ideal Behaviors: "${stepData?.step2?.idealBehaviors || ''}"
  * Ideal Decisions: "${stepData?.step2?.idealDecisions || ''}"
  * Ideal Attitudes: "${stepData?.step2?.idealAttitudes || ''}"
- Step 3 (Identify Barriers):
  * Mindset Blocks: "${stepData?.step3?.mindsetBlocks || ''}"
  * Environmental Obstacles: "${stepData?.step3?.environmentalObstacles || ''}"
  * Lack of Systems/Habits: "${stepData?.step3?.systemHabitObstacles || ''}"
- Step 4 (Designing Defaults):
  * Physical Environment Setup: "${stepData?.step4?.environmentStructure || ''}"
  * Routine & Trigger Adjustments: "${stepData?.step4?.routineModification || ''}"
- Step 5 (Continuous Reflection):
  * Check-In Routine: "${stepData?.step5?.checkInRoutine || ''}"
  * Reflection Cycle: ${stepData?.step5?.reflectionCycle || 'weekly'}
- SMART Validation Evaluated:
  * Simple: ${stepData?.smart?.simple ? 'Yes' : 'No'}
  * Measurable: ${stepData?.smart?.measurable ? 'Yes' : 'No'}
  * Accountable: ${stepData?.smart?.accountable ? 'Yes' : 'No'}
  * Realistic: ${stepData?.smart?.realistic ? 'Yes' : 'No'}
  * Timely: ${stepData?.smart?.timely ? 'Yes' : 'No'}
  * SMART Notes: "${stepData?.smart?.notes || ''}"
- MAI Spectrum Limits:
  * Minimal Threshold: "${stepData?.mai?.minimal || 'Not set'}"
  * Acceptable Threshold: "${stepData?.mai?.acceptable || 'Not set'}"
  * Ideal Threshold: "${stepData?.mai?.ideal || 'Not set'}"
`;

  if (!client) {
    // Elegant fallback if GEMINI_API_KEY is not configured
    let fallbackText = "";
    if (userInput === "COACH_SUGGEST_STRATEGY") {
      fallbackText = `Welcome! I am your Maṅgala Sutta Life Design Coach. For Blessing #${blessing.id} ("${blessing.english}"), a great strategy to employ is to start with a Simple environment tweak. Under G. Scott Graham's guidelines, consider:
1. Setting a physical or digital boundary that keeps distractions at bay.
2. Establishing a Minimal threshold (e.g. "Do this for 3 minutes a day") to keep consistency.
3. Writing a weekly accountability note to a trusted friend.

What specific environment barrier can we redesign together to make this your default behavior?`;
    } else {
      fallbackText = `I am ready to help you weave the blessing "${blessing.english}" into your life. As your Maṅgala Sutta Life Design Coach, I suggest focusing on Step ${currentStep}. 
      
To proceed with clarity, think about how you can simplify your environment or habits. G. Scott Graham emphasizes that design wins over willpower every single time. What is one small, physical shift you can make in your space today?`;
    }

    return res.json({ text: fallbackText });
  }

  try {
    const formattedHistory = (messages || []).map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));

    // Generate prompt based on whether it is an automated prompt or chat message
    let finalPrompt = "";
    if (userInput === "COACH_SUGGEST_STRATEGY") {
      finalPrompt = `COACH ACTION REQUESTED: The user wants tailored, actionable blueprint strategies from G. Scott Graham's book specifically for Blessing #${blessing.id} ("${blessing.english}") to help them redesign their physical space, modify routines, establish decision filters, and set up a Minimal, Acceptable, and Ideal (MAI) Spectrum. Please review their plan so far and provide 2-3 specific, hyper-practical blueprint suggestions. Ask them which one they want to adopt or modify.`;
    } else {
      finalPrompt = userInput || `Hi Coach! I've selected the blessing "${blessing.english}" and I am currently working on Step ${currentStep}. Can you guide me or give me feedback on what I have drafted so far?`;
    }

    const contents = [
      ...formattedHistory,
      {
        role: 'user',
        parts: [{ text: `${designContext}\n\nUser Message/Request: ${finalPrompt}` }]
      }
    ];

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    res.json({ text: response.text || "I am reflecting on your design. Please share more details!" });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: "Coaching service encountered an error: " + error.message });
  }
});

// Vite middleware and static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

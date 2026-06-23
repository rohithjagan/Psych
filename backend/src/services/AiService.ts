import { BehavioralTrait, QuestionData, ScenarioCategory } from "../types";
import { ENV } from "../config/env";

// ============================================================
// DYNAMIC SCENARIO VARIATION DATA — used by synthetic generator
// ============================================================

const TRAIT_SCENARIOS: Record<BehavioralTrait, Array<{
  context: string;
  hook: string;
  good: string;
  neutral: string;
  avoidant: string;
  bad: string;
}>> = {
  Integrity: [
    { context: "shopping", hook: "You notice the cashier gave you $20 extra in change by mistake and no one is watching.", good: "Return immediately and point out the error.", neutral: "Keep it, telling yourself it balances out past overcharges.", avoidant: "Walk faster out of the store to avoid awkwardness.", bad: "Pocket it and feel relieved about the free money." },
    { context: "neighbor's parcel", hook: "A neighbour's valuable parcel was mistakenly delivered to your door. The sender's gift receipt is inside.", good: "Deliver it to the correct neighbour the same day.", neutral: "Open just enough to check if it's valuable, then return it.", avoidant: "Leave it outside your door and hope they find it.", bad: "Keep it, reasoning that 'finders keepers'." },
    { context: "exam answers", hook: "A classmate texts you the answers to tomorrow's test, saying everyone is sharing them.", good: "Delete the message and study on your own.", neutral: "Skim them to gauge what topics to focus on but don't memorise.", avoidant: "Ignore the text but don't tell anyone about it either.", bad: "Memorise all the answers to guarantee a top score." },
    { context: "lost wallet", hook: "You find a wallet with cash and ID in the park, and the owner's contact is inside.", good: "Call the owner and arrange to return everything intact.", neutral: "Turn it in to a nearby shop but remove a small amount for 'effort'.", avoidant: "Leave it where it is so someone else handles the responsibility.", bad: "Take the cash and toss the wallet in a bin." },
  ],
  Ownership: [
    { context: "project mistake", hook: "You sent the wrong version of a report to an important client. Your manager has not noticed yet.", good: "Own the error immediately, inform the manager, and resend the correct file.", neutral: "Quietly resend the correct file and hope no one mentions the earlier one.", avoidant: "Wait for the client to raise it before doing anything.", bad: "Blame a colleague who reviewed the file before you sent it." },
    { context: "broken community property", hook: "You accidentally broke the shared garden gate while forcing it open. Repairs cost money.", good: "Inform the community committee and offer to pay for the repair.", neutral: "Leave an anonymous note explaining what happened.", avoidant: "Say nothing and hope it is attributed to wear and tear.", bad: "Blame the weak gate construction and refuse involvement." },
    { context: "missed deadline", hook: "Your portion of a group deadline was missed because you underestimated the time needed.", good: "Apologise, explain the cause honestly, and propose a recovery plan.", neutral: "Apologise but attribute part of the delay to unclear task requirements.", avoidant: "Wait for the group lead to confront you before addressing it.", bad: "Claim there was a miscommunication about the deadline date." },
  ],
  Adaptability: [
    { context: "cancelled event", hook: "The venue for a birthday party you organised calls to cancel the day before. 15 guests are expected.", good: "Immediately call an alternative venue and notify guests with the new plan.", neutral: "Post in the group chat that the venue cancelled and ask for suggestions.", avoidant: "Postpone the party by two weeks without checking guest availability.", bad: "Cancel entirely and blame the venue for the inconvenience." },
    { context: "route change", hook: "Your usual commute route is suddenly blocked due to roadworks with no clear detour sign.", good: "Use a map app to find the best alternative and leave earlier next time.", neutral: "Ask a local shopkeeper for directions and improvise.", avoidant: "Turn back home and declare you cannot make it today.", bad: "Try to push through the blocked route, causing more delays." },
    { context: "change of plans", hook: "A family trip you planned for months has to be rerouted due to bad weather at the destination.", good: "Research nearby alternatives and redesign the itinerary collaboratively.", neutral: "Accept the change but spend the trip mentioning what was lost.", avoidant: "Let someone else handle the change since you planned the original.", bad: "Insist on going anyway despite safety advisories." },
  ],
  Resilience: [
    { context: "business failure", hook: "A small side project you invested significant effort and savings into fails to gain traction after 6 months.", good: "Document the lessons, recover gradually, and consider a pivot with the knowledge gained.", neutral: "Take a break, then slowly explore a different approach.", avoidant: "Stop pursuing any new ideas to avoid future losses.", bad: "Blame market conditions entirely and abandon the entrepreneurial mindset." },
    { context: "rejection", hook: "You apply for a community leadership role you really wanted and are not selected despite strong preparation.", good: "Ask for feedback, acknowledge the decision, and apply again with improvements.", neutral: "Accept the result quietly and look for other opportunities.", avoidant: "Decide leadership roles are not worth the effort.", bad: "Argue publicly that the selection process was unfair and biased." },
    { context: "health setback", hook: "A minor but recurring illness disrupts your plans and energy for several weeks.", good: "Adjust your schedule, seek proper medical advice, and maintain the most important commitments.", neutral: "Rest more and delegate tasks where possible until recovered.", avoidant: "Cancel all responsibilities and wait until fully healthy to re-engage.", bad: "Ignore symptoms, push through everything, and risk worsening the condition." },
  ],
  Communication: [
    { context: "family misunderstanding", hook: "A message you sent in a family group was misread, causing a relative to feel hurt and ignored.", good: "Call them directly, clarify your intent, and sincerely apologise for the misreading.", neutral: "Send a follow-up message in the group clarifying what you meant.", avoidant: "Wait for the tension to pass naturally without addressing it.", bad: "Stand your ground and point out where they misread the message." },
    { context: "neighbour complaint", hook: "A neighbour complains your gatherings are too loud, but you believe the noise is reasonable.", good: "Listen to their concern openly, find a compromise, and offer to check in with them next time.", neutral: "Apologise but defend your right to host within reasonable hours.", avoidant: "Avoid the neighbour to prevent further confrontation.", bad: "Dismiss the complaint and continue as before, arguing it's your right." },
    { context: "feedback delivery", hook: "A close friend asks for your honest opinion on their business plan, which has a serious flaw.", good: "Provide clear, specific, kind feedback highlighting both strengths and the flaw.", neutral: "Compliment the plan heavily and gently hint at some concerns.", avoidant: "Say it looks 'pretty good' to avoid damaging the friendship.", bad: "List only the negatives bluntly without acknowledging their effort." },
  ],
  Teamwork: [
    { context: "unequal effort", hook: "In a volunteer project, one member is not contributing their share, creating stress for the rest.", good: "Have a private, respectful conversation to understand their challenges and offer help.", neutral: "Raise the issue in the group meeting diplomatically.", avoidant: "Absorb the extra work to avoid conflict but feel resentful.", bad: "Call them out publicly in the group chat." },
    { context: "decision conflict", hook: "Your friend group is divided on where to hold a reunion — half want a beach trip, half want a cabin. You have a preference.", good: "Facilitate a vote and fully commit to whichever option wins.", neutral: "Share your preference clearly but tell others the final decision is theirs.", avoidant: "Say you're fine with anything and let others argue it out.", bad: "Push strongly for your preference and refuse to drop it until others agree." },
    { context: "shared task", hook: "You are faster than your team partner at a shared task. They are struggling with their portion.", good: "Offer to help them finish their portion so the overall goal is met.", neutral: "Finish yours first then offer help if time allows.", avoidant: "Focus only on your work and submit your portion on time.", bad: "Take over their portion without asking, making them feel incompetent." },
  ],
  CriticalThinking: [
    { context: "viral information", hook: "A family member shares an alarming viral article about a health risk. The claims seem extreme but are spreading fast.", good: "Research the topic from official medical and scientific sources before forming an opinion.", neutral: "Tell them to verify the information before acting on it.", avoidant: "Share it further to be safe, 'just in case' it's true.", bad: "Dismiss it entirely as misinformation without checking." },
    { context: "financial advice", hook: "A trusted friend strongly recommends a new investment claiming guaranteed high returns within a month.", good: "Research the investment thoroughly and consult a licensed financial adviser first.", neutral: "Look it up online using reputable sources before deciding.", avoidant: "Ignore the advice to avoid risk without further investigation.", bad: "Invest immediately because you trust your friend's confidence." },
    { context: "conflicting reports", hook: "Two people you trust give you completely opposite accounts of the same event.", good: "Gather more evidence and consider each person's perspective and potential bias before concluding.", neutral: "Ask a third person who may have been present.", avoidant: "Believe neither account and treat the event as unresolvable.", bad: "Side immediately with the person you trust more without investigating." },
  ],
  DecisionQuality: [
    { context: "purchase decision", hook: "You need to buy a laptop urgently. One is half the price but has mixed reviews; the other is proven but stretches your budget.", good: "Compare requirements, read verified reviews, and choose the option that meets your actual needs.", neutral: "Ask friends with similar experience for a recommendation before buying.", avoidant: "Delay the purchase indefinitely to avoid making the wrong choice.", bad: "Buy the cheaper one immediately to save money without further research." },
    { context: "helping two people", hook: "Two close people need help at the same time — one with a practical task, one with an emotional issue.", good: "Quickly assess urgency and impact, address the more time-sensitive need first, then the other.", neutral: "Do a quick check-in with both and decide on the spot.", avoidant: "Apologise to both and say you can't help right now to avoid choosing.", bad: "Pick the easier task to help with so you can be done quickly." },
    { context: "travel choice", hook: "You must choose between visiting an elderly relative or attending an important friend's event on the same day.", good: "Weigh the importance and reschedulability of each, decide, and communicate your decision kindly.", neutral: "See if you can do both by splitting your time.", avoidant: "Cancel both to avoid the stress of choosing.", bad: "Skip the elderly relative automatically since the friend's event seems more fun." },
  ],
  LearningAgility: [
    { context: "unfamiliar task", hook: "You are asked to cook a complex dish you have never made for an upcoming family dinner.", good: "Research the recipe thoroughly, practice if time allows, and ask for tips from someone experienced.", neutral: "Watch a quick video tutorial and attempt it on the day.", avoidant: "Order food instead to guarantee the meal goes well.", bad: "Attempt it from memory with no preparation and hope for the best." },
    { context: "new technology", hook: "A new app replaces the familiar tool your community group has been using for events.", good: "Explore the new app proactively, learn its features, and help others adapt to it.", neutral: "Learn just enough to complete your own tasks on the app.", avoidant: "Continue using the old method and ask someone to convert your inputs.", bad: "Refuse to use the new app and complain it wasn't needed." },
    { context: "feedback on error", hook: "Someone skilled in an area where you made a mistake takes the time to explain what went wrong and how to improve.", good: "Listen carefully, take notes, and apply the corrections the next time you encounter the situation.", neutral: "Thank them and revisit the advice later when you have time.", avoidant: "Nod along but privately doubt whether their advice applies to your situation.", bad: "Defend your original approach and dismiss their input as a different style." },
  ],
  EmotionalRegulation: [
    { context: "public criticism", hook: "You are criticised sharply in front of others for something you genuinely tried hard on.", good: "Stay calm, listen to the criticism without interrupting, and respond with measured words later.", neutral: "Feel hurt but keep composure publicly and process it privately.", avoidant: "Leave the situation immediately to avoid an emotional reaction.", bad: "Respond sharply in the moment and say things you later regret." },
    { context: "losing a game", hook: "You lose a competitive board game to a younger sibling after investing serious effort in the match.", good: "Congratulate them sincerely and reflect on what you can learn from their strategy.", neutral: "Congratulate them but feel internally disappointed for a while.", avoidant: "Politely excuse yourself to avoid letting your frustration show.", bad: "Accuse them of luck and insist on a rematch immediately." },
    { context: "long wait", hook: "After waiting 45 minutes for a service appointment, you are told there is still a long wait ahead.", good: "Calmly ask for a realistic time estimate and find a productive way to use the waiting time.", neutral: "Express mild frustration to the staff but continue waiting.", avoidant: "Leave without saying anything and bottle up the irritation.", bad: "Demand to be seen immediately and raise your voice at the counter." },
  ],
};

const DIFFICULTY_MAP: Record<string, "easy" | "medium" | "hard"> = {
  "0": "easy", "1": "medium", "2": "hard",
};

export class AiService {
  /**
   * Checks if an external AI provider is configured in the environment variables.
   */
  static isAiConfigured(): boolean {
    return !!(ENV.GEMINI_API_KEY || ENV.OPENAI_API_KEY);
  }

  /**
   * Generates a scenario question for the given trait and category using LLM.
   * Falls back to the synthetic dynamic generator if no API key is configured.
   */
  static async generateScenarioQuestion(
    trait: BehavioralTrait,
    category: ScenarioCategory
  ): Promise<Omit<QuestionData, "id"> | null> {
    if (!this.isAiConfigured()) {
      console.log(`[AI SERVICE] No API key — activating Synthetic Dynamic Generator for: ${trait}`);
      return this.syntheticDynamicGenerator(trait, category);
    }

    const prompt = this.buildPrompt(trait, category);

    // 1. Try Gemini first if key available
    if (ENV.GEMINI_API_KEY) {
      try {
        return await this.callGemini(prompt);
      } catch (err: any) {
        console.warn("[AI SERVICE] Gemini failed, checking OpenAI fallback...", err.message);
      }
    }

    // 2. Try OpenAI if key available
    if (ENV.OPENAI_API_KEY) {
      try {
        return await this.callOpenAI(prompt);
      } catch (err: any) {
        console.warn("[AI SERVICE] OpenAI failed, falling back to synthetic generator...", err.message);
      }
    }

    // 3. Fallback to synthetic dynamic generator if both external APIs fail
    return this.syntheticDynamicGenerator(trait, category);
  }

  /**
   * Synthetic Dynamic Question Generator — produces unique, trait-targeted questions
   * without requiring any API key. Rotates across rich scenario banks with randomised
   * context details, option orderings, and difficulty levels to maximise variety.
   */
  static syntheticDynamicGenerator(
    trait: BehavioralTrait,
    category: ScenarioCategory
  ): Omit<QuestionData, "id"> {
    const bank = TRAIT_SCENARIOS[trait];
    if (!bank || bank.length === 0) {
      return this.hardFallback(trait, category);
    }

    // Pick a random scenario template from the trait bank
    const idx = Math.floor(Math.random() * bank.length);
    const template = bank[idx];

    // Randomly assign difficulty based on current timestamp remainder
    const diffKey = String(Math.floor(Date.now() / 1000) % 3) as "0" | "1" | "2";
    const difficulty = DIFFICULTY_MAP[diffKey] || "medium";

    // Build 4 options with deterministic key assignment but shuffled order
    const rawOptions = [
      { key: "A" as const, text: template.good, weight: 3 },
      { key: "B" as const, text: template.neutral, weight: 1 },
      { key: "C" as const, text: template.avoidant, weight: -1 },
      { key: "D" as const, text: template.bad, weight: -3 },
    ];

    // Shuffle option order for variety using Fisher-Yates (so 'good' isn't always option A)
    for (let i = rawOptions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rawOptions[i], rawOptions[j]] = [rawOptions[j], rawOptions[i]];
    }

    // Re-assign stable A/B/C/D keys after shuffle
    const keys: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];
    const options = rawOptions.map((opt, i) => ({
      key: keys[i],
      text: opt.text,
      weights: { [trait]: opt.weight } as Partial<Record<BehavioralTrait, number>>,
    }));

    console.log(`[AI SERVICE] Synthetic question generated — Trait: ${trait}, Context: "${template.context}", Difficulty: ${difficulty}`);

    return {
      scenario: template.hook,
      targetTrait: trait,
      difficulty,
      category,
      options,
    };
  }

  private static buildPrompt(trait: BehavioralTrait, category: ScenarioCategory): string {
    return `Generate a psychometric scenario question for the behavioral trait "${trait}" under the category "${category}".
Rules:
1. Scenario must be based on a generalized everyday-life situation (family, friends, neighborhood, financial choices, unexpected daily troubles, etc.).
2. Do NOT use role-specific words (like engineer, manager, client, corporate, patient, nurse). Keep it common to anyone.
3. Do NOT use emotional, clinical, or diagnostic words (anxious, depressed, lying, dishonest, stressed).
4. Provide exactly 4 options: A, B, C, and D.
5. Attach hidden integer weights to options for the target trait "${trait}". The weights should range between -3 and +3.
6. Return ONLY a valid JSON object matching the schema below. Do not include markdown code block formatting.

JSON Output Schema:
{
  "scenario": "Scenario description text...",
  "targetTrait": "${trait}",
  "difficulty": "medium",
  "category": "${category}",
  "options": [
    { "key": "A", "text": "Option A text...", "weights": { "${trait}": 2 } },
    { "key": "B", "text": "Option B text...", "weights": { "${trait}": -1 } },
    { "key": "C", "text": "Option C text...", "weights": { "${trait}": 1 } },
    { "key": "D", "text": "Option D text...", "weights": { "${trait}": -3 } }
  ]
}`;
  }

  /**
   * Calls Google Gemini REST API with a 10-second timeout.
   */
  private static async callGemini(prompt: string): Promise<Omit<QuestionData, "id"> | null> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${ENV.GEMINI_API_KEY}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Gemini API returned status ${response.status}: ${await response.text()}`);
      }

      const data = (await response.json()) as any;
      const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textContent) throw new Error("Empty response content from Gemini.");

      return this.cleanAndParseJson(textContent);
    } catch (err: any) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  /**
   * Calls OpenAI GPT API with a 10-second timeout.
   */
  private static async callOpenAI(prompt: string): Promise<Omit<QuestionData, "id"> | null> {
    const url = "https://api.openai.com/v1/chat/completions";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ENV.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "You are a specialized psychometric survey designer. You output strict JSON only." },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`OpenAI API returned status ${response.status}: ${await response.text()}`);
      }

      const data = (await response.json()) as any;
      const textContent = data.choices?.[0]?.message?.content;
      if (!textContent) throw new Error("Empty response content from OpenAI.");

      return this.cleanAndParseJson(textContent);
    } catch (err: any) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  /**
   * Strips markdown code fences and parses JSON safely.
   */
  private static cleanAndParseJson(text: string): Omit<QuestionData, "id"> {
    let clean = text.trim();
    if (clean.startsWith("```json")) clean = clean.slice(7);
    if (clean.startsWith("```")) clean = clean.slice(3);
    if (clean.endsWith("```")) clean = clean.slice(0, -3);
    return JSON.parse(clean.trim());
  }

  /**
   * Hard fallback: deterministic, minimal question if all generation paths fail.
   */
  private static hardFallback(
    trait: BehavioralTrait,
    category: ScenarioCategory
  ): Omit<QuestionData, "id"> {
    return {
      scenario: "A community group you are part of needs a volunteer to take on an unpopular but necessary task. Nobody is stepping forward. What do you do?",
      targetTrait: trait,
      difficulty: "medium",
      category,
      options: [
        { key: "A", text: "Volunteer immediately and figure out the details as you go.", weights: { [trait]: 3 } },
        { key: "B", text: "Wait to see if someone else volunteers before deciding.", weights: { [trait]: 0 } },
        { key: "C", text: "Suggest that the task should be split among several people.", weights: { [trait]: 1 } },
        { key: "D", text: "Stay quiet and hope the need goes away on its own.", weights: { [trait]: -3 } },
      ],
    };
  }
}

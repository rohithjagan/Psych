import { db, isDbConnected } from "./db";
import { questionTemplates } from "./schema";
import { SEED_TEMPLATES } from "../services/InMemoryStore";
import { v4 as uuidv4 } from "uuid";

export async function seedDatabase() {
  if (!isDbConnected || !db) {
    console.log("⚠️ Database is offline. Seed script skipped (In-memory templates are active).");
    return;
  }

  try {
    console.log("🌱 Checking if database templates are already seeded...");
    const existing = await db.select().from(questionTemplates).limit(1);

    if (existing.length === 0) {
      console.log(`🌱 Seeding ${SEED_TEMPLATES.length} default psychometric scenario templates...`);
      const inserts = SEED_TEMPLATES.map((t) => ({
        id: uuidv4(),
        scenario: t.scenario,
        targetTrait: t.targetTrait,
        difficulty: t.difficulty,
        options: t.options as any,
        category: t.category,
      }));

      await db.insert(questionTemplates).values(inserts);
      console.log("⚡ Database templates seeded successfully.");
    } else {
      console.log("🌱 Database already has templates. Skipping seed.");
    }
  } catch (err: any) {
    console.error("❌ Failed to seed database templates:", err.message);
  }
}

// Execute if run directly
if (require.main === module) {
  seedDatabase().then(() => process.exit(0));
}

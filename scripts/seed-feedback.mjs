// Replaces ALL feedback in MongoDB with src/data/defaultFeedback.ts. Backs up the old docs first.
// Usage: node scripts/seed-feedback.mjs
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DEFAULT_FEEDBACK } from "../src/data/defaultFeedback.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const line of fs.existsSync(path.join(root, ".env.local")) ? fs.readFileSync(path.join(root, ".env.local"), "utf-8").split("\n") : []) {
  const m = line.trim().match(/^([^#=]+)=(.*)$/);
  if (m && !process.env[m[1].trim()]) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
}
if (!process.env.MONGODB_URI) {
  console.error("❌ MONGODB_URI is not defined in .env.local");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI, { dbName: "crevosys" });
const col = mongoose.connection.collection("feedbacks");
try {
  const old = await col.find({}).toArray();
  const backup = path.join(root, `feedback-backup-${Date.now()}.json`);
  fs.writeFileSync(backup, JSON.stringify(old, null, 2));
  console.log(`💾 Backed up ${old.length} feedback docs to ${backup}`);

  const now = new Date();
  await col.deleteMany({});
  await col.insertMany(DEFAULT_FEEDBACK.map((f) => ({ ...f, createdAt: now, updatedAt: now })));
  console.log(`✨ Inserted ${DEFAULT_FEEDBACK.length} feedback docs`);
} finally {
  await mongoose.disconnect();
}

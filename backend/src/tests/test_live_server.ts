import { db, pool, isDbConnected } from "../db/db";
import { sessions, reports } from "../db/schema";

async function run() {
  console.log("Waiting for DB to resolve session ID...");
  await new Promise(r => setTimeout(r, 2000));
  
  let sessionId = "";
  if (isDbConnected && db) {
    try {
      const rows = await db.select().from(reports).limit(1);
      if (rows.length > 0) {
        sessionId = rows[0].sessionId;
      }
    } catch (err: any) {
      console.error("DB query failed:", err.message);
    }
  }

  if (!sessionId) {
    console.log("Could not find a session ID in Postgres, trying to guess a UUID or search from memory...");
    sessionId = "00000000-0000-0000-0000-000000000001"; 
  }

  console.log("Sending POST to http://localhost:4000/api/v1/report/email with session:", sessionId);
  
  try {
    const res = await fetch("http://localhost:4000/api/v1/report/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer mock-token"
      },
      body: JSON.stringify({
        sessionId,
        email: "praveenkumaranmk.cse2024@citchennai.net"
      })
    });
    
    console.log("HTTP Response Status:", res.status);
    const json = await res.json().catch(() => ({}));
    console.log("HTTP Response JSON:", JSON.stringify(json, null, 2));
  } catch (err: any) {
    console.error("Fetch request failed:", err.message);
  }
  
  if (pool) {
    await pool.end();
  }
  process.exit(0);
}

run();

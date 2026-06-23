import { db, isDbConnected } from "../db/db";
import { sessions, reports, users } from "../db/schema";
import { eq } from "drizzle-orm";
import { inMemoryDb } from "./InMemoryStore";
import { RecruiterAnalytics } from "../types";

export class AnalyticsService {
  /**
   * Generates aggregated metrics for recruiter portal dashboards
   */
  static async getRecruiterAnalytics(): Promise<RecruiterAnalytics> {
    console.log("[ANALYTICS SERVICE] Compiling dashboard metrics...");

    let allSessionsList: any[] = [];
    let allReportsList: any[] = [];

    // 1. Fetch data from DB or Memory
    if (isDbConnected && db) {
      try {
        allSessionsList = await db.select().from(sessions);
        allReportsList = await db.select().from(reports);
      } catch (err: any) {
        console.error("DB query in getRecruiterAnalytics failed, fallback to memory:", err.message);
      }
    }

    if (allSessionsList.length === 0) {
      allSessionsList = inMemoryDb.sessions;
      allReportsList = inMemoryDb.reports;
    }

    const totalSessions = allSessionsList.length;
    if (totalSessions === 0) {
      return {
        averageValidity: 1.0,
        averageIntegrity: 50.0,
        topStrengths: [],
        commonDevelopmentAreas: [],
        assessmentCompletionRate: 0.0,
      };
    }

    // 2. Compute completion rate
    const completedCount = allSessionsList.filter((s) => s.completed).length;
    const completionRate = completedCount / totalSessions;

    if (allReportsList.length === 0) {
      return {
        averageValidity: 1.0,
        averageIntegrity: 50.0,
        topStrengths: [],
        commonDevelopmentAreas: [],
        assessmentCompletionRate: completionRate,
      };
    }

    // 3. Compute averages
    let sumValidity = 0;
    let sumIntegrity = 0;
    let integrityCount = 0;

    const strengthFreq: Record<string, number> = {};
    const developmentFreq: Record<string, number> = {};

    allReportsList.forEach((r) => {
      sumValidity += r.validityIndex;

      // Extract Integrity score if it exists in radar axes
      const radar = r.radarAxes as Record<string, number>;
      if (radar && radar.Integrity !== undefined) {
        sumIntegrity += radar.Integrity;
        integrityCount++;
      }

      // Count strength frequencies
      const strengthsArr = r.strengths as string[];
      if (Array.isArray(strengthsArr)) {
        strengthsArr.forEach((s) => {
          const trait = s.split(":")[0];
          strengthFreq[trait] = (strengthFreq[trait] || 0) + 1;
        });
      }

      // Count development frequencies
      const devArr = r.developmentAreas as string[];
      if (Array.isArray(devArr)) {
        devArr.forEach((d) => {
          const trait = d.split(":")[0];
          developmentFreq[trait] = (developmentFreq[trait] || 0) + 1;
        });
      }
    });

    const averageValidity = sumValidity / allReportsList.length;
    const averageIntegrity = integrityCount > 0 ? sumIntegrity / integrityCount : 50.0;

    // 4. Sort and get top strengths/development areas
    const topStrengths = Object.entries(strengthFreq)
      .sort((a, b) => b[1] - a[1])
      .map((entry) => entry[0])
      .slice(0, 3);

    const commonDevelopmentAreas = Object.entries(developmentFreq)
      .sort((a, b) => b[1] - a[1])
      .map((entry) => entry[0])
      .slice(0, 3);

    return {
      averageValidity,
      averageIntegrity,
      topStrengths,
      commonDevelopmentAreas,
      assessmentCompletionRate: completionRate,
    };
  }

  /**
   * Retrieves all candidate profiles with their assessment status and validity details
   */
  static async getCandidateReports(): Promise<any[]> {
    if (isDbConnected && db) {
      try {
        // Query reports with basic session details
        // To make it simple and robust, query reports and pull users/sessions
        const results = await db.select().from(reports);
        // Bind reports to user details if users table has rows
        const candidateDetails = [];
        for (const r of results) {
          const s = await db.select().from(sessions).where(eq(sessions.id, r.sessionId)).limit(1);
          if (s && s.length > 0) {
            const u = await db.select().from(users).where(eq(users.id, s[0].userId)).limit(1);
            candidateDetails.push({
              report: r,
              session: s[0],
              user: u && u.length > 0 ? { id: u[0].id, email: u[0].email, name: u[0].name } : null,
            });
          }
        }
        return candidateDetails;
      } catch {
        // fallback
      }
    }

    // Memory query
    return inMemoryDb.reports.map((r) => {
      const s = inMemoryDb.sessions.find((sess) => sess.id === r.sessionId);
      const u = s ? inMemoryDb.users.find((user) => user.id === s.userId) : null;
      return {
        report: r,
        session: s,
        user: u ? { id: u.id, email: u.email, name: u.name } : null,
      };
    });
  }
}

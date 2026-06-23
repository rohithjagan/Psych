// Supabase Edge Function Example using @supabase/server SDK
// To deploy: supabase functions deploy todos

import { withSupabase } from "@supabase/server";

export default {
  fetch: withSupabase({ auth: "user" }, async (req: Request, ctx: any) => {
    try {
      console.log("Edge Function called with user auth context.");

      // ctx.supabase respects Row Level Security based on the user's JWT
      const { data, error } = await ctx.supabase
        .from("questions")
        .select("id, scenario, target_trait, difficulty");

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ questions: data }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message || "Internal Server Error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  }),
};

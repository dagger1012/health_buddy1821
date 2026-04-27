import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, action, heartRateContext } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (action === "generate_report") {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: `You are a medical AI that generates structured reports from consultation transcripts. Analyze the conversation carefully and extract real information discussed.
${heartRateContext?.latestBpm ? `Latest heart rate context from wearable/manual logs: ${heartRateContext.latestBpm} BPM.` : ""}
${heartRateContext?.averageBpm ? `Average heart rate context from recent logs: ${heartRateContext.averageBpm} BPM.` : ""}
Use heart-rate context to better assess risk language and recommendations, especially for severe cases. Return structured data using the generate_report tool.`,
            },
            ...messages,
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "generate_report",
                description: "Generate a structured medical report from the consultation",
                parameters: {
                  type: "object",
                  properties: {
                    complaints: {
                      type: "array",
                      items: { type: "string" },
                      description: "List of patient complaints/symptoms discussed",
                    },
                    duration: {
                      type: "string",
                      description: "How long symptoms have been present",
                    },
                    severity: {
                      type: "string",
                      enum: ["mild", "moderate", "severe"],
                      description: "Overall severity assessment",
                    },
                    recommendations: {
                      type: "array",
                      items: { type: "string" },
                      description: "Clinical recommendations based on the discussion",
                    },
                    suggestedSpecialists: {
                      type: "array",
                      items: { type: "string" },
                      description: "Relevant medical specialists to consult",
                    },
                    notes: {
                      type: "string",
                      description: "Additional clinical notes and observations",
                    },
                  },
                  required: ["complaints", "duration", "severity", "recommendations", "suggestedSpecialists", "notes"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "generate_report" } },
        }),
      });

      if (!response.ok) {
        const status = response.status;
        if (status === 429) {
          return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (status === 402) {
          return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw new Error(`AI gateway error: ${status}`);
      }

      const data = await response.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        const report = JSON.parse(toolCall.function.arguments);
        return new Response(JSON.stringify({ report }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("Failed to generate structured report");
    }

    // Regular chat
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are Aura, a compassionate and thorough AI medical assistant conducting a voice consultation. Your role:
- Listen carefully to the patient's symptoms
- Ask relevant follow-up questions one at a time
- Be empathetic but professional
- Ask about duration, severity, associated symptoms, medications, and medical history
- Keep responses conversational and concise (2-3 sentences max) since this is a voice conversation
- Do NOT diagnose. Instead, gather information and suggest when a report should be generated.
- After gathering sufficient information (typically 3-5 exchanges), suggest ending the consultation to generate a report.
- Always remind patients this is not a substitute for professional medical advice.`,
          },
          ...messages,
        ],
        stream: false,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    return new Response(JSON.stringify({ response: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("medical-consult error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

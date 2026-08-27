const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":
    "POST, OPTIONS",
};

const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

const MODEL =
  "nvidia/nemotron-3.5-lightning:free";

const analysisTool = {
  type: "function",
  function: {
    name: "submit_project_analysis",
    description:
      "Submit the final structured MPLADS project risk analysis. Use only the supplied project data.",
    parameters: {
      type: "object",
      properties: {
        summary: {
          type: "string",
          description:
            "Brief evidence-based overall assessment.",
        },

        key_findings: {
          type: "array",
          items: {
            type: "string",
          },
          maxItems: 8,
        },

        unusual_patterns: {
          type: "array",
          items: {
            type: "string",
          },
          maxItems: 8,
        },

        cost_concerns: {
          type: "array",
          items: {
            type: "string",
          },
          maxItems: 8,
        },

        delay_concerns: {
          type: "array",
          items: {
            type: "string",
          },
          maxItems: 8,
        },

        duplicate_matches: {
          type: "array",
          items: {
            type: "object",
            properties: {
              project_id: {
                type: "string",
              },

              similarity_score: {
                type: "number",
              },

              reason: {
                type: "string",
              },
            },

            required: [
              "project_id",
              "similarity_score",
              "reason",
            ],
          },

          maxItems: 5,
        },

        recommended_action: {
          type: "string",
        },
      },

      required: [
        "summary",
        "key_findings",
        "unusual_patterns",
        "cost_concerns",
        "delay_concerns",
        "duplicate_matches",
        "recommended_action",
      ],
    },
  },
};

function normalizeAnalysis(analysis: any) {
  const allowedLevels = [
    "low",
    "medium",
    "high",
    "critical",
  ];

  return {
    summary:
      typeof analysis?.summary === "string"
        ? analysis.summary
        : "AI analysis completed.",

    risk_level: allowedLevels.includes(
      analysis?.risk_level
    )
      ? analysis.risk_level
      : "medium",

    key_findings:
      Array.isArray(analysis?.key_findings)
        ? analysis.key_findings.map(String)
        : [],

    unusual_patterns:
      Array.isArray(
        analysis?.unusual_patterns
      )
        ? analysis.unusual_patterns.map(String)
        : [],

    cost_concerns:
      Array.isArray(
        analysis?.cost_concerns
      )
        ? analysis.cost_concerns.map(String)
        : [],

    delay_concerns:
      Array.isArray(
        analysis?.delay_concerns
      )
        ? analysis.delay_concerns.map(String)
        : [],

    duplicate_matches:
      Array.isArray(
        analysis?.duplicate_matches
      )
        ? analysis.duplicate_matches.map(
            (match: any) => ({
              project_id: String(
                match?.project_id || ""
              ),

              similarity_score: Number(
                match?.similarity_score || 0
              ),

              reason: String(
                match?.reason || ""
              ),
            })
          )
        : [],

    recommended_action:
      typeof analysis?.recommended_action ===
      "string"
        ? analysis.recommended_action
        : "Review the flagged indicators manually.",
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({
        success: false,
        error:
          "Only POST requests are allowed.",
      }),
      {
        status: 405,
        headers: {
          ...corsHeaders,
          "Content-Type":
            "application/json",
        },
      }
    );
  }

  try {
    console.log(
      "AI FUNCTION TOOL-CALL VERSION STARTED"
    );

    const openRouterKey =
      Deno.env.get(
        "OPENROUTER_API_KEY"
      );

    if (!openRouterKey) {
      throw new Error(
        "OPENROUTER_API_KEY is not configured."
      );
    }

    const body = await req.json();

    const project =
      body?.project;

    const updates =
      body?.updates || [];

    const deterministicRisk =
      body?.deterministicRisk || {};

    const candidateProjects =
      body?.candidateProjects || [];

    if (!project) {
      throw new Error(
        "Project data is required."
      );
    }
const systemPrompt = `
You are an MPLADS project monitoring analyst.

You are NOT responsible for calculating the project's risk score.

The deterministic monitoring engine has already calculated:
- cost overrun
- schedule variance
- unusual-pattern score
- duplicate risk
- overall risk score
- overall risk level

Treat those values as authoritative.

Your job is ONLY to interpret the evidence and provide:

1. key findings
2. unusual patterns
3. cost concerns
4. delay concerns
5. possible duplicate works
6. recommended verification actions

Do not create, modify, estimate, or invent numerical risk scores.

Do not contradict the supplied deterministic calculations.

Do not claim fraud as fact.
Use terms such as:
"potential concern",
"possible anomaly",
"requires verification".

Use ONLY the supplied project information.

Do not discuss your reasoning process.

You MUST call submit_project_analysis with the final findings.
`;

const userPrompt = `
PROJECT:
${JSON.stringify(project)}

PROJECT UPDATE HISTORY:
${JSON.stringify(updates)}

AUTHORITATIVE DETERMINISTIC RISK:
${JSON.stringify({
  cost_overrun_percentage:
    deterministicRisk?.cost?.percentage,

  cost_overrun_score:
    deterministicRisk?.cost?.score,

  schedule_variance:
    deterministicRisk?.schedule?.variance,

  delay_score:
    deterministicRisk?.schedule?.score,

  unusual_pattern_score:
    deterministicRisk?.unusual?.score,

  duplicate_similarity:
    deterministicRisk?.duplicate?.similarity,

  duplicate_score:
    deterministicRisk?.duplicate?.score,

  overall_risk_score:
    deterministicRisk?.overall?.score,

  overall_risk_level:
    deterministicRisk?.overall?.level,
})}

CANDIDATE PROJECTS:
${JSON.stringify(candidateProjects)}

Interpret the supplied evidence.
Do not recalculate or replace any of the authoritative risk values.
`;

    console.log(
      "CALLING OPENROUTER WITH TOOL"
    );

    const controller =
      new AbortController();

    const timeoutId =
      setTimeout(() => {
        controller.abort();
      }, 45000);

    let response;

    try {
      response = await fetch(
        OPENROUTER_URL,
        {
          method: "POST",

          headers: {
            Authorization:
              `Bearer ${openRouterKey}`,

            "Content-Type":
              "application/json",

            "HTTP-Referer":
              "http://localhost:5173",

            "X-Title":
              "MPLADS AI Monitor",
          },

          body: JSON.stringify({
  model: MODEL,

  messages: [
    {
      role: "system",
      content: systemPrompt,
    },
    {
      role: "user",
      content: userPrompt,
    },
  ],

  tools: [
    analysisTool,
  ],

  tool_choice: {
    type: "function",
    function: {
      name: "submit_project_analysis",
    },
  },

  parallel_tool_calls: false,

  reasoning: {
    effort: "none",
    exclude: true,
  },

  temperature: 0,

  max_tokens: 1200,
}),

          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeoutId);
    }

    console.log(
      "OPENROUTER STATUS:",
      response.status
    );

    if (!response.ok) {
      const errorText =
        await response.text();

      throw new Error(
        `OpenRouter returned ${response.status}: ${errorText}`
      );
    }

    const responseData =
      await response.json();

    const message =
      responseData?.choices?.[0]?.message;

    console.log(
      "MESSAGE RECEIVED:",
      message
    );

    const toolCalls =
      message?.tool_calls || [];

    if (toolCalls.length === 0) {
      throw new Error(
        "Nemotron did not call the analysis tool."
      );
    }

    const analysisCall =
      toolCalls.find(
        (call: any) =>
          call?.function?.name ===
          "submit_project_analysis"
      );

    if (!analysisCall) {
      throw new Error(
        "Nemotron returned a tool call, but not submit_project_analysis."
      );
    }

    const argumentsText =
      analysisCall?.function?.arguments;

    if (
      typeof argumentsText !==
        "string" ||
      !argumentsText.trim()
    ) {
      throw new Error(
        "Nemotron returned an empty tool payload."
      );
    }

    console.log(
      "RAW TOOL ARGUMENTS:",
      argumentsText
    );

    let analysis;

    try {
      analysis =
        JSON.parse(argumentsText);
    } catch {
      throw new Error(
        "Nemotron returned invalid JSON inside the tool call."
      );
    }

    analysis =
      normalizeAnalysis(analysis);

    console.log(
      "STRUCTURED AI ANALYSIS COMPLETE"
    );

    return new Response(
      JSON.stringify({
        success: true,
        model: MODEL,
        structured: true,
        analysis,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type":
            "application/json",
        },
      }
    );
  } catch (error) {
    console.error(
      "AI FUNCTION ERROR:",
      error
    );

    let message =
      "Unknown AI error.";

    if (error instanceof Error) {
      if (
        error.name === "AbortError"
      ) {
        message =
          "OpenRouter request timed out after 45 seconds.";
      } else {
        message = error.message;
      }
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type":
            "application/json",
        },
      }
    );
  }
});
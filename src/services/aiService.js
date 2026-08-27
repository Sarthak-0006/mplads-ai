import { supabase } from "./supabase";

export async function analyzeProjectWithAI({
  project,
  updates,
  deterministicRisk,
  candidateProjects = [],
}) {
  const { data, error } =
    await supabase.functions.invoke(
      "analyze-project",
      {
        body: {
          project,
          updates,
          deterministicRisk,
          candidateProjects,
        },
      }
    );

  if (error) {
    console.error(
      "AI FUNCTION ERROR:",
      error
    );

    if (error.context) {
      try {
        const response =
          error.context;

        const responseText =
          await response.text();

        console.error(
          "AI FUNCTION RESPONSE:",
          responseText
        );

        try {
          const responseJson =
            JSON.parse(
              responseText
            );

          throw new Error(
            responseJson?.error ||
              `AI function returned HTTP ${response.status}.`
          );
        } catch (parseError) {
          throw parseError;
        }
      } catch (responseError) {
        throw new Error(
          responseError.message ||
            error.message ||
            "AI function failed."
        );
      }
    }

    throw new Error(
      error.message ||
        "AI function failed."
    );
  }

  if (!data?.success) {
    throw new Error(
      data?.error ||
        "AI analysis failed."
    );
  }

  console.log(
    "AI DATA FROM FUNCTION:",
    data
  );

  return data.analysis;
}
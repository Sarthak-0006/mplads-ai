import { supabase } from "./supabase";
import { getProjectById, getProjectUpdates, saveRiskAnalysis } from "./projectService";
import { findDuplicateCandidates } from "../utils/duplicateDetection";
import { calculateProjectRisk } from "../utils/riskCalculation";

export async function analyzeAndSaveProjectRisk(
  projectId
) {
  const project = await getProjectById(projectId);

  const updates = await getProjectUpdates(
    projectId
  );

  const { data: allProjects, error } =
    await supabase
      .from("projects")
      .select("*")
      .eq("is_deleted", false);

  if (error) {
    throw error;
  }

  const projectWithUpdates = {
    ...project,
    updates: updates || [],
  };

  const candidates =
    findDuplicateCandidates(
      projectWithUpdates,
      allProjects || [],
      45
    );

  const highestDuplicateScore =
    candidates.length > 0
      ? candidates[0].similarity.score
      : 0;

  const risk = calculateProjectRisk(
    projectWithUpdates,
    highestDuplicateScore
  );

  await saveRiskAnalysis(
    projectId,
    risk
  );

  return {
    project: projectWithUpdates,
    risk,
    duplicateCandidates: candidates,
  };
}
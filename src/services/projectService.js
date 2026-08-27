import { supabase } from "./supabase";

export async function createProject(projectData) {
  const { data, error } = await supabase
    .from("projects")
    .insert([projectData])
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getProjects() {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("is_deleted", false)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data || [];
}

export async function getProjectById(id) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateProject(id, updates) {
  const { data, error } = await supabase
    .from("projects")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteProject(id) {
  const { data, error } = await supabase
    .from("projects")
    .update({
      is_deleted: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getProjectUpdates(projectId) {
  const { data, error } = await supabase
    .from("project_updates")
    .select("*")
    .eq("project_id", projectId)
    .order("update_date", { ascending: true });

  if (error) {
    throw error;
  }

  return data || [];
}

export async function saveRiskAnalysis(projectId, risk) {
  const riskData = {
    project_id: projectId,

    risk_score: Number(
      risk.overall.score || 0
    ),

    risk_level:
      risk.overall.level || "low",

    delay_score: Number(
      risk.schedule.score || 0
    ),

    cost_overrun_score: Number(
      risk.cost.score || 0
    ),

    unusual_pattern_score: Number(
      risk.unusual.score || 0
    ),

    duplicate_score: Number(
      risk.duplicate?.score || 0
    ),

    ai_reason: null,
  };

  console.log(
    "SAVING FINAL RISK:",
    riskData
  );

  const { data, error } = await supabase
    .from("risk_analysis")
    .upsert(
      riskData,
      {
        onConflict: "project_id",
      }
    )
    .select()
    .single();

  if (error) {
    console.error(
      "FINAL RISK SAVE ERROR:",
      error
    );

    throw error;
  }

  console.log(
    "FINAL RISK SAVED:",
    data
  );

  return data;
}

export async function getRiskAnalysis() {
  const { data, error } = await supabase
    .from("risk_analysis")
    .select("*")
    .order("risk_score", { ascending: false });

  if (error) {
    throw error;
  }

  return data || [];
}

export async function getActiveProjectsExcept(
  projectId
) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("is_deleted", false)
    .neq("id", projectId)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data || [];
}


export async function getRiskForProject(projectId) {
  const { data, error } = await supabase
    .from("risk_analysis")
    .select("*")
    .eq("project_id", projectId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function saveDuplicateMatch({
  projectId,
  matchedProjectId,
  similarityScore,
  matchReason,
  aiAnalysis,
}) {
  const { data, error } = await supabase
    .from("duplicate_matches")
    .upsert(
      {
        project_id: projectId,
        matched_project_id: matchedProjectId,
        similarity_score: Number(similarityScore || 0),
        match_reason: matchReason || null,
        ai_analysis: aiAnalysis || null,
      },
      {
        onConflict: "project_id,matched_project_id",
      }
    )
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getDuplicateMatches() {
  const { data, error } = await supabase
    .from("duplicate_matches")
    .select(`
      *,
      project:projects!duplicate_matches_project_id_fkey (
        id,
        project_id,
        name,
        type,
        contractor_name,
        location,
        estimated_cost,
        current_cost
      ),
      matched_project:projects!duplicate_matches_matched_project_id_fkey (
        id,
        project_id,
        name,
        type,
        contractor_name,
        location,
        estimated_cost,
        current_cost
      )
    `)
    .order("similarity_score", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return data || [];
}
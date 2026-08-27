import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getProjectById,
  getProjects,
  saveRiskAnalysis,
  saveDuplicateMatch,
} from "../services/projectService";

import { supabase } from "../services/supabase";

import { analyzeProjectWithAI } from "../services/aiService";

import {
  calculateProjectRisk,
} from "../utils/riskCalculation";

import {
  findDuplicateCandidates,
} from "../utils/duplicateDetection";

import "./RiskAnalysis.css";

function RiskAnalysis() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState("");

  const [selectedProject, setSelectedProject] =
    useState(null);

  const [risk, setRisk] = useState(null);

  const [aiAnalysis, setAiAnalysis] =
    useState(null);

  const [loadingProjects, setLoadingProjects] =
    useState(true);

  const [loadingAnalysis, setLoadingAnalysis] =
    useState(false);

  const [loadingAI, setLoadingAI] =
    useState(false);

  const [error, setError] = useState("");

  // --------------------------------------------------
  // LOAD PROJECTS
  // --------------------------------------------------

  useEffect(() => {
    async function loadProjects() {
      try {
        setLoadingProjects(true);
        setError("");

        const data = await getProjects();

        console.log(
          "PROJECTS FROM SUPABASE:",
          data
        );

        setProjects(data || []);

        if (data?.length > 0) {
          setSelectedId(data[0].id);
        }
      } catch (err) {
        console.error(
          "PROJECT LOAD ERROR:",
          err
        );

        setError(
          err.message ||
            "Unable to load projects."
        );
      } finally {
        setLoadingProjects(false);
      }
    }

    loadProjects();
  }, []);

  // --------------------------------------------------
  // LOAD SELECTED PROJECT + CALCULATE RISK
  // --------------------------------------------------

  useEffect(() => {
    if (!selectedId || projects.length === 0) {
      return;
    }

    async function loadProjectAnalysis() {
      try {
        setLoadingAnalysis(true);
        setError("");

        setSelectedProject(null);
        setRisk(null);
        setAiAnalysis(null);

        const project =
          await getProjectById(selectedId);

        const {
          data: updates,
          error: updatesError,
        } = await supabase
          .from("project_updates")
          .select("*")
          .eq("project_id", selectedId)
          .order("update_date", {
            ascending: true,
          });

        if (updatesError) {
          throw updatesError;
        }

        const projectWithUpdates = {
          ...project,
          updates: updates || [],
        };

        // --------------------------------------------------
        // DUPLICATE CANDIDATES
        // --------------------------------------------------

        const duplicateCandidates =
          findDuplicateCandidates(
            projectWithUpdates,
            projects,
            45
          );

        const highestDuplicateScore =
          duplicateCandidates.length > 0
            ? duplicateCandidates[0]
                .similarity.score
            : 0;

        // --------------------------------------------------
        // DETERMINISTIC RISK
        // --------------------------------------------------

        const riskResult =
          calculateProjectRisk(
            projectWithUpdates,
            highestDuplicateScore
          );

        console.log(
          "FINAL DETERMINISTIC RISK:",
          riskResult
        );

        // Save the deterministic risk.
        // This is our source of truth.
        await saveRiskAnalysis(
          selectedId,
          riskResult
        );

        setSelectedProject(
          projectWithUpdates
        );

        setRisk(riskResult);
      } catch (err) {
        console.error(
          "PROJECT ANALYSIS ERROR:",
          err
        );

        setError(
          err.message ||
            "Unable to analyze project."
        );
      } finally {
        setLoadingAnalysis(false);
      }
    }

    loadProjectAnalysis();
  }, [selectedId, projects]);

  // --------------------------------------------------
  // AI ANALYSIS
  // --------------------------------------------------

  async function handleAIAnalysis() {
    if (!selectedProject || !risk) {
      return;
    }

    try {
      setLoadingAI(true);
      setError("");

      // Remove previous AI result while analyzing.
      setAiAnalysis(null);

      // --------------------------------------------------
      // FIND DUPLICATE CANDIDATES
      // --------------------------------------------------

      const duplicateCandidates =
        findDuplicateCandidates(
          selectedProject,
          projects,
          45
        );

      const candidates =
        duplicateCandidates.map(
          (candidate) => ({
            id:
              candidate.project.id,

            project_id:
              candidate.project.project_id,

            name:
              candidate.project.name,

            type:
              candidate.project.type,

            contractor_name:
              candidate.project.contractor_name,

            location:
              candidate.project.location,

            estimated_cost:
              candidate.project.estimated_cost,

            current_cost:
              candidate.project.current_cost,

            start_date:
              candidate.project.start_date,

            expected_end_date:
              candidate.project.expected_end_date,

            candidate_similarity:
              candidate.similarity.score,

            similarity_breakdown: {
              name:
                candidate.similarity
                  .nameScore,

              location:
                candidate.similarity
                  .locationScore,

              type:
                candidate.similarity
                  .typeScore,

              contractor:
                candidate.similarity
                  .contractorScore,

              cost:
                candidate.similarity
                  .costScore,
            },
          })
        );

      console.log(
        "AI CANDIDATES:",
        candidates
      );

      // --------------------------------------------------
      // SEND AUTHORITATIVE RISK TO AI
      // --------------------------------------------------

      const authoritativeRisk = {
        cost_overrun_percentage:
          risk.cost.percentage,

        cost_overrun_score:
          risk.cost.score,

        schedule_variance:
          risk.schedule.variance,

        delay_score:
          risk.schedule.score,

        elapsed_percentage:
          risk.schedule.elapsedPercentage,

        actual_progress:
          risk.schedule.actualProgress,

        unusual_pattern_score:
          risk.unusual.score,

        duplicate_similarity:
          risk.duplicate?.similarity || 0,

        duplicate_score:
          risk.duplicate?.score || 0,

        overall_risk_score:
          risk.overall.score,

        overall_risk_level:
          risk.overall.level,
      };

      console.log(
        "AUTHORITATIVE RISK SENT TO AI:",
        authoritativeRisk
      );

      // --------------------------------------------------
      // CALL NEMOTRON
      // --------------------------------------------------

      const result =
        await analyzeProjectWithAI({
          project:
            selectedProject,

          updates:
            selectedProject.updates || [],

          deterministicRisk:
            risk,

          candidateProjects:
            candidates,
        });

      console.log(
        "AI ANALYSIS RESULT:",
        result
      );

      // --------------------------------------------------
      // STORE ONLY AI EXPLANATION
      // --------------------------------------------------

      setAiAnalysis({
        summary:
          result?.summary ||
          "AI analysis completed.",

        key_findings:
          Array.isArray(
            result?.key_findings
          )
            ? result.key_findings
            : [],

        unusual_patterns:
          Array.isArray(
            result?.unusual_patterns
          )
            ? result.unusual_patterns
            : [],

        cost_concerns:
          Array.isArray(
            result?.cost_concerns
          )
            ? result.cost_concerns
            : [],

        delay_concerns:
          Array.isArray(
            result?.delay_concerns
          )
            ? result.delay_concerns
            : [],

        duplicate_matches:
          Array.isArray(
            result?.duplicate_matches
          )
            ? result.duplicate_matches
            : [],

        recommended_action:
          result?.recommended_action ||
          "Review the flagged indicators manually.",
      });

      // --------------------------------------------------
      // SAVE DUPLICATE MATCHES
      // --------------------------------------------------

      if (
        Array.isArray(
          result?.duplicate_matches
        )
      ) {
        for (
          const match of
          result.duplicate_matches
        ) {
          const candidate =
            candidates.find(
              (item) =>
                item.project_id ===
                match.project_id
            );

          // Ignore AI hallucinated project IDs.
          if (!candidate) {
            continue;
          }

          try {
            await saveDuplicateMatch({
              projectId:
                selectedProject.id,

              matchedProjectId:
                candidate.id,

              similarityScore:
                Number(
                  match.similarity_score ||
                    candidate.candidate_similarity ||
                    0
                ),

              matchReason:
                match.reason ||
                "Potentially similar project based on project attributes.",

              aiAnalysis:
                match.reason ||
                null,
            });
          } catch (duplicateError) {
            console.error(
              "DUPLICATE SAVE ERROR:",
              duplicateError
            );
          }
        }
      }
    } catch (err) {
      console.error(
        "AI ANALYSIS ERROR:",
        err
      );

      setError(
        err.message ||
          "AI analysis failed."
      );
    } finally {
      setLoadingAI(false);
    }
  }

  // --------------------------------------------------
  // INITIAL LOADING
  // --------------------------------------------------

  if (loadingProjects) {
    return (
      <div className="risk-state">
        <p>
          Loading projects...
        </p>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="risk-page">
      {/* PAGE HEADER */}

      <div className="risk-heading">
        <div>
          <h2>
            Risk Analysis
          </h2>

          <p>
            Analyze delays, cost overruns, unusual
            patterns and potential duplicate works.
          </p>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="risk-error">
          {error}
        </div>
      )}

      {/* NO PROJECTS */}

      {projects.length === 0 ? (
        <div className="risk-empty">
          <h3>
            No projects found
          </h3>

          <p>
            Add a project before running
            risk analysis.
          </p>

          <button
            onClick={() =>
              navigate(
                "/projects/add"
              )
            }
          >
            Add Project
          </button>
        </div>
      ) : (
        <>
          {/* PROJECT SELECTOR */}

          <div className="risk-selector-card">
            <label htmlFor="project-selector">
              Select Project
            </label>

            <select
              id="project-selector"
              value={selectedId}
              onChange={(event) =>
                setSelectedId(
                  event.target.value
                )
              }
            >
              {projects.map(
                (project) => (
                  <option
                    key={project.id}
                    value={project.id}
                  >
                    {project.project_id} —{" "}
                    {project.name}
                  </option>
                )
              )}
            </select>
          </div>

          {/* PROJECT ANALYSIS LOADING */}

          {loadingAnalysis ? (
            <div className="risk-state">
              <p>
                Calculating project risk...
              </p>
            </div>
          ) : (
            selectedProject &&
            risk && (
              <>
                {/* =========================================
                    PROJECT HEADER
                ========================================= */}

                <div className="risk-project-header">
                  <div>
                    <span>
                      {
                        selectedProject.project_id
                      }
                    </span>

                    <h3>
                      {
                        selectedProject.name
                      }
                    </h3>

                    <p>
                      {
                        selectedProject.type
                      }{" "}
                      ·{" "}
                      {
                        selectedProject.location
                      }
                    </p>
                  </div>

                  {/* DETERMINISTIC RISK IS THE SOURCE OF TRUTH */}

                  <div
                    className={`overall-risk ${risk.overall.level}`}
                  >
                    <small>
                      Risk Score
                    </small>

                    <strong>
                      {risk.overall.score.toFixed(
                        1
                      )}
                    </strong>

                    <span>
                      {
                        risk.overall.level
                      }
                    </span>
                  </div>
                </div>

                {/* =========================================
                    FIVE RISK METRICS
                ========================================= */}

                <div className="risk-metrics">
                  {/* COST */}

                  <div className="risk-metric-card">
                    <span>
                      Cost Overrun
                    </span>

                    <strong>
                      {
                        risk.cost.percentage
                      }
                      %
                    </strong>

                    <small>
                      Score:{" "}
                      {
                        risk.cost.score
                      }
                    </small>
                  </div>

                  {/* SCHEDULE */}

                  <div className="risk-metric-card">
                    <span>
                      Schedule Variance
                    </span>

                    <strong>
                      {
                        risk.schedule
                          .variance
                      }
                      %
                    </strong>

                    <small>
                      Score:{" "}
                      {
                        risk.schedule
                          .score
                      }
                    </small>
                  </div>

                  {/* UNUSUAL */}

                  <div className="risk-metric-card">
                    <span>
                      Unusual Pattern
                    </span>

                    <strong>
                      {
                        risk.unusual
                          .score
                      }
                    </strong>

                    <small>
                      {
                        risk.unusual
                          .level
                      }
                    </small>
                  </div>

                  {/* DELAY */}

                  <div className="risk-metric-card">
                    <span>
                      Days Late
                    </span>

                    <strong>
                      {
                        risk.schedule
                          .daysLate
                      }
                    </strong>

                    <small>
                      Current schedule
                    </small>
                  </div>

                  {/* DUPLICATE */}

                  <div className="risk-metric-card">
                    <span>
                      Duplicate Risk
                    </span>

                    <strong>
                      {
                        risk.duplicate
                          ?.score || 0
                      }
                    </strong>

                    <small>
                      Similarity:{" "}
                      {
                        risk.duplicate
                          ?.similarity || 0
                      }
                      %
                    </small>
                  </div>
                </div>

                {/* =========================================
                    AI ACTION
                ========================================= */}

                <div className="ai-action-card">
                  <div>
                    <h3>
                      AI Project Analysis
                    </h3>

                    <p>
                      Nemotron interprets the calculated
                      risk signals, project history and
                      potential duplicate candidates.
                    </p>
                  </div>

                  <button
                    className="ai-analyze-button"
                    onClick={
                      handleAIAnalysis
                    }
                    disabled={
                      loadingAI
                    }
                  >
                    {loadingAI
                      ? "Analyzing..."
                      : "Analyze with AI"}
                  </button>
                </div>

                {/* =========================================
                    DETERMINISTIC ANALYSIS
                ========================================= */}

                <div className="risk-analysis-grid">
                  {/* SCHEDULE */}

                  <section className="risk-detail-card">
                    <h3>
                      Schedule Analysis
                    </h3>

                    <div className="analysis-row">
                      <span>
                        Time elapsed
                      </span>

                      <strong>
                        {
                          risk.schedule
                            .elapsedPercentage
                        }
                        %
                      </strong>
                    </div>

                    <div className="analysis-row">
                      <span>
                        Recorded progress
                      </span>

                      <strong>
                        {
                          risk.schedule
                            .actualProgress
                        }
                        %
                      </strong>
                    </div>

                    <div className="analysis-row">
                      <span>
                        Progress variance
                      </span>

                      <strong>
                        {
                          risk.schedule
                            .variance
                        }
                        %
                      </strong>
                    </div>

                    <div className="analysis-row">
                      <span>
                        Days late
                      </span>

                      <strong>
                        {
                          risk.schedule
                            .daysLate
                        }
                      </strong>
                    </div>
                  </section>

                  {/* PATTERN */}

                  <section className="risk-detail-card">
                    <h3>
                      Pattern Findings
                    </h3>

                    {risk.unusual.reasons
                      .length === 0 ? (
                      <p className="no-findings">
                        No unusual update pattern
                        detected yet.
                      </p>
                    ) : (
                      <div className="finding-list">
                        {risk.unusual.reasons.map(
                          (
                            reason,
                            index
                          ) => (
                            <div
                              className="finding"
                              key={`${reason}-${index}`}
                            >
                              <span>
                                !
                              </span>

                              <p>
                                {reason}
                              </p>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </section>
                </div>

                {/* =========================================
                    AI RESULTS
                ========================================= */}

                {aiAnalysis && (
                  <section className="ai-results-card">
                    {/* AI HEADER */}

                    <div className="ai-results-header">
                      <div>
                        <span>
                          NEMOTRON AI
                        </span>

                        <h3>
                          AI Assessment
                        </h3>

                        <p className="ai-source-note">
                          AI interpretation of the
                          calculated project risk
                        </p>
                      </div>

                      {/* IMPORTANT:
                          USE DETERMINISTIC RISK,
                          NOT AI RISK LEVEL
                      */}

                      <div className="ai-risk-summary">
                        <div
                          className={`ai-risk-level ${risk.overall.level}`}
                        >
                          {
                            risk.overall.level
                          }
                        </div>

                        <strong>
                          {risk.overall.score.toFixed(
                            1
                          )}
                        </strong>

                        <span>
                          Risk Score
                        </span>
                      </div>
                    </div>

                    {/* SUMMARY */}

                    <div className="ai-summary">
                      <h4>
                        Summary
                      </h4>

                      <p>
                        {
                          aiAnalysis.summary
                        }
                      </p>
                    </div>

                    {/* KEY FINDINGS */}

                    <div className="ai-section">
                      <h4>
                        Key Findings
                      </h4>

                      {aiAnalysis.key_findings
                        ?.length > 0 ? (
                        <div className="ai-findings">
                          {aiAnalysis.key_findings.map(
                            (
                              finding,
                              index
                            ) => (
                              <div
                                className="ai-finding"
                                key={`${finding}-${index}`}
                              >
                                <span>
                                  •
                                </span>

                                <p>
                                  {finding}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="no-findings">
                          No key findings returned.
                        </p>
                      )}
                    </div>

                    {/* UNUSUAL PATTERNS */}

                    <div className="ai-section">
                      <h4>
                        Unusual Patterns
                      </h4>

                      {aiAnalysis
                        .unusual_patterns
                        ?.length > 0 ? (
                        <div className="ai-findings">
                          {aiAnalysis.unusual_patterns.map(
                            (
                              pattern,
                              index
                            ) => (
                              <div
                                className="ai-finding warning"
                                key={`${pattern}-${index}`}
                              >
                                <span>
                                  !
                                </span>

                                <p>
                                  {pattern}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="no-findings">
                          No unusual patterns returned.
                        </p>
                      )}
                    </div>

                    {/* COST CONCERNS */}

                    <div className="ai-section">
                      <h4>
                        Cost Concerns
                      </h4>

                      {aiAnalysis
                        .cost_concerns
                        ?.length > 0 ? (
                        <div className="ai-findings">
                          {aiAnalysis.cost_concerns.map(
                            (
                              concern,
                              index
                            ) => (
                              <div
                                className="ai-finding warning"
                                key={`${concern}-${index}`}
                              >
                                <span>
                                  ₹
                                </span>

                                <p>
                                  {concern}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="no-findings">
                          No cost concerns returned.
                        </p>
                      )}
                    </div>

                    {/* DELAY CONCERNS */}

                    <div className="ai-section">
                      <h4>
                        Delay Concerns
                      </h4>

                      {aiAnalysis
                        .delay_concerns
                        ?.length > 0 ? (
                        <div className="ai-findings">
                          {aiAnalysis.delay_concerns.map(
                            (
                              concern,
                              index
                            ) => (
                              <div
                                className="ai-finding warning"
                                key={`${concern}-${index}`}
                              >
                                <span>
                                  ◷
                                </span>

                                <p>
                                  {concern}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="no-findings">
                          No delay concerns returned.
                        </p>
                      )}
                    </div>

                    {/* DUPLICATE WORKS */}

                    <div className="ai-section">
                      <h4>
                        Potential Duplicate Works
                      </h4>

                      {aiAnalysis
                        .duplicate_matches
                        ?.length > 0 ? (
                        <div className="duplicate-ai-list">
                          {aiAnalysis.duplicate_matches.map(
                            (
                              match,
                              index
                            ) => (
                              <div
                                className="duplicate-ai-item"
                                key={`${match.project_id}-${index}`}
                              >
                                <div>
                                  <strong>
                                    {
                                      match.project_id
                                    }
                                  </strong>

                                  <p>
                                    {
                                      match.reason
                                    }
                                  </p>
                                </div>

                                <span>
                                  {
                                    match.similarity_score
                                  }
                                  %
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="no-findings">
                          No potential duplicate works returned.
                        </p>
                      )}
                    </div>

                    {/* RECOMMENDED ACTION */}

                    <div className="ai-recommendation">
                      <h4>
                        Recommended Action
                      </h4>

                      <p>
                        {
                          aiAnalysis.recommended_action
                        }
                      </p>
                    </div>
                  </section>
                )}
              </>
            )
          )}
        </>
      )}
    </div>
  );
}

export default RiskAnalysis;
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDuplicateMatches } from "../services/projectService";
import "./DuplicateWorks.css";

function DuplicateWorks() {
  const navigate = useNavigate();

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMatches() {
    try {
      setLoading(true);
      setError("");

      const data = await getDuplicateMatches();

      setMatches(data || []);
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Unable to load duplicate matches."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMatches();
  }, []);

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  }

  function getMatchLevel(score) {
    if (score >= 85) {
      return "very-high";
    }

    if (score >= 70) {
      return "high";
    }

    if (score >= 55) {
      return "medium";
    }

    return "low";
  }

  return (
    <div className="duplicate-page">
      <div className="duplicate-heading">
        <div>
          <h2>Duplicate Works</h2>

          <p>
            Potentially overlapping or duplicate MPLADS
            projects identified through similarity analysis.
          </p>
        </div>

        <button
          className="refresh-duplicates"
          onClick={loadMatches}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="duplicate-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="duplicate-state">
          <div className="duplicate-spinner"></div>
          <p>Loading duplicate matches...</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="duplicate-state">
          <div className="duplicate-empty-icon">
            ⇄
          </div>

          <h3>No potential duplicates found</h3>

          <p>
            Run AI analysis on projects to identify
            potentially overlapping works.
          </p>

          <button
            onClick={() =>
              navigate("/risk-analysis")
            }
          >
            Run Analysis
          </button>
        </div>
      ) : (
        <div className="duplicate-list">
          {matches.map((match) => {
            const score = Number(
              match.similarity_score || 0
            );

            const level =
              getMatchLevel(score);

            return (
              <div
                className="duplicate-card"
                key={match.id}
              >
                <div className="duplicate-card-header">
                  <div>
                    <span className="duplicate-label">
                      POTENTIAL DUPLICATE
                    </span>

                    <h3>
                      {match.project?.project_id ||
                        "Unknown Project"}
                      {" "}↔{" "}
                      {match.matched_project
                        ?.project_id ||
                        "Unknown Project"}
                    </h3>
                  </div>

                  <div
                    className={`similarity-score ${level}`}
                  >
                    <small>Similarity</small>

                    <strong>
                      {score.toFixed(0)}%
                    </strong>
                  </div>
                </div>

                <div className="duplicate-projects">
                  <div className="duplicate-project">
                    <span>Project A</span>

                    <strong>
                      {match.project?.name}
                    </strong>

                    <p>
                      {match.project?.type}
                      {" · "}
                      {match.project?.location}
                    </p>

                    <small>
                      {match.project?.contractor_name ||
                        "No contractor"}
                    </small>

                    <b>
                      {formatCurrency(
                        match.project
                          ?.estimated_cost
                      )}
                    </b>
                  </div>

                  <div className="duplicate-divider">
                    ⇄
                  </div>

                  <div className="duplicate-project">
                    <span>Project B</span>

                    <strong>
                      {match.matched_project?.name}
                    </strong>

                    <p>
                      {match.matched_project?.type}
                      {" · "}
                      {match.matched_project?.location}
                    </p>

                    <small>
                      {match.matched_project
                        ?.contractor_name ||
                        "No contractor"}
                    </small>

                    <b>
                      {formatCurrency(
                        match.matched_project
                          ?.estimated_cost
                      )}
                    </b>
                  </div>
                </div>

                {match.match_reason && (
                  <div className="duplicate-reason">
                    <strong>
                      AI Assessment
                    </strong>

                    <p>
                      {match.match_reason}
                    </p>
                  </div>
                )}

                <div className="duplicate-actions">
                  <button
                    onClick={() =>
                      navigate(
                        `/projects/${match.project?.id}`
                      )
                    }
                  >
                    View Project A
                  </button>

                  <button
                    onClick={() =>
                      navigate(
                        `/projects/${match.matched_project?.id}`
                      )
                    }
                  >
                    View Project B
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default DuplicateWorks;
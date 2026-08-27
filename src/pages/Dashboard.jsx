import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getProjects,
  getRiskAnalysis,
} from "../services/projectService";

import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [risks, setRisks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [projectData, riskData] =
        await Promise.all([
          getProjects(),
          getRiskAnalysis(),
        ]);

      setProjects(projectData || []);
      setRisks(riskData || []);
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const riskMap = {};

  risks.forEach((risk) => {
    riskMap[risk.project_id] = risk;
  });

  const totalProjects = projects.length;

  const criticalProjects = risks.filter(
    (risk) =>
      risk.risk_level === "critical"
  ).length;

  const highRiskProjects = risks.filter(
    (risk) =>
      risk.risk_level === "high" ||
      risk.risk_level === "critical"
  ).length;

  const delayedProjects = projects.filter(
    (project) =>
      project.status === "delayed"
  ).length;

  const costOverrunProjects =
    projects.filter(
      (project) =>
        Number(project.current_cost || 0) >
        Number(project.estimated_cost || 0)
    ).length;

  /*
   * Highest-risk projects first.
   */
  const priorityProjects = [...projects]
    .filter((project) =>
      Boolean(riskMap[project.id])
    )
    .sort((a, b) => {
      const riskA =
        Number(
          riskMap[a.id]?.risk_score || 0
        );

      const riskB =
        Number(
          riskMap[b.id]?.risk_score || 0
        );

      return riskB - riskA;
    })
    .slice(0, 5);

  const recentProjects = [...projects]
    .sort(
      (a, b) =>
        new Date(b.created_at) -
        new Date(a.created_at)
    )
    .slice(0, 5);

  const riskDistribution = {
    critical: risks.filter(
      (risk) =>
        risk.risk_level === "critical"
    ).length,

    high: risks.filter(
      (risk) =>
        risk.risk_level === "high"
    ).length,

    medium: risks.filter(
      (risk) =>
        risk.risk_level === "medium"
    ).length,

    low: risks.filter(
      (risk) =>
        risk.risk_level === "low"
    ).length,
  };

  function formatCurrency(value) {
    return new Intl.NumberFormat(
      "en-IN",
      {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }
    ).format(Number(value || 0));
  }

  function formatDate(value) {
    if (!value) {
      return "-";
    }

    return new Date(
      value
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function getRiskForProject(projectId) {
    return riskMap[projectId];
  }

  if (loading) {
    return (
      <div className="dashboard-state">
        <div className="loading-spinner"></div>

        <p>
          Loading dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-heading">
        <div>
          <h2>Dashboard</h2>

          <p>
            Monitor MPLADS projects and prioritize
            potential project risks.
          </p>
        </div>

        <button
          className="add-project-button"
          onClick={() =>
            navigate("/projects/add")
          }
        >
          + Add Project
        </button>
      </div>

      {error && (
        <div className="dashboard-error">
          {error}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <p className="stat-title">
                Total Projects
              </p>

              <h3>{totalProjects}</h3>
            </div>

            <div className="stat-icon">
              ▣
            </div>
          </div>

          <p className="stat-description">
            All active registered projects
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <p className="stat-title">
                High Risk
              </p>

              <h3>{highRiskProjects}</h3>
            </div>

            <div className="stat-icon">
              ⚠
            </div>
          </div>

          <p className="stat-description">
            High and critical projects
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <p className="stat-title">
                Critical
              </p>

              <h3>{criticalProjects}</h3>
            </div>

            <div className="stat-icon">
              !
            </div>
          </div>

          <p className="stat-description">
            Immediate verification priority
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <p className="stat-title">
                Cost Overrun
              </p>

              <h3>
                {costOverrunProjects}
              </h3>
            </div>

            <div className="stat-icon">
              ₹
            </div>
          </div>

          <p className="stat-description">
            Projects above estimate
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-header">
            <div>
              <h3>
                Priority Risk
              </h3>

              <p>
                Highest-risk projects requiring attention
              </p>
            </div>

            <button
              className="view-all-button"
              onClick={() =>
                navigate(
                  "/risk-analysis"
                )
              }
            >
              Analyze
            </button>
          </div>

          {priorityProjects.length ===
          0 ? (
            <div className="empty-projects">
              <div className="empty-icon">
                ✓
              </div>

              <h4>
                No analyzed projects
              </h4>

              <p>
                Run risk analysis on your projects
                to populate priority ranking.
              </p>
            </div>
          ) : (
            <div className="priority-list">
              {priorityProjects.map(
                (project, index) => {
                  const risk =
                    getRiskForProject(
                      project.id
                    );

                  return (
                    <div
                      className="priority-row"
                      key={project.id}
                      onClick={() =>
                        navigate(
                          `/projects/${project.id}`
                        )
                      }
                    >
                      <div className="priority-rank">
                        #{index + 1}
                      </div>

                      <div className="priority-project">
                        <strong>
                          {project.name}
                        </strong>

                        <span>
                          {project.project_id}
                          {" · "}
                          {project.location}
                        </span>
                      </div>

                      <div className="priority-score">
                        <strong>
                          {Number(
                            risk?.risk_score ||
                              0
                          ).toFixed(1)}
                        </strong>

                        <span
                          className={`dashboard-risk ${risk?.risk_level || "not-analyzed"}`}
                        >
                          {risk?.risk_level ||
                            "not analyzed"}
                        </span>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="panel-header">
            <div>
              <h3>
                Risk Distribution
              </h3>

              <p>
                Current project risk levels
              </p>
            </div>
          </div>

          <div className="risk-list">
            <div className="risk-row">
              <div className="risk-label">
                <span className="risk-dot critical"></span>
                Critical
              </div>

              <strong>
                {riskDistribution.critical}
              </strong>
            </div>

            <div className="risk-row">
              <div className="risk-label">
                <span className="risk-dot high"></span>
                High
              </div>

              <strong>
                {riskDistribution.high}
              </strong>
            </div>

            <div className="risk-row">
              <div className="risk-label">
                <span className="risk-dot medium"></span>
                Medium
              </div>

              <strong>
                {riskDistribution.medium}
              </strong>
            </div>

            <div className="risk-row">
              <div className="risk-label">
                <span className="risk-dot low"></span>
                Low
              </div>

              <strong>
                {riskDistribution.low}
              </strong>
            </div>
          </div>

          <div className="dashboard-secondary-stats">
            <div>
              <span>
                Delayed
              </span>

              <strong>
                {delayedProjects}
              </strong>
            </div>

            <div>
              <span>
                Cost Overrun
              </span>

              <strong>
                {costOverrunProjects}
              </strong>
            </div>
          </div>
        </section>
      </div>

      <section className="dashboard-panel recent-projects">
        <div className="panel-header">
          <div>
            <h3>
              Recent Projects
            </h3>

            <p>
              Latest projects added to the system
            </p>
          </div>

          <button
            className="view-all-button"
            onClick={() =>
              navigate("/projects")
            }
          >
            View All
          </button>
        </div>

        {recentProjects.length ===
        0 ? (
          <div className="empty-projects">
            <div className="empty-icon">
              ▣
            </div>

            <h4>
              No projects yet
            </h4>

            <p>
              Add your first MPLADS project.
            </p>

            <button
              className="empty-add-button"
              onClick={() =>
                navigate(
                  "/projects/add"
                )
              }
            >
              Add First Project
            </button>
          </div>
        ) : (
          <div className="recent-table-wrapper">
            <table className="recent-table">
              <thead>
                <tr>
                  <th>
                    Project
                  </th>

                  <th>
                    Location
                  </th>

                  <th>
                    Cost
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    Risk
                  </th>

                  <th>
                    Score
                  </th>

                  <th>
                    Added
                  </th>
                </tr>
              </thead>

              <tbody>
                {recentProjects.map(
                  (project) => {
                    const risk =
                      getRiskForProject(
                        project.id
                      );

                    return (
                      <tr
                        key={project.id}
                        onClick={() =>
                          navigate(
                            `/projects/${project.id}`
                          )
                        }
                      >
                        <td>
                          <div className="recent-project-name">
                            <strong>
                              {project.name}
                            </strong>

                            <span>
                              {
                                project.project_id
                              }
                            </span>
                          </div>
                        </td>

                        <td>
                          {project.location}
                        </td>

                        <td>
                          {formatCurrency(
                            project.current_cost
                          )}
                        </td>

                        <td>
                          <span
                            className={`dashboard-status ${project.status}`}
                          >
                            {project.status}
                          </span>
                        </td>

                        <td>
                          {risk ? (
                            <span
                              className={`dashboard-risk ${risk.risk_level}`}
                            >
                              {
                                risk.risk_level
                              }
                            </span>
                          ) : (
                            <span className="dashboard-risk not-analyzed">
                              Not analyzed
                            </span>
                          )}
                        </td>

                        <td>
                          {risk
                            ? Number(
                                risk.risk_score
                              ).toFixed(1)
                            : "-"}
                        </td>

                        <td>
                          {formatDate(
                            project.created_at
                          )}
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
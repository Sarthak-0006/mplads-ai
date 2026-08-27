import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProjectById } from "../services/projectService";
import { supabase } from "../services/supabase";
import "./ProjectDetails.css";

function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProject() {
    try {
      setLoading(true);
      setError("");

      const projectData = await getProjectById(id);

      const { data: updateData, error: updateError } = await supabase
        .from("project_updates")
        .select("*")
        .eq("project_id", id)
        .order("update_date", { ascending: false });

      if (updateError) {
        throw updateError;
      }

      setProject(projectData);
      setUpdates(updateData || []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to load project.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProject();
  }, [id]);

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  }

  function formatDate(value) {
    if (!value) {
      return "-";
    }

    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function calculateOverrun() {
    if (!project || Number(project.estimated_cost) <= 0) {
      return 0;
    }

    return (
      ((Number(project.current_cost) - Number(project.estimated_cost)) /
        Number(project.estimated_cost)) *
      100
    );
  }

  if (loading) {
    return (
      <div className="project-details-state">
        <div className="loading-spinner"></div>
        <p>Loading project...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="project-details-state">
        <div className="details-error">{error}</div>

        <button
          className="back-button"
          onClick={() => navigate("/projects")}
        >
          Back to Projects
        </button>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="project-details-state">
        <h3>Project not found</h3>

        <button
          className="back-button"
          onClick={() => navigate("/projects")}
        >
          Back to Projects
        </button>
      </div>
    );
  }

  const overrun = calculateOverrun();

  return (
    <div className="project-details-page">
      <div className="details-topbar">
        <button
          className="back-button"
          onClick={() => navigate("/projects")}
        >
          ← Back to Projects
        </button>

        <button
          className="edit-project-button"
          onClick={() => navigate(`/projects/${project.id}/edit`)}
        >
          Edit Project
        </button>
      </div>

      <div className="project-header">
        <div>
          <div className="project-id">
            {project.project_id}
          </div>

          <h2>{project.name}</h2>

          <p>
            {project.type} · {project.location}
          </p>
        </div>

        <span className={`details-status ${project.status}`}>
          {project.status}
        </span>
      </div>

      <div className="details-grid">
        <section className="details-card">
          <div className="details-card-heading">
            <h3>Project Information</h3>
          </div>

          <div className="info-grid">
            <div>
              <span>Contractor</span>
              <strong>{project.contractor_name || "-"}</strong>
            </div>

            <div>
              <span>Location</span>
              <strong>{project.location}</strong>
            </div>

            <div>
              <span>Start Date</span>
              <strong>{formatDate(project.start_date)}</strong>
            </div>

            <div>
              <span>Expected Completion</span>
              <strong>{formatDate(project.expected_end_date)}</strong>
            </div>
          </div>
        </section>

        <section className="details-card">
          <div className="details-card-heading">
            <h3>Financial Overview</h3>
          </div>

          <div className="financial-grid">
            <div className="financial-item">
              <span>Estimated Cost</span>
              <strong>{formatCurrency(project.estimated_cost)}</strong>
            </div>

            <div className="financial-item">
              <span>Current Cost</span>
              <strong>{formatCurrency(project.current_cost)}</strong>
            </div>

            <div className="financial-item">
              <span>Cost Variance</span>
              <strong className={overrun > 0 ? "danger-text" : "normal-text"}>
                {overrun.toFixed(1)}%
              </strong>
            </div>
          </div>
        </section>
      </div>

      <section className="details-card timeline-card">
        <div className="details-card-heading">
          <div>
            <h3>Project Timeline</h3>
            <p>Historical project progress and cost updates.</p>
          </div>
        </div>

        {updates.length === 0 ? (
          <div className="empty-updates">
            <div className="empty-update-icon">◷</div>

            <h4>No updates yet</h4>

            <p>
              Project updates will appear here as progress and cost information
              is recorded.
            </p>

            <button
              className="update-project-button"
              onClick={() =>
                navigate(`/projects/${project.id}/edit`)
              }
            >
              Add Update
            </button>
          </div>
        ) : (
          <div className="timeline-list">
            {updates.map((update, index) => (
              <div className="timeline-item" key={update.id}>
                <div className="timeline-marker">
                  <span></span>
                </div>

                <div className="timeline-content">
                  <div className="timeline-header">
                    <strong>
                      {formatDate(update.update_date)}
                    </strong>

                    <span>
                      {Number(update.progress_percentage || 0)}% Complete
                    </span>
                  </div>

                  <div className="timeline-data">
                    <div>
                      <span>Current Cost</span>
                      <strong>
                        {formatCurrency(update.current_cost)}
                      </strong>
                    </div>

                    <div>
                      <span>Expected Completion</span>
                      <strong>
                        {formatDate(update.expected_end_date)}
                      </strong>
                    </div>
                  </div>

                  {update.remarks && (
                    <p className="timeline-remarks">
                      {update.remarks}
                    </p>
                  )}
                </div>

                {index < updates.length - 1 && (
                  <div className="timeline-line"></div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="details-card risk-preview-card">
        <div className="risk-preview-header">
          <div>
            <h3>AI Risk Monitoring</h3>
            <p>
              AI analysis will evaluate this project's timeline, cost history,
              unusual patterns and duplicate-work signals.
            </p>
          </div>

          <button
            className="analyze-button"
            onClick={() => navigate(`/projects/${project.id}/analysis`)}
          >
            Analyze Project
          </button>
        </div>
      </section>
    </div>
  );
}

export default ProjectDetails;
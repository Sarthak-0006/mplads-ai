import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteProject, getProjects } from "../services/projectService";
import "./Projects.css";

function Projects() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProjects() {
    try {
      setLoading(true);
      setError("");

      const data = await getProjects();
      setProjects(data || []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Remove "${project.name}" from the active project list?`
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteProject(project.id);

      setProjects((previous) =>
        previous.filter((item) => item.id !== project.id)
      );
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to remove project.");
    }
  }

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

  function getStatusClass(status) {
    return `status-badge ${status}`;
  }

  return (
    <div className="projects-page">
      <div className="projects-heading">
        <div>
          <h2>Projects</h2>
          <p>Manage and monitor all registered MPLADS projects.</p>
        </div>

        <button
          className="add-project-button"
          onClick={() => navigate("/projects/add")}
        >
          + Add Project
        </button>
      </div>

      {error && <div className="projects-error">{error}</div>}

      <div className="projects-card">
        <div className="projects-card-header">
          <div>
            <h3>Project Register</h3>
            <p>{projects.length} active project(s)</p>
          </div>

          <button
            className="refresh-button"
            onClick={loadProjects}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="projects-state">
            <div className="loading-spinner"></div>
            <p>Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="projects-state">
            <div className="empty-project-icon">▣</div>

            <h4>No projects found</h4>

            <p>
              Add your first MPLADS project to start monitoring project risks.
            </p>

            <button
              className="empty-project-button"
              onClick={() => navigate("/projects/add")}
            >
              Add Project
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="projects-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Contractor</th>
                  <th>Location</th>
                  <th>Estimated Cost</th>
                  <th>Current Cost</th>
                  <th>Timeline</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <div className="project-name-cell">
                        <strong>{project.name}</strong>
                        <span>{project.project_id}</span>
                      </div>
                    </td>

                    <td>{project.type}</td>

                    <td>{project.contractor_name || "-"}</td>

                    <td>{project.location}</td>

                    <td>{formatCurrency(project.estimated_cost)}</td>

                    <td>{formatCurrency(project.current_cost)}</td>

                    <td>
                      <div className="timeline-cell">
                        <span>{formatDate(project.start_date)}</span>
                        <span>→</span>
                        <span>{formatDate(project.expected_end_date)}</span>
                      </div>
                    </td>

                    <td>
                      <span className={getStatusClass(project.status)}>
                        {project.status}
                      </span>
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="action-button view"
                          onClick={() =>
                            navigate(`/projects/${project.id}`)
                          }
                        >
                          View
                        </button>

                        <button
                          className="action-button edit"
                          onClick={() =>
                            navigate(`/projects/${project.id}/edit`)
                          }
                        >
                          Edit
                        </button>

                        <button
                          className="action-button delete"
                          onClick={() => handleDelete(project)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Projects;
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getProjectById,
  updateProject,
} from "../services/projectService";
import { supabase } from "../services/supabase";
import "./EditProject.css";
import { analyzeAndSaveProjectRisk } from "../services/riskService";

function EditProject() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);

  const [form, setForm] = useState({
    current_cost: "",
    progress_percentage: "",
    expected_end_date: "",
    status: "active",
    remarks: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProject() {
      try {
        setLoading(true);

        const data = await getProjectById(id);

        setProject(data);

        setForm({
          current_cost: data.current_cost ?? data.estimated_cost,
          progress_percentage: "",
          expected_end_date: data.expected_end_date || "",
          status: data.status || "active",
          remarks: "",
        });
      } catch (err) {
        console.error(err);
        setError(err.message || "Unable to load project.");
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [id]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    const currentCost = Number(form.current_cost);
    const progress = Number(form.progress_percentage);

    if (!Number.isFinite(currentCost) || currentCost < 0) {
      setError("Please enter a valid current cost.");
      return;
    }

    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      setError("Progress must be between 0 and 100.");
      return;
    }

    if (
      project &&
      form.expected_end_date &&
      new Date(form.expected_end_date) <
        new Date(project.start_date)
    ) {
      setError("Completion date cannot be before the start date.");
      return;
    }

    try {
      setSaving(true);

      await updateProject(id, {
        current_cost: currentCost,
        expected_end_date: form.expected_end_date,
        status: form.status,
      });

      const { error: updateError } =
  await supabase
    .from("project_updates")
    .insert([
      {
        project_id: id,
        update_date: new Date()
          .toISOString()
          .split("T")[0],
        current_cost: currentCost,
        progress_percentage: progress,
        expected_end_date:
          form.expected_end_date || null,
        remarks:
          form.remarks.trim() || null,
      },
    ]);

if (updateError) {
  throw updateError;
}

await analyzeAndSaveProjectRisk(id);

navigate(`/projects/${id}`);
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to save project update.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="edit-project-state">
        <p>Loading project...</p>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="edit-project-state">
        <div className="edit-error">{error}</div>

        <button
          className="back-button"
          onClick={() => navigate("/projects")}
        >
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="edit-project-page">
      <div className="edit-heading">
        <div>
          <button
            className="back-button"
            onClick={() => navigate(`/projects/${id}`)}
          >
            ← Back to Project
          </button>

          <h2>Update Project</h2>

          <p>
            Record the latest progress, cost and timeline information.
          </p>
        </div>
      </div>

      {project && (
        <div className="project-summary">
          <div>
            <span>Project</span>
            <strong>{project.name}</strong>
          </div>

          <div>
            <span>Project ID</span>
            <strong>{project.project_id}</strong>
          </div>

          <div>
            <span>Estimated Cost</span>
            <strong>
              ₹
              {Number(project.estimated_cost || 0).toLocaleString(
                "en-IN"
              )}
            </strong>
          </div>

          <div>
            <span>Current Cost</span>
            <strong>
              ₹
              {Number(project.current_cost || 0).toLocaleString(
                "en-IN"
              )}
            </strong>
          </div>
        </div>
      )}

      <form className="edit-form" onSubmit={handleSubmit}>
        <div className="edit-section">
          <div className="section-heading">
            <h3>Latest Project Status</h3>
            <p>
              These values will update the current project and create a
              historical record.
            </p>
          </div>

          <div className="edit-grid">
            <div className="edit-group">
              <label htmlFor="current_cost">Current Cost</label>

              <input
                id="current_cost"
                name="current_cost"
                type="number"
                min="0"
                step="0.01"
                value={form.current_cost}
                onChange={handleChange}
              />
            </div>

            <div className="edit-group">
              <label htmlFor="progress_percentage">
                Progress Percentage
              </label>

              <input
                id="progress_percentage"
                name="progress_percentage"
                type="number"
                min="0"
                max="100"
                step="1"
                placeholder="Example: 65"
                value={form.progress_percentage}
                onChange={handleChange}
              />

              <small>Enter a value between 0 and 100.</small>
            </div>

            <div className="edit-group">
              <label htmlFor="expected_end_date">
                Expected Completion
              </label>

              <input
                id="expected_end_date"
                name="expected_end_date"
                type="date"
                value={form.expected_end_date}
                onChange={handleChange}
              />
            </div>

            <div className="edit-group">
              <label htmlFor="status">Project Status</label>

              <select
                id="status"
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="delayed">Delayed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="edit-group full-width">
              <label htmlFor="remarks">Remarks</label>

              <textarea
                id="remarks"
                name="remarks"
                rows="4"
                placeholder="Enter observations about this update..."
                value={form.remarks}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {error && <div className="edit-error">{error}</div>}

        <div className="edit-actions">
          <button
            type="button"
            className="cancel-edit-button"
            onClick={() => navigate(`/projects/${id}`)}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="save-update-button"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Project Update"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditProject;
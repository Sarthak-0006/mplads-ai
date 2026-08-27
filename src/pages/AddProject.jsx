import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createProject } from "../services/projectService";
import "./AddProject.css";

function AddProject() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    project_id: "",
    name: "",
    type: "",
    contractor_name: "",
    location: "",
    estimated_cost: "",
    start_date: "",
    expected_end_date: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

    if (
      !form.project_id ||
      !form.name ||
      !form.type ||
      !form.location ||
      !form.estimated_cost ||
      !form.start_date ||
      !form.expected_end_date
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (new Date(form.expected_end_date) < new Date(form.start_date)) {
      setError("Expected completion date cannot be before the start date.");
      return;
    }

    try {
      setLoading(true);

      await createProject({
        project_id: form.project_id.trim(),
        name: form.name.trim(),
        type: form.type,
        contractor_name: form.contractor_name.trim() || null,
        location: form.location.trim(),
        estimated_cost: Number(form.estimated_cost),
        current_cost: Number(form.estimated_cost),
        start_date: form.start_date,
        expected_end_date: form.expected_end_date,
        status: "active",
      });

      navigate("/projects");
    } catch (err) {
      console.error(err);

      if (err.code === "23505") {
        setError("A project with this Project ID already exists.");
      } else {
        setError(err.message || "Unable to create project.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="add-project-page">
      <div className="page-heading">
        <div>
          <h2>Add Project</h2>
          <p>Register a new MPLADS development project.</p>
        </div>
      </div>

      <form className="project-form" onSubmit={handleSubmit}>
        <div className="form-section">
          <div className="form-section-heading">
            <h3>Project Information</h3>
            <p>Basic identification details of the project.</p>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="project_id">
                Project ID <span>*</span>
              </label>

              <input
                id="project_id"
                name="project_id"
                type="text"
                placeholder="MPLADS-2026-001"
                value={form.project_id}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="name">
                Project Name <span>*</span>
              </label>

              <input
                id="name"
                name="name"
                type="text"
                placeholder="Village Road Construction"
                value={form.name}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="type">
                Project Type <span>*</span>
              </label>

              <select
                id="type"
                name="type"
                value={form.type}
                onChange={handleChange}
              >
                <option value="">Select project type</option>
                <option value="Road">Road</option>
                <option value="Building">Building</option>
                <option value="Water Supply">Water Supply</option>
                <option value="Drainage">Drainage</option>
                <option value="Education">Education</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Sanitation">Sanitation</option>
                <option value="Electricity">Electricity</option>
                <option value="Community Facility">
                  Community Facility
                </option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="contractor_name">Contractor Name</label>

              <input
                id="contractor_name"
                name="contractor_name"
                type="text"
                placeholder="ABC Infrastructure"
                value={form.contractor_name}
                onChange={handleChange}
              />
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="location">
                Location <span>*</span>
              </label>

              <input
                id="location"
                name="location"
                type="text"
                placeholder="Village / Ward / District"
                value={form.location}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-heading">
            <h3>Cost & Timeline</h3>
            <p>Planned budget and project schedule.</p>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="estimated_cost">
                Estimated Cost <span>*</span>
              </label>

              <input
                id="estimated_cost"
                name="estimated_cost"
                type="number"
                min="0"
                step="0.01"
                placeholder="1000000"
                value={form.estimated_cost}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="start_date">
                Start Date <span>*</span>
              </label>

              <input
                id="start_date"
                name="start_date"
                type="date"
                value={form.start_date}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="expected_end_date">
                Expected Completion <span>*</span>
              </label>

              <input
                id="expected_end_date"
                name="expected_end_date"
                type="date"
                value={form.expected_end_date}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={() => navigate("/projects")}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="save-button"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Project"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddProject;
import { NavLink } from "react-router-dom";
import "./Sidebar.css";

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">M</div>

        <div>
          <h2>MPLADS</h2>
          <span>AI Monitor</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
        >
          <span>⌂</span>
          Dashboard
        </NavLink>

        <NavLink
          to="/projects"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
        >
          <span>▣</span>
          Projects
        </NavLink>

        <NavLink
          to="/projects/add"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
        >
          <span>＋</span>
          Add Project
        </NavLink>

        <NavLink
          to="/risk-analysis"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
        >
          <span>⚠</span>
          Risk Analysis
        </NavLink>

        <NavLink
          to="/duplicate-works"
          className={({ isActive }) =>
            isActive ? "nav-item active" : "nav-item"
          }
        >
          <span>⇄</span>
          Duplicate Works
        </NavLink>
      </nav>

      <div className="sidebar-bottom">
        <div className="ai-status">
          <span className="status-dot"></span>

          <div>
            <strong>AI Engine</strong>
            <small>Nemotron Ready</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
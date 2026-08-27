import "./Navbar.css";

function Navbar() {
  return (
    <header className="navbar">
      <div>
        <h1>MPLADS AI Monitoring</h1>
        <p>Monitor development projects with intelligent risk detection</p>
      </div>

      <div className="navbar-right">
        <div className="notification">
          <span>🔔</span>
        </div>

        <div className="user-profile">
          <div className="user-avatar">A</div>

          <div>
            <strong>Administrator</strong>
            <small>Project Officer</small>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
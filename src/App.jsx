import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import AddProject from "./pages/AddProject";
import ProjectDetails from "./pages/ProjectDetails";
import EditProject from "./pages/EditProject";
import RiskAnalysis from "./pages/RiskAnalysis";
import DuplicateWorks from "./pages/DuplicateWorks";

function Layout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-area">
        <Navbar />

        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="/dashboard"
          element={
            <Layout>
              <Dashboard />
            </Layout>
          }
        />

        <Route
          path="/projects"
          element={
            <Layout>
              <Projects />
            </Layout>
          }
        />

        <Route
          path="/projects/add"
          element={
            <Layout>
              <AddProject />
            </Layout>
          }
        />

        <Route
          path="/projects/:id/edit"
          element={
            <Layout>
              <EditProject />
            </Layout>
          }
        />

        <Route
          path="/projects/:id"
          element={
            <Layout>
              <ProjectDetails />
            </Layout>
          }
        />

        <Route
          path="/risk-analysis"
          element={
            <Layout>
              <RiskAnalysis />
            </Layout>
          }
        />

        <Route
  path="/duplicate-works"
  element={
    <Layout>
      <DuplicateWorks />
    </Layout>
  }
/>

        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
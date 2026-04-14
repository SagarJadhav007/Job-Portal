import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import RecruiterLayout from "./layouts/RecruiterLayout.jsx";
import CandidateLayout from "./layouts/CandidateLayout.jsx";
import RecruiterHome from "./pages/recruiter/RecruiterHome.jsx";
import RecruiterOnboarding from "./pages/recruiter/RecruiterOnboarding.jsx";
import OrgPage from "./pages/recruiter/OrgPage.jsx";
import RecruiterJobs from "./pages/recruiter/RecruiterJobs.jsx";
import JobFormPage from "./pages/recruiter/JobFormPage.jsx";
import JobApplicationsPage from "./pages/recruiter/JobApplicationsPage.jsx";
import RecruiterApplicationsPage from "./pages/recruiter/RecruiterApplicationsPage.jsx";
import CandidateHome from "./pages/candidate/CandidateHome.jsx";
import CandidateOnboarding from "./pages/candidate/CandidateOnboarding.jsx";
import CandidateProfile from "./pages/candidate/CandidateProfile.jsx";
import BrowseJobs from "./pages/candidate/BrowseJobs.jsx";
import JobDetailPage from "./pages/candidate/JobDetailPage.jsx";
import MyApplications from "./pages/candidate/MyApplications.jsx";
import ResumeAnalyzer from "./pages/candidate/ResumeAnalyzer.jsx";
import Landing from "./pages/Landing.jsx";

function PrivateRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground animate-pulse">Loading…</p>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === "recruiter" ? "/r" : "/c"} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route
        path="/r"
        element={
          <PrivateRoute role="recruiter">
            <RecruiterLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<RecruiterHome />} />
        <Route path="onboarding" element={<RecruiterOnboarding />} />
        <Route path="org" element={<OrgPage />} />
        <Route path="jobs" element={<RecruiterJobs />} />
        <Route path="jobs/new" element={<JobFormPage />} />
        <Route path="jobs/:id/edit" element={<JobFormPage />} />
        <Route path="applications" element={<RecruiterApplicationsPage />} />
        <Route path="jobs/:jobId/applications" element={<JobApplicationsPage />} />
      </Route>

      <Route
        path="/c"
        element={
          <PrivateRoute role="candidate">
            <CandidateLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<CandidateHome />} />
        <Route path="onboarding" element={<CandidateOnboarding />} />
        <Route path="profile" element={<CandidateProfile />} />
        <Route path="resume-analyzer" element={<ResumeAnalyzer />} />
        <Route path="jobs" element={<BrowseJobs />} />
        <Route path="jobs/:id" element={<JobDetailPage />} />
        <Route path="applications" element={<MyApplications />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

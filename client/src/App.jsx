import { BrowserRouter, Routes, Route } from "react-router-dom";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import ResumeBuilder from "./pages/Resume";
import Connections from "./pages/Connections";
import Messaging from "./pages/Messaging";
import Profile from "./pages/Profile";
import Interships from "./pages/Internships";
import Jobs from "./pages/Jobs";
import Courses from "./pages/Courses";
import Competitions from "./pages/Competitions";
import Articles from "./pages/Articles";
import OAuthSuccess from "./pages/OauthSuccess";
import Notifications from "./pages/Notifications";
import Studio from "./pages/Studio";
import ArticleView from "./pages/ArticleView";
import RoleRoute from "./components/RoleRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/resume"
          element={
            <ProtectedRoute>
              <ResumeBuilder />
            </ProtectedRoute>
          }
        />
        <Route
          path="/connections"
          element={
            <ProtectedRoute>
              <Connections />
            </ProtectedRoute>
          }
        />
        <Route
          path="messages"
          element={
            <ProtectedRoute>
              <Messaging />
            </ProtectedRoute>
          }
        />
        <Route path="/chat/:userId" element={<Messaging />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/internships" element={<Interships />} />
        <Route path="/jobs" element ={<Jobs />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/competitions" element={<Competitions />} />
        <Route path="/articles" element={< Articles />} />
        <Route path="/auth-success" element={<OAuthSuccess />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/articles/post/:id" element={<ArticleView />} />
        <Route
          path="/studio"
          element={
            <RoleRoute roles={["recruiter", "admin"]}>
              <Studio />
            </RoleRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import TopNav from "./components/TopNav";
import Login from "./views/Login";
import StudentDashboard from "./views/StudentDashboard";
import TeacherDashboard from "./views/TeacherDashboard";
import ManagerDashboard from "./views/ManagerDashboard";
import CourseManagement from "./views/CourseManagement";
import UserManagement from "./views/UserManagement";
import TeacherStudentManagement from "./views/TeacherStudentManagement";
import Settings from "./views/Settings";
import CourseDetail from "./views/CourseDetail";
import AnalyticsDashboard from "./views/AnalyticsDashboard";
import AssignmentDashboard from "./views/AssignmentDashboard";
import StudentAssignmentsView from "./views/StudentAssignmentView";
import StudentCoursesView from "./views/StudentCoursesView";
import StudentGradesView from "./views/StudentGradesView";
import SuperAdminDashboard from "./views/SuperAdminDashboard";
import InstitutionManagement from "./views/InstitutionManagement";
import SuperAdminManagerManagement from "./views/SuperAdminManagerManagement";
import GlobalUserLookup from "./views/GlobalUserLookup";
import SecurityLogsView from "./views/SecurityLogsView";
import GlobalRolesConfig from "./views/GlobalRolesConfig";
import { authUtils } from "./utils/auth";

export default function App() {
  const [role, setRole] = useState<"student" | "teacher" | "manager" | "superadmin" | null>(
    null,
  );
  const [view, setViewInternal] = useState("dashboard");
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const setView = (v: string, courseId?: string) => {
    setViewInternal(v);
    if (courseId) setSelectedCourseId(courseId);
  };

  const [user, setUser] = useState<any>(null);

  // Check if user is already logged in
  useEffect(() => {
    if (authUtils.isAuthenticated()) {
      const currentUser = authUtils.getCurrentUser();
      if (currentUser) {
        setRole(currentUser.role);
        setUser(currentUser);
      }
    }
  }, []);

  const handleLogin = (loginRole: string) => {
    const currentUser = authUtils.getCurrentUser();
    // Normalize role string if SUPER_ADMIN
    const normalizedRole = loginRole.toLowerCase() === "super_admin" ? "superadmin" : loginRole.toLowerCase();
    setRole(normalizedRole as "student" | "teacher" | "manager" | "superadmin");
    setUser(currentUser);
    setView("dashboard");
  };

  const handleLogout = () => {
    authUtils.logout();
    setRole(null);
    setUser(null);
    setView("dashboard");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface font-body text-on-surface">
      {!role ? (
        <Login onLogin={handleLogin} />
      ) : (
        <>
          <Sidebar
            role={role}
            currentView={view}
            setView={setView}
            onLogout={handleLogout}
          />
          <div className="flex-1 flex flex-col overflow-hidden">
            <TopNav role={role} user={user} onLogout={handleLogout} />
            <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10">
              {view === "dashboard" && role === "student" && (
                <StudentDashboard setView={setView} />
              )}
              {view === "dashboard" && role === "teacher" && (
                <TeacherDashboard setView={setView} />
              )}
              {view === "dashboard" && role === "manager" && (
                <ManagerDashboard setView={setView} />
              )}
              {view === "dashboard" && role === "superadmin" && (
                <SuperAdminDashboard setView={setView} />
              )}
              {view === "institutions" && role === "superadmin" && <InstitutionManagement />}
              {view === "managers" && role === "superadmin" && <SuperAdminManagerManagement />}
              {view === "global-users" && role === "superadmin" && <GlobalUserLookup />}
              {view === "security-logs" && role === "superadmin" && <SecurityLogsView />}
              {view === "global-roles" && role === "superadmin" && <GlobalRolesConfig />}
              {view === "courses" && role === "manager" && <CourseManagement />}
              {view === "courses" && role === "teacher" && <CourseManagement />}
              {view === "courses" && role === "student" && <StudentCoursesView setView={setView} />}
              {/* Fallback for demo */}
              {view === "users" && role === "manager" && <UserManagement />}
              {view === "students" && role === "teacher" && <TeacherStudentManagement />}
              {/* Fallback for demo */}
              {view === "analytics" && role === "manager" && <AnalyticsDashboard />}
              {view === "settings" && <Settings />}
              {view === "course-detail" && <CourseDetail role={role!} courseId={selectedCourseId} setView={setView} />}
              {view === "assignments" && role === "teacher" && <AssignmentDashboard />}
              {view === "assignments" && role === "student" && <StudentAssignmentsView />}
              {/* Student Grades View */}
              {view === "grades" && role === "student" && <StudentGradesView />}
              {view === "grades" && role !== "student" && (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center space-y-4">
                    <h2 className="text-2xl font-headline font-bold text-on-surface-variant">
                      Coming Soon
                    </h2>
                    <p className="text-on-surface-variant">
                      The grades view is currently under construction.
                    </p>
                    <button
                      onClick={() => setView("dashboard")}
                      className="text-primary font-bold hover:underline"
                    >
                      Return to Dashboard
                    </button>
                  </div>
                </div>
              )}
            </main>
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  Terminal,
  PenTool,
  FileText,
  PlayCircle,
  Download,
  Award,
  BookOpen,
  Loader2,
} from "lucide-react";
import { courseAPI, studentAssignmentAPI } from "../services/api";
import { authUtils } from "../utils/auth";
import { formatDistanceToNow, isPast } from "date-fns";

interface Enrollment {
  id: string;
  courseId: string;
  progress: number;
  status: string;
  enrolledAt: string;
}

interface Course {
  id: string;
  name: string;
  description: string;
  teacherId: string;
  courseCode: string;
  credits: number;
  active: boolean;
  materials: { id: string; title: string; filePath: string; aiSummary: string; uploadedAt: string }[];
}

const ICON_POOL = [Terminal, PenTool, BookOpen, PlayCircle];
const COLOR_POOL = [
  "bg-secondary-fixed text-primary",
  "bg-tertiary-fixed text-tertiary",
  "bg-primary-fixed text-primary",
  "bg-error-container text-error",
];

export default function StudentDashboard({
  setView,
}: {
  setView: (view: string, id?: string) => void;
}) {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<{ [courseId: string]: Course }>({});
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = authUtils.getCurrentUser();
  const firstName = user?.firstName || "Student";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const enrollRes = await courseAPI.getStudentEnrollments();
        const enrollList: Enrollment[] = enrollRes.data || [];
        setEnrollments(enrollList);

        // Fetch each course's details
        const courseMap: { [id: string]: Course } = {};
        await Promise.all(
          enrollList.map(async (e) => {
            try {
              const cRes = await courseAPI.getCourseById(e.courseId);
              courseMap[e.courseId] = cRes.data;
            } catch {
              // ignore individual failures
            }
          })
        );
        setCourses(courseMap);

        // Fetch assignments for upcoming deadlines
        try {
          const assignRes = await studentAssignmentAPI.getAssignments();
          setAssignments(assignRes.data || []);
        } catch {
          // Ignore assignment errors for dashboard
        }
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load your courses.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Gather all materials from all enrolled courses
  const recentMaterials = (Object.values(courses) as Course[])
    .flatMap((c) =>
      (c.materials || []).map((m) => ({ ...m, courseName: c.name }))
    )
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .slice(0, 4);

  // Filter pending assignments for deadlines
  const upcomingAssignments = assignments
    .filter((a) => a.submissionStatus !== "SUBMITTED" && a.submissionStatus !== "GRADED")
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <header>
        <h1 className="font-headline text-4xl md:text-5xl font-extrabold text-on-surface tracking-tight mb-3">
          Welcome back, <span className="text-primary">{firstName}</span>.
        </h1>
        <p className="text-on-surface-variant text-lg">
          {loading
            ? "Loading your dashboard..."
            : enrollments.length > 0
            ? `You are enrolled in ${enrollments.length} course${enrollments.length > 1 ? "s" : ""}. Keep learning!`
            : "You haven't enrolled in any courses yet. Explore available courses!"}
        </p>
      </header>

      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-10">
          {/* Active Courses */}
          <section>
            <div className="flex justify-between items-end mb-6">
              <h2 className="font-headline text-2xl font-bold">
                Active Courses
              </h2>
              <button
                onClick={() => setView("courses")}
                className="text-primary font-bold text-sm hover:underline"
              >
                View All
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-32 text-on-surface-variant">
                <Loader2 className="animate-spin mr-2" size={20} />
                Loading courses...
              </div>
            ) : enrollments.length === 0 ? (
              <div className="bg-surface-container-low rounded-2xl p-10 text-center">
                <BookOpen size={40} className="mx-auto text-on-surface-variant mb-3 opacity-40" />
                <p className="text-on-surface-variant font-medium">No enrolled courses yet.</p>
                <button
                  onClick={() => setView("courses")}
                  className="mt-4 text-primary font-bold text-sm hover:underline"
                >
                  Browse Courses →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {enrollments.slice(0, 4).map((enrollment, i) => {
                  const course = courses[enrollment.courseId];
                  const IconComponent = ICON_POOL[i % ICON_POOL.length];
                  const colorClass = COLOR_POOL[i % COLOR_POOL.length];
                  const progress = Math.round(enrollment.progress || 0);
                  return (
                    <div
                      key={enrollment.id}
                      className="bg-white rounded-2xl p-8 shadow-sm border border-outline-variant/20 hover:shadow-md transition-shadow flex flex-col h-full cursor-pointer"
                      onClick={() => setView("course-detail", enrollment.courseId)}
                    >
                      <div className={`w-12 h-12 ${colorClass} rounded-xl flex items-center justify-center mb-6`}>
                        <IconComponent size={24} />
                      </div>
                      <h3 className="font-headline text-xl font-bold mb-2">
                        {course?.name || "Loading..."}
                      </h3>
                      <p className="text-sm text-on-surface-variant mb-8">
                        {course?.courseCode || ""}
                        {course?.credits ? ` • ${course.credits} Credits` : ""}
                      </p>
                      <div className="mt-auto">
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Materials */}
          <section>
            <h2 className="font-headline text-2xl font-bold mb-6">
              Recent Materials
            </h2>
            <div className="space-y-3">
              {recentMaterials.length === 0 && !loading ? (
                <div className="bg-surface-container-low rounded-xl p-6 text-center text-on-surface-variant text-sm">
                  No materials available yet.
                </div>
              ) : (
                recentMaterials.map((material) => (
                  <div
                    key={material.id}
                    className="bg-white p-4 rounded-xl flex items-center justify-between border border-outline-variant/20 hover:bg-surface-container-lowest transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-error-container text-on-error-container rounded-lg flex items-center justify-center">
                        <FileText size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-sm">{material.title}</p>
                        <p className="text-xs text-on-surface-variant">
                          {material.courseName}
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        window.open(`http://localhost:8080/api/files/${material.filePath}`, '_blank');
                      }}
                      className="p-2 text-on-surface-variant hover:text-primary transition-colors"
                      title="Download Material"
                    >
                      <Download size={20} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-8">
          <section className="bg-surface-container-low rounded-2xl p-8">
            <div className="flex justify-between items-end mb-6">
              <h2 className="font-headline text-xl font-bold">Upcoming Deadlines</h2>
              <button
                onClick={() => setView("assignments")}
                className="text-primary font-bold text-xs hover:underline"
              >
                View Assignments
              </button>
            </div>
            
            <div className="space-y-6">
              {loading ? (
                <div className="text-sm text-on-surface-variant flex items-center"><Loader2 size={16} className="animate-spin mr-2"/>Loading assignments...</div>
              ) : upcomingAssignments.length === 0 ? (
                <p className="text-sm text-on-surface-variant">No pending assignments! You're all caught up.</p>
              ) : (
                upcomingAssignments.map((a) => {
                  const isOverdue = isPast(new Date(a.dueDate));
                  const statusColor = isOverdue ? "border-error" : "border-tertiary";
                  const dotColor = isOverdue ? "bg-error" : "bg-tertiary";
                  
                  return (
                    <div
                      key={a.id}
                      className={`relative pl-6 border-l-2 ${statusColor} cursor-pointer hover:bg-surface-container-lowest p-2 -ml-2 rounded-r-lg transition-colors`}
                      onClick={() => setView("assignments")}
                    >
                      <div className={`absolute -left-[5px] top-2.5 w-2 h-2 rounded-full ${dotColor}`} />
                      <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${isOverdue ? "text-error" : "text-tertiary"}`}>
                        {isOverdue ? "OVERDUE" : "DUE SOON"}
                      </p>
                      <h4 className="font-bold text-sm mb-1 truncate" title={a.title}>
                        {a.title}
                      </h4>
                      <p className="text-xs text-on-surface-variant">
                        {isOverdue 
                          ? `Due ${formatDistanceToNow(new Date(a.dueDate))} ago` 
                          : `Due in ${formatDistanceToNow(new Date(a.dueDate))}`}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="bg-primary-gradient rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-10">
              <Award size={120} />
            </div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-8">
                <Award size={32} />
                <span className="text-[10px] font-bold bg-white/20 px-3 py-1 rounded-full uppercase tracking-widest">
                  {enrollments.length} Enrolled
                </span>
              </div>
              <h3 className="font-headline text-2xl font-bold mb-2">
                Keep Learning!
              </h3>
              <p className="text-sm text-white/80 mb-6">
                {enrollments.length > 0
                  ? `You have ${enrollments.filter((e) => e.status === "ACTIVE").length} active course${enrollments.filter((e) => e.status === "ACTIVE").length !== 1 ? "s" : ""}. Keep up the great work!`
                  : "Start your learning journey by enrolling in a course."}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

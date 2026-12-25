import { useEffect, useState } from "react";
import { BookOpen, Loader2, PlayCircle, Terminal, PenTool } from "lucide-react";
import { courseAPI, userAPI } from "../services/api";
import { authUtils } from "../utils/auth";

const ICON_POOL = [Terminal, PenTool, BookOpen, PlayCircle];
const COLOR_POOL = [
  "bg-secondary-fixed text-primary",
  "bg-tertiary-fixed text-tertiary",
  "bg-primary-fixed text-primary",
  "bg-error-container text-error",
];

interface Course {
  id: string;
  name: string;
  description: string;
  courseCode: string;
  credits: number;
  active?: boolean;
}

interface Enrollment {
  id: string;
  courseId: string;
  progress: number;
  status: string;
}

export default function StudentCoursesView({ setView }: { setView: (v: string, id?: string) => void }) {
  const [activeTab, setActiveTab] = useState<"enrolled" | "catalog">("enrolled");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<{ [courseId: string]: Course }>({});
  const [catalog, setCatalog] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollingMap, setEnrollingMap] = useState<{ [key: string]: boolean }>({});
  const [error, setError] = useState("");

  const user = authUtils.getCurrentUser();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const enrollRes = await courseAPI.getStudentEnrollments();
      const enrollList: Enrollment[] = enrollRes.data || [];
      setEnrollments(enrollList);

      const courseMap: { [id: string]: Course } = {};
      let institutionId = user?.institutionId;

      // Fallback: If localStorage missed it, securely fetch it from backend profile
      if (!institutionId) {
        try {
          const profileRes = await userAPI.getProfile();
          institutionId = profileRes.data?.institutionId;
        } catch (e) {
          console.error("Failed to load accurate profile", e);
        }
      }

      if (institutionId) {
        const catalogRes = await courseAPI.getInstitutionCourses(institutionId);
        const allCourses: Course[] = catalogRes.data || [];

        allCourses.forEach((c) => (courseMap[c.id] = c));

        // Filter catalog for active, unenrolled courses
        const unenrolled = allCourses.filter(
          (c) => c.active !== false && !enrollList.some((e) => e.courseId === c.id)
        );
        setCatalog(unenrolled);
      } else {
        await Promise.all(
          enrollList.map(async (e) => {
            try {
              const cRes = await courseAPI.getCourseById(e.courseId);
              courseMap[e.courseId] = cRes.data;
            } catch {
              // ignore
            }
          })
        );
      }
      setCourses(courseMap);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load courses.");
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (e: React.MouseEvent, courseId: string) => {
    e.stopPropagation();
    setEnrollingMap((prev) => ({ ...prev, [courseId]: true }));
    setError("");
    try {
      await courseAPI.enrollStudent(courseId);
      await fetchData();
      setActiveTab("enrolled");
    } catch (err: any) {
      setError(err.response?.data || "Failed to enroll in course.");
    } finally {
      setEnrollingMap((prev) => ({ ...prev, [courseId]: false }));
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-6">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Courses</h1>
          <p className="text-on-surface-variant text-lg">
            {activeTab === "enrolled" ? "Browse and manage your active enrollments." : "Discover new courses in your institution."}
          </p>
        </div>

        <div className="flex bg-surface-container-low rounded-xl p-1.5 border border-outline-variant/10 shadow-sm">
          <button
            onClick={() => setActiveTab("enrolled")}
            className={`px-8 py-2.5 rounded-lg font-bold text-sm transition-all ${activeTab === "enrolled"
              ? "bg-white shadow text-primary"
              : "text-on-surface-variant hover:text-on-surface"
              }`}
          >
            My Courses
          </button>
          <button
            onClick={() => setActiveTab("catalog")}
            className={`px-8 py-2.5 rounded-lg font-bold text-sm transition-all ${activeTab === "catalog"
              ? "bg-white shadow text-primary"
              : "text-on-surface-variant hover:text-on-surface"
              }`}
          >
            Course Catalog
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center h-48 text-on-surface-variant">
          <Loader2 className="animate-spin mb-4 text-primary" size={40} />
          <p>Loading course data...</p>
        </div>
      ) : activeTab === "enrolled" ? (
        enrollments.length === 0 ? (
          <div className="bg-surface-container-low rounded-3xl p-16 text-center border border-outline-variant/20">
            <BookOpen size={64} className="mx-auto text-on-surface-variant opacity-30 mb-4" />
            <p className="text-xl font-bold font-headline mb-2">No Active Enrollments</p>
            <p className="text-on-surface-variant mb-6">You have not enrolled in any courses yet.</p>
            <button
              onClick={() => setActiveTab("catalog")}
              className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold transition-all hover:opacity-90 shadow-md"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrollments.map((enrollment, i) => {
              const course = courses[enrollment.courseId];
              const IconComponent = ICON_POOL[i % ICON_POOL.length];
              const colorClass = COLOR_POOL[i % COLOR_POOL.length];
              const progress = Math.round(enrollment.progress || 0);

              return (
                <div
                  key={enrollment.id}
                  className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20 hover:shadow-md transition-shadow flex flex-col h-full cursor-pointer group"
                  onClick={() => setView("course-detail", enrollment.courseId)}
                >
                  <div className={`w-14 h-14 ${colorClass} rounded-2xl flex items-center justify-center mb-6 shadow-sm`}>
                    <IconComponent size={28} />
                  </div>
                  <h3 className="font-headline text-2xl font-bold mb-2 group-hover:text-primary transition-colors line-clamp-2">
                    {course?.name || "Loading..."}
                  </h3>
                  <p className="text-sm font-medium text-on-surface-variant mb-6 text-primary">
                    {course?.courseCode || ""}
                    {course?.credits ? ` • ${course.credits} Credits` : ""}
                  </p>
                  <div className="mt-auto">
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : catalog.length === 0 ? (
        <div className="bg-surface-container-low rounded-3xl p-16 text-center border border-outline-variant/20">
          <BookOpen size={64} className="mx-auto text-on-surface-variant opacity-30 mb-4" />
          <p className="text-xl font-bold font-headline mb-2">No Courses Available</p>
          <p className="text-on-surface-variant mb-6">Your institution hasn't added any new courses yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {catalog.map((course, i) => {
            const IconComponent = ICON_POOL[i % ICON_POOL.length];
            const colorClass = COLOR_POOL[i % COLOR_POOL.length];
            const isEnrolling = enrollingMap[course.id];

            return (
              <div
                key={course.id}
                className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20 hover:shadow-md transition-shadow flex flex-col h-full group"
              >
                <div className={`w-14 h-14 ${colorClass} rounded-2xl flex items-center justify-center mb-6 shadow-sm`}>
                  <IconComponent size={28} />
                </div>
                <h3 className="font-headline text-2xl font-bold mb-2 transition-colors line-clamp-2">
                  {course.name}
                </h3>
                <p className="text-sm font-medium text-on-surface-variant mb-4 text-primary">
                  {course.courseCode} {course.credits ? ` • ${course.credits} Credits` : ""}
                </p>
                <p className="text-sm text-on-surface-variant line-clamp-3 mb-8 flex-1">
                  {course.description || "No description provided."}
                </p>
                <button
                  onClick={(e) => handleEnroll(e, course.id)}
                  disabled={isEnrolling}
                  className="w-full mt-auto bg-surface-container-low hover:bg-primary-container text-primary font-bold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isEnrolling ? <Loader2 className="animate-spin" size={18} /> : "Enroll Now"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  TrendingUp, ArrowRight, Star, Loader2, BookOpen,
  Users, RefreshCw, Upload, AlertCircle,
} from "lucide-react";
import { courseAPI } from "../services/api";
import { authUtils } from "../utils/auth";

interface Course {
  id: string;
  name: string;
  courseCode: string;
  description: string;
  teacherId: string;
  enrolledStudentIds: string[];
  maxStudents: number;
  active: boolean;
  credits: number;
  materials: any[];
  createdAt: string;
}

const TAG_COLORS = [
  "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  "bg-primary-fixed text-on-primary-fixed-variant",
  "bg-secondary-fixed text-on-secondary-fixed-variant",
];

export default function TeacherDashboard({
  setView,
}: {
  setView: (view: string, id?: string) => void;
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = authUtils.getCurrentUser();
  const fullName = user
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Professor"
    : "Professor";

  const fetchCourses = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await courseAPI.getTeacherCourses();
      // Fix: API returns array directly — guard both shapes
      const raw = res.data;
      setCourses(Array.isArray(raw) ? raw : raw?.content || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load your courses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // ── Derived stats (computed from loaded state — not above useEffect) ──
  const totalStudents = courses.reduce(
    (s, c) => s + (c.enrolledStudentIds?.length ?? 0),
    0
  );
  const totalMaterials = courses.reduce(
    (s, c) => s + (c.materials?.length ?? 0),
    0
  );
  const activeCourses = courses.filter((c) => c.active).length;

  // Fix: avgFill capped at 100 and using ?? instead of ||
  const avgFill =
    courses.length > 0
      ? Math.min(
          Math.round(
            courses.reduce((sum, c) => {
              const enrolled = c.enrolledStudentIds?.length ?? 0;
              return (
                sum + (c.maxStudents > 0 ? (enrolled / c.maxStudents) * 100 : 0)
              );
            }, 0) / courses.length
          ),
          100
        )
      : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      {/* Header */}
      <section className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div className="space-y-3">
          <h1 className="font-headline text-4xl md:text-5xl font-extrabold tracking-tight">
            Welcome back, <span className="text-primary">{fullName}</span>
          </h1>
          <p className="text-on-surface-variant max-w-xl text-lg">
            {loading
              ? "Loading your dashboard..."
              : courses.length > 0
              ? `You are teaching ${courses.length} course${
                  courses.length > 1 ? "s" : ""
                } with ${totalStudents} student${totalStudents !== 1 ? "s" : ""} enrolled.`
              : "No courses assigned yet. Contact your manager to get courses allocated."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {courses.length > 0 && (
            <div className="bg-secondary-fixed px-6 py-4 rounded-2xl flex items-center gap-4">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-primary shadow-sm">
                <TrendingUp size={24} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-on-surface-variant tracking-widest">
                  Avg. Enrolment Fill
                </p>
                <p className="text-2xl font-headline font-bold">{avgFill}%</p>
              </div>
            </div>
          )}
          <button
            onClick={fetchCourses}
            disabled={loading}
            className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </section>

      {/* Error banner with retry */}
      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </div>
          <button
            onClick={fetchCourses}
            className="text-xs font-bold underline hover:no-underline ml-4"
          >
            Retry
          </button>
        </div>
      )}

      {/* Current Courses */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-headline text-2xl font-bold">My Courses</h2>
          <button
            onClick={() => setView("courses")}
            className="text-primary font-bold text-sm flex items-center gap-1 hover:underline"
          >
            Manage All <ArrowRight size={16} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-40 text-on-surface-variant">
            <Loader2 className="animate-spin mr-2" size={20} />
            Loading courses...
          </div>
        ) : courses.length === 0 ? (
          <div className="bg-surface-container-low rounded-2xl p-12 text-center">
            <BookOpen
              size={48}
              className="mx-auto text-on-surface-variant mb-4 opacity-30"
            />
            <p className="text-on-surface-variant font-medium mb-2">
              No courses assigned to you yet.
            </p>
            <p className="text-sm text-on-surface-variant/70">
              Your manager will allocate courses to your account. Once assigned,
              they will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {courses.slice(0, 3).map((course, i) => {
              // Fix: use ?? to handle length 0 correctly; cap fill at 100%
              const enrolled = course.enrolledStudentIds?.length ?? 0;
              const fillPct =
                course.maxStudents > 0
                  ? Math.min(
                      Math.round((enrolled / course.maxStudents) * 100),
                      100
                    )
                  : 0;
              return (
                <div
                  key={course.id}
                  // Navigating to course-detail so teachers can view course content
                  onClick={() => setView("course-detail", course.id)}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-outline-variant/20 hover:shadow-md transition-shadow flex flex-col cursor-pointer group"
                >
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${TAG_COLORS[i % TAG_COLORS.length]}`}
                      >
                        {course.courseCode || `Course ${i + 1}`}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          course.active
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {course.active ? "Active" : "Draft"}
                      </span>
                    </div>
                    <h3 className="font-headline text-xl font-extrabold leading-tight group-hover:text-primary transition-colors">
                      {course.name}
                    </h3>
                    {course.description && (
                      <p className="text-sm text-on-surface-variant mt-2 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-auto space-y-4">
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-xs text-on-surface-variant mb-1">
                          Students
                        </p>
                        <p className="text-xl font-bold flex items-center gap-1">
                          <Users size={16} className="text-primary" />
                          {enrolled}
                          {course.maxStudents > 0 && (
                            <span className="text-sm text-on-surface-variant">
                              /{course.maxStudents}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-on-surface-variant mb-1">
                          Materials
                        </p>
                        <p className="text-xl font-bold">
                          {course.materials?.length ?? 0}
                        </p>
                      </div>
                    </div>
                    <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-gradient rounded-full transition-all duration-500"
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-on-surface-variant text-right">
                      {fillPct}% enrolled
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Show "view more" if more than 3 */}
        {courses.length > 3 && (
          <button
            onClick={() => setView("courses")}
            className="mt-4 w-full py-3 rounded-xl border border-outline-variant/30 text-sm font-bold text-on-surface-variant hover:bg-surface-container-low transition-colors"
          >
            View all {courses.length} courses →
          </button>
        )}
      </section>

      {/* Stats Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Course Overview Table */}
        <div className="lg:col-span-2 bg-surface-container-low rounded-3xl p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="font-headline text-xl font-bold">
                Course Overview
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                All your assigned courses at a glance
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-separate border-spacing-y-3">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">
                  <th className="pb-2 px-4">Course</th>
                  <th className="pb-2 px-4">Code</th>
                  <th className="pb-2 px-4">Students</th>
                  <th className="pb-2 px-4">Materials</th>
                  <th className="pb-2 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-on-surface-variant text-sm"
                    >
                      <Loader2 className="animate-spin inline mr-2" size={16} />
                      Loading...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-on-surface-variant text-sm"
                    >
                      No courses assigned yet.
                    </td>
                  </tr>
                ) : (
                  courses.map((course) => (
                    <tr
                      key={course.id}
                      className="bg-white shadow-sm group hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => setView("course-detail", course.id)}
                    >
                      <td className="py-4 px-4 rounded-l-xl">
                        <span className="text-sm font-bold group-hover:text-primary transition-colors">
                          {course.name}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-sm text-on-surface-variant">
                        {course.courseCode || "—"}
                      </td>
                      <td className="py-4 px-4 text-sm font-bold">
                        {/* Fix: ?? instead of || */}
                        {course.enrolledStudentIds?.length ?? 0}
                      </td>
                      <td className="py-4 px-4 text-sm font-bold">
                        {course.materials?.length ?? 0}
                      </td>
                      <td className="py-4 px-4 rounded-r-xl">
                        <span
                          className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                            course.active
                              ? "bg-secondary-fixed text-on-secondary-fixed"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {course.active ? "Active" : "Draft"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20">
            <h2 className="font-headline text-lg font-bold mb-6">
              Quick Stats
            </h2>
            <div className="space-y-5">
              {[
                {
                  label: "Total Courses",
                  value: courses.length,
                  sub: `${activeCourses} active`,
                },
                {
                  label: "Total Students",
                  value: totalStudents,
                  sub: "Across all courses",
                },
                {
                  label: "Materials Uploaded",
                  value: totalMaterials,
                  sub: "Across all courses",
                },
              ].map(({ label, value, sub }) => (
                <div key={label} className="flex gap-4 items-center">
                  <div className="bg-surface-container-low px-4 py-3 rounded-xl text-center min-w-[56px]">
                    <p className="text-2xl font-headline font-black text-primary">
                      {loading ? "…" : value}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-bold mb-0.5">{label}</p>
                    <p className="text-xs text-on-surface-variant">{sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upload CTA */}
          <div className="bg-primary-gradient rounded-3xl p-8 text-white relative overflow-hidden">
            <div className="absolute -bottom-10 -right-10 opacity-20">
              <Star size={120} />
            </div>
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
                <Upload size={22} />
              </div>
              <h3 className="font-headline text-xl font-bold mb-2">
                Upload Materials
              </h3>
              <p className="text-sm text-white/80 mb-6 leading-relaxed">
                Share lecture notes, videos, and resources with your students.
              </p>
              <button
                onClick={() => setView("courses")}
                className="bg-white/20 backdrop-blur-md px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-white/30 transition-colors"
              >
                Go to Courses
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

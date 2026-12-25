import { useEffect, useState } from "react";
import {
  BookOpen,
  Users,
  GraduationCap,
  PlusCircle,
  UserPlus,
  FileBarChart,
  Loader2,
  RefreshCw,
  Layers,
  TrendingUp,
} from "lucide-react";
import { managerAPI } from "../services/api";
import { authUtils } from "../utils/auth";

interface Stats {
  totalCourses: number;
  totalStudents: number;
  totalTeachers: number;
}

interface Course {
  id: string;
  name: string;
  teacherId: string;
  active: boolean;
  enrolledStudentIds: string[];
  maxStudents: number;
  courseCode: string;
}

export default function ManagerDashboard({
  setView,
}: {
  setView: (view: string) => void;
}) {
  const [stats, setStats] = useState<Stats>({ totalCourses: 0, totalStudents: 0, totalTeachers: 0 });
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [statsError, setStatsError] = useState("");
  const [coursesError, setCoursesError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const user = authUtils.getCurrentUser();
  const firstName = user?.firstName || "Manager";

  const fetchStats = async () => {
    setLoadingStats(true);
    setStatsError("");
    try {
      const res = await managerAPI.getStats();
      setStats(res.data);
    } catch (err: any) {
      setStatsError(err.response?.data?.message || "Failed to load stats.");
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchCourses = async () => {
    setLoadingCourses(true);
    setCoursesError("");
    try {
      const res = await managerAPI.getAllCourses({ page: 0, size: 5 });
      // Bug fix: backend returns { content, totalElements } — handle both array and paginated response
      const raw = res.data;
      if (Array.isArray(raw)) {
        setCourses(raw.slice(0, 5));
      } else {
        setCourses(raw?.content || []);
      }
    } catch (err: any) {
      setCoursesError("Failed to load recent courses.");
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchCourses();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchCourses()]);
    setRefreshing(false);
  };

  // Derived: total users count
  const totalUsers = stats.totalStudents + stats.totalTeachers;

  // Derived: active courses count from the preview list
  const activeCourses = courses.filter((c) => c.active).length;

  // Derived: average enrollment fill % across courses shown
  const avgFillPct =
    courses.length > 0
      ? Math.round(
          courses.reduce((sum, c) => {
            const enrolled = c.enrolledStudentIds?.length || 0;
            const max = c.maxStudents || 0;
            return sum + (max > 0 ? (enrolled / max) * 100 : 0);
          }, 0) / courses.length
        )
      : 0;

  const statCards = [
    {
      label: "Total Courses",
      value: stats.totalCourses,
      border: "border-primary",
      Icon: BookOpen,
      action: () => setView("courses"),
    },
    {
      label: "Total Students",
      value: stats.totalStudents,
      border: "border-secondary",
      Icon: Users,
      action: () => setView("users"),
    },
    {
      label: "Total Teachers",
      value: stats.totalTeachers,
      border: "border-tertiary",
      Icon: GraduationCap,
      action: () => setView("users"),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      {/* Header */}
      <div className="flex items-start justify-between">
        <header>
          <h1 className="font-headline text-4xl md:text-5xl font-extrabold tracking-tight mb-2">
            Institutional Overview
          </h1>
          <p className="text-on-surface-variant text-lg">
            Welcome back,{" "}
            <span className="font-bold text-on-surface">{firstName}</span>. Here
            is what's happening across Learnova today.
          </p>
        </header>
        {/* Refresh button */}
        <button
          onClick={handleRefresh}
          disabled={refreshing || loadingStats || loadingCourses}
          className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-xl text-sm font-bold text-on-surface-variant hover:bg-surface-container-high transition-colors disabled:opacity-50"
          title="Refresh dashboard data"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error banners — separate so one failure doesn't hide the other */}
      {statsError && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center justify-between">
          <span>⚠ {statsError}</span>
          <button
            onClick={fetchStats}
            className="text-xs font-bold underline ml-4 hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map(({ label, value, border, Icon, action }) => (
          <button
            key={label}
            onClick={action}
            className={`bg-white p-8 rounded-2xl shadow-sm border-b-4 ${border} relative overflow-hidden text-left w-full hover:shadow-md transition-shadow group`}
          >
            <div className="relative z-10">
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-4">
                {label}
              </p>
              <div className="flex items-end gap-3">
                {loadingStats ? (
                  <Loader2
                    className="animate-spin text-on-surface-variant"
                    size={28}
                  />
                ) : (
                  <span className="text-5xl font-headline font-black group-hover:text-primary transition-colors">
                    {value.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
            <Icon
              className="absolute -right-4 -bottom-4 text-surface-container-low opacity-20 group-hover:opacity-30 transition-opacity"
              size={96}
            />
          </button>
        ))}
      </div>

      {/* Summary insight strip */}
      {!loadingStats && !loadingCourses && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-surface-container-low rounded-2xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center">
              <Users size={20} />
            </div>
            <div>
              <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest">Total Users</p>
              <p className="text-2xl font-headline font-black">{totalUsers.toLocaleString()}</p>
            </div>
          </div>
          <div className="bg-surface-container-low rounded-2xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <div>
              <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest">Active Courses</p>
              <p className="text-2xl font-headline font-black">
                {activeCourses}
                <span className="text-sm font-normal text-on-surface-variant ml-1">/ {courses.length} shown</span>
              </p>
            </div>
          </div>
          <div className="bg-surface-container-low rounded-2xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center">
              <TrendingUp size={20} />
            </div>
            <div>
              <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest">Avg. Enroll Fill</p>
              <p className="text-2xl font-headline font-black">{avgFillPct}%</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Course Preview Table */}
        <div className="lg:col-span-8 bg-white rounded-3xl shadow-sm border border-outline-variant/20 p-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-headline font-bold">Recent Courses</h2>
            <button
              onClick={() => setView("courses")}
              className="text-primary text-sm font-bold hover:underline"
            >
              View All →
            </button>
          </div>

          {coursesError && (
            <div className="mb-4 bg-error/10 border border-error rounded-xl p-3 text-error text-xs flex items-center justify-between">
              <span>{coursesError}</span>
              <button onClick={fetchCourses} className="text-xs font-bold underline ml-2">Retry</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-separate border-spacing-y-3">
              <thead>
                <tr className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">
                  <th className="pb-2 px-4">Course Name</th>
                  <th className="pb-2 px-4">Code</th>
                  <th className="pb-2 px-4">Status</th>
                  <th className="pb-2 px-4">Enrollment</th>
                </tr>
              </thead>
              <tbody>
                {loadingCourses ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-on-surface-variant text-sm">
                      <Loader2 className="animate-spin inline mr-2" size={16} />
                      Loading courses...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-on-surface-variant text-sm">
                      <BookOpen size={32} className="mx-auto opacity-30 mb-2" />
                      No courses yet.{" "}
                      <button
                        onClick={() => setView("courses")}
                        className="text-primary font-bold hover:underline"
                      >
                        Create one →
                      </button>
                    </td>
                  </tr>
                ) : (
                  courses.map((course, i) => {
                    // Bug fix: enrolledStudentIds may be null (freshly created course by manager)
                    const enrolled = course.enrolledStudentIds?.length ?? 0;
                    const max = course.maxStudents ?? 0;
                    // Bug fix: cap fillPct at 100 to prevent overflow bar
                    const fillPct = max > 0 ? Math.min(Math.round((enrolled / max) * 100), 100) : 0;
                    const colorClasses = [
                      "bg-primary-fixed text-primary",
                      "bg-secondary-fixed text-secondary",
                      "bg-tertiary-fixed text-tertiary",
                    ];
                    return (
                      <tr
                        key={course.id}
                        className="bg-surface-container-low/50 hover:bg-surface-container-low transition-colors group cursor-pointer"
                        onClick={() => setView("courses")}
                      >
                        <td className="py-4 px-4 rounded-l-xl">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center ${colorClasses[i % colorClasses.length]}`}
                            >
                              <BookOpen size={16} />
                            </div>
                            <span className="font-bold text-sm group-hover:text-primary transition-colors">
                              {course.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm font-medium text-on-surface-variant">
                          {course.courseCode || "—"}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              course.active
                                ? "bg-green-100 text-green-700"
                                : "bg-orange-100 text-orange-700"
                            }`}
                          >
                            {course.active ? "Active" : "Draft"}
                          </span>
                        </td>
                        <td className="py-4 px-4 rounded-r-xl">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 bg-surface-container-high rounded-full overflow-hidden min-w-[60px]">
                              <div
                                className="h-full bg-primary-gradient rounded-full transition-all duration-500"
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold whitespace-nowrap">
                              {enrolled}
                              {max > 0 ? `/${max}` : ""}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          {/* Admin Actions */}
          <div className="bg-white rounded-3xl shadow-sm border border-outline-variant/20 p-6">
            <h2 className="text-lg font-headline font-bold mb-5">
              Administrative Portal
            </h2>
            <div className="space-y-3">
              <button
                onClick={() => setView("courses")}
                className="w-full flex items-center gap-3 p-4 rounded-2xl bg-primary-fixed hover:bg-primary-fixed/80 transition-colors"
              >
                <PlusCircle className="text-primary shrink-0" size={22} />
                <span className="font-bold text-on-primary-fixed text-sm text-left">
                  Manage Courses
                </span>
              </button>
              <button
                onClick={() => setView("users")}
                className="w-full flex items-center gap-3 p-4 rounded-2xl bg-secondary-fixed hover:bg-secondary-fixed/80 transition-colors"
              >
                <UserPlus className="text-secondary shrink-0" size={22} />
                <span className="font-bold text-on-secondary-fixed text-sm text-left">
                  Manage Users
                </span>
              </button>

              <button
                onClick={() => setView("analytics")}
                className="w-full flex items-center gap-3 p-4 rounded-2xl bg-tertiary-fixed hover:bg-tertiary-fixed/80 transition-colors"
              >
                <FileBarChart className="text-tertiary shrink-0" size={22} />
                <span className="font-bold text-on-tertiary-fixed-variant text-sm text-left">
                  View Analytics
                </span>
              </button>
            </div>
          </div>

          {/* Platform Summary */}
          <div className="bg-on-surface text-white rounded-3xl p-6 relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-base font-headline font-bold mb-1">
                Platform Summary
              </h3>
              <p className="text-xs text-white/60 mb-5">
                Live stats from your institution.
              </p>
              <div className="space-y-3">
                {[
                  { label: "Courses", value: stats.totalCourses },
                  { label: "Students", value: stats.totalStudents },
                  { label: "Teachers", value: stats.totalTeachers },
                  { label: "Total Users", value: totalUsers },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-white/70">{label}</span>
                    <span className="font-bold">
                      {loadingStats ? "…" : value.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-primary-gradient rounded-full opacity-30 blur-3xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

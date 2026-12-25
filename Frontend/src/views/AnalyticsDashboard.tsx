import { useEffect, useState } from "react";
import {
  BarChart2, TrendingUp, Users, BookOpen, Activity, Loader2,
  Download, ArrowUpRight, GraduationCap, CheckCircle,
} from "lucide-react";
import { managerAPI } from "../services/api";

interface CourseStat {
  id: string; name: string; courseCode: string;
  enrolled: number; maxStudents: number; active: boolean;
}

interface Analytics {
  totalStudents: number; totalTeachers: number; totalCourses: number;
  totalEnrollments: number; activeEnrollments: number;
  completedEnrollments: number; avgProgress: number;
  completionRate: number; topCourses: CourseStat[];
}

export default function AnalyticsDashboard() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true); setError("");
      try {
        const res = await managerAPI.getAnalytics();
        setData(res.data);
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load analytics.");
      } finally { setLoading(false); }
    };
    fetch();
  }, []);

  const handleGenerateReport = async () => {
    if (!data) return;
    setReportLoading(true);
    // Give a brief delay for UX, then generate a CSV from live data
    await new Promise((r) => setTimeout(r, 800));

    const lines = [
      "Learnova Analytics Report",
      `Generated: ${new Date().toLocaleString()}`,
      "",
      "=== SUMMARY ===",
      `Total Students,${data.totalStudents}`,
      `Total Teachers,${data.totalTeachers}`,
      `Total Courses,${data.totalCourses}`,
      `Total Enrollments,${data.totalEnrollments}`,
      `Active Enrollments,${data.activeEnrollments}`,
      `Completed Enrollments,${data.completedEnrollments}`,

      `Completion Rate,${data.completionRate}%`,
      "",
      "=== TOP COURSES BY ENROLLMENT ===",
      "Course Name,Code,Enrolled,Max Students,Status",
      ...data.topCourses.map(
        (c) =>
          `"${c.name}",${c.courseCode || "—"},${c.enrolled},${c.maxStudents},${c.active ? "Active" : "Draft"}`
      ),
    ];

    const csvContent = lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `learnova_report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setReportLoading(false);
    setReportSuccess(true);
    setTimeout(() => setReportSuccess(false), 3000);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto text-primary mb-3" size={36} />
          <p className="text-on-surface-variant font-medium">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-error/10 border border-error rounded-xl p-6 text-error text-sm">{error}</div>
      </div>
    );
  }

  const d = data!;
  const enrollmentRate = d.totalCourses > 0
    ? Math.round((d.totalEnrollments / (d.totalCourses * (d.totalStudents || 1))) * 100)
    : 0;

  const metricCards = [
    { label: "Total Students", value: d.totalStudents.toLocaleString(), Icon: Users, color: "bg-primary-fixed text-primary", trend: "+", desc: "Registered learners" },
    { label: "Total Teachers", value: d.totalTeachers.toLocaleString(), Icon: GraduationCap, color: "bg-tertiary-fixed text-tertiary", trend: "+", desc: "Active educators" },
    { label: "Total Courses", value: d.totalCourses.toLocaleString(), Icon: BookOpen, color: "bg-secondary-fixed text-secondary", trend: "+", desc: "Published & draft" },
    { label: "Completion Rate", value: `${d.completionRate}%`, Icon: CheckCircle, color: "bg-surface-container-high text-on-surface-variant", trend: d.completionRate > 50 ? "+" : "-", desc: "Of all enrollments" },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="mb-4">
        <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Institutional Analytics</h1>
        <p className="text-on-surface-variant text-lg">Live insights into student performance and institutional metrics.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metricCards.map(({ label, value, Icon, color, trend, desc }) => (
          <div key={label} className="bg-white p-6 rounded-2xl shadow-sm border border-outline-variant/20">
            <div className="flex justify-between items-start mb-4">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
                <Icon size={20} />
              </div>
              <span className={`flex items-center text-xs font-bold px-2 py-1 rounded-md ${trend === "+" ? "text-green-600 bg-green-50" : "text-orange-600 bg-orange-50"}`}>
                <ArrowUpRight size={14} className="mr-1" /> Live
              </span>
            </div>
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-1">{label}</p>
            <p className="text-3xl font-headline font-black">{value}</p>
            <p className="text-xs text-on-surface-variant mt-1">{desc}</p>
          </div>
        ))}
      </div>

      {/* Enrollment Overview + Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Enrollment Breakdown */}
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-headline font-bold">Enrollment Breakdown</h2>
            <BarChart2 size={20} className="text-on-surface-variant" />
          </div>
          <div className="space-y-6">
            {[
              {
                label: "Total Enrollments",
                value: d.totalEnrollments,
                max: d.totalEnrollments || 1,
                color: "bg-primary",
                pct: 100,
              },
              {
                label: "Active Enrollments",
                value: d.activeEnrollments,
                max: d.totalEnrollments || 1,
                color: "bg-tertiary",
                pct: d.totalEnrollments > 0 ? Math.round((d.activeEnrollments / d.totalEnrollments) * 100) : 0,
              },
              {
                label: "Completed",
                value: d.completedEnrollments,
                max: d.totalEnrollments || 1,
                color: "bg-secondary",
                pct: d.totalEnrollments > 0 ? Math.round((d.completedEnrollments / d.totalEnrollments) * 100) : 0,
              },
            ].map(({ label, value, color, pct }) => (
              <div key={label}>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span>{label}</span>
                  <span>{value.toLocaleString()} <span className="text-on-surface-variant font-normal text-xs">({pct}%)</span></span>
                </div>
                <div className="h-3 bg-surface-container-low rounded-full overflow-hidden">
                  <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <div className="bg-surface-container-low rounded-2xl p-4 text-center">
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-1">Completion</p>
              <p className="text-3xl font-headline font-black text-secondary">{d.completionRate}%</p>
            </div>
          </div>
        </div>

        {/* Top Courses */}
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-xl font-headline font-bold">Top Courses by Enrollment</h2>
            <TrendingUp size={20} className="text-on-surface-variant" />
          </div>
          {d.topCourses.length === 0 ? (
            <div className="py-12 text-center text-on-surface-variant">
              <BookOpen size={40} className="mx-auto opacity-30 mb-3" />
              <p className="text-sm">No courses yet.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {d.topCourses.map((course, i) => {
                const fillPct = course.maxStudents > 0
                  ? Math.round((course.enrolled / course.maxStudents) * 100)
                  : 0;
                const colors = ["bg-primary", "bg-secondary", "bg-tertiary", "bg-primary/60", "bg-secondary/60"];
                return (
                  <div key={course.id}>
                    <div className="flex justify-between text-sm font-bold mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-black ${colors[i % colors.length].replace("/60", "")}`}>{i + 1}</span>
                        <span className="truncate max-w-[200px]">{course.name}</span>
                        {course.courseCode && <span className="text-xs text-on-surface-variant font-normal">({course.courseCode})</span>}
                      </div>
                      <span>{course.enrolled}{course.maxStudents > 0 ? `/${course.maxStudents}` : ""}</span>
                    </div>
                    <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
                      <div className={`h-full ${colors[i % colors.length]} rounded-full transition-all duration-700`} style={{ width: `${Math.min(fillPct, 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-8 flex items-center gap-3 bg-surface-container-low rounded-2xl p-4">
            <Activity size={20} className="text-primary" />
            <div>
              <p className="text-xs font-bold">Institution Health</p>
              <p className="text-xs text-on-surface-variant">
                {d.totalTeachers} teacher{d.totalTeachers !== 1 ? "s" : ""} managing {d.totalCourses} course{d.totalCourses !== 1 ? "s" : ""} for {d.totalStudents} student{d.totalStudents !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Generate Report */}
      <div className="bg-primary-gradient rounded-3xl p-8 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-1/3 h-full bg-white/10 skew-x-12 translate-x-1/2" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h3 className="text-2xl font-headline font-bold mb-2">Generate Custom Report</h3>
            <p className="text-white/80 max-w-xl">
              Download a full CSV report of all institutional metrics including enrollment breakdown, course stats, and progress data.
            </p>
          </div>
          <button
            onClick={handleGenerateReport}
            disabled={reportLoading || reportSuccess}
            className="bg-white text-primary px-6 py-3 rounded-xl font-bold whitespace-nowrap shadow-lg hover:bg-surface-container-lowest transition-all disabled:opacity-70 flex items-center gap-2 min-w-[180px] justify-center"
          >
            {reportLoading ? (
              <><Loader2 className="animate-spin" size={18} /> Generating...</>
            ) : reportSuccess ? (
              <><CheckCircle size={18} className="text-green-600" /> Downloaded!</>
            ) : (
              <><Download size={18} /> Download CSV Report</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

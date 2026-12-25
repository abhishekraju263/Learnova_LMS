import { useEffect, useState } from "react";
import {
  FileText,
  PlayCircle,
  Download,
  MessageSquare,
  CheckCircle,
  Clock,
  Users,
  Loader2,
  ArrowLeft,
  AlertCircle
} from "lucide-react";
import { courseAPI, teacherAPI, studentAssignmentAPI } from "../services/api";
import { isPast, formatDistanceToNow } from "date-fns";

export default function CourseDetail({ 
  role, 
  courseId,
  setView 
}: { 
  role: string; 
  courseId?: string | null;
  setView: (v: string, id?: string) => void;
}) {
  const [course, setCourse] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!courseId) return;

    const fetchCourseData = async () => {
      setLoading(true);
      setError("");
      try {
        // Fetch course details
        const courseRes = await courseAPI.getCourseById(courseId);
        setCourse(courseRes.data);

        // Fetch assignments based on role
        if (role === "student") {
           const assignRes = await studentAssignmentAPI.getAssignments();
           const studentAssignments = (assignRes.data || []).filter((a: any) => a.courseId === courseId);
           setAssignments(studentAssignments);

           // Fetch enrollment progress
           const enrollRes = await courseAPI.getStudentEnrollments();
           const match = (enrollRes.data || []).find((e: any) => e.courseId === courseId);
           if (match) setProgress(Math.round(match.progress || 0));
        } else if (role === "teacher") {
           const assignRes = await teacherAPI.getAssignmentsByCourse(courseId);
           setAssignments(assignRes.data || []);
        }

      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load course details.");
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [courseId, role]);

  if (!courseId) {
    return (
      <div className="p-12 text-center">
        <AlertCircle size={48} className="mx-auto text-error opacity-50 mb-4" />
        <p className="text-xl font-bold">No Course Selected</p>
        <button onClick={() => setView(role === "student" ? "courses" : "dashboard")} className="text-primary mt-4 hover:underline">
          Go Back
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-on-surface-variant">
        <Loader2 className="animate-spin mb-4 text-primary" size={48} />
        <p>Loading course details...</p>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="p-12 text-center text-error">
        <AlertCircle size={48} className="mx-auto opacity-50 mb-4" />
        <p className="text-xl font-bold">{error || "Course not found"}</p>
        <button onClick={() => setView("courses")} className="text-primary mt-4 hover:underline font-bold">
          Return to Courses
        </button>
      </div>
    );
  }

  const materials = course.materials || [];
  const activeAssignments = assignments.filter(a => new Date(a.dueDate) > new Date() && a.submissionStatus !== "SUBMITTED" && a.submissionStatus !== "GRADED")
                                       .sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Dynamic Header */}
      <div className="bg-primary-gradient rounded-3xl p-8 md:p-12 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-white/10 skew-x-12 translate-x-1/4"></div>
        <div className="relative z-10">
          
          <button 
            onClick={() => setView(role === "teacher" ? "dashboard" : "courses")} 
            className="flex items-center gap-2 text-white/80 hover:text-white mb-6 transition"
          >
            <ArrowLeft size={16} /> Back to Courses
          </button>

          <div className="flex items-center gap-3 mb-4">
            <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
              {course.courseCode || "CODE"}
            </span>
            <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
              {course.credits} Credits
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-headline font-extrabold tracking-tight mb-4">
            {course.name}
          </h1>
          <p className="text-white/80 max-w-2xl text-lg mb-8">
            {course.description}
          </p>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${course.teacherId}`}
                alt="Teacher"
                className="w-10 h-10 rounded-full border-2 border-white/30 bg-primary-fixed"
              />
              <div>
                <p className="text-xs text-white/60 font-bold uppercase tracking-widest">
                  Lead Instructor
                </p>
                <p className="font-bold text-sm">View Profile</p>
              </div>
            </div>
            {role === "student" && (
              <div className="h-10 w-px bg-white/20"></div>
            )}

          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Dynamic Materials list */}
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20">
            <h2 className="text-2xl font-headline font-bold mb-6">
              Course Materials
            </h2>
            <div className="space-y-4">
              {materials.length === 0 ? (
                <p className="text-on-surface-variant text-sm p-4 text-center border-2 border-dashed border-outline-variant/20 rounded-2xl">
                   No materials posted for this course yet.
                </p>
              ) : materials.map((item: any, i: number) => {
                const isPdf = item.title.toLowerCase().endsWith('.pdf');
                const isVideo = item.title.toLowerCase().endsWith('.mp4');
                const IconComp = isVideo ? PlayCircle : FileText;
                
                return (
                  <div
                    key={item.id || i}
                    className="flex items-center justify-between p-4 rounded-2xl hover:bg-surface-container-low transition-colors border border-transparent hover:border-outline-variant/20 cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center bg-primary-fixed text-primary`}
                      >
                        <IconComp size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm group-hover:text-primary transition-colors">
                          {item.title}
                        </h3>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        window.open(`http://localhost:8080/api/files/${item.filePath}`, '_blank');
                      }}
                      className="p-2 text-on-surface-variant hover:text-primary transition-colors"
                    >
                      <Download size={20} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>


        </div>

        {/* Dynamic side stats and active assignments */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-outline-variant/20">
            <h2 className="text-xl font-headline font-bold mb-6">
              Active Assignments
            </h2>
            <div className="space-y-6">
              {activeAssignments.length === 0 ? (
                 <p className="text-sm text-on-surface-variant">No pending assignments due soon.</p>
              ) : activeAssignments.slice(0, 3).map((a, i) => (
                <div key={a.id || i} className="relative pl-6 border-l-2 border-primary">
                  <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-primary"></div>
                  <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">
                    Due in {formatDistanceToNow(new Date(a.dueDate))}
                  </p>
                  <h4 className="font-bold text-sm mb-1">{a.title}</h4>
                  <p className="text-xs text-on-surface-variant mb-3 line-clamp-2">
                    {a.instructions || a.description}
                  </p>
                  <button 
                    onClick={() => setView("assignments")}
                    className="w-full py-2 bg-primary-fixed text-primary font-bold text-xs rounded-lg hover:bg-primary hover:text-white transition-colors"
                  >
                    {role === "student" ? "Submit Assignment" : "View Details"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-container-low rounded-3xl p-8">
            <h2 className="text-xl font-headline font-bold mb-6">
              Course Stats
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <Clock size={16} /> Total Credits
                </div>
                <span className="font-bold text-sm">{course.credits}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <Users size={16} /> Max Capacity
                </div>
                <span className="font-bold text-sm">{course.maxStudents} Students</span>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

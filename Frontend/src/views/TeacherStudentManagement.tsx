import { useEffect, useState } from "react";
import {
  Users,
  BookOpen,
  Loader2,
  AlertCircle,
  Search,
} from "lucide-react";
import { teacherAPI } from "../services/api";

interface Course {
  id: string;
  name: string;
  courseCode: string;
}

interface EnrolledStudent {
  enrollmentId: string;
  studentId: string;
  name: string;
  email: string;
  progress: number;
  status: string;
  enrolledAt: string;
  grade: string;
}

export default function TeacherStudentManagement() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchStudents(selectedCourse);
    } else {
      setStudents([]);
    }
  }, [selectedCourse]);

  const fetchCourses = async () => {
    setCoursesLoading(true);
    setError("");
    try {
      const res = await teacherAPI.getTeacherCourses();
      const raw = res.data;
      const courseList = Array.isArray(raw) ? raw : raw?.content || [];
      setCourses(courseList);
      if (courseList.length > 0) {
        setSelectedCourse(courseList[0].id);
      }
    } catch (err: any) {
      console.error("Error loading courses:", err);
      setError(
        err.response?.data?.message || 
        "Failed to load courses."
      );
    } finally {
      setCoursesLoading(false);
    }
  };

  const fetchStudents = async (courseId: string) => {
    setStudentsLoading(true);
    setError("");
    try {
      const res = await teacherAPI.getCourseStudents(courseId);
      setStudents(res.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load students for this course.");
    } finally {
      setStudentsLoading(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      (s.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-primary-gradient rounded-3xl p-8 md:p-12 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-headline font-extrabold mb-2">My Students</h1>
            <p className="text-white/80">View and track student progress across your courses</p>
          </div>
          <div className="hidden md:flex w-16 h-16 bg-white/20 rounded-2xl items-center justify-center backdrop-blur-md">
            <Users size={32} />
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button
            onClick={() => {
              if (selectedCourse) fetchStudents(selectedCourse);
              else fetchCourses();
            }}
            className="ml-auto text-xs font-bold underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Course Selection & Search */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-3xl p-6 border border-outline-variant/20 shadow-sm">
          <label className="text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-3 block">
            Select Course
          </label>
          <div className="relative">
            <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              disabled={coursesLoading || courses.length === 0}
              className="w-full pl-12 pr-4 py-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary appearance-none bg-surface-container-low"
            >
              {coursesLoading ? (
                <option value="">Loading courses...</option>
              ) : courses.length === 0 ? (
                <option value="">No courses assigned</option>
              ) : (
                courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courseCode ? `${c.courseCode} - ` : ""}{c.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-outline-variant/20 shadow-sm flex flex-col justify-end">
          <label className="text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-3 block">
            Search Students
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or email..."
              disabled={students.length === 0}
              className="w-full pl-12 pr-4 py-3 border border-outline-variant rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-surface-container-low"
            />
          </div>
        </div>
      </div>

      {/* Students List */}
      <div className="bg-white rounded-3xl p-8 border border-outline-variant/20 shadow-sm min-h-[400px]">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-headline font-bold">Enrolled Students</h2>
          <span className="text-sm font-bold text-on-surface-variant bg-surface-container-high px-4 py-1.5 rounded-full">
            Total: {filteredStudents.length}
          </span>
        </div>

        {coursesLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
            <Loader2 className="animate-spin mb-4 text-primary" size={40} />
            <p>Loading your courses...</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-20">
            <BookOpen size={64} className="mx-auto text-on-surface-variant opacity-30 mb-4" />
            <p className="text-lg font-bold text-on-surface-variant">No Courses Found</p>
            <p className="text-sm text-on-surface-variant mt-2">You don't have any courses assigned to you yet.</p>
          </div>
        ) : studentsLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
            <Loader2 className="animate-spin mb-4 text-primary" size={40} />
            <p>Loading students for this course...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-20">
            <Users size={64} className="mx-auto text-on-surface-variant opacity-30 mb-4" />
            <p className="text-lg font-bold text-on-surface-variant">No Students Enrolled</p>
            <p className="text-sm text-on-surface-variant mt-2">There are no students currently enrolled in this course.</p>
          </div>
        ) : filteredStudents.length === 0 ? (
           <div className="text-center py-20">
             <Search size={48} className="mx-auto text-on-surface-variant opacity-30 mb-4" />
             <p className="text-lg font-bold text-on-surface-variant">No results found</p>
             <p className="text-sm text-on-surface-variant mt-2">Try adjusting your search criteria.</p>
             <button
               onClick={() => setSearchQuery("")}
               className="mt-4 text-primary font-bold hover:underline"
             >
               Clear filters
             </button>
           </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStudents.map((s) => (
              <div key={s.enrollmentId} className="flex items-center gap-4 p-5 bg-surface-container-low/50 hover:bg-surface-container-low rounded-2xl border border-outline-variant/30 transition-colors">
                <div className="w-12 h-12 rounded-full bg-primary-gradient text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-sm">
                  {(s.name?.[0] || "?").toUpperCase()}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[15px] truncate text-on-surface">
                    {s.name || s.email.split("@")[0] || "Unknown"}
                  </p>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">{s.email}</p>
                </div>
                
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide
                        ${
                          s.status === "COMPLETED"
                            ? "bg-green-100 text-green-700"
                            : s.status === "ACTIVE"
                            ? "bg-secondary-fixed text-on-secondary-fixed"
                            : "bg-surface-container-high text-on-surface-variant"
                        }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  

                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

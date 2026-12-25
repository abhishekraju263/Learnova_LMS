import { useEffect, useState, useCallback, FormEvent, useRef } from "react";
import {
  Search, Plus, Edit2, Trash2, Loader2, BookOpen, X,
  UserCheck, Upload, Users, FileText, CheckCircle, AlertCircle,
  ChevronDown, ChevronUp, Download,
} from "lucide-react";
import { courseAPI, managerAPI, teacherAPI } from "../services/api";
import { authUtils } from "../utils/auth";

interface Course {
  id: string;
  name: string;
  description: string;
  courseCode: string;
  teacherId: string;
  enrolledStudentIds: string[];
  maxStudents: number;
  active: boolean;
  credits: number;
  materials: MaterialItem[];
}

interface MaterialItem {
  id: string;
  title: string;
  filePath: string;
  aiSummary: string;
  uploadedAt: string;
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

interface Teacher {
  id: string;
  name: string;
  email: string;
}

interface CourseForm {
  name: string;
  description: string;
  courseCode: string;
  credits: number;
  maxStudents: number;
  active: boolean;
  teacherId: string;
}

const EMPTY_FORM: CourseForm = {
  name: "", description: "", courseCode: "", credits: 3, maxStudents: 50, active: true, teacherId: "",
};
const PAGE_SIZE = 10;

export default function CourseManagement({ setView }: { setView?: (view: string, id?: string) => void }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  // Create / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseForm>({ ...EMPTY_FORM });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  // Students modal
  const [studentsModal, setStudentsModal] = useState<Course | null>(null);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState("");

  // Upload modal
  const [uploadCourse, setUploadCourse] = useState<Course | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");
  const [uploadMessage, setUploadMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Materials expand/modal
  const [materialsModal, setMaterialsModal] = useState<Course | null>(null);
  const [deletingMaterialId, setDeletingMaterialId] = useState<string | null>(null);

  const handleDeleteMaterial = async (courseId: string, materialId: string) => {
    if (!window.confirm("Are you sure you want to delete this material?")) return;
    setDeletingMaterialId(materialId);
    try {
      await teacherAPI.deleteMaterial(courseId, materialId);
      setMaterialsModal(prev => prev ? { ...prev, materials: prev.materials.filter(m => m.id !== materialId) } : prev);
      fetchCourses();
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to delete material.");
    } finally {
      setDeletingMaterialId(null);
    }
  };

  const user = authUtils.getCurrentUser();
  const isManager = user?.role === "manager";
  const isTeacher = user?.role === "teacher";

  const fetchCourses = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (isManager) {
        const res = await managerAPI.getAllCourses({ search, page, size: PAGE_SIZE });
        const raw = res.data;
        if (Array.isArray(raw)) { setCourses(raw); setTotalElements(raw.length); }
        else { setCourses(raw?.content || []); setTotalElements(raw?.totalElements || 0); }
      } else {
        const res = await courseAPI.getTeacherCourses();
        const all: Course[] = Array.isArray(res.data) ? res.data : res.data?.content || [];
        const filtered = search
          ? all.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || (c.courseCode || "").toLowerCase().includes(search.toLowerCase()))
          : all;
        setCourses(filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE));
        setTotalElements(filtered.length);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load courses.");
    } finally { setLoading(false); }
  }, [isManager, search, page]);

  useEffect(() => {
    if (isManager) {
      managerAPI.getTeachers().then(res => setTeachers(res.data || [])).catch(() => {});
    }
  }, [isManager]);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);
  useEffect(() => { setPage(0); }, [search]);

  // ── Create / Edit ──────────────────────────────────────────────────────────
  const openCreate = () => {
    setEditingCourse(null); setForm({ ...EMPTY_FORM }); setSubmitError(""); setShowModal(true);
  };
  const openEdit = (course: Course) => {
    setEditingCourse(course);
    setForm({ name: course.name, description: course.description || "", courseCode: course.courseCode || "", credits: course.credits || 3, maxStudents: course.maxStudents || 50, active: course.active, teacherId: course.teacherId || "" });
    setSubmitError(""); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditingCourse(null); setSubmitError(""); setForm({ ...EMPTY_FORM }); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); setSubmitting(true); setSubmitError("");
    try {
      if (editingCourse) {
        await managerAPI.updateCourse(editingCourse.id, form);
      } else {
        if (isManager) await managerAPI.createCourse(form);
        else await courseAPI.createCourse(form);
      }
      closeModal(); fetchCourses();
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || "Failed to save course. Please try again.");
    } finally { setSubmitting(false); }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (courseId: string) => {
    setDeleteSubmitting(true);
    try {
      await managerAPI.deleteCourse(courseId);
      setDeletingId(null); fetchCourses();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to delete course.");
      setDeletingId(null);
    } finally { setDeleteSubmitting(false); }
  };

  // ── Students Modal ─────────────────────────────────────────────────────────
  const openStudents = async (course: Course) => {
    setStudentsModal(course); setStudentsLoading(true); setStudentsError(""); setStudents([]);
    try {
      const res = await teacherAPI.getCourseStudents(course.id);
      setStudents(res.data || []);
    } catch (err: any) {
      setStudentsError(err.response?.data?.message || "Failed to load students.");
    } finally { setStudentsLoading(false); }
  };

  // ── Upload Modal ───────────────────────────────────────────────────────────
  const openUpload = (course: Course) => {
    setUploadCourse(course); setUploadFile(null); setUploadStatus("idle"); setUploadMessage("");
  };

  const handleUpload = async () => {
    if (!uploadFile || !uploadCourse) return;
    setUploading(true); setUploadStatus("idle"); setUploadMessage("");
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("courseId", uploadCourse.id);
      formData.append("generateSummary", "true");
      const res = await teacherAPI.uploadMaterial(formData);
      if (res.data?.success) {
        setUploadStatus("success");
        setUploadMessage(`"${uploadFile.name}" uploaded successfully!`);
        setUploadFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        fetchCourses(); // refresh course to update material count
      } else {
        setUploadStatus("error");
        setUploadMessage(res.data?.message || "Upload failed.");
      }
    } catch (err: any) {
      setUploadStatus("error");
      setUploadMessage(err.response?.data?.message || "Upload failed. Please try again.");
    } finally { setUploading(false); }
  };

  const totalPages = Math.ceil(totalElements / PAGE_SIZE);
  const colorClasses = ["bg-primary-fixed text-primary", "bg-tertiary-fixed text-tertiary", "bg-secondary-fixed text-secondary"];

  const formatDate = (d: string) => {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
    catch { return d.split("T")[0] || "—"; }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Course Management</h1>
          <p className="text-on-surface-variant">
            {isManager ? "Manage and organize all academic courses." : "Manage your assigned courses and materials."}
          </p>
        </div>
        {isManager && (
          <button onClick={openCreate} className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity">
            <Plus size={20} /> Create New Course
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      {/* Search */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">
        <div className="lg:col-span-9 bg-surface-container-low rounded-2xl p-4 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={20} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by course name or code..."
              className="w-full bg-white border-none rounded-xl py-3 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none" />
          </div>
        </div>
        <div className="lg:col-span-3 bg-surface-container-low rounded-2xl p-4 flex items-center justify-center px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
            {totalElements} course{totalElements !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-outline-variant/20">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: isManager ? "900px" : "700px" }}>
            <thead>
              <tr className="bg-surface-container-low/50">
                <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Course Name</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Code</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Credits</th>
                {isManager && <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Assigned Teacher</th>}
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Enrollment</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Materials</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Status</th>
                <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low">
              {loading ? (
                <tr><td colSpan={isManager ? 8 : 7} className="py-16 text-center text-on-surface-variant">
                  <Loader2 className="animate-spin inline mr-2" size={20} />Loading courses...
                </td></tr>
              ) : courses.length === 0 ? (
                <tr><td colSpan={isManager ? 8 : 7} className="py-16 text-center">
                  <BookOpen size={40} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
                  <p className="text-on-surface-variant font-medium">No courses found.</p>
                  {isManager && <button onClick={openCreate} className="mt-3 text-primary font-bold text-sm hover:underline">Create your first course →</button>}
                </td></tr>
              ) : (
                courses.map((course, i) => {
                  const enrolled = course.enrolledStudentIds?.length ?? 0;
                  const max = course.maxStudents ?? 0;
                  const fillPct = max > 0 ? Math.min(Math.round((enrolled / max) * 100), 100) : 0;
                  const assignedTeacher = teachers.find(t => t.id === course.teacherId);
                  const materialCount = course.materials?.length ?? 0;

                  return (
                    <tr key={course.id} onClick={() => !isManager && setView && setView("course-detail", course.id)} className={`transition-colors group ${!isManager && setView ? "hover:bg-surface-bright cursor-pointer" : "hover:bg-surface-bright"}`}>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClasses[i % colorClasses.length]}`}>
                            <BookOpen size={18} />
                          </div>
                          <div>
                            <div className="font-bold text-sm group-hover:text-primary transition-colors">{course.name}</div>
                            {course.description && <div className="text-[10px] text-on-surface-variant mt-0.5 line-clamp-1">{course.description}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-sm font-medium text-on-surface-variant">{course.courseCode || "—"}</td>
                      <td className="px-6 py-5 text-sm font-medium text-on-surface-variant">{course.credits || "—"}</td>
                      {isManager && (
                        <td className="px-6 py-5">
                          {assignedTeacher ? (
                            <div className="flex items-center gap-1.5">
                              <UserCheck size={13} className="text-green-600 shrink-0" />
                              <span className="text-xs font-bold">{assignedTeacher.name}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-on-surface-variant italic">Unassigned</span>
                          )}
                        </td>
                      )}
                      <td className="px-6 py-5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openStudents(course);
                          }}
                          className="flex items-center gap-2 hover:text-primary transition-colors"
                          title="View enrolled students"
                          disabled={isManager}
                        >
                          <div className="w-20 bg-surface-container-high rounded-full h-2">
                            <div className="bg-primary-gradient h-2 rounded-full" style={{ width: `${fillPct}%` }} />
                          </div>
                          <span className={`text-xs font-bold ${!isManager ? "underline-offset-2 hover:underline" : ""}`}>
                            {enrolled}{max > 0 ? `/${max}` : ""}
                          </span>
                          {!isManager && <Users size={13} className="text-primary" />}
                        </button>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <button onClick={(e) => { e.stopPropagation(); setMaterialsModal(course); }} className="flex items-center gap-2 hover:text-primary transition-colors text-on-surface-variant group-hover:text-primary" title="View materials">
                            <FileText size={14} />
                            <span className="text-sm font-bold hover:underline">{materialCount}</span>
                          </button>
                          {!isManager && (
                            <button
                              onClick={(e) => { e.stopPropagation(); openUpload(course); }}
                              className="ml-1 p-1 rounded hover:bg-primary-fixed hover:text-primary text-on-surface-variant transition-colors"
                              title="Upload material"
                            >
                              <Upload size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${course.active ? "bg-secondary-fixed text-on-secondary-fixed" : "bg-surface-container-highest text-on-surface-variant"}`}>
                          {course.active ? "Active" : "Draft"}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex justify-end gap-1">
                          {!isManager && (
                            <button onClick={(e) => { e.stopPropagation(); openUpload(course); }}
                              className="p-2 hover:bg-primary-fixed hover:text-primary rounded-lg text-on-surface-variant transition-colors" title="Upload material">
                              <Upload size={17} />
                            </button>
                          )}
                          {isManager && (
                            <>
                              <button onClick={(e) => { e.stopPropagation(); openEdit(course); }}
                                className="p-2 hover:bg-primary-fixed hover:text-primary rounded-lg text-on-surface-variant transition-colors" title="Edit">
                                <Edit2 size={17} />
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); setDeletingId(course.id); }}
                                className="p-2 hover:bg-error-container hover:text-error rounded-lg text-on-surface-variant transition-colors" title="Delete">
                                <Trash2 size={17} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-8 py-5 bg-surface-container-low/30 flex justify-between items-center border-t border-outline-variant/20">
          <span className="text-xs text-on-surface-variant font-medium">Showing {courses.length} of {totalElements} courses</span>
          {totalPages > 1 && (
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high text-sm font-bold disabled:opacity-40">&lt;</button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => Math.max(0, page - 2) + i).filter(p => p < totalPages).map(p => (
                <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold ${page === p ? "bg-primary-gradient text-white shadow-sm" : "bg-white border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high"}`}>{p + 1}</button>
              ))}
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high text-sm font-bold disabled:opacity-40">&gt;</button>
            </div>
          )}
        </div>
      </div>

      {/* ── Enrolled Students Modal ── */}
      {studentsModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-8 border-b border-outline-variant/20 flex items-start justify-between">
              <div>
                <h2 className="font-headline text-2xl font-bold">{studentsModal.name}</h2>
                <p className="text-sm text-on-surface-variant mt-1">Students enrolled in this course</p>
              </div>
              <button onClick={() => setStudentsModal(null)} className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {studentsLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" size={28} /></div>
              ) : studentsError ? (
                <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm">{studentsError}</div>
              ) : students.length === 0 ? (
                <div className="text-center py-12">
                  <Users size={40} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
                  <p className="text-on-surface-variant font-medium">No students enrolled yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-4">{students.length} student{students.length !== 1 ? "s" : ""}</p>
                  {students.map(s => (
                    <div key={s.enrollmentId} className="flex items-center gap-4 p-4 bg-surface-container-low rounded-2xl">
                      <div className="w-10 h-10 rounded-full bg-primary-fixed text-primary font-bold text-sm flex items-center justify-center shrink-0">
                        {(s.name?.[0] || "?").toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{s.name || s.email || "Unknown"}</p>
                        <p className="text-xs text-on-surface-variant truncate">{s.email}</p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">

                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${s.status === "COMPLETED" ? "bg-green-100 text-green-700" : "bg-secondary-fixed text-on-secondary-fixed"}`}>
                          {s.status}
                        </span>
                        {s.grade && <span className="text-xs font-bold text-on-surface-variant">Grade: {s.grade}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-6 border-t border-outline-variant/20">
              <button onClick={() => setStudentsModal(null)} className="w-full py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Upload Materials Modal ── */}
      {uploadCourse && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative">
            <button onClick={() => { setUploadCourse(null); setUploadFile(null); setUploadStatus("idle"); }} className="absolute top-6 right-6 p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"><X size={20} /></button>
            <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mb-4">
              <Upload size={26} />
            </div>
            <h2 className="font-headline text-2xl font-bold mb-1">Upload Material</h2>
            <p className="text-sm text-on-surface-variant mb-6">Adding to: <span className="font-bold text-on-surface">{uploadCourse.name}</span></p>

            {uploadStatus === "success" && (
              <div className="mb-4 bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-2 text-green-700 text-sm">
                <CheckCircle size={16} /> {uploadMessage}
              </div>
            )}
            {uploadStatus === "error" && (
              <div className="mb-4 bg-error/10 border border-error rounded-xl p-3 flex items-center gap-2 text-error text-sm">
                <AlertCircle size={16} /> {uploadMessage}
              </div>
            )}

            {/* Drop zone */}
            <div
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors mb-6 ${uploadFile ? "border-primary bg-primary-fixed/30" : "border-outline-variant hover:border-primary hover:bg-primary-fixed/10"}`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => { setUploadFile(e.target.files?.[0] || null); setUploadStatus("idle"); }}
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.mp4,.mp3,.zip"
              />
              {uploadFile ? (
                <div>
                  <FileText size={32} className="mx-auto text-primary mb-2" />
                  <p className="font-bold text-sm text-primary">{uploadFile.name}</p>
                  <p className="text-xs text-on-surface-variant mt-1">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  <button onClick={(e) => { e.stopPropagation(); setUploadFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    className="mt-3 text-xs text-error hover:underline">Remove</button>
                </div>
              ) : (
                <div>
                  <Upload size={32} className="mx-auto text-on-surface-variant opacity-40 mb-2" />
                  <p className="text-sm font-bold text-on-surface-variant">Click to select a file</p>
                  <p className="text-xs text-on-surface-variant/60 mt-1">PDF, DOC, PPT, MP4, MP3, ZIP</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={() => { setUploadCourse(null); setUploadFile(null); setUploadStatus("idle"); }}
                className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Cancel</button>
              <button onClick={handleUpload} disabled={!uploadFile || uploading}
                className="flex-1 py-3 rounded-xl bg-primary-gradient text-white font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                {uploading ? <><Loader2 className="animate-spin" size={16} />Uploading...</> : <><Upload size={16} />Upload</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Materials Modal ── */}
      {materialsModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-8 border-b border-outline-variant/20 flex items-start justify-between">
              <div>
                <h2 className="font-headline text-2xl font-bold">{materialsModal.name}</h2>
                <p className="text-sm text-on-surface-variant mt-1">Course Materials</p>
              </div>
              <button onClick={() => setMaterialsModal(null)} className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {!materialsModal.materials || materialsModal.materials.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen size={40} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
                  <p className="text-on-surface-variant font-medium">No materials uploaded yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-4">{materialsModal.materials.length} material{materialsModal.materials.length !== 1 ? "s" : ""}</p>
                  {materialsModal.materials.map(m => (
                    <div key={m.id} className="flex items-center gap-4 p-4 bg-surface-container-low rounded-2xl">
                      <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{m.title}</p>
                        <p className="text-[10px] text-on-surface-variant/70 mt-1 uppercase tracking-wider">{formatDate(m.uploadedAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => {
                            window.open(`http://localhost:8080/api/files/${m.filePath}`, '_blank');
                          }}
                          className="p-2 hover:bg-primary-fixed hover:text-primary rounded-lg text-on-surface-variant transition-colors"
                          title="View/Download material"
                        >
                          <Download size={18} />
                        </button>
                        {!isManager && (
                          <button 
                            onClick={() => handleDeleteMaterial(materialsModal.id, m.id)}
                            disabled={deletingMaterialId === m.id}
                            className="p-2 hover:bg-error-container hover:text-error rounded-lg text-on-surface-variant transition-colors disabled:opacity-50"
                            title="Delete material"
                          >
                            {deletingMaterialId === m.id ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-6 border-t border-outline-variant/20 flex gap-3">
              {!isManager && (
                <button onClick={() => { setMaterialsModal(null); openUpload(materialsModal); }} className="flex-1 py-3 rounded-xl bg-primary-gradient text-white font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 flex items-center justify-center gap-2">
                  <Upload size={16} /> Upload New Material
                </button>
              )}
              <button onClick={() => setMaterialsModal(null)} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Create / Edit Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-8 relative max-h-[90vh] overflow-y-auto">
            <button onClick={closeModal} className="absolute top-6 right-6 p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"><X size={20} /></button>
            <h2 className="font-headline text-2xl font-bold mb-6">{editingCourse ? "Edit Course" : "Create New Course"}</h2>
            {submitError && <div className="mb-4 bg-error/10 border border-error rounded-xl p-3 text-error text-sm">{submitError}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Course Name *</label>
                <input required type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Introduction to Computer Science"
                  className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief course description..." rows={3}
                  className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Course Code</label>
                  <input type="text" value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                    placeholder="e.g. CS101"
                    className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Credits</label>
                  <input type="number" min={1} max={12} value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                    className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Max Students</label>
                <input type="number" min={1} value={form.maxStudents} onChange={(e) => setForm({ ...form, maxStudents: Number(e.target.value) })}
                  className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              {isManager && (
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Assign Teacher</label>
                  <select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20">
                    <option value="">— Unassigned —</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
                    ))}
                  </select>
                  {teachers.length === 0 && (
                    <p className="text-xs text-on-surface-variant mt-1 ml-1">No teachers found. Add teachers in User Management first.</p>
                  )}
                </div>
              )}
              <div className="flex items-center gap-3 pt-1">
                <input type="checkbox" id="active" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="w-4 h-4 accent-primary" />
                <label htmlFor="active" className="text-sm font-medium">Publish course immediately</label>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={closeModal} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-3 rounded-xl bg-primary-gradient text-white font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                  {submitting ? <><Loader2 className="animate-spin" size={16} />{editingCourse ? "Saving..." : "Creating..."}</> : editingCourse ? "Save Changes" : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirm ── */}
      {deletingId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-error-container text-error flex items-center justify-center mx-auto mb-4"><Trash2 size={28} /></div>
            <h3 className="font-headline text-xl font-bold mb-2">Delete Course?</h3>
            <p className="text-on-surface-variant text-sm mb-8">This will permanently delete the course and all its materials. This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingId(null)} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Cancel</button>
              <button onClick={() => handleDelete(deletingId)} disabled={deleteSubmitting} className="flex-1 py-3 rounded-xl bg-error text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                {deleteSubmitting ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
                {deleteSubmitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

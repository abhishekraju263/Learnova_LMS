import { useEffect, useState, FormEvent } from "react";
import {
  Plus, Edit2, Trash2, Loader2, X, FileText, CheckCircle,
  Clock, AlertCircle, Download, Send, MessageSquare,
} from "lucide-react";
import { teacherAPI } from "../services/api";

interface Assignment {
  id: string;
  courseId: string;
  teacherId: string;
  title: string;
  description: string;
  dueDate: string;
  maxPoints: number;
  instructions: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
  submissionCount: number;
  gradedCount: number;
}

interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  submittedAt: string | null;
  grade: number | null;
  feedback: string | null;
  status: string;
  submissionFilePath: string | null;
  createdAt: string;
  updatedAt: string;
  isLate: boolean;
}

interface Course {
  id: string;
  name: string;
  courseCode: string;
  teacherId: string;
  enrolledStudentIds: string[];
}

export default function AssignmentDashboard() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [error, setError] = useState("");

  // Modal states
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);

  // Form states
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    maxPoints: 100,
    instructions: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Grading state
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);
  const [grade, setGrade] = useState("");
  const [feedback, setFeedback] = useState("");
  const [grading, setGrading] = useState(false);



  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchAssignments(selectedCourse);
    }
  }, [selectedCourse]);

  const fetchCourses = async () => {
    setCoursesLoading(true);
    setError("");
    try {
      const res = await teacherAPI.getTeacherCourses();
      // Fix: API returns array directly — guard both shapes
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
        err.message || 
        "Failed to load courses. Make sure backend is running on localhost:8080"
      );
    } finally {
      setCoursesLoading(false);
    }
  };

  const fetchAssignments = async (courseId: string) => {
    try {
      setAssignmentsLoading(true);
      setError("");
      const res = await teacherAPI.getAssignmentsByCourse(courseId);
      setAssignments(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Failed to load assignments");
    } finally {
      setAssignmentsLoading(false);
    }
  };

  const handleCreateOrUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !form.title.trim() || !form.dueDate) {
      setError("Please fill all required fields");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        courseId: selectedCourse,
        title: form.title,
        description: form.description,
        // Ensure seconds are present so Jackson can parse as LocalDateTime
        dueDate: form.dueDate.length === 16 ? form.dueDate + ":00" : form.dueDate,
        maxPoints: form.maxPoints,
        instructions: form.instructions,
      };

      if (editingId) {
        await teacherAPI.updateAssignment(editingId, payload);
      } else {
        await teacherAPI.createAssignment(payload);
      }

      setShowAssignmentForm(false);
      setForm({ title: "", description: "", dueDate: "", maxPoints: 100, instructions: "" });
      setEditingId(null);
      fetchAssignments(selectedCourse);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to save assignment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (assignmentId: string) => {
    if (!confirm("Are you sure you want to delete this assignment?")) return;

    try {
      await teacherAPI.deleteAssignment(assignmentId);
      fetchAssignments(selectedCourse);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to delete assignment");
    }
  };

  const handleEditClick = (assignment: Assignment) => {
    setEditingId(assignment.id);
    setForm({
      title: assignment.title,
      description: assignment.description,
      dueDate: assignment.dueDate.split("T")[0],
      maxPoints: assignment.maxPoints,
      instructions: assignment.instructions,
    });
    setShowAssignmentForm(true);
  };

  const fetchSubmissions = async (assignmentId: string) => {
    try {
      setSubmissionsLoading(true);
      const res = await teacherAPI.getAssignmentSubmissions(assignmentId);
      setSubmissions(res.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load submissions");
    } finally {
      setSubmissionsLoading(false);
    }
  };

  const handleViewSubmissions = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setShowSubmissions(true);
    fetchSubmissions(assignment.id);
  };

  const handleGradeSubmission = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !gradingSubmission || !grade) {
      setError("Please enter a grade");
      return;
    }

    setGrading(true);
    try {
      await teacherAPI.gradeSubmission(selectedAssignment.id, gradingSubmission.id, {
        grade: parseFloat(grade),
        feedback: feedback,
      });

      setGradingSubmission(null);
      setGrade("");
      setFeedback("");
      fetchSubmissions(selectedAssignment.id);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to grade submission");
    } finally {
      setGrading(false);
    }
  };

  const getDueDateStatus = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const daysLeft = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) return { text: "Overdue", color: "text-error", bg: "bg-error/10" };
    if (daysLeft === 0) return { text: "Due Today", color: "text-warning", bg: "bg-warning/10" };
    if (daysLeft <= 3) return { text: `${daysLeft} days left`, color: "text-warning", bg: "bg-warning/10" };
    return { text: `${daysLeft} days left`, color: "text-primary", bg: "bg-primary/10" };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-primary-gradient rounded-3xl p-8 md:p-12 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-headline font-extrabold mb-2">Assignments</h1>
            <p className="text-white/80">Create and manage course assignments</p>
          </div>
          <button
            onClick={() => {
              setEditingId(null);
              setForm({ title: "", description: "", dueDate: "", maxPoints: 100, instructions: "" });
              setShowAssignmentForm(true);
            }}
            className="bg-white text-primary px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-white/90 transition"
          >
            <Plus size={20} /> New Assignment
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm">
          <div className="flex items-center justify-between mb-2">
            <span>{error}</span>
            <button onClick={() => setError("")}><X size={16} /></button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setError("");
                if (selectedCourse) {
                  fetchAssignments(selectedCourse);
                } else {
                  fetchCourses();
                }
              }}
              className="text-xs font-bold underline hover:no-underline"
            >
              Retry
            </button>
            <span className="text-xs opacity-70">| Backend at localhost:8080</span>
          </div>
        </div>
      )}

      {/* Course Selector */}
      <div className="bg-white rounded-3xl p-6 border border-outline-variant/20 shadow-sm">
        <label className="text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-3 block">
          Select Course
        </label>
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="w-full p-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.courseCode} - {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Assignments List */}
      <div className="bg-white rounded-3xl p-8 border border-outline-variant/20 shadow-sm">
        <h2 className="text-2xl font-headline font-bold mb-6">Course Assignments</h2>

        {coursesLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : assignmentsLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : assignments.length === 0 ? (
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
            <p className="text-on-surface-variant font-medium">No assignments yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {assignments.map((assignment) => {
              const dueDateStatus = getDueDateStatus(assignment.dueDate);
              const submissionPercent = Math.round((assignment.gradedCount / assignment.submissionCount) * 100) || 0;

              return (
                <div
                  key={assignment.id}
                  className="border border-outline-variant/30 rounded-2xl p-6 hover:border-outline-variant/60 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold mb-1">{assignment.title}</h3>
                      <p className="text-sm text-on-surface-variant">{assignment.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditClick(assignment)}
                        className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg transition"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(assignment.id)}
                        className="p-2 text-on-surface-variant hover:bg-error/10 hover:text-error rounded-lg transition"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm mb-4 pb-4 border-b border-outline-variant/20">
                    <div className={`px-3 py-1 rounded-full font-bold text-xs uppercase ${dueDateStatus.bg}`}>
                      <span className={dueDateStatus.color}>
                        {dueDateStatus.text}
                      </span>
                    </div>
                    <span className="text-on-surface-variant">{formatDate(assignment.dueDate)}</span>
                    <span className="text-on-surface-variant">Points: {assignment.maxPoints}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="text-sm">
                      <p className="text-on-surface-variant mb-2">
                        Submissions: {assignment.submissionCount} | Graded: {assignment.gradedCount}
                      </p>
                      <div className="w-32 h-2 bg-surface-container-low rounded-full">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${submissionPercent}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => handleViewSubmissions(assignment)}
                      className="px-4 py-2 bg-primary-fixed text-primary font-bold text-sm rounded-lg hover:bg-primary hover:text-white transition flex items-center gap-2"
                    >
                      <MessageSquare size={16} /> View Submissions ({assignment.submissionCount})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Assignment Form Modal */}
      {showAssignmentForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-8 border-b border-outline-variant/20 flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-2xl font-headline font-bold">
                {editingId ? "Edit Assignment" : "Create New Assignment"}
              </h2>
              <button
                onClick={() => {
                  setShowAssignmentForm(false);
                  setEditingId(null);
                }}
                className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateOrUpdate} className="p-8 space-y-6">
              <div>
                <label className="block text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="e.g., Lab Report on Data Structures"
                />
              </div>

              <div>
                <label className="block text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Describe the assignment..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                  Instructions
                </label>
                <textarea
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full px-4 py-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Detailed assignment instructions..."
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                    Due Date *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-4 py-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                    Max Points
                  </label>
                  <input
                    type="number"
                    value={form.maxPoints}
                    onChange={(e) => setForm({ ...form, maxPoints: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-outline-variant rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-primary text-white font-bold py-3 rounded-xl hover:bg-primary-dark transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  {editingId ? "Update Assignment" : "Create Assignment"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAssignmentForm(false);
                    setEditingId(null);
                  }}
                  className="flex-1 border border-outline-variant rounded-xl font-bold py-3 hover:bg-surface-container-high transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submissions Modal */}
      {showSubmissions && selectedAssignment && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-8 border-b border-outline-variant/20 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-2xl font-headline font-bold">{selectedAssignment.title}</h2>
                <p className="text-sm text-on-surface-variant mt-1">Student Submissions</p>
              </div>
              <button
                onClick={() => {
                  setShowSubmissions(false);
                  setSelectedAssignment(null);
                  setGradingSubmission(null);
                }}
                className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {submissionsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-primary" size={28} />
                </div>
              ) : submissions.length === 0 ? (
                <div className="text-center py-12">
                  <FileText size={40} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
                  <p className="text-on-surface-variant font-medium">No submissions yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {submissions.map((submission) => (
                    <div key={submission.id} className="border border-outline-variant/30 rounded-2xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-bold text-sm">{submission.studentName}</p>
                          <p className="text-xs text-on-surface-variant">{submission.studentEmail}</p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                            submission.status === "GRADED"
                              ? "bg-green-100 text-green-700"
                              : submission.status === "LATE"
                                ? "bg-warning/10 text-warning"
                                : "bg-secondary-fixed text-on-secondary-fixed"
                          }`}
                        >
                          {submission.status}
                        </span>
                      </div>

                      {submission.submittedAt ? (
                        <>
                          <div className="text-xs text-on-surface-variant mb-3 space-y-1">
                            <p>Submitted: {formatDate(submission.submittedAt)}</p>
                            {submission.grade !== null && (
                              <p className="font-bold text-primary">
                                Grade: {submission.grade} / {selectedAssignment.maxPoints}
                              </p>
                            )}
                          </div>

                          {submission.submissionFilePath && (
                            <a 
                              href={`http://localhost:8080/api/files/${submission.submissionFilePath}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container-high rounded-lg text-xs tracking-wide font-bold transition mb-3 mr-3"
                            >
                              <Download size={14} /> Download Submission
                            </a>
                          )}

                          {submission.feedback && (
                            <div className="bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/30 text-xs mb-3">
                              <p className="font-bold text-on-surface-variant mb-1">
                                {submission.status === "GRADED" ? "Teacher Feedback:" : "Student Comment:"}
                              </p>
                              <p className="whitespace-pre-line text-on-surface">{submission.feedback}</p>
                            </div>
                          )}

                          {submission.status !== "GRADED" && (
                            <button
                              onClick={() => setGradingSubmission(submission)}
                              className="text-xs font-bold text-primary hover:text-primary-dark transition"
                            >
                              Grade Submission
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-error">Not submitted</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Grading Modal */}
      {gradingSubmission && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
            <h3 className="text-xl font-headline font-bold mb-4">Grade Submission</h3>
            <p className="text-sm text-on-surface-variant mb-6">
              Student: {gradingSubmission.studentName}
            </p>

            <form onSubmit={handleGradeSubmission} className="space-y-4">
              <div>
                <label className="block text-sm font-bold uppercase tracking-widest mb-2">
                  Grade (out of {selectedAssignment?.maxPoints})
                </label>
                <input
                  type="number"
                  step="0.1"
                  max={selectedAssignment?.maxPoints}
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-4 py-2 border border-outline-variant rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-bold uppercase tracking-widest mb-2">
                  Feedback
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full px-4 py-2 border border-outline-variant rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Provide constructive feedback..."
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={grading || !grade}
                  className="flex-1 bg-primary text-white font-bold py-2 rounded-xl hover:bg-primary-dark transition disabled:opacity-50"
                >
                  {grading ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Submit Grade"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGradingSubmission(null);
                    setGrade("");
                    setFeedback("");
                  }}
                  className="flex-1 border border-outline-variant rounded-xl font-bold py-2 hover:bg-surface-container-high transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

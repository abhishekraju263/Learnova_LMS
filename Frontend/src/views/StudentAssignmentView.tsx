import { useEffect, useState, FormEvent } from "react";
import {
  FileText, Loader2, X, Clock, CheckCircle, AlertCircle,
  Upload, Send, Download, MessageSquare, ArrowLeft,
} from "lucide-react";
import { studentAssignmentAPI } from "../services/api";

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
  submission?: Submission;
  submissionStatus: string;
}

interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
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

export default function StudentAssignmentView() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [comment, setComment] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const res = await studentAssignmentAPI.getAssignments();
      setAssignments(res.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load assignments");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "GRADED":
        return <CheckCircle size={20} className="text-green-600" />;
      case "SUBMITTED":
      case "LATE":
        return <Clock size={20} className="text-blue-600" />;
      case "PENDING":
      case "OVERDUE":
        return <AlertCircle size={20} className="text-warning" />;
      default:
        return <FileText size={20} className="text-on-surface-variant" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "GRADED":
        return "bg-green-100 text-green-700";
      case "SUBMITTED":
      case "LATE":
        return "bg-blue-100 text-blue-700";
      case "PENDING":
      case "OVERDUE":
        return "bg-warning/10 text-warning";
      default:
        return "bg-surface-container-low";
    }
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

  const getTimeRemaining = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diff = due.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (diff < 0) return "Overdue";
    if (days === 0) return `${hours}h remaining`;
    return `${days}d ${hours}h remaining`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    if (!selectedFile && !comment.trim()) {
        setError("Please attach a file or leave a comment to submit.");
        return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      if (selectedFile) formData.append("file", selectedFile);
      if (comment) formData.append("comment", comment);

      await studentAssignmentAPI.submitAssignment(selectedAssignment.id, formData);

      setComment("");
      setSelectedFile(null);
      setError("");
      fetchAssignments();
      const updated = assignments.find((a) => a.id === selectedAssignment.id);
      if (updated) {
        setSelectedAssignment(updated);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to submit assignment");
    } finally {
      setSubmitting(false);
    }
  };

  if (selectedAssignment) {
    const submission = selectedAssignment.submission;
    const statusColor = getStatusColor(selectedAssignment.submissionStatus);

    return (
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => setSelectedAssignment(null)}
            className="p-2 hover:bg-surface-container-high rounded-lg transition"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-3xl font-headline font-extrabold">{selectedAssignment.title}</h1>
        </div>

        {/* Status Card */}
        <div className={`${statusColor} rounded-3xl p-8 border-2`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {getStatusIcon(selectedAssignment.submissionStatus)}
              <div>
                <p className="text-sm font-bold uppercase tracking-widest">Status</p>
                <p className="text-xl font-bold">{selectedAssignment.submissionStatus}</p>
              </div>
            </div>
            {submission && submission.grade != null && (
              <div className="text-right">
                <p className="text-sm font-bold uppercase tracking-widest mb-1">Grade</p>
                <p className="text-3xl font-bold">
                  {submission.grade} / {selectedAssignment.maxPoints}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Due Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl p-6 border border-outline-variant/20">
            <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
              Due Date
            </p>
            <p className="text-lg font-bold mb-2">{formatDate(selectedAssignment.dueDate)}</p>
            <p className="text-sm text-on-surface-variant">{getTimeRemaining(selectedAssignment.dueDate)}</p>
          </div>
          <div className="bg-white rounded-2xl p-6 border border-outline-variant/20">
            <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2">
              Points Possible
            </p>
            <p className="text-3xl font-bold">{selectedAssignment.maxPoints}</p>
          </div>
        </div>

        {/* Description */}
        <div className="bg-white rounded-3xl p-8 border border-outline-variant/20">
          <h2 className="text-xl font-headline font-bold mb-4">Description</h2>
          <p className="text-on-surface text-base leading-relaxed whitespace-pre-line">
            {selectedAssignment.description}
          </p>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-3xl p-8 border border-outline-variant/20">
          <h2 className="text-xl font-headline font-bold mb-4">Instructions</h2>
          <p className="text-on-surface text-base leading-relaxed whitespace-pre-line">
            {selectedAssignment.instructions}
          </p>
        </div>

        {/* Submission Section */}
        {selectedAssignment.submissionStatus !== "GRADED" && selectedAssignment.submissionStatus !== "SUBMITTED" && selectedAssignment.submissionStatus !== "LATE" ? (
          <form onSubmit={handleSubmit} className="bg-primary-gradient rounded-3xl p-8 text-white">
            <h2 className="text-2xl font-headline font-bold mb-6">Submit Your Work</h2>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-bold uppercase tracking-widest mb-3" htmlFor="file-upload">
                  Choose File
                </label>
                <div 
                  className="border-2 border-dashed border-white/50 rounded-2xl p-8 text-center cursor-pointer hover:bg-white/10 transition relative"
                  onClick={() => document.getElementById('file-upload')?.click()}
                >
                  <input 
                    type="file" 
                    id="file-upload" 
                    className="hidden" 
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                      }
                    }} 
                  />
                  <Upload size={32} className="mx-auto mb-3 opacity-80" />
                  <p className="font-bold mb-1">
                    {selectedFile ? `Selected: ${selectedFile.name}` : "Click to select a file"}
                  </p>
                  <p className="text-sm text-white/80">PDF, DOC, DOCX, ZIP or image files</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold uppercase tracking-widest mb-3">
                  Comments (Optional)
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add any comments or notes for your teacher..."
                  className="w-full px-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white placeholder:text-white/60 focus:outline-none focus:bg-white/30 focus:border-white"
                  rows={3}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-white text-primary font-bold py-3 rounded-xl hover:bg-white/90 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                Submit Assignment
              </button>
            </div>
          </form>
        ) : submission ? (
          <div className="bg-green-50 rounded-3xl p-8 border-2 border-green-200">
            <div className="flex items-center gap-3 mb-6">
              <CheckCircle size={32} className="text-green-600" />
              <h2 className="text-2xl font-headline font-bold text-green-700">Submitted</h2>
            </div>

            <div className="space-y-4 text-green-900">
              <p>
                <strong>Submitted:</strong> {formatDate(submission.submittedAt || "")}
              </p>

              {submission.submissionFilePath && (
                <div>
                  <a 
                    href={`http://localhost:8080/api/files/${submission.submissionFilePath}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 bg-green-200/50 hover:bg-green-200 rounded-lg text-sm font-bold text-green-800 transition"
                  >
                    <Download size={16} /> View Submitted File
                  </a>
                </div>
              )}

              {submission.isLate && (
                <div className="bg-yellow-100 border border-yellow-300 rounded-lg p-3">
                  <p className="text-sm font-semibold text-yellow-800">⚠️ This submission is late.</p>
                </div>
              )}

              {submission.status === "GRADED" && (
                <>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <p className="font-bold text-lg mb-2">
                      Grade: {submission.grade} / {selectedAssignment.maxPoints}
                    </p>
                    {submission.feedback && (
                      <div className="mt-3 pt-3 border-t border-green-200">
                        <p className="text-sm font-semibold mb-2">Teacher's Feedback:</p>
                        <p className="text-sm whitespace-pre-line">{submission.feedback}</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-primary-gradient rounded-3xl p-8 md:p-12 text-white">
        <div>
          <h1 className="text-4xl font-headline font-extrabold mb-2">My Assignments</h1>
          <p className="text-white/80">View and submit your course assignments</p>
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center justify-between">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Assignments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full flex justify-center py-12">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : assignments.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <FileText size={48} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
            <p className="text-on-surface-variant font-medium">No assignments available</p>
          </div>
        ) : (
          assignments.map((assignment) => (
            <div
              key={assignment.id}
              className="bg-white rounded-3xl p-6 border border-outline-variant/20 hover:border-outline-variant/60 transition-all cursor-pointer"
              onClick={() => setSelectedAssignment(assignment)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold mb-2">{assignment.title}</h3>
                  <p className="text-sm text-on-surface-variant line-clamp-2">
                    {assignment.description}
                  </p>
                </div>
                <div className="ml-4">{getStatusIcon(assignment.submissionStatus)}</div>
              </div>

              <div className="mb-4 pb-4 border-b border-outline-variant/20">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${getStatusColor(assignment.submissionStatus)}`}>
                  {assignment.submissionStatus}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Due:</span>
                  <span className="font-bold">{formatDate(assignment.dueDate)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Points:</span>
                  <span className="font-bold">
                    {assignment.submission?.grade ?? "-"} / {assignment.maxPoints}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-outline-variant/20">
                <button
                  className="w-full py-2 bg-primary-fixed text-primary font-bold text-sm rounded-lg hover:bg-primary hover:text-white transition flex items-center justify-center gap-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedAssignment(assignment);
                  }}
                >
                  <MessageSquare size={16} /> View Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

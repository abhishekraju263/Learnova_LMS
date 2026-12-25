import { useEffect, useState } from "react";
import { BookOpen, FileText, CheckCircle, BarChart, AlertCircle, Loader2 } from "lucide-react";
import { studentAssignmentAPI } from "../services/api";

interface Assignment {
  id: string;
  title: string;
  dueDate: string;
  maxPoints: number;
  submissionStatus: string;
  submission?: {
    grade: number | null;
    submittedAt: string | null;
    status: string;
  };
}

export default function StudentGradesView() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchGrades();
  }, []);

  const fetchGrades = async () => {
    setLoading(true);
    try {
      const res = await studentAssignmentAPI.getAssignments();
      setAssignments(res.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load grades.");
    } finally {
      setLoading(false);
    }
  };

  const gradedAssignments = assignments.filter((a) => a.submission?.grade !== null && a.submission?.grade !== undefined);
  const totalEarned = gradedAssignments.reduce((acc, curr) => acc + (curr.submission?.grade || 0), 0);
  const totalPossible = gradedAssignments.reduce((acc, curr) => acc + (curr.maxPoints || 0), 0);
  const overallPercentage = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-primary-gradient rounded-3xl p-8 md:p-12 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-headline font-extrabold mb-2">My Grades</h1>
            <p className="text-white/80">Track your performance and course evaluations</p>
          </div>
          <div className="hidden md:flex w-16 h-16 bg-white/20 rounded-2xl items-center justify-center backdrop-blur-md">
            <BarChart size={32} />
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Snapshot / GPA Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Overall Score</p>
            <p className="text-3xl font-headline font-black text-primary">{overallPercentage}%</p>
          </div>
          <div className="w-12 h-12 bg-primary-fixed rounded-xl flex items-center justify-center text-primary">
            <CheckCircle size={24} />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Total Points</p>
            <p className="text-3xl font-headline font-black text-on-surface">
              {totalEarned} <span className="text-lg text-on-surface-variant font-medium">/ {totalPossible}</span>
            </p>
          </div>
          <div className="w-12 h-12 bg-surface-container-low rounded-xl flex items-center justify-center text-on-surface-variant">
            <BarChart size={24} />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-outline-variant/20 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">Graded Tasks</p>
            <p className="text-3xl font-headline font-black text-on-surface">{gradedAssignments.length}</p>
          </div>
          <div className="w-12 h-12 bg-surface-container-low rounded-xl flex items-center justify-center text-on-surface-variant">
            <FileText size={24} />
          </div>
        </div>
      </div>

      {/* Grade Book */}
      <div className="bg-white rounded-3xl shadow-sm border border-outline-variant/20 overflow-hidden">
        <div className="p-6 border-b border-outline-variant/20 bg-surface-container-low/30 flex justify-between items-center">
          <h2 className="text-xl font-headline font-bold">Assignment Gradebook</h2>
        </div>
        
        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-primary mb-3" size={32} />
            <p className="text-on-surface-variant">Loading your grades...</p>
          </div>
        ) : gradedAssignments.length === 0 ? (
          <div className="p-16 text-center">
            <BookOpen size={48} className="mx-auto text-on-surface-variant opacity-30 mb-4" />
            <p className="text-lg font-bold">No Grades Available</p>
            <p className="text-sm text-on-surface-variant mt-2">None of your assigned work has been graded by a teacher yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-lowest border-b border-outline-variant/20">
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-on-surface-variant">Assignment</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-on-surface-variant">Status</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-on-surface-variant text-right">Score</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-on-surface-variant text-right">Grade %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {gradedAssignments.map((a) => {
                  const max = a.maxPoints || 1;
                  const earned = a.submission?.grade || 0;
                  const pct = Math.round((earned / max) * 100);
                  
                  return (
                    <tr key={a.id} className="hover:bg-surface-container-lowest/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center shrink-0">
                            <FileText size={18} className="text-on-surface-variant" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">{a.title}</p>
                            <p className="text-xs text-on-surface-variant mt-0.5">
                              Submitted {a.submission?.submittedAt ? new Date(a.submission.submittedAt).toLocaleDateString() : 'Unknown'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-100 text-green-700">
                          GRADED
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <p className="font-bold text-sm">
                          {earned} <span className="text-on-surface-variant">/ {max}</span>
                        </p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-primary">{pct}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

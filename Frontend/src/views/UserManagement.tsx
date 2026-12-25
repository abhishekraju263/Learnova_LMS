import { useEffect, useState, useCallback, FormEvent } from "react";
import { Search, UserPlus, Loader2, X, Trash2, Edit2, Users } from "lucide-react";
import { managerAPI } from "../services/api";

interface UserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  active: boolean;
  createdAt: string;
  institutionId: string;
}

interface Stats { totalCourses: number; totalStudents: number; totalTeachers: number; }

interface UserForm {
  firstName: string; lastName: string; email: string;
  password: string; role: "STUDENT" | "TEACHER" | "MANAGER"; institutionId: string;
}

const EMPTY_FORM: UserForm = { firstName: "", lastName: "", email: "", password: "", role: "STUDENT", institutionId: "" };
const PAGE_SIZE = 10;

const UserFormFields = ({ values, onChange, isCreate }: { values: any; onChange: (v: any) => void; isCreate?: boolean }) => (
  <>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">First Name *</label>
        <input required type="text" value={values.firstName || ""} onChange={(e) => onChange({ ...values, firstName: e.target.value })}
          className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Last Name *</label>
        <input required type="text" value={values.lastName || ""} onChange={(e) => onChange({ ...values, lastName: e.target.value })}
          className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
    </div>
    {isCreate && (
      <>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Email *</label>
          <input required type="email" value={values.email || ""} onChange={(e) => onChange({ ...values, email: e.target.value })}
            placeholder="user@institution.edu"
            className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Password *</label>
          <input required type="password" value={values.password || ""} onChange={(e) => onChange({ ...values, password: e.target.value })}
            placeholder="Min 6 characters"
            className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
      </>
    )}
    {!isCreate && (
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">New Password (optional)</label>
        <input type="password" value={values.password || ""} onChange={(e) => onChange({ ...values, password: e.target.value })}
          placeholder="Leave blank to keep current"
          className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
    )}
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Role *</label>
        <select value={values.role || "STUDENT"} onChange={(e) => onChange({ ...values, role: e.target.value })}
          className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20">
          <option value="STUDENT">Student</option>
          <option value="TEACHER">Teacher</option>
          <option value="MANAGER">Manager</option>
        </select>
      </div>
      {isCreate && (
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Institution ID</label>
          <input type="text" value={values.institutionId || ""} onChange={(e) => onChange({ ...values, institutionId: e.target.value })}
            placeholder="e.g. LEARNOVA-01"
            className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
      )}
      {!isCreate && (
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Status</label>
          <select value={values.active ? "active" : "inactive"} onChange={(e) => onChange({ ...values, active: e.target.value === "active" })}
            className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      )}
    </div>
  </>
);

export default function UserManagement() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [stats, setStats] = useState<Stats>({ totalCourses: 0, totalStudents: 0, totalTeachers: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<UserForm>({ ...EMPTY_FORM });
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState("");

  // Edit modal
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserForm & { active: boolean }>>({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try { const res = await managerAPI.getStats(); setStats(res.data); }
    catch { /* non-critical */ } finally { setLoadingStats(false); }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await managerAPI.getUsers({ role: roleFilter || undefined, search: search || undefined, page, size: PAGE_SIZE });
      setUsers(res.data?.content || []);
      setTotalElements(res.data?.totalElements || 0);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load users.");
    } finally { setLoading(false); }
  }, [roleFilter, search, page]);

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchUsers(); }, [fetchUsers]);
  useEffect(() => { setPage(0); }, [search, roleFilter]);

  // ── Create ──
  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault(); setCreateSubmitting(true); setCreateError("");
    try {
      await managerAPI.createUser({ ...createForm, role: createForm.role });
      setShowCreateModal(false); setCreateForm({ ...EMPTY_FORM }); fetchUsers(); fetchStats();
    } catch (err: any) {
      setCreateError(err.response?.data?.message || "Failed to create user.");
    } finally { setCreateSubmitting(false); }
  };

  // ── Edit ──
  const openEdit = (u: UserDto) => {
    setEditingUser(u);
    setEditForm({ firstName: u.firstName, lastName: u.lastName, role: u.role as any, active: u.active });
    setEditError("");
  };

  const handleEditUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditSubmitting(true); setEditError("");
    try {
      await managerAPI.updateUser(editingUser.id, editForm);
      setEditingUser(null); fetchUsers(); fetchStats();
    } catch (err: any) {
      setEditError(err.response?.data?.message || "Failed to update user.");
    } finally { setEditSubmitting(false); }
  };

  // ── Delete ──
  const handleDelete = async (userId: string) => {
    setDeleteSubmitting(true);
    try {
      await managerAPI.deleteUser(userId);
      setDeletingId(null); fetchUsers(); fetchStats();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to delete user.");
      setDeletingId(null);
    } finally { setDeleteSubmitting(false); }
  };

  const totalPages = Math.ceil(totalElements / PAGE_SIZE);
  const totalUsers = stats.totalStudents + stats.totalTeachers;

  const getRoleStyle = (role: string) => {
    switch (role.toUpperCase()) {
      case "STUDENT": return "bg-secondary-fixed text-on-secondary-fixed";
      case "TEACHER": return "bg-tertiary-fixed text-on-tertiary-fixed-variant";
      case "MANAGER": case "SUPER_ADMIN": return "bg-primary-fixed text-on-primary-fixed";
      default: return "bg-surface-container-high text-on-surface-variant";
    }
  };

  const formatDate = (d: string) => {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
    catch { return d.split("T")[0] || "—"; }
  };

  const statCards = [
    { label: "Total Users", value: loadingStats ? "..." : totalUsers.toLocaleString(), bg: "bg-white border border-outline-variant/20", color: "text-on-surface" },
    { label: "Students", value: loadingStats ? "..." : stats.totalStudents.toLocaleString(), bg: "bg-secondary-fixed", color: "text-on-secondary-fixed" },
    { label: "Teachers", value: loadingStats ? "..." : stats.totalTeachers.toLocaleString(), bg: "bg-tertiary-fixed", color: "text-on-tertiary-fixed-variant" },
  ];



  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">User Management</h1>
          <p className="text-on-surface-variant text-lg">Administer student, teacher, and manager accounts.</p>
        </div>
        <button onClick={() => { setShowCreateModal(true); setCreateError(""); setCreateForm({ ...EMPTY_FORM }); }}
          className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity whitespace-nowrap">
          <UserPlus size={20} /> Add New User
        </button>
      </div>

      {error && (
        <div className="mb-6 bg-error/10 border border-error rounded-xl p-4 text-error text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {statCards.map(({ label, value, color, bg }) => (
          <div key={label} className={`p-6 rounded-2xl shadow-sm ${bg}`}>
            <p className={`text-xs font-bold uppercase tracking-widest mb-2 ${color} opacity-70`}>{label}</p>
            <span className={`text-3xl font-headline font-black ${color}`}>{value}</span>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
        <div className="lg:col-span-8 bg-surface-container-low rounded-2xl p-4 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant" size={20} />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full bg-white border-none rounded-xl py-3 pl-12 pr-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none" />
          </div>
        </div>
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-4 flex items-center justify-between px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Role</span>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-transparent border-none text-sm font-bold text-primary focus:ring-0 outline-none cursor-pointer">
            <option value="">All Roles</option>
            <option value="STUDENT">Student</option>
            <option value="TEACHER">Teacher</option>
            <option value="MANAGER">Manager</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-outline-variant/20">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-surface-container-low/50">
                <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">User</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Role</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Institution</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Joined</th>
                <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Status</th>
                <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low">
              {loading ? (
                <tr><td colSpan={6} className="py-16 text-center text-on-surface-variant">
                  <Loader2 className="animate-spin inline mr-2" size={20} />Loading users...
                </td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="py-16 text-center">
                  <Users size={40} className="mx-auto text-on-surface-variant opacity-30 mb-3" />
                  <p className="text-on-surface-variant font-medium">No users found.</p>
                  <button onClick={() => setShowCreateModal(true)} className="mt-3 text-primary font-bold text-sm hover:underline">Add the first user →</button>
                </td></tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-surface-bright transition-colors group">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-sm font-bold text-primary shrink-0">
                          {(user.firstName?.[0] || "?").toUpperCase()}{(user.lastName?.[0] || "").toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-sm">{user.firstName} {user.lastName}</div>
                          <div className="text-xs text-on-surface-variant mt-0.5">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getRoleStyle(user.role)}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-on-surface-variant">{user.institutionId || "—"}</td>
                    <td className="px-6 py-4 text-sm text-on-surface-variant">{formatDate(user.createdAt)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${user.active ? "bg-green-500" : "bg-outline-variant"}`} />
                        <span className="text-xs font-bold text-on-surface-variant">{user.active ? "Active" : "Inactive"}</span>
                      </div>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(user)}
                          className="p-2 hover:bg-primary-fixed hover:text-primary rounded-lg text-on-surface-variant transition-colors" title="Edit">
                          <Edit2 size={18} />
                        </button>
                        <button onClick={() => setDeletingId(user.id)}
                          className="p-2 hover:bg-error-container hover:text-error rounded-lg text-on-surface-variant transition-colors" title="Delete">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-8 py-5 bg-surface-container-low/30 flex justify-between items-center border-t border-outline-variant/20">
          <span className="text-xs text-on-surface-variant font-medium">Showing {users.length} of {totalElements} users</span>
          {totalPages > 1 && (
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high text-sm font-bold disabled:opacity-40">&lt;</button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => Math.max(0, page - 2) + i).filter(p => p < totalPages).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold ${page === p ? "bg-primary-gradient text-white shadow-sm" : "bg-white border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high"}`}>{p + 1}</button>
              ))}
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container-high text-sm font-bold disabled:opacity-40">&gt;</button>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-8 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowCreateModal(false)} className="absolute top-6 right-6 p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"><X size={20} /></button>
            <h2 className="font-headline text-2xl font-bold mb-6">Add New User</h2>
            {createError && <div className="mb-4 bg-error/10 border border-error rounded-xl p-3 text-error text-sm">{createError}</div>}
            <form onSubmit={handleCreateUser} className="space-y-4">
              <UserFormFields values={createForm} onChange={setCreateForm} isCreate />
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Cancel</button>
                <button type="submit" disabled={createSubmitting} className="flex-1 py-3 rounded-xl bg-primary-gradient text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                  {createSubmitting ? <><Loader2 className="animate-spin" size={16} />Creating...</> : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-8 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setEditingUser(null)} className="absolute top-6 right-6 p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg"><X size={20} /></button>
            <h2 className="font-headline text-2xl font-bold mb-2">Edit User</h2>
            <p className="text-sm text-on-surface-variant mb-6">{editingUser.email}</p>
            {editError && <div className="mb-4 bg-error/10 border border-error rounded-xl p-3 text-error text-sm">{editError}</div>}
            <form onSubmit={handleEditUser} className="space-y-4">
              <UserFormFields values={editForm} onChange={setEditForm} />
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setEditingUser(null)} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Cancel</button>
                <button type="submit" disabled={editSubmitting} className="flex-1 py-3 rounded-xl bg-primary-gradient text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                  {editSubmitting ? <><Loader2 className="animate-spin" size={16} />Saving...</> : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deletingId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-error-container text-error flex items-center justify-center mx-auto mb-4"><Trash2 size={28} /></div>
            <h3 className="font-headline text-xl font-bold mb-2">Delete User?</h3>
            <p className="text-on-surface-variant text-sm mb-8">This will permanently remove the user account. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingId(null)} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm hover:bg-surface-container-low">Cancel</button>
              <button onClick={() => handleDelete(deletingId)} disabled={deleteSubmitting}
                className="flex-1 py-3 rounded-xl bg-error text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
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

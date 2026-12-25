import { useEffect, useState, FormEvent } from "react";
import { User, Lock, Loader2, Check, AlertCircle, Eye, EyeOff } from "lucide-react";
import { userAPI } from "../services/api";

type Tab = "profile" | "security";

interface Profile {
  id: string; email: string; firstName: string; lastName: string;
  role: string; active: boolean; institutionId: string; createdAt: string;
}

const TABS = [
  { id: "profile" as Tab, label: "Profile Information", Icon: User },
  { id: "security" as Tab, label: "Security & Privacy", Icon: Lock },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  // Profile state
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [saveError, setSaveError] = useState("");

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwStatus, setPwStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [pwError, setPwError] = useState("");


  useEffect(() => {
    const fetchProfile = async () => {
      setLoadingProfile(true);
      try {
        const res = await userAPI.getProfile();
        const p: Profile = res.data;
        setProfile(p);
        setFirstName(p.firstName || "");
        setLastName(p.lastName || "");
      } catch {
        // Profile load failed — use localStorage fallback
        try {
          const stored = JSON.parse(localStorage.getItem("user") || "{}");
          setFirstName(stored.firstName || "");
          setLastName(stored.lastName || "");
        } catch {}
      } finally { setLoadingProfile(false); }
    };
    fetchProfile();
  }, []);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaveStatus("saving"); setSaveError("");
    try {
      const res = await userAPI.updateProfile({ firstName, lastName });
      setProfile(res.data);
      // Update localStorage too
      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      localStorage.setItem("user", JSON.stringify({ ...stored, firstName, lastName }));
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch (err: any) {
      setSaveError(err.response?.data?.message || "Failed to save profile.");
      setSaveStatus("error");
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwError("Passwords do not match.");
      setPwStatus("error"); return;
    }
    if (newPassword.length < 6) {
      setPwError("New password must be at least 6 characters.");
      setPwStatus("error"); return;
    }
    setPwStatus("saving"); setPwError("");
    try {
      await userAPI.changePassword({ currentPassword, newPassword });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setPwStatus("success");
      setTimeout(() => setPwStatus("idle"), 3000);
    } catch (err: any) {
      setPwError(err.response?.data?.message || "Failed to change password.");
      setPwStatus("error");
    }
  };

  const initials = `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase() || "?";
  const roleLabel = profile?.role?.charAt(0) + profile?.role?.slice(1).toLowerCase() || "";

  const formatDate = (d: string) => {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); }
    catch { return d; }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-10">
        <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Settings</h1>
        <p className="text-on-surface-variant text-lg">Manage your account preferences and application settings.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Sidebar */}
        <div className="md:col-span-4 space-y-2">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-bold text-sm ${activeTab === id ? "bg-primary-fixed text-primary" : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"}`}>
              <Icon size={20} className={activeTab === id ? "text-primary" : ""} />
              {label}
            </button>
          ))}

          {/* Profile card */}
          {profile && (
            <div className="mt-6 p-5 bg-surface-container-low rounded-2xl text-center">
              <div className="w-16 h-16 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold text-xl mx-auto mb-3">
                {initials}
              </div>
              <p className="font-bold text-sm">{firstName} {lastName}</p>
              <p className="text-xs text-on-surface-variant mt-0.5">{profile.email}</p>
              <span className="inline-block mt-2 px-2 py-0.5 bg-primary-fixed text-primary text-[10px] font-bold uppercase rounded-full">{roleLabel}</span>
              {profile.createdAt && (
                <p className="text-[10px] text-on-surface-variant mt-2">Member since {formatDate(profile.createdAt)}</p>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="md:col-span-8 space-y-6">

          {/* Profile Tab */}
          {activeTab === "profile" && (
            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-outline-variant/20">
              <h2 className="text-xl font-headline font-bold mb-6">Profile Information</h2>
              {loadingProfile ? (
                <div className="flex items-center gap-2 text-on-surface-variant py-8 justify-center">
                  <Loader2 className="animate-spin" size={20} /> Loading profile...
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-6">
                  {/* Avatar */}
                  <div className="flex items-center gap-6 mb-2">
                    <div className="w-20 h-20 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold text-2xl border-4 border-white shadow-md">
                      {initials}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{firstName} {lastName}</p>
                      <p className="text-xs text-on-surface-variant mt-0.5">{profile?.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 bg-surface-container-low text-on-surface-variant text-[10px] font-bold uppercase rounded-full">{roleLabel}</span>
                    </div>
                  </div>

                  {saveStatus === "error" && (
                    <div className="bg-error/10 border border-error rounded-xl p-3 text-error text-sm flex items-center gap-2">
                      <AlertCircle size={16} /> {saveError}
                    </div>
                  )}
                  {saveStatus === "success" && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-green-700 text-sm flex items-center gap-2">
                      <Check size={16} /> Profile saved successfully!
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">First Name</label>
                      <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)}
                        className="w-full bg-surface-container-low border-none border-b-2 border-transparent focus:border-primary focus:bg-surface-container-lowest rounded-t-lg px-4 py-3 text-sm transition-all outline-none" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">Last Name</label>
                      <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)}
                        className="w-full bg-surface-container-low border-none border-b-2 border-transparent focus:border-primary focus:bg-surface-container-lowest rounded-t-lg px-4 py-3 text-sm transition-all outline-none" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">Email Address</label>
                    <input type="email" value={profile?.email || ""} disabled
                      className="w-full bg-surface-container-low/50 rounded-t-lg px-4 py-3 text-sm text-on-surface-variant outline-none cursor-not-allowed" />
                    <p className="text-[10px] text-on-surface-variant ml-1">Email cannot be changed.</p>
                  </div>
                  {profile?.institutionId && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">Institution</label>
                      <input type="text" value={profile.institutionId} disabled
                        className="w-full bg-surface-container-low/50 rounded-t-lg px-4 py-3 text-sm text-on-surface-variant outline-none cursor-not-allowed" />
                    </div>
                  )}
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => { setFirstName(profile?.firstName || ""); setLastName(profile?.lastName || ""); }}
                      className="px-6 py-3 rounded-xl font-bold text-sm text-on-surface-variant hover:bg-surface-container-low transition-colors">
                      Reset
                    </button>
                    <button type="submit" disabled={saveStatus === "saving"}
                      className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2">
                      {saveStatus === "saving" ? <><Loader2 className="animate-spin" size={16} /> Saving...</> : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Security Tab */}
          {activeTab === "security" && (
            <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-outline-variant/20">
              <h2 className="text-xl font-headline font-bold mb-6">Change Password</h2>
              {pwStatus === "error" && (
                <div className="mb-4 bg-error/10 border border-error rounded-xl p-3 text-error text-sm flex items-center gap-2">
                  <AlertCircle size={16} /> {pwError}
                </div>
              )}
              {pwStatus === "success" && (
                <div className="mb-4 bg-green-50 border border-green-200 rounded-xl p-3 text-green-700 text-sm flex items-center gap-2">
                  <Check size={16} /> Password changed successfully!
                </div>
              )}
              <form onSubmit={handleChangePassword} className="space-y-5">
                {[
                  { label: "Current Password", value: currentPassword, set: setCurrentPassword, show: showCurrent, toggle: () => setShowCurrent(v => !v) },
                  { label: "New Password", value: newPassword, set: setNewPassword, show: showNew, toggle: () => setShowNew(v => !v) },
                  { label: "Confirm New Password", value: confirmPassword, set: setConfirmPassword, show: showNew, toggle: () => setShowNew(v => !v) },
                ].map(({ label, value, set, show, toggle }) => (
                  <div key={label} className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">{label}</label>
                    <div className="relative">
                      <input type={show ? "text" : "password"} value={value} onChange={(e) => set(e.target.value)} required
                        className="w-full bg-surface-container-low border-none border-b-2 border-transparent focus:border-primary focus:bg-surface-container-lowest rounded-t-lg px-4 py-3 pr-12 text-sm transition-all outline-none" />
                      <button type="button" onClick={toggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface">
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={pwStatus === "saving"}
                    className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 flex items-center gap-2">
                    {pwStatus === "saving" ? <><Loader2 className="animate-spin" size={16} /> Saving...</> : "Change Password"}
                  </button>
                </div>
              </form>
            </div>
          )}


        </div>
      </div>
    </div>
  );
}

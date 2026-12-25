import {
  BookOpen,
  LayoutDashboard,
  Users,
  Settings,
  FileText,
  BarChart,
  LogOut,
  Plus,
  Building,
  Globe,
  ShieldAlert,
} from "lucide-react";

export default function Sidebar({ role, currentView, setView, onLogout }: any) {
  const navItems: any = {
    student: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "courses", label: "My Courses", icon: BookOpen },
      { id: "assignments", label: "Assignments", icon: FileText },
      { id: "grades", label: "Grades", icon: BarChart },
      { id: "settings", label: "Settings", icon: Settings },
    ],
    teacher: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "courses", label: "My Courses", icon: BookOpen },
      { id: "assignments", label: "Assignments", icon: FileText },
      { id: "students", label: "Students", icon: Users },
      { id: "settings", label: "Settings", icon: Settings },
    ],
    manager: [
      { id: "dashboard", label: "Overview", icon: LayoutDashboard },
      { id: "courses", label: "Courses", icon: BookOpen },
      { id: "users", label: "Users", icon: Users },
      { id: "analytics", label: "Analytics", icon: BarChart },
      { id: "settings", label: "Settings", icon: Settings },
    ],
    superadmin: [
      { id: "dashboard", label: "System Metrics", icon: LayoutDashboard },
      { id: "institutions", label: "Institutions", icon: Building },
      { id: "managers", label: "Managers", icon: Users },
      { id: "global-users", label: "Global Users", icon: Globe },
      { id: "security-logs", label: "Security Logs", icon: ShieldAlert },

      { id: "settings", label: "Settings", icon: Settings },
    ],
  };

  const items = navItems[role] || [];

  return (
    <aside className="w-64 bg-white border-r border-surface-container-high flex flex-col h-full hidden md:flex">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-primary-gradient rounded-xl flex items-center justify-center text-white">
          <BookOpen size={24} />
        </div>
        <div>
          <h1 className="text-xl font-headline font-extrabold text-primary">
            Learnova
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">
            Academic Atelier
          </p>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1 mt-4">
        {items.map((item: any) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 font-medium text-sm ${
                isActive
                  ? "bg-primary-fixed text-primary font-bold"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              }`}
            >
              <Icon size={20} className={isActive ? "text-primary" : ""} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-6 border-t border-surface-container-high space-y-4">
        {role === "superadmin" && (
          <button onClick={() => setView("institutions")} className="w-full bg-primary-gradient text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity">
            <Plus size={18} />
            New Institution
          </button>
        )}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-on-surface-variant hover:bg-surface-container-low rounded-lg transition-colors text-sm font-medium"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
}

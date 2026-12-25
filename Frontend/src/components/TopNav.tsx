import { Search, LogOut } from "lucide-react";
import { useState } from "react";

export default function TopNav({
  role,
  user,
  onLogout,
}: {
  role: string;
  user?: any;
  onLogout?: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  const displayName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : role === "student"
        ? "Alex Rivera"
        : role === "teacher"
          ? "Dr. Elena Vance"
          : "Alexander Pierce";

  const displayRole =
    role === "student"
      ? "CS Undergrad"
      : role === "teacher"
        ? "Senior Faculty"
        : "Manager";
  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-surface-container-high flex items-center justify-between px-8 sticky top-0 z-40">
      <div className="flex items-center flex-1">
        <div className="relative w-full max-w-md">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
            size={18}
          />
          <input
            type="text"
            placeholder="Search resources..."
            className="w-full bg-surface-container-low border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="h-8 w-px bg-outline-variant mx-2"></div>
        <div className="flex items-center gap-3 relative">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-on-surface leading-none">
              {displayName}
            </p>
            <p className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold mt-1">
              {displayRole}
            </p>
          </div>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold overflow-hidden hover:ring-2 hover:ring-primary/30 transition-all"
          >
            <img
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${displayName}`}
              alt="Avatar"
              className="w-full h-full object-cover"
            />
          </button>

          {/* Dropdown Menu */}
          {showMenu && onLogout && (
            <div className="absolute top-full right-0 mt-2 bg-white rounded-lg shadow-lg border border-outline-variant/20 w-48 z-50">
              <div className="p-4 border-b border-outline-variant/10">
                <p className="text-sm font-bold text-on-surface">{displayName}</p>
                <p className="text-xs text-on-surface-variant">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  onLogout();
                  setShowMenu(false);
                }}
                className="w-full px-4 py-3 text-left text-sm font-semibold text-error hover:bg-error/10 flex items-center gap-2 transition-colors"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import {
  LayoutDashboard, CalendarCheck, DollarSign, FileText,
  BookOpen, LogOut, Shield, Menu, X, Award
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/student", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/student/attendance", icon: CalendarCheck, label: "Attendance" },
  { to: "/student/fees", icon: DollarSign, label: "Fee Receipts" },
  { to: "/student/results", icon: FileText, label: "Exam Results" },
  { to: "/student/exams", icon: BookOpen, label: "Take Exam" },
  { to: "/student/dps", icon: Award, label: "Daily Practice" },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    api.get("/student-portal/profile").then(({ data }) => setProfile(data.data)).catch(() => {});
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/student/login");
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-accent rounded-sm flex items-center justify-center">
            <Shield className="w-5 h-5 text-accent-foreground" />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold tracking-tight leading-none text-foreground">STUDENT</h2>
            <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground font-body">Portal</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" data-testid="student-sidebar-nav">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="font-body">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
            <span className="text-xs font-bold text-accent">{profile?.name?.[0] || user?.name?.[0] || "S"}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{profile?.name || user?.name}</p>
            <p className="text-xs text-muted-foreground">{profile?.student_code}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/" className="flex-1"><Button variant="outline" size="sm" className="w-full text-xs">Home</Button></Link>
          <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={handleLogout} data-testid="student-logout-btn">
            <LogOut className="w-3.5 h-3.5 mr-1" /> Logout
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <aside className="hidden lg:flex lg:w-60 xl:w-64 flex-col bg-card border-r border-border shrink-0">
        <SidebarContent />
      </aside>
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-card shadow-xl z-10"><SidebarContent /></aside>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-border bg-card flex items-center px-4 shrink-0">
          <button className="lg:hidden p-1.5 rounded-md hover:bg-muted mr-3" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <p className="text-xs tracking-[0.15em] uppercase text-muted-foreground font-body">Student Portal / विद्यार्थी पोर्टल</p>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}

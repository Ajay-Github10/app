import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import Login from "@/pages/admin/Login";
import Dashboard from "@/pages/admin/Dashboard";
import Students from "@/pages/admin/Students";
import Courses from "@/pages/admin/Courses";
import Batches from "@/pages/admin/Batches";
import Fees from "@/pages/admin/Fees";
import Attendance from "@/pages/admin/Attendance";
import Settings from "@/pages/admin/Settings";
import Alumni from "@/pages/admin/Alumni";
import Leads from "@/pages/admin/Leads";
import Questions from "@/pages/admin/Questions";
import Exams from "@/pages/admin/Exams";
import DPSAdmin from "@/pages/admin/DPS";
import PublicLayout from "@/components/public/PublicLayout";
import Home from "@/pages/public/Home";
import CoursesPage from "@/pages/public/CoursesPage";
import About from "@/pages/public/About";
import Contact from "@/pages/public/Contact";
import SuccessWall from "@/pages/public/SuccessWall";
import StudentLogin from "@/pages/student/StudentLogin";
import StudentLayout from "@/components/student/StudentLayout";
import StudentDashboard from "@/pages/student/StudentDashboard";
import StudentAttendance from "@/pages/student/StudentAttendance";
import StudentFees from "@/pages/student/StudentFees";
import StudentResults from "@/pages/student/StudentResults";
import StudentExams from "@/pages/student/StudentExams";
import StudentDPS from "@/pages/student/StudentDPS";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground font-body">Loading...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/admin/login" replace />;
  return children;
}

function StudentProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground font-body">Loading...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/student/login" replace />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Website */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/success-wall" element={<SuccessWall />} />
          </Route>
          {/* Student Portal */}
          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/student" element={<StudentProtectedRoute><StudentLayout /></StudentProtectedRoute>}>
            <Route index element={<StudentDashboard />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="fees" element={<StudentFees />} />
            <Route path="results" element={<StudentResults />} />
            <Route path="exams" element={<StudentExams />} />
            <Route path="dps" element={<StudentDPS />} />
          </Route>
          {/* Admin Panel */}
          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="courses" element={<Courses />} />
            <Route path="batches" element={<Batches />} />
            <Route path="fees" element={<Fees />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="questions" element={<Questions />} />
            <Route path="exams" element={<Exams />} />
            <Route path="dps" element={<DPSAdmin />} />
            <Route path="alumni" element={<Alumni />} />
            <Route path="leads" element={<Leads />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </AuthProvider>
  );
}

export default App;

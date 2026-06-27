import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ModuleGuard } from "@/components/auth/ModuleGuard";
import { AppLayout } from "@/components/layout/AppLayout";
import Index from "./pages/Index";
import AcademicCalendar from "./pages/AcademicCalendar";
import EditStudent from "./pages/EditStudent";
import Attendance from "./pages/Attendance";
import Marks from "./pages/Marks";
import StudentManagement from "./pages/StudentManagement";
import NotFound from "./pages/NotFound";
import Timetable from "./pages/Timetable";
import Batches from "./pages/Batches";
import Login from "./pages/Login";
import AuthManagement from "./pages/AuthManagement";
import AddStudent from "./pages/AddStudent";
import Results from "./pages/Results";

const queryClient = new QueryClient();

const wrap = (mod: any, page: React.ReactNode, admin = false) => (
  <ProtectedRoute {...(admin ? { requireAdmin: true } : {})}>
    <AppLayout>{mod ? <ModuleGuard module={mod}>{page}</ModuleGuard> : page}</AppLayout>
  </ProtectedRoute>
);

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={wrap("dashboard", <Index />)} />
            <Route path="/academic-calendar" element={wrap("calendar", <AcademicCalendar />)} />
            <Route path="/edit-student/:id" element={wrap("students", <EditStudent />)} />
            <Route path="/attendance" element={wrap("attendance", <Attendance />)} />
            <Route path="/marks" element={wrap("marks", <Marks />)} />
            <Route path="/student-management" element={wrap("students", <StudentManagement />)} />
            <Route path="/timetable" element={wrap("timetable", <Timetable />)} />
            <Route path="/batches" element={wrap("batches", <Batches />)} />
            <Route path="/auth-management" element={wrap(null, <AuthManagement />, true)} />
            <Route path="/results" element={wrap("results", <Results />)} />
            <Route path="/add-student" element={wrap("students", <AddStudent />)} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Toaster />
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;

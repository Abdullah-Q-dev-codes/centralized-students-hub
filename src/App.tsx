import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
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

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Index />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/academic-calendar"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <AcademicCalendar />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/edit-student/:id"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <EditStudent />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/attendance"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Attendance />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/marks"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Marks />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student-management"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <StudentManagement />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/timetable"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Timetable />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/batches"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Batches />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/auth-management"
              element={
                <ProtectedRoute requireAdmin>
                  <AppLayout>
                    <AuthManagement />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/results"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Results />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/add-student"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <AddStudent />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Toaster />
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;

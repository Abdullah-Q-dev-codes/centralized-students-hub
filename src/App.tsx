import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import Index from "./pages/Index";
import AddStudent from "./pages/AddStudent";
import EditStudent from "./pages/EditStudent";
import Attendance from "./pages/Attendance";
import Marks from "./pages/Marks";
import StudentManagement from "./pages/StudentManagement";
import NotFound from "./pages/NotFound";
import Timetable from "./pages/Timetable";
import Batches from "./pages/Batches";

const queryClient = new QueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          <Route
            path="/"
            element={
              <AppLayout>
                <Index />
              </AppLayout>
            }
          />
          <Route
            path="/add-student"
            element={
              <AppLayout>
                <AddStudent />
              </AppLayout>
            }
          />
          <Route
            path="/edit-student/:id"
            element={
              <AppLayout>
                <EditStudent />
              </AppLayout>
            }
          />
          <Route
            path="/attendance"
            element={
              <AppLayout>
                <Attendance />
              </AppLayout>
            }
          />
          <Route
            path="/marks"
            element={
              <AppLayout>
                <Marks />
              </AppLayout>
            }
          />
          <Route
            path="/student-management"
            element={
              <AppLayout>
                <StudentManagement />
              </AppLayout>
            }
          />
          <Route
            path="/timetable"
            element={
              <AppLayout>
                <Timetable />
              </AppLayout>
            }
          />
          <Route
            path="/batches"
            element={
              <AppLayout>
                <Batches />
              </AppLayout>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </Router>
    </QueryClientProvider>
  );
};

export default App;

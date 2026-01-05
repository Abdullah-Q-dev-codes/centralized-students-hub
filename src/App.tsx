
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
        <AppLayout>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/add-student" element={<AddStudent />} />
            <Route path="/edit-student/:id" element={<EditStudent />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/marks" element={<Marks />} />
            <Route path="/student-management" element={<StudentManagement />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/batches" element={<Batches />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppLayout>
        <Toaster />
      </Router>
    </QueryClientProvider>
  );
};

export default App;

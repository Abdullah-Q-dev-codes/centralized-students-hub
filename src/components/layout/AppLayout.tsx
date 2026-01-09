import { ReactNode, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  Clock,
  Layers,
  UserPlus,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Shield,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";

interface AppLayoutProps {
  children: ReactNode;
}

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Batches", icon: Layers, path: "/batches" },
  { label: "Marks", icon: GraduationCap, path: "/marks" },
  { label: "Timetable", icon: Clock, path: "/timetable" },
  { label: "Attendance", icon: Calendar, path: "/attendance" },
  { label: "Students", icon: Users, path: "/student-management" },
  { label: "Add Student", icon: UserPlus, path: "/add-student" },
];

export const AppLayout = ({ children }: AppLayoutProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin, signOut, user } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-4 px-5 py-7 border-b border-border/50",
        isCollapsed && "justify-center px-3"
      )}>
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/25">
          <GraduationCap className="h-6 w-6 text-primary-foreground" />
        </div>
        <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <h1 className="font-bold text-xl text-foreground">EduTrack</h1>
              <p className="text-sm text-muted-foreground">Student Management</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-5 space-y-3 overflow-y-auto">
        <TooltipProvider delayDuration={0}>
          {navItems.map((item) => (
            <Tooltip key={item.path}>
              <TooltipTrigger asChild>
                <NavLink
                  to={item.path}
                  onClick={() => setIsMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-5 px-5 py-5 rounded-2xl text-xl font-semibold transition-all duration-200",
                    "hover:bg-muted/50",
                    isActive(item.path)
                      ? "bg-primary/10 text-primary border border-primary/20 shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                    isCollapsed && "justify-center px-4"
                  )}
                >
                  <item.icon
                    className={cn(
                      "h-7 w-7 shrink-0",
                      isActive(item.path) && "text-primary"
                    )}
                  />
                  <AnimatePresence>
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        className="overflow-hidden whitespace-nowrap"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </NavLink>
              </TooltipTrigger>
              {isCollapsed && (
                <TooltipContent side="right" className="font-medium text-lg">
                  {item.label}
                </TooltipContent>
              )}
            </Tooltip>
          ))}
            {/* Admin Auth Management */}
            {isAdmin && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <NavLink
                    to="/auth-management"
                    onClick={() => setIsMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-5 px-5 py-5 rounded-2xl text-xl font-semibold transition-all duration-200",
                      "hover:bg-muted/50",
                      isActive("/auth-management")
                        ? "bg-primary/10 text-primary border border-primary/20 shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                      isCollapsed && "justify-center px-4"
                    )}
                  >
                    <Shield
                      className={cn(
                        "h-7 w-7 shrink-0",
                        isActive("/auth-management") && "text-primary"
                      )}
                    />
                    <AnimatePresence>
                      {!isCollapsed && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={{ opacity: 0, width: 0 }}
                          className="overflow-hidden whitespace-nowrap"
                        >
                          Auth Management
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </NavLink>
                </TooltipTrigger>
                {isCollapsed && (
                  <TooltipContent side="right" className="font-medium text-lg">
                    Auth Management
                  </TooltipContent>
                )}
              </Tooltip>
            )}
          </TooltipProvider>
        </nav>

        {/* User Info & Logout */}
        <div className="px-4 py-4 border-t border-border/50 space-y-3">
          {user && !isCollapsed && (
            <div className="px-2 py-2 rounded-xl bg-secondary/30">
              <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
              <p className="text-xs text-muted-foreground">{isAdmin ? 'Administrator' : 'User'}</p>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={handleLogout}
            className={cn(
              "w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10",
              isCollapsed && "justify-center px-0"
            )}
          >
            <LogOut className="h-5 w-5" />
            {!isCollapsed && <span>Logout</span>}
          </Button>
        </div>

        {/* Collapse Toggle */}
      <div className="p-3 border-t border-border/50">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={cn(
            "w-full justify-center gap-2 text-muted-foreground hover:text-foreground",
            !isCollapsed && "justify-start"
          )}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Collapse</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex w-full bg-background">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: isCollapsed ? 84 : 288 }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className="hidden lg:flex flex-col border-r border-border/50 bg-card/50 backdrop-blur-xl fixed h-screen z-40"
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="lg:hidden fixed left-0 top-0 h-screen w-80 border-r border-border/50 bg-card z-50"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div
        className={cn(
          "flex-1 flex flex-col min-h-screen transition-all duration-200",
          isCollapsed ? "lg:ml-[84px]" : "lg:ml-[288px]"
        )}
      >
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-18 px-4 border-b border-border/50 bg-card/80 backdrop-blur-xl">
          <Button
            variant="ghost"
            size="lg"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="h-16 w-16 p-0"
          >
            {isMobileOpen ? <X className="h-12 w-12" /> : <Menu className="h-12 w-12" />}
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
              <GraduationCap className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl text-foreground">EduTrack</span>
          </div>
          <div className="w-14" /> {/* Spacer for centering */}
        </header>

        {/* Page Content */}
        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};

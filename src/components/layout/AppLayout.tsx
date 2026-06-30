import { useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  Calendar as CalendarIcon2,
  Clock,
  Layers,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Shield,
  LogOut,
  Sparkles,
  Eye,
  ShieldAlert,
  LockKeyhole,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { LogoutDialog } from "./LogoutDialog";
import { useModuleAccess, ModuleKey } from "@/hooks/useModuleAccess";

interface AppLayoutProps {
  children: ReactNode;
}

const navItems: { label: string; icon: any; path: string; key: ModuleKey }[] = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/", key: "dashboard" },
  { label: "Batches", icon: Layers, path: "/batches", key: "batches" },
  { label: "Attendance", icon: Calendar, path: "/attendance", key: "attendance" },
  { label: "Results", icon: BarChart3, path: "/results", key: "results" },
  { label: "Marks", icon: GraduationCap, path: "/marks", key: "marks" },
  { label: "Timetable", icon: Clock, path: "/timetable", key: "timetable" },
  { label: "Students", icon: Users, path: "/student-management", key: "students" },
  { label: "Calendar", icon: CalendarIcon2, path: "/academic-calendar", key: "calendar" },
];


export const AppLayout = ({ children }: AppLayoutProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isAccessPopupOpen, setIsAccessPopupOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin, signOut, user, loading, userRole } = useAuth();
  const { canAccess, isLoading: isLoadingModuleAccess } = useModuleAccess();
  const visibleNavItems = isLoadingModuleAccess && userRole !== 'admin' ? [] : navItems.filter((i) => canAccess(i.key));


  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const shouldBlockStudentInteraction = (target: EventTarget | null) => {
    if (userRole !== 'student' || !(target instanceof HTMLElement)) return false;

    const safeElement = target.closest(
      '[data-readonly-safe], [data-sidebar], [role="tab"], a[href]'
    );
    if (safeElement) return false;

    const restrictedElement = target.closest(
      'button, [role="button"], input:not([type="search"]):not([data-allow-readonly]), textarea, select, [contenteditable="true"], [role="switch"], [role="checkbox"], [type="checkbox"], [type="radio"], [data-mutate="true"]'
    );

    if (!restrictedElement || !restrictedElement.closest('main')) return false;

    return Boolean(restrictedElement);
  };

  const showStudentAccessPopup = (event: SyntheticEvent<HTMLElement>) => {
    if (!shouldBlockStudentInteraction(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    setIsAccessPopupOpen(true);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo with enhanced design */}
      <div className={cn(
        "flex items-center gap-4 px-5 py-6 border-b border-border/50 relative overflow-hidden",
        isCollapsed && "justify-center px-3"
      )}>
        {/* Decorative glow */}
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-primary/20 rounded-full blur-3xl" />
        
        <motion.div 
          whileHover={{ scale: 1.05, rotate: 5 }}
          transition={{ type: "spring", stiffness: 400 }}
          className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-primary via-primary/80 to-accent flex items-center justify-center shadow-lg shadow-primary/30"
        >
          <GraduationCap className="h-6 w-6 text-primary-foreground" />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-accent rounded-full animate-pulse" />
        </motion.div>
        
        <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <div className="flex items-center gap-1">
                <h1 className="font-bold text-xl gradient-text">EduTrack</h1>
                <Sparkles className="h-4 w-4 text-accent animate-pulse" />
              </div>
              <p className="text-xs text-muted-foreground">Student Management</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation with improved styling */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <TooltipProvider delayDuration={0}>
          {visibleNavItems.map((item, index) => (
            <Tooltip key={item.path}>
              <TooltipTrigger asChild>
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                    <NavLink
                      to={item.path}
                      onClick={() => setIsMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-200 group relative overflow-hidden",
                        isActive(item.path)
                          ? "bg-gradient-to-r from-primary/20 via-primary/10 to-transparent text-primary shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                        isCollapsed && "justify-center px-3"
                      )}
                    >
                      {/* Active indicator */}
                      {isActive(item.path) && (
                        <motion.div 
                          layoutId="activeIndicator"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-primary rounded-r-full"
                        />
                      )}
                      
                      <item.icon
                        className={cn(
                          "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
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
                </motion.div>
              </TooltipTrigger>
              {isCollapsed && (
                <TooltipContent side="right" className="font-medium">
                  {item.label}
                </TooltipContent>
              )}
            </Tooltip>
          ))}
          
          {/* Admin Auth Management - Only show when confirmed admin */}
          {!loading && userRole === 'admin' && (
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: navItems.length * 0.05 }}
                >
                  <NavLink
                    to="/auth-management"
                    onClick={() => setIsMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-4 px-4 py-3.5 rounded-xl text-base font-medium transition-all duration-200 group relative overflow-hidden mt-4 border border-dashed border-primary/30",
                      isActive("/auth-management")
                        ? "bg-primary/15 text-primary shadow-sm border-solid"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                      isCollapsed && "justify-center px-3"
                    )}
                  >
                    {isActive("/auth-management") && (
                      <motion.div 
                        layoutId="activeIndicator"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full"
                      />
                    )}
                    
                    <Shield
                      className={cn(
                        "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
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
                </motion.div>
              </TooltipTrigger>
              {isCollapsed && (
                <TooltipContent side="right" className="font-medium">
                  Auth Management
                </TooltipContent>
              )}
            </Tooltip>
          )}

          {/* User Info & Logout - Below Auth Management */}
          <div className="mt-4 pt-4 border-t border-border/30 space-y-2">
            {user && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (navItems.length + 1) * 0.05 }}
                    className={cn(
                      "px-3 py-3 rounded-xl bg-gradient-to-r from-secondary/50 to-secondary/30 border border-border/50",
                      isCollapsed && "px-2 py-2"
                    )}
                  >
                    <div className={cn(
                      "flex items-center gap-3",
                      isCollapsed && "justify-center"
                    )}>
                      <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                        <span className="text-sm font-bold text-primary">
                          {user.email?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      {!isCollapsed && (
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            {userRole === 'admin' && <Shield className="h-3 w-3 text-primary" />}
                            {userRole === 'admin' ? 'Administrator' : userRole === 'teacher' ? 'Teacher' : 'User'}
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </TooltipTrigger>
                {isCollapsed && (
                  <TooltipContent side="right" className="font-medium">
                    <p>{user.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {userRole === 'admin' ? 'Administrator' : userRole === 'teacher' ? 'Teacher' : 'User'}
                    </p>
                  </TooltipContent>
                )}
              </Tooltip>
            )}
            
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: (navItems.length + 2) * 0.05 }}
                >
                  <Button
                    variant="ghost"
                    onClick={() => setIsLogoutDialogOpen(true)}
                    className={cn(
                      "w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200",
                      isCollapsed && "justify-center px-3"
                    )}
                  >
                    <LogOut className="h-5 w-5" />
                    {!isCollapsed && <span>Logout</span>}
                  </Button>
                </motion.div>
              </TooltipTrigger>
              {isCollapsed && (
                <TooltipContent side="right" className="font-medium">
                  Logout
                </TooltipContent>
              )}
            </Tooltip>
          </div>
        </TooltipProvider>
      </nav>

      {/* Collapse Toggle with improved design */}
      <div className="p-3 border-t border-border/50">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={cn(
            "w-full justify-center gap-2 text-muted-foreground hover:text-foreground hover:bg-muted/50",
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
        animate={{ width: isCollapsed ? 72 : 280 }}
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
              className="lg:hidden fixed left-0 top-0 h-screen w-[88vw] max-w-[360px] border-r border-border/50 bg-card z-50 shadow-2xl shadow-primary/10"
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
          isCollapsed ? "lg:ml-[72px]" : "lg:ml-[280px]"
        )}
      >
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between h-16 px-4 border-b border-border/50 bg-card/80 backdrop-blur-xl">
          <motion.div whileTap={{ scale: 0.92 }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/25 via-primary/15 to-accent/15 border-2 border-primary/40 shadow-xl shadow-primary/15 hover:shadow-2xl hover:shadow-primary/25 hover:from-primary/35 hover:to-accent/25 transition-all duration-300"
            >
              {isMobileOpen ? <X className="h-7 w-7 text-primary" /> : <Menu className="h-7 w-7 text-primary" />}
            </Button>
          </motion.div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md shadow-primary/20">
              <GraduationCap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg gradient-text">EduTrack</span>
          </div>
          <div className="w-12" />
        </header>

        {/* Page Content */}
        <main
          className={cn("flex-1", userRole === 'student' && "student-readonly")}
          onClickCapture={showStudentAccessPopup}
          onPointerDownCapture={showStudentAccessPopup}
          onFocusCapture={showStudentAccessPopup}
          onKeyDownCapture={(event) => {
            if (event.key !== 'Tab' && event.key !== 'Escape' && shouldBlockStudentInteraction(event.target)) {
              showStudentAccessPopup(event);
            }
          }}
          onPasteCapture={(event) => {
            if (shouldBlockStudentInteraction(event.target)) {
              showStudentAccessPopup(event);
            }
          }}
          onDropCapture={(event) => {
            if (shouldBlockStudentInteraction(event.target)) {
              showStudentAccessPopup(event);
            }
          }}
        >
          {userRole === 'student' && (
            <div className="sticky top-0 lg:top-0 z-20 mx-auto w-full">
              <div className="mx-3 mt-3 mb-1 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 via-accent/10 to-primary/15 backdrop-blur-xl px-4 py-2.5 flex items-center gap-3 shadow-lg shadow-primary/10">
                <div className="h-8 w-8 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
                  <Eye className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">View-only mode</p>
                  <p className="text-xs text-muted-foreground truncate">You can browse all data, but editing is restricted to staff.</p>
                </div>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      <LogoutDialog 
        open={isLogoutDialogOpen} 
        onOpenChange={setIsLogoutDialogOpen}
        onConfirm={handleLogout}
      />

      <Dialog open={isAccessPopupOpen} onOpenChange={setIsAccessPopupOpen}>
        <DialogContent className="max-w-[92vw] sm:max-w-md glass-card-premium border-destructive/30 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-[hsl(var(--warning))] to-accent" />
          <DialogHeader className="text-center sm:text-center pt-4">
            <div className="mx-auto mb-4 relative">
              <div className="absolute inset-0 rounded-full bg-destructive/30 blur-2xl animate-pulse-slow" />
              <div className="relative h-20 w-20 rounded-3xl bg-gradient-to-br from-destructive/25 via-[hsl(var(--warning))]/20 to-accent/20 border border-destructive/30 flex items-center justify-center shadow-2xl shadow-destructive/20">
                <ShieldAlert className="h-10 w-10 text-destructive" />
              </div>
            </div>
            <DialogTitle className="text-2xl font-bold text-foreground">Access Restricted</DialogTitle>
            <DialogDescription className="text-base text-muted-foreground leading-relaxed">
              You are signed in with student privileges. You can view academic data, but inserting, updating, or deleting records is protected by administrator access.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-2xl border border-border/50 bg-secondary/40 p-4 flex items-start gap-3">
            <LockKeyhole className="h-5 w-5 text-[hsl(var(--gold))] mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground">
              Please contact an admin or authorized teacher if this action is required.
            </p>
          </div>
          <Button onClick={() => setIsAccessPopupOpen(false)} className="btn-premium h-12 rounded-xl text-primary-foreground font-semibold">
            I Understand
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

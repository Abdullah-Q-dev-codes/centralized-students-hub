import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Trash2,
  Edit2,
  Star,
  Clock,
  PartyPopper,
  Flag,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay, isSameMonth, isToday, setYear, getYear } from "date-fns";

interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_type: string;
  batch_id: string | null;
  created_by: string | null;
  created_at: string;
}

const EVENT_TYPES = [
  { value: "holiday", label: "Holiday", icon: PartyPopper, color: "bg-rose-500", ring: "ring-rose-500/30", text: "text-rose-400", dot: "bg-rose-400" },
  { value: "important", label: "Important Date", icon: Star, color: "bg-amber-500", ring: "ring-amber-500/30", text: "text-amber-400", dot: "bg-amber-400" },
  { value: "deadline", label: "Deadline", icon: Clock, color: "bg-red-500", ring: "ring-red-500/30", text: "text-red-400", dot: "bg-red-400" },
  { value: "event", label: "Event", icon: Flag, color: "bg-sky-500", ring: "ring-sky-500/30", text: "text-sky-400", dot: "bg-sky-400" },
];

const getEventConfig = (type: string) => EVENT_TYPES.find((t) => t.value === type) || EVENT_TYPES[3];

const YEARS = Array.from({ length: 11 }, (_, i) => 2020 + i);
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const AcademicCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteEventId, setDeleteEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({ title: "", description: "", event_type: "event" });
  const { userRole } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canManage = userRole === "admin" || userRole === "teacher";

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["calendar-events", getYear(currentDate)],
    queryFn: async () => {
      const yearStart = `${getYear(currentDate)}-01-01`;
      const yearEnd = `${getYear(currentDate)}-12-31`;
      const { data, error } = await supabase
        .from("calendar_events")
        .select("*")
        .gte("event_date", yearStart)
        .lte("event_date", yearEnd)
        .order("event_date");
      if (error) throw error;
      return data as CalendarEvent[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (event: { title: string; description: string; event_type: string; event_date: string }) => {
      const { error } = await supabase.from("calendar_events").insert(event);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      toast({ title: "Event Created", description: "Calendar event added successfully." });
      setIsEventDialogOpen(false);
      setNewEvent({ title: "", description: "", event_type: "event" });
    },
    onError: () => toast({ title: "Error", description: "Failed to create event.", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; title: string; description: string; event_type: string }) => {
      const { error } = await supabase.from("calendar_events").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      toast({ title: "Event Updated" });
      setEditingEvent(null);
      setIsEventDialogOpen(false);
      setNewEvent({ title: "", description: "", event_type: "event" });
    },
    onError: () => toast({ title: "Error", description: "Failed to update event.", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("calendar_events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar-events"] });
      toast({ title: "Event Deleted" });
      setDeleteEventId(null);
    },
    onError: () => toast({ title: "Error", description: "Failed to delete event.", variant: "destructive" }),
  });

  // Calendar grid
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart); // 0=Sun

  const eventsForDate = (date: Date) =>
    events.filter((e) => isSameDay(new Date(e.event_date), date));

  const selectedDateEvents = selectedDate ? eventsForDate(selectedDate) : [];

  const handleSave = () => {
    if (!newEvent.title.trim() || !selectedDate) return;
    const payload = {
      title: newEvent.title,
      description: newEvent.description,
      event_type: newEvent.event_type,
      event_date: format(selectedDate, "yyyy-MM-dd"),
    };
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const openAddEvent = () => {
    setEditingEvent(null);
    setNewEvent({ title: "", description: "", event_type: "event" });
    setIsEventDialogOpen(true);
  };

  const openEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setNewEvent({ title: event.title, description: event.description || "", event_type: event.event_type });
    setIsEventDialogOpen(true);
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setIsDetailSheetOpen(true);
  };

  const handleYearChange = (year: string) => {
    setCurrentDate(setYear(currentDate, parseInt(year)));
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold gradient-text flex items-center gap-3">
              <CalendarIcon className="h-8 w-8 text-primary" />
              Academic Calendar
            </h1>
            <p className="text-muted-foreground mt-1">Track holidays, events, deadlines & important dates</p>
          </div>
        </motion.div>

        {/* Legend */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-3"
        >
          {EVENT_TYPES.map((t) => (
            <div key={t.value} className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-card text-sm">
              <span className={cn("w-2.5 h-2.5 rounded-full", t.dot)} />
              <span className="text-muted-foreground">{t.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-card text-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-primary/30" />
            <span className="text-muted-foreground">Today</span>
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="glass-card-premium rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="h-9 w-9">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Select value={String(currentDate.getMonth())} onValueChange={(v) => setCurrentDate(new Date(getYear(currentDate), parseInt(v), 1))}>
              <SelectTrigger className="w-36 bg-secondary/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m, i) => (
                  <SelectItem key={m} value={String(i)}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="h-9 w-9">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <Select value={String(getYear(currentDate))} onValueChange={handleYearChange}>
              <SelectTrigger className="w-28 bg-secondary/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())} className="text-primary border-primary/30 hover:bg-primary/10">
              Today
            </Button>
          </div>
        </motion.div>

        {/* Calendar Grid */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="glass-card-premium rounded-2xl overflow-hidden"
        >
          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-border/30">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {d}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7">
            {/* Empty cells for start offset */}
            {Array.from({ length: startDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[80px] md:min-h-[100px] border-b border-r border-border/10 bg-secondary/10" />
            ))}

            {daysInMonth.map((day) => {
              const dayEvents = eventsForDate(day);
              const isCurrentDay = isToday(day);
              const isSelected = selectedDate && isSameDay(day, selectedDate);

              return (
                <motion.div
                  key={day.toISOString()}
                  whileHover={{ backgroundColor: "hsl(var(--secondary) / 0.3)" }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleDateClick(day)}
                  className={cn(
                    "min-h-[80px] md:min-h-[100px] border-b border-r border-border/10 p-1.5 md:p-2 cursor-pointer transition-colors relative group",
                    isSelected && "bg-primary/5 ring-1 ring-inset ring-primary/30"
                  )}
                >
                  {/* Day number */}
                  <div className={cn(
                    "w-7 h-7 md:w-8 md:h-8 flex items-center justify-center rounded-full text-sm font-medium transition-all",
                    isCurrentDay && "bg-primary text-primary-foreground shadow-lg shadow-primary/40 ring-2 ring-primary/30",
                    !isCurrentDay && "text-foreground group-hover:bg-muted/50"
                  )}>
                    {format(day, "d")}
                  </div>

                  {/* Event dots */}
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 3).map((event) => {
                      const config = getEventConfig(event.event_type);
                      return (
                        <div
                          key={event.id}
                          className={cn(
                            "text-[10px] md:text-xs px-1.5 py-0.5 rounded-md truncate font-medium",
                            config.color, "text-white/90"
                          )}
                          title={event.title}
                        >
                          <span className="hidden md:inline">{event.title}</span>
                          <span className="md:hidden">•</span>
                        </div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <span className="text-[10px] text-muted-foreground pl-1">+{dayEvents.length - 3} more</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Upcoming Events Summary */}
        {events.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card-premium rounded-2xl p-5"
          >
            <h3 className="text-lg font-semibold text-foreground mb-3">Upcoming Events</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {events
                .filter((e) => new Date(e.event_date) >= new Date(new Date().toDateString()))
                .slice(0, 8)
                .map((event) => {
                  const config = getEventConfig(event.event_type);
                  const EventIcon = config.icon;
                  return (
                    <div key={event.id} className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-secondary/30 transition-colors">
                      <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", config.color, "bg-opacity-20")}>
                        <EventIcon className={cn("h-4 w-4", config.text)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{event.title}</p>
                        <p className="text-xs text-muted-foreground">{format(new Date(event.event_date), "MMM dd, yyyy")} · {config.label}</p>
                      </div>
                    </div>
                  );
                })}
              {events.filter((e) => new Date(e.event_date) >= new Date(new Date().toDateString())).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No upcoming events</p>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Date Detail Sheet */}
      <AnimatePresence>
        {isDetailSheetOpen && selectedDate && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailSheetOpen(false)}
              className="fixed inset-0 bg-background/60 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-card border-l border-border/50 z-50 flex flex-col shadow-2xl"
            >
              {/* Sheet header */}
              <div className="p-5 border-b border-border/30 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {format(selectedDate, "MMMM d, yyyy")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {format(selectedDate, "EEEE")}
                    {isToday(selectedDate) && <span className="ml-2 text-primary font-medium">· Today</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {canManage && (
                    <Button size="icon" variant="ghost" onClick={openAddEvent} className="text-primary hover:bg-primary/10">
                      <Plus className="h-5 w-5" />
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" onClick={() => setIsDetailSheetOpen(false)}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Events list */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {selectedDateEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <CalendarIcon className="h-12 w-12 text-muted-foreground/30 mb-3" />
                    <p className="text-muted-foreground">No events on this day</p>
                    {canManage && (
                      <Button size="sm" variant="outline" onClick={openAddEvent} className="mt-3 border-primary/30 text-primary hover:bg-primary/10">
                        <Plus className="h-4 w-4 mr-1" /> Add Event
                      </Button>
                    )}
                  </div>
                ) : (
                  selectedDateEvents.map((event) => {
                    const config = getEventConfig(event.event_type);
                    const EventIcon = config.icon;
                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn("rounded-xl border border-border/30 p-4 relative overflow-hidden", `ring-1 ${config.ring}`)}
                      >
                        {/* Accent stripe */}
                        <div className={cn("absolute left-0 top-0 bottom-0 w-1", config.color)} />
                        
                        <div className="pl-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              <EventIcon className={cn("h-4 w-4 shrink-0", config.text)} />
                              <span className={cn("text-xs font-semibold uppercase tracking-wider", config.text)}>
                                {config.label}
                              </span>
                            </div>
                            {canManage && (
                              <div className="flex items-center gap-1">
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => openEditEvent(event)}>
                                  <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => setDeleteEventId(event.id)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </div>
                          <h3 className="text-base font-semibold text-foreground mt-2">{event.title}</h3>
                          {event.description && (
                            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{event.description}</p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Add/Edit Event Dialog */}
      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "Add Event"}</DialogTitle>
            <DialogDescription>
              {selectedDate && format(selectedDate, "MMMM d, yyyy")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Event Type</Label>
              <Select value={newEvent.event_type} onValueChange={(v) => setNewEvent({ ...newEvent, event_type: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      <div className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full", t.dot)} />
                        {t.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                placeholder="Event title"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Optional description..."
                value={newEvent.description}
                onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEventDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!newEvent.title.trim() || createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingEvent ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteEventId} onOpenChange={() => setDeleteEventId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Event</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteEventId && deleteMutation.mutate(deleteEventId)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AcademicCalendar;

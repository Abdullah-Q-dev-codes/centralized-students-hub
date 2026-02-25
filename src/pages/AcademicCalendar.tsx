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
  Sparkles,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay, isToday, setYear, getYear, isSaturday, isSunday } from "date-fns";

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
  { value: "holiday", label: "Holiday", icon: Sun, color: "bg-emerald-500", ring: "ring-emerald-500/30", text: "text-emerald-400", dot: "bg-emerald-500", bgLight: "bg-emerald-500/10", border: "border-emerald-500/30" },
  { value: "important", label: "Important", icon: Star, color: "bg-amber-500", ring: "ring-amber-500/30", text: "text-amber-400", dot: "bg-amber-500", bgLight: "bg-amber-500/10", border: "border-amber-500/30" },
  { value: "deadline", label: "Deadline", icon: Clock, color: "bg-rose-500", ring: "ring-rose-500/30", text: "text-rose-400", dot: "bg-rose-500", bgLight: "bg-rose-500/10", border: "border-rose-500/30" },
  { value: "event", label: "Event", icon: Flag, color: "bg-violet-500", ring: "ring-violet-500/30", text: "text-violet-400", dot: "bg-violet-500", bgLight: "bg-violet-500/10", border: "border-violet-500/30" },
];

const getEventConfig = (type: string) => EVENT_TYPES.find((t) => t.value === type) || EVENT_TYPES[3];

const YEARS = Array.from({ length: 11 }, (_, i) => 2020 + i);
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Indian Government Holidays (common across years)
const getIndianHolidays = (year: number): { date: string; title: string }[] => [
  { date: `${year}-01-01`, title: "New Year's Day" },
  { date: `${year}-01-14`, title: "Makar Sankranti / Pongal" },
  { date: `${year}-01-26`, title: "Republic Day" },
  { date: `${year}-03-08`, title: "Maha Shivaratri" },
  { date: `${year}-03-14`, title: "Holi" },
  { date: `${year}-03-29`, title: "Good Friday" },
  { date: `${year}-03-31`, title: "Eid-ul-Fitr" },
  { date: `${year}-04-06`, title: "Ugadi / Gudi Padwa" },
  { date: `${year}-04-10`, title: "Ram Navami" },
  { date: `${year}-04-14`, title: "Dr. Ambedkar Jayanti" },
  { date: `${year}-04-17`, title: "Mahavir Jayanti" },
  { date: `${year}-05-01`, title: "May Day / Labour Day" },
  { date: `${year}-05-12`, title: "Buddha Purnima" },
  { date: `${year}-06-07`, title: "Eid-ul-Adha (Bakrid)" },
  { date: `${year}-07-06`, title: "Muharram" },
  { date: `${year}-07-17`, title: "Rath Yatra" },
  { date: `${year}-08-15`, title: "Independence Day" },
  { date: `${year}-08-16`, title: "Janmashtami" },
  { date: `${year}-08-27`, title: "Onam" },
  { date: `${year}-09-05`, title: "Teachers' Day" },
  { date: `${year}-09-07`, title: "Milad-un-Nabi" },
  { date: `${year}-09-16`, title: "Ganesh Chaturthi" },
  { date: `${year}-10-02`, title: "Gandhi Jayanti" },
  { date: `${year}-10-02`, title: "Maha Navami" },
  { date: `${year}-10-03`, title: "Dussehra (Vijayadashami)" },
  { date: `${year}-10-20`, title: "Diwali" },
  { date: `${year}-10-21`, title: "Diwali (Day 2)" },
  { date: `${year}-10-23`, title: "Bhai Dooj" },
  { date: `${year}-11-01`, title: "Chhath Puja" },
  { date: `${year}-11-05`, title: "Guru Nanak Jayanti" },
  { date: `${year}-11-15`, title: "Guru Nanak Jayanti" },
  { date: `${year}-12-25`, title: "Christmas" },
];

const AcademicCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteEventId, setDeleteEventId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({ title: "", description: "", event_type: "event" });
  const { userRole } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canManage = userRole === "admin" || userRole === "teacher";

  const currentYear = getYear(currentDate);
  const indianHolidays = useMemo(() => getIndianHolidays(currentYear), [currentYear]);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["calendar-events", currentYear],
    queryFn: async () => {
      const yearStart = `${currentYear}-01-01`;
      const yearEnd = `${currentYear}-12-31`;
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
      toast({ title: "✨ Event Created", description: "Calendar event added successfully." });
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
      toast({ title: "✅ Event Updated" });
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
      toast({ title: "🗑️ Event Deleted" });
      setDeleteEventId(null);
    },
    onError: () => toast({ title: "Error", description: "Failed to delete event.", variant: "destructive" }),
  });

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);

  const eventsForDate = (date: Date) =>
    events.filter((e) => isSameDay(new Date(e.event_date), date));

  const getHolidaysForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return indianHolidays.filter(h => h.date === dateStr);
  };

  const isWeekend = (date: Date) => isSaturday(date) || isSunday(date);

  const selectedDateEvents = selectedDate ? eventsForDate(selectedDate) : [];
  const selectedDateHolidays = selectedDate ? getHolidaysForDate(selectedDate) : [];
  const selectedIsWeekend = selectedDate ? isWeekend(selectedDate) : false;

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
  };

  const handleYearChange = (year: string) => {
    setCurrentDate(setYear(currentDate, parseInt(year)));
  };

  // Count events by type for the month
  const monthStats = useMemo(() => {
    const monthEvents = events.filter(e => {
      const d = new Date(e.event_date);
      return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
    });
    return {
      holidays: monthEvents.filter(e => e.event_type === 'holiday').length,
      events: monthEvents.filter(e => e.event_type === 'event').length,
      deadlines: monthEvents.filter(e => e.event_type === 'deadline').length,
      important: monthEvents.filter(e => e.event_type === 'important').length,
      total: monthEvents.length,
    };
  }, [events, currentDate]);

  return (
    <div className="min-h-screen bg-background p-3 md:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="inline-flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/10">
              <CalendarIcon className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold gradient-text">
              Academic Calendar
            </h1>
          </div>
          <p className="text-muted-foreground text-sm">
            {format(currentDate, "MMMM yyyy")} · {monthStats.total} events this month
          </p>
        </motion.div>

        {/* Legend Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap justify-center gap-2"
        >
          {EVENT_TYPES.map((t) => (
            <div key={t.value} className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border", t.border, t.bgLight)}>
              <span className={cn("w-2 h-2 rounded-full", t.dot)} />
              <span className={t.text}>{t.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-primary/30 bg-primary/10">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-primary">Today</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-emerald-500/30 bg-emerald-500/10">
            <span className="w-2 h-2 rounded-full bg-emerald-500/60" />
            <span className="text-emerald-400">Weekend</span>
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="glass-card-premium rounded-2xl p-3 flex items-center justify-between gap-2"
        >
          <Button variant="ghost" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="h-9 w-9 shrink-0">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-2">
            <Select value={String(currentDate.getMonth())} onValueChange={(v) => setCurrentDate(new Date(currentYear, parseInt(v), 1))}>
              <SelectTrigger className="w-28 md:w-36 bg-secondary/50 border-border/50 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m, i) => (
                  <SelectItem key={m} value={String(i)}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(currentYear)} onValueChange={handleYearChange}>
              <SelectTrigger className="w-20 md:w-24 bg-secondary/50 border-border/50 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())} className="text-primary border-primary/30 hover:bg-primary/10 h-9 hidden sm:flex">
              Today
            </Button>
          </div>

          <Button variant="ghost" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="h-9 w-9 shrink-0">
            <ChevronRight className="h-5 w-5" />
          </Button>
        </motion.div>

        {/* Main Content: Calendar + Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Calendar Grid */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 glass-card-premium rounded-2xl overflow-hidden"
          >
            {/* Weekday headers */}
            <div className="grid grid-cols-7 bg-secondary/30">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
                <div key={d} className={cn(
                  "py-2.5 text-center text-xs font-bold uppercase tracking-widest",
                  (i === 0 || i === 6) ? "text-emerald-400" : "text-muted-foreground"
                )}>
                  {d}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7">
              {Array.from({ length: startDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[72px] md:min-h-[90px] border-b border-r border-border/10 bg-secondary/5" />
              ))}

              {daysInMonth.map((day) => {
                const dayEvents = eventsForDate(day);
                const dayHolidays = getHolidaysForDate(day);
                const isCurrentDay = isToday(day);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const weekend = isWeekend(day);
                const hasHoliday = dayEvents.some(e => e.event_type === 'holiday') || dayHolidays.length > 0;

                return (
                  <motion.div
                    key={day.toISOString()}
                    whileHover={{ backgroundColor: "hsl(var(--secondary) / 0.4)" }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleDateClick(day)}
                    className={cn(
                      "min-h-[72px] md:min-h-[90px] border-b border-r border-border/10 p-1 md:p-1.5 cursor-pointer transition-all relative group",
                      isSelected && "bg-primary/10 ring-2 ring-inset ring-primary/40",
                      weekend && !isSelected && "bg-emerald-500/[0.03]",
                      hasHoliday && !isSelected && "bg-emerald-500/[0.06]"
                    )}
                  >
                    {/* Day number */}
                    <div className={cn(
                      "w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-full text-xs md:text-sm font-semibold transition-all mx-auto md:mx-0",
                      isCurrentDay && "bg-primary text-primary-foreground shadow-lg shadow-primary/50 ring-2 ring-primary/30",
                      !isCurrentDay && weekend && "text-emerald-400",
                      !isCurrentDay && !weekend && "text-foreground",
                    )}>
                      {format(day, "d")}
                    </div>

                    {/* Event indicators */}
                    <div className="mt-0.5 space-y-0.5">
                      {/* Show holiday names from Indian calendar */}
                      {dayHolidays.slice(0, 1).map((h, i) => (
                        <div key={i} className="text-[8px] md:text-[10px] px-1 py-0 rounded bg-emerald-500/20 text-emerald-400 truncate font-medium">
                          <span className="hidden md:inline">{h.title}</span>
                          <span className="md:hidden">🏖</span>
                        </div>
                      ))}
                      {dayEvents.slice(0, 2).map((event) => {
                        const config = getEventConfig(event.event_type);
                        return (
                          <div
                            key={event.id}
                            className={cn(
                              "text-[8px] md:text-[10px] px-1 py-0 rounded truncate font-medium",
                              config.color, "text-white/90"
                            )}
                          >
                            <span className="hidden md:inline">{event.title}</span>
                            <span className="md:hidden">•</span>
                          </div>
                        );
                      })}
                      {(dayEvents.length + dayHolidays.length) > 3 && (
                        <span className="text-[8px] text-muted-foreground pl-0.5">+{dayEvents.length + dayHolidays.length - 3}</span>
                      )}
                    </div>

                    {/* Weekend dot */}
                    {weekend && !hasHoliday && dayEvents.length === 0 && (
                      <div className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          {/* Right Panel: Selected Date Detail */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 }}
            className="glass-card-premium rounded-2xl flex flex-col overflow-hidden"
          >
            {selectedDate ? (
              <>
                {/* Date Header */}
                <div className="p-4 border-b border-border/20 text-center bg-gradient-to-b from-secondary/30 to-transparent">
                  <p className="text-4xl font-black text-foreground">{format(selectedDate, "d")}</p>
                  <p className="text-lg font-semibold text-foreground">{format(selectedDate, "EEEE")}</p>
                  <p className="text-sm text-muted-foreground">{format(selectedDate, "MMMM yyyy")}</p>
                  {isToday(selectedDate) && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs font-bold">Today</span>
                  )}
                  {selectedIsWeekend && (
                    <span className="inline-block mt-1 ml-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">Weekend</span>
                  )}
                </div>

                {/* Events on this date */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {/* Indian holidays */}
                  {selectedDateHolidays.map((h, i) => (
                    <motion.div
                      key={`holiday-${i}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Sun className="h-4 w-4 text-emerald-400" />
                        <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">National Holiday</span>
                      </div>
                      <p className="text-sm font-semibold text-foreground">{h.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Government holiday — India</p>
                    </motion.div>
                  ))}

                  {/* Weekend notice */}
                  {selectedIsWeekend && selectedDateHolidays.length === 0 && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-center">
                      <Sun className="h-5 w-5 text-emerald-400 mx-auto mb-1" />
                      <p className="text-sm text-emerald-400 font-medium">Weekend Off</p>
                    </div>
                  )}

                  {/* Custom events */}
                  {selectedDateEvents.map((event) => {
                    const config = getEventConfig(event.event_type);
                    const EventIcon = config.icon;
                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn("rounded-xl border p-3 relative overflow-hidden", config.border, config.bgLight)}
                      >
                        <div className={cn("absolute left-0 top-0 bottom-0 w-1 rounded-l-xl", config.color)} />
                        <div className="pl-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <EventIcon className={cn("h-3.5 w-3.5", config.text)} />
                              <span className={cn("text-[10px] font-bold uppercase tracking-wider", config.text)}>{config.label}</span>
                            </div>
                            {canManage && (
                              <div className="flex items-center gap-0.5">
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={() => openEditEvent(event)}>
                                  <Edit2 className="h-3 w-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => setDeleteEventId(event.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-foreground mt-1">{event.title}</p>
                          {event.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{event.description}</p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}

                  {selectedDateEvents.length === 0 && selectedDateHolidays.length === 0 && !selectedIsWeekend && (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Sparkles className="h-10 w-10 text-muted-foreground/20 mb-2" />
                      <p className="text-sm text-muted-foreground">No events on this day</p>
                    </div>
                  )}
                </div>

                {/* Add Event CTA - centered rectangle */}
                {canManage && (
                  <div className="p-4 border-t border-border/20">
                    <Button
                      onClick={openAddEvent}
                      className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-primary-foreground font-semibold rounded-xl h-11 gap-2"
                    >
                      <Plus className="h-4 w-4" />
                      Add Event on {format(selectedDate, "MMM d")}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 3 }}
                >
                  <CalendarIcon className="h-14 w-14 text-muted-foreground/20 mb-3" />
                </motion.div>
                <p className="text-foreground font-semibold">Select a Date</p>
                <p className="text-sm text-muted-foreground mt-1">Tap any date to see events, holidays & more</p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Upcoming Events */}
        {events.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card-premium rounded-2xl p-5"
          >
            <h3 className="text-lg font-bold text-foreground mb-3 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Upcoming Events
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {events
                .filter((e) => new Date(e.event_date) >= new Date(new Date().toDateString()))
                .slice(0, 9)
                .map((event) => {
                  const config = getEventConfig(event.event_type);
                  const EventIcon = config.icon;
                  return (
                    <motion.div
                      key={event.id}
                      whileHover={{ scale: 1.01 }}
                      className={cn("flex items-center gap-3 py-2 px-3 rounded-xl border cursor-pointer transition-colors", config.border, config.bgLight)}
                      onClick={() => {
                        setSelectedDate(new Date(event.event_date));
                      }}
                    >
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", config.color)}>
                        <EventIcon className="h-4 w-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{event.title}</p>
                        <p className="text-[10px] text-muted-foreground">{format(new Date(event.event_date), "MMM dd")} · {config.label}</p>
                      </div>
                    </motion.div>
                  );
                })}
            </div>
            {events.filter((e) => new Date(e.event_date) >= new Date(new Date().toDateString())).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No upcoming events</p>
            )}
          </motion.div>
        )}
      </div>

      {/* Add/Edit Event Dialog */}
      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent className="sm:max-w-md glass-card-premium border-border/50">
          <DialogHeader className="text-center">
            <DialogTitle className="text-xl font-bold">
              {editingEvent ? "✏️ Edit Event" : "✨ New Event"}
            </DialogTitle>
            <DialogDescription>
              {selectedDate && format(selectedDate, "EEEE, MMMM d, yyyy")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Event Type</Label>
              <Select value={newEvent.event_type} onValueChange={(v) => setNewEvent({ ...newEvent, event_type: v })}>
                <SelectTrigger className="bg-secondary/50 border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      <div className="flex items-center gap-2">
                        <span className={cn("w-2.5 h-2.5 rounded-full", t.dot)} />
                        {t.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Title *</Label>
              <Input
                placeholder="e.g. Annual Day, Exam Week..."
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                className="bg-secondary/50 border-border/50"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</Label>
              <Textarea
                placeholder="Optional details about this event..."
                value={newEvent.description}
                onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                rows={3}
                className="bg-secondary/50 border-border/50"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsEventDialogOpen(false)} className="flex-1">Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={!newEvent.title.trim() || createMutation.isPending || updateMutation.isPending}
              className="flex-1 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
            >
              {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingEvent ? "Update Event" : "Create Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteEventId} onOpenChange={() => setDeleteEventId(null)}>
        <AlertDialogContent className="glass-card-premium border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>🗑️ Delete Event</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone. The event will be permanently removed.</AlertDialogDescription>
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

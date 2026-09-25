import { useState, useEffect } from "react";
import { useBatchSubjects } from "@/hooks/useBatchSubjects";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Save, Clock, ArrowLeft, Plus, Minus, Edit2, Check, X, 
  Bell, BookOpen, FileText, ClipboardList, AlertTriangle, 
  Calendar, Trash2, CheckCircle, GraduationCap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { BatchSelector } from "@/components/BatchSelector";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

interface TimeSlot {
  id: number;
  time: string;
}

interface TimetableDay {
  id: number;
  name: string;
}

interface TimetableEntry {
  dayId: number;
  slotId: number;
  subject: string;
}

interface ClassNotice {
  id: string;
  batch_id: string;
  notice_type: string;
  title: string;
  description: string | null;
  due_date: string | null;
  subject_name: string | null;
  is_completed: boolean;
  priority: string;
  created_at: string;
}

const noticeTypeConfig: Record<string, { icon: React.ReactNode; color: string; bgColor: string }> = {
  exam: { icon: <GraduationCap className="h-4 w-4" />, color: "text-red-600", bgColor: "bg-red-100" },
  homework: { icon: <BookOpen className="h-4 w-4" />, color: "text-blue-600", bgColor: "bg-blue-100" },
  test: { icon: <FileText className="h-4 w-4" />, color: "text-orange-600", bgColor: "bg-orange-100" },
  task: { icon: <ClipboardList className="h-4 w-4" />, color: "text-purple-600", bgColor: "bg-purple-100" },
  assignment: { icon: <FileText className="h-4 w-4" />, color: "text-green-600", bgColor: "bg-green-100" },
  notice: { icon: <Bell className="h-4 w-4" />, color: "text-yellow-600", bgColor: "bg-yellow-100" },
  reminder: { icon: <AlertTriangle className="h-4 w-4" />, color: "text-pink-600", bgColor: "bg-pink-100" },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low: { label: "Low", color: "bg-slate-500" },
  medium: { label: "Medium", color: "bg-yellow-500" },
  high: { label: "High", color: "bg-red-500" },
};

const Timetable = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [timetableData, setTimetableData] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState<string>("");
  const { data: batchSubjects } = useBatchSubjects(selectedBatchId);
  const [activeTab, setActiveTab] = useState("timetable");

  // Editable time slots and days
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([
    { id: 1, time: "9:00 - 10:00" },
    { id: 2, time: "10:00 - 11:00" },
    { id: 3, time: "11:15 - 12:15" },
    { id: 4, time: "1:15 - 2:15" },
    { id: 5, time: "2:15 - 3:15" },
  ]);

  const [days, setDays] = useState<TimetableDay[]>([
    { id: 1, name: "Day 1" },
    { id: 2, name: "Day 2" },
    { id: 3, name: "Day 3" },
    { id: 4, name: "Day 4" },
    { id: 5, name: "Day 5" },
    { id: 6, name: "Day 6" },
  ]);

  // Edit mode states
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [tempSlotValue, setTempSlotValue] = useState("");
  const [tempDayValue, setTempDayValue] = useState("");

  // Notice states
  const [isAddNoticeOpen, setIsAddNoticeOpen] = useState(false);
  const [isDeleteNoticeOpen, setIsDeleteNoticeOpen] = useState(false);
  const [noticeToDelete, setNoticeToDelete] = useState<ClassNotice | null>(null);
  const [newNotice, setNewNotice] = useState({
    notice_type: "notice",
    title: "",
    description: "",
    due_date: "",
    subject_name: "",
    priority: "medium",
  });

  // Fetch notices
  const { data: notices, refetch: refetchNotices } = useQuery({
    queryKey: ['class-notices', selectedBatchId],
    queryFn: async () => {
      if (!selectedBatchId) return [];
      const { data, error } = await supabase
        .from('class_notices')
        .select('*')
        .eq('batch_id', selectedBatchId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as ClassNotice[];
    },
    enabled: !!selectedBatchId,
  });

  // Load timetable data from Supabase for selected batch
  useEffect(() => {
    if (!selectedBatchId) return;
    
    const fetchTimetable = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('timetable')
          .select('day_id, slot_id, subject')
          .eq('batch_id', selectedBatchId);

        if (error) throw error;

        if (data && data.length > 0) {
          const formattedData = data.map(entry => ({
            dayId: entry.day_id,
            slotId: entry.slot_id,
            subject: entry.subject,
          }));
          setTimetableData(formattedData);
        } else {
          initializeEmptyTimetable();
        }
      } catch (error) {
        console.error('Error fetching timetable:', error);
        toast({
          title: "Error",
          description: "Failed to load timetable data",
          variant: "destructive",
        });
        initializeEmptyTimetable();
      } finally {
        setIsLoading(false);
      }
    };

    fetchTimetable();
  }, [selectedBatchId]); // eslint-disable-line react-hooks/exhaustive-deps

  const initializeEmptyTimetable = () => {
    const initialData: TimetableEntry[] = [];
    days.forEach(day => {
      timeSlots.forEach(slot => {
        initialData.push({
          dayId: day.id,
          slotId: slot.id,
          subject: '',
        });
      });
    });
    setTimetableData(initialData);
  };

  // Handle input change for a subject
  const handleSubjectChange = (dayId: number, slotId: number, value: string) => {
    setTimetableData(prev => 
      prev.map(entry => 
        entry.dayId === dayId && entry.slotId === slotId 
          ? { ...entry, subject: value } 
          : entry
      )
    );
  };

  // Get the subject for a specific day and time slot
  const getSubject = (dayId: number, slotId: number): string => {
    const entry = timetableData.find(
      e => e.dayId === dayId && e.slotId === slotId
    );
    return entry ? entry.subject : '';
  };

  // Save timetable to Supabase
  const saveTimetable = async () => {
    if (!selectedBatchId) return;
    
    try {
      const { error: deleteError } = await supabase
        .from('timetable')
        .delete()
        .eq('batch_id', selectedBatchId);
      
      if (deleteError) throw deleteError;

      const dataToInsert = timetableData.map(entry => ({
        day_id: entry.dayId,
        slot_id: entry.slotId,
        subject: entry.subject,
        batch_id: selectedBatchId,
      }));

      const { error: insertError } = await supabase
        .from('timetable')
        .insert(dataToInsert);

      if (insertError) throw insertError;

      toast({
        title: "Success",
        description: `Timetable for ${selectedBatchName} saved successfully`,
      });
    } catch (error) {
      console.error('Error saving timetable:', error);
      toast({
        title: "Error",
        description: "Failed to save timetable",
        variant: "destructive",
      });
    }
  };

  // Period management
  const addPeriod = () => {
    const newId = Math.max(...timeSlots.map(s => s.id)) + 1;
    const lastSlot = timeSlots[timeSlots.length - 1];
    const timeParts = lastSlot.time.split(' - ');
    const endTime = timeParts[1];
    const newEndHour = parseInt(endTime.split(':')[0]) + 1;
    const newTime = `${endTime} - ${newEndHour}:${endTime.split(':')[1]}`;
    
    setTimeSlots([...timeSlots, { id: newId, time: newTime }]);
    
    // Add entries for new slot
    const newEntries: TimetableEntry[] = [];
    days.forEach(day => {
      newEntries.push({ dayId: day.id, slotId: newId, subject: '' });
    });
    setTimetableData(prev => [...prev, ...newEntries]);
  };

  const removePeriod = () => {
    if (timeSlots.length <= 1) return;
    const lastSlot = timeSlots[timeSlots.length - 1];
    setTimeSlots(timeSlots.slice(0, -1));
    setTimetableData(prev => prev.filter(e => e.slotId !== lastSlot.id));
  };

  const addDay = () => {
    const newId = Math.max(...days.map(d => d.id)) + 1;
    setDays([...days, { id: newId, name: `Day ${newId}` }]);
    
    // Add entries for new day
    const newEntries: TimetableEntry[] = [];
    timeSlots.forEach(slot => {
      newEntries.push({ dayId: newId, slotId: slot.id, subject: '' });
    });
    setTimetableData(prev => [...prev, ...newEntries]);
  };

  const removeDay = () => {
    if (days.length <= 1) return;
    const lastDay = days[days.length - 1];
    setDays(days.slice(0, -1));
    setTimetableData(prev => prev.filter(e => e.dayId !== lastDay.id));
  };

  const startEditSlot = (slot: TimeSlot) => {
    setEditingSlot(slot.id);
    setTempSlotValue(slot.time);
  };

  const saveSlotEdit = (slotId: number) => {
    setTimeSlots(prev => prev.map(s => s.id === slotId ? { ...s, time: tempSlotValue } : s));
    setEditingSlot(null);
  };

  const startEditDay = (day: TimetableDay) => {
    setEditingDay(day.id);
    setTempDayValue(day.name);
  };

  const saveDayEdit = (dayId: number) => {
    setDays(prev => prev.map(d => d.id === dayId ? { ...d, name: tempDayValue } : d));
    setEditingDay(null);
  };

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setTimetableData([]);
  };

  // Notice mutations
  const addNoticeMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('class_notices')
        .insert({
          batch_id: selectedBatchId,
          notice_type: newNotice.notice_type,
          title: newNotice.title,
          description: newNotice.description || null,
          due_date: newNotice.due_date || null,
          subject_name: newNotice.subject_name || null,
          priority: newNotice.priority,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Notice added successfully" });
      setIsAddNoticeOpen(false);
      setNewNotice({ notice_type: "notice", title: "", description: "", due_date: "", subject_name: "", priority: "medium" });
      refetchNotices();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add notice", variant: "destructive" });
    },
  });

  const toggleNoticeMutation = useMutation({
    mutationFn: async ({ id, is_completed }: { id: string; is_completed: boolean }) => {
      const { error } = await supabase
        .from('class_notices')
        .update({ is_completed })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      refetchNotices();
    },
  });

  const deleteNoticeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('class_notices')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Notice deleted" });
      setIsDeleteNoticeOpen(false);
      setNoticeToDelete(null);
      refetchNotices();
    },
  });

  // Show batch selector if no batch selected
  if (!selectedBatchId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <div className="container py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="space-y-8">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 text-primary-foreground mb-4">
                  <Clock className="h-8 w-8" />
                </div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/60 bg-clip-text text-transparent">
                  Timetable Management
                </h1>
                <p className="text-muted-foreground mt-2 text-lg">Select a batch to manage schedules and notices</p>
              </div>
              <BatchSelector 
                onSelectBatch={handleSelectBatch}
                title="Select Batch"
                description="Choose a batch to view and edit timetable"
              />
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setSelectedBatchId(null)}
                  aria-label="Back to batch list"
                  className="rounded-xl"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                    {selectedBatchName}
                  </h1>
                  <p className="text-muted-foreground">Manage timetable and class notifications</p>
                </div>
              </div>
              <Badge variant="secondary" className="text-sm px-4 py-2">
                <Clock className="h-4 w-4 mr-2" />
                {timeSlots.length} Periods • {days.length} Days
              </Badge>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-2 lg:w-auto lg:inline-grid bg-muted/50 p-1 rounded-xl">
                <TabsTrigger value="timetable" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                  <Clock className="h-4 w-4" />
                  Timetable
                </TabsTrigger>
                <TabsTrigger value="notices" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                  <Bell className="h-4 w-4" />
                  Class Status
                  {notices && notices.filter(n => !n.is_completed).length > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-xs">
                      {notices.filter(n => !n.is_completed).length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* Timetable Tab */}
              <TabsContent value="timetable" className="space-y-4">
                {/* Period & Day Controls */}
                <Card className="border-0 shadow-lg bg-gradient-to-r from-card to-card/80">
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-muted-foreground">Periods:</span>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" aria-label="Remove a period" onClick={removePeriod} disabled={timeSlots.length <= 1}>
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-8 text-center font-semibold">{timeSlots.length}</span>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" aria-label="Add a period" onClick={addPeriod}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        <Separator orientation="vertical" className="h-8" />
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-muted-foreground">Days:</span>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" aria-label="Remove a day" onClick={removeDay} disabled={days.length <= 1}>
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="w-8 text-center font-semibold">{days.length}</span>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-lg" aria-label="Add a day" onClick={addDay}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <Button onClick={saveTimetable} className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-md">
                        <Save className="h-4 w-4" />
                        Save Timetable
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Timetable Grid */}
                <Card className="border-0 shadow-lg overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-muted/50 to-muted/30 pb-4">
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      Weekly Schedule
                    </CardTitle>
                    <CardDescription>Click on times or day names to edit them</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    {isLoading ? (
                      <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/30">
                              <TableHead className="w-[120px] font-semibold">
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4 text-primary" />
                                  <span>Day</span>
                                </div>
                              </TableHead>
                              {timeSlots.map((slot) => (
                                <TableHead key={slot.id} className="text-center font-semibold min-w-[120px]">
                                  {editingSlot === slot.id ? (
                                    <div className="flex items-center gap-1">
                                      <Input
                                        value={tempSlotValue}
                                        onChange={(e) => setTempSlotValue(e.target.value)}
                                        className="h-8 text-center text-sm w-28"
                                        autoFocus
                                      />
                                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Save period time" onClick={() => saveSlotEdit(slot.id)}>
                                        <Check className="h-3 w-3 text-green-600" />
                                      </Button>
                                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Cancel editing period" onClick={() => setEditingSlot(null)}>
                                        <X className="h-3 w-3 text-red-600" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <div 
                                      className="flex items-center justify-center gap-1 cursor-pointer hover:text-primary transition-colors group"
                                      onClick={() => startEditSlot(slot)}
                                    >
                                      <Clock className="h-3 w-3 text-primary/60" />
                                      {slot.time}
                                      <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                  )}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {days.map((day, index) => (
                              <TableRow key={day.id} className={index % 2 === 0 ? "bg-muted/10" : ""}>
                                <TableCell className="font-medium">
                                  {editingDay === day.id ? (
                                    <div className="flex items-center gap-1">
                                      <Input
                                        value={tempDayValue}
                                        onChange={(e) => setTempDayValue(e.target.value)}
                                        className="h-8 text-sm w-24"
                                        autoFocus
                                      />
                                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Save day name" onClick={() => saveDayEdit(day.id)}>
                                        <Check className="h-3 w-3 text-green-600" />
                                      </Button>
                                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Cancel editing day" onClick={() => setEditingDay(null)}>
                                        <X className="h-3 w-3 text-red-600" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <div 
                                      className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors group"
                                      onClick={() => startEditDay(day)}
                                    >
                                      <div className="w-2 h-2 rounded-full bg-primary/50"></div>
                                      {day.name}
                                      <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                  )}
                                </TableCell>
                                {timeSlots.map((slot) => {
                                  const subj = getSubject(day.id, slot.id);
                                  return (
                                    <TableCell key={`${day.id}-${slot.id}`} className="p-1.5">
                                      <Select
                                        value={subj || "__none"}
                                        onValueChange={(v) => handleSubjectChange(day.id, slot.id, v === "__none" ? "" : v)}
                                      >
                                        <SelectTrigger
                                          style={{ fontSize: '16px' }}
                                          className={`justify-center h-11 min-w-[110px] rounded-xl font-medium transition-all border-2 ${
                                            subj
                                              ? 'bg-gradient-to-br from-primary/10 via-accent/5 to-transparent border-primary/30 text-foreground shadow-sm'
                                              : 'bg-secondary/30 border-dashed border-border/40 text-muted-foreground'
                                          }`}
                                        >
                                          <SelectValue placeholder="—" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-popover z-50">
                                          <SelectItem value="__none">— Free —</SelectItem>
                                          {(batchSubjects || []).map((s) => (
                                            <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                                          ))}
                                          {subj && !(batchSubjects || []).some((s) => s.name === subj) && (
                                            <SelectItem value={subj}>{subj}</SelectItem>
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </TableCell>
                                  );
                                })}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Class Status / Notices Tab */}
              <TabsContent value="notices" className="space-y-4">
                <Card className="border-0 shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-muted/50 to-muted/30">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Bell className="h-5 w-5 text-primary" />
                        Class Notifications & Reminders
                      </CardTitle>
                      <CardDescription>Track exams, homework, assignments, and important notices</CardDescription>
                    </div>
                    <Button onClick={() => setIsAddNoticeOpen(true)} className="gap-2 bg-gradient-to-r from-primary to-primary/80">
                      <Plus className="h-4 w-4" />
                      Add Notice
                    </Button>
                  </CardHeader>
                  <Separator />
                  <CardContent className="p-4">
                    {(!notices || notices.length === 0) ? (
                      <div className="py-16 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-muted mb-4">
                          <Bell className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <p className="text-lg font-medium text-muted-foreground">No notices yet</p>
                        <p className="text-sm text-muted-foreground mt-1">Add exams, homework, or reminders to keep track</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <AnimatePresence>
                          {notices.map((notice) => {
                            const typeConfig = noticeTypeConfig[notice.notice_type] || noticeTypeConfig.notice;
                            const prioConfig = priorityConfig[notice.priority] || priorityConfig.medium;
                            
                            return (
                              <motion.div
                                key={notice.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -100 }}
                                className={`p-4 rounded-xl border ${notice.is_completed ? 'bg-muted/30 opacity-60' : 'bg-card'} transition-all hover:shadow-md`}
                              >
                                <div className="flex items-start gap-4">
                                  <Checkbox
                                    checked={notice.is_completed}
                                    onCheckedChange={(checked) => 
                                      toggleNoticeMutation.mutate({ id: notice.id, is_completed: !!checked })
                                    }
                                    className="mt-1"
                                  />
                                  <div className={`p-2.5 rounded-xl ${typeConfig.bgColor}`}>
                                    <span className={typeConfig.color}>{typeConfig.icon}</span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className={`font-semibold ${notice.is_completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                        {notice.title}
                                      </h4>
                                      <Badge variant="outline" className="text-xs capitalize">
                                        {notice.notice_type}
                                      </Badge>
                                      <div className={`w-2 h-2 rounded-full ${prioConfig.color}`} title={prioConfig.label} />
                                    </div>
                                    {notice.description && (
                                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{notice.description}</p>
                                    )}
                                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                                      {notice.subject_name && (
                                        <span className="flex items-center gap-1">
                                          <BookOpen className="h-3 w-3" />
                                          {notice.subject_name}
                                        </span>
                                      )}
                                      {notice.due_date && (
                                        <span className="flex items-center gap-1">
                                          <Calendar className="h-3 w-3" />
                                          {new Date(notice.due_date).toLocaleDateString()}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Delete notice"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => {
                                      setNoticeToDelete(notice);
                                      setIsDeleteNoticeOpen(true);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </motion.div>
      </div>

      {/* Add Notice Dialog */}
      <Dialog open={isAddNoticeOpen} onOpenChange={setIsAddNoticeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              Add New Notice
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Select value={newNotice.notice_type} onValueChange={(v) => setNewNotice({ ...newNotice, notice_type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exam">📝 Exam</SelectItem>
                    <SelectItem value="homework">📚 Homework</SelectItem>
                    <SelectItem value="test">📋 Test</SelectItem>
                    <SelectItem value="task">✅ Task</SelectItem>
                    <SelectItem value="assignment">📄 Assignment</SelectItem>
                    <SelectItem value="notice">🔔 Notice</SelectItem>
                    <SelectItem value="reminder">⚠️ Reminder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Priority</label>
                <Select value={newNotice.priority} onValueChange={(v) => setNewNotice({ ...newNotice, priority: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">🟢 Low</SelectItem>
                    <SelectItem value="medium">🟡 Medium</SelectItem>
                    <SelectItem value="high">🔴 High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Title *</label>
              <Input
                placeholder="Enter title..."
                value={newNotice.title}
                onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                placeholder="Add more details..."
                value={newNotice.description}
                onChange={(e) => setNewNotice({ ...newNotice, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Subject</label>
                <Input
                  placeholder="Subject name"
                  value={newNotice.subject_name}
                  onChange={(e) => setNewNotice({ ...newNotice, subject_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Due Date</label>
                <Input
                  type="date"
                  value={newNotice.due_date}
                  onChange={(e) => setNewNotice({ ...newNotice, due_date: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button 
                onClick={() => addNoticeMutation.mutate()}
                disabled={!newNotice.title.trim()}
                className="bg-gradient-to-r from-primary to-primary/80"
              >
                Add Notice
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Notice Confirmation */}
      <AlertDialog open={isDeleteNoticeOpen} onOpenChange={setIsDeleteNoticeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Notice
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "<strong>{noticeToDelete?.title}</strong>"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setNoticeToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => noticeToDelete && deleteNoticeMutation.mutate(noticeToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Timetable;
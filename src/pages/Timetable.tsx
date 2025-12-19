import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Save, Clock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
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
import { Separator } from "@/components/ui/separator";
import { BatchSelector } from "@/components/BatchSelector";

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

const Timetable = () => {
  const { toast } = useToast();
  const [timetableData, setTimetableData] = useState<TimetableEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [selectedBatchName, setSelectedBatchName] = useState<string>("");

  // Time slots - 5 periods per day
  const timeSlots: TimeSlot[] = [
    { id: 1, time: "9:00 - 10:00" },
    { id: 2, time: "10:00 - 11:00" },
    { id: 3, time: "11:15 - 12:15" },
    { id: 4, time: "1:15 - 2:15" },
    { id: 5, time: "2:15 - 3:15" },
  ];

  // Day orders - 1 to 6
  const days: TimetableDay[] = [
    { id: 1, name: "Day 1" },
    { id: 2, name: "Day 2" },
    { id: 3, name: "Day 3" },
    { id: 4, name: "Day 4" },
    { id: 5, name: "Day 5" },
    { id: 6, name: "Day 6" },
  ];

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
          // Initialize empty timetable if none exists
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
        }
      } catch (error) {
        console.error('Error fetching timetable:', error);
        toast({
          title: "Error",
          description: "Failed to load timetable data",
          variant: "destructive",
        });
        
        // Initialize with empty data on error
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
      } finally {
        setIsLoading(false);
      }
    };

    fetchTimetable();
  }, [selectedBatchId]);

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
      // First delete all existing entries for this batch
      const { error: deleteError } = await supabase
        .from('timetable')
        .delete()
        .eq('batch_id', selectedBatchId);
      
      if (deleteError) throw deleteError;

      // Prepare data for insertion
      const dataToInsert = timetableData.map(entry => ({
        day_id: entry.dayId,
        slot_id: entry.slotId,
        subject: entry.subject,
        batch_id: selectedBatchId,
      }));

      // Insert all entries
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

  const handleSelectBatch = (batchId: string, batchName: string) => {
    setSelectedBatchId(batchId);
    setSelectedBatchName(batchName);
    setTimetableData([]); // Reset timetable data
  };

  // Show batch selector if no batch selected
  if (!selectedBatchId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">College Timetable</h1>
                <p className="text-muted-foreground mt-2">Select a batch to manage timetable</p>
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
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="space-y-8">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setSelectedBatchId(null)}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-3xl font-semibold text-foreground">
                  Timetable - {selectedBatchName}
                </h1>
                <p className="text-muted-foreground mt-2">Manage class schedule for {selectedBatchName}</p>
              </div>
            </div>

            <Card className="border border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle>Weekly Schedule</CardTitle>
                  <CardDescription>Organize classes for all day orders</CardDescription>
                </div>
                <Button onClick={saveTimetable}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Timetable
                </Button>
              </CardHeader>
              <Separator className="my-2" />
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <p className="text-muted-foreground">Loading timetable...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[150px]">
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              <span>Time</span>
                            </div>
                          </TableHead>
                          {days.map((day) => (
                            <TableHead key={day.id} className="text-center font-medium">
                              {day.name}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {timeSlots.map((slot) => (
                          <TableRow key={slot.id}>
                            <TableCell className="font-medium">{slot.time}</TableCell>
                            {days.map((day) => (
                              <TableCell key={`${day.id}-${slot.id}`} className="p-1">
                                <Input
                                  value={getSubject(day.id, slot.id)}
                                  onChange={(e) => handleSubjectChange(day.id, slot.id, e.target.value)}
                                  placeholder="Subject"
                                  className="text-center"
                                />
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Timetable;

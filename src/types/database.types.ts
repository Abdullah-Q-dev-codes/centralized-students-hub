
export interface Student {
  id: string;
  full_name: string;
  roll_number: string;
  email: string;
  phone_number: string | null;
  enrollment_date: string;
  status: 'active' | 'graduated' | 'withdrawn' | 'suspended';
  created_at: string;
  updated_at: string;
  batch_id: string | null;
  class_section?: string | null;
  course?: string | null;
  year_of_study?: string | null;
  blood_group?: string | null;
  address?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  parent_name?: string | null;
  parent_phone?: string | null;
}

export interface Batch {
  id: string;
  name: string;
  year: number;
  created_at: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  created_at: string;
}

export interface Timetable {
  id: string;
  day_id: number;
  slot_id: number;
  subject: string;
  created_at: string;
}

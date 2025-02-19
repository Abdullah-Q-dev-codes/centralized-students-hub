
export interface StudentMarks {
  assignment: number;
  cia_test: number;
  regularity: number;
}

export interface StudentWithMarks {
  id: string;
  full_name: string;
  roll_number: string;
  marks: StudentMarks;
  subject_marks: any[];
}

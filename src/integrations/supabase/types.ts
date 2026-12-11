export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action_type: string
          created_at: string | null
          details: string | null
          id: string
          module: string | null
          user_email: string | null
          user_id: string
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string | null
          details?: string | null
          id?: string
          module?: string | null
          user_email?: string | null
          user_id: string
          user_name?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          details?: string | null
          id?: string
          module?: string | null
          user_email?: string | null
          user_id?: string
          user_name?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          id: boolean
          students_login_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          students_login_enabled?: boolean
          updated_at?: string
        }
        Update: {
          id?: boolean
          students_login_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          created_at: string | null
          date: string
          hours_present: number
          id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string | null
          total_hours: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date?: string
          hours_present?: number
          id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string | null
          total_hours?: number
        }
        Update: {
          created_at?: string | null
          date?: string
          hours_present?: number
          id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string | null
          total_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_student_attendance"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      batch_subjects: {
        Row: {
          batch_id: string
          code: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          code?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          batch_id?: string
          code?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "batch_subjects_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      batches: {
        Row: {
          created_at: string | null
          id: string
          name: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          year: number
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          year?: number
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          batch_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string
          event_type: string
          id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date: string
          event_type?: string
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          event_type?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      class_notices: {
        Row: {
          batch_id: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          is_completed: boolean
          notice_type: string
          priority: string
          subject_name: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          is_completed?: boolean
          notice_type: string
          priority?: string
          subject_name?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          is_completed?: boolean
          notice_type?: string
          priority?: string
          subject_name?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_notices_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_marks: {
        Row: {
          column_name: string
          created_at: string | null
          id: string
          marks: number
          student_id: string
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          column_name: string
          created_at?: string | null
          id?: string
          marks?: number
          student_id: string
          subject_id: string
        }
        Update: {
          column_name?: string
          created_at?: string | null
          id?: string
          marks?: number
          student_id?: string
          subject_id?: string
        }
        Relationships: []
      }
      mark_subjects: {
        Row: {
          batch_id: string
          column_totals: NonNullable<Json>
          columns: NonNullable<Json>
          created_at: string | null
          id: string
          subject_code: string
          subject_name: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          column_totals?: NonNullable<Json>
          columns?: NonNullable<Json>
          created_at?: string | null
          id?: string
          subject_code?: string
          subject_name: string
        }
        Update: {
          batch_id?: string
          column_totals?: NonNullable<Json>
          columns?: NonNullable<Json>
          created_at?: string | null
          id?: string
          subject_code?: string
          subject_name?: string
        }
        Relationships: []
      }
      module_access: {
        Row: {
          enabled: boolean
          id: string
          module: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: string
          module: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          id?: string
          module?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          attendance: number
          email: string
          full_name: string
          phone_number: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attendance?: number
          email: string
          full_name: string
          phone_number?: number | null
          user_id: string
        }
        Update: {
          attendance?: number
          email?: string
          full_name?: string
          phone_number?: number | null
          user_id?: string
        }
        Relationships: []
      }
      semester_results: {
        Row: {
          arrear_from_semester_id: string | null
          created_at: string
          external_marks: number | null
          id: string
          internal_marks: number | null
          is_arrear: boolean
          semester_id: string
          status: string
          student_id: string
          subject_id: string
          total_marks: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arrear_from_semester_id?: string | null
          created_at?: string
          external_marks?: number | null
          id?: string
          internal_marks?: number | null
          is_arrear?: boolean
          semester_id: string
          status?: string
          student_id: string
          subject_id: string
          total_marks?: number | null
          updated_at?: string
        }
        Update: {
          arrear_from_semester_id?: string | null
          created_at?: string
          external_marks?: number | null
          id?: string
          internal_marks?: number | null
          is_arrear?: boolean
          semester_id?: string
          status?: string
          student_id?: string
          subject_id?: string
          total_marks?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "semester_results_arrear_from_semester_id_fkey"
            columns: ["arrear_from_semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "semester_results_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "semester_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "semester_results_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "semester_subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      semester_subjects: {
        Row: {
          created_at: string
          external_marks_max: number
          external_passing: number
          id: string
          internal_marks_max: number
          internal_passing: number
          semester_id: string
          subject_code: string
          subject_name: string
          total_marks_max: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_marks_max?: number
          external_passing?: number
          id?: string
          internal_marks_max?: number
          internal_passing?: number
          semester_id: string
          subject_code: string
          subject_name: string
          total_marks_max?: number
        }
        Update: {
          created_at?: string
          external_marks_max?: number
          external_passing?: number
          id?: string
          internal_marks_max?: number
          internal_passing?: number
          semester_id?: string
          subject_code?: string
          subject_name?: string
          total_marks_max?: number
        }
        Relationships: [
          {
            foreignKeyName: "semester_subjects_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
        ]
      }
      semesters: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          semester_number: number
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          semester_number: number
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          semester_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "semesters_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          batch_id: string | null
          blood_group: string | null
          class_section: string | null
          course: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string
          enrollment_date: string
          full_name: string
          gender: string | null
          id: string
          parent_name: string | null
          parent_phone: string | null
          phone_number: string | null
          roll_number: string
          status: Database["public"]["Enums"]["student_status"]
          updated_at: string | null
          year_of_study: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          batch_id?: string | null
          blood_group?: string | null
          class_section?: string | null
          course?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email: string
          enrollment_date?: string
          full_name: string
          gender?: string | null
          id?: string
          parent_name?: string | null
          parent_phone?: string | null
          phone_number?: string | null
          roll_number: string
          status?: Database["public"]["Enums"]["student_status"]
          updated_at?: string | null
          year_of_study?: string | null
        }
        Update: {
          address?: string | null
          batch_id?: string | null
          blood_group?: string | null
          class_section?: string | null
          course?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string
          enrollment_date?: string
          full_name?: string
          gender?: string | null
          id?: string
          parent_name?: string | null
          parent_phone?: string | null
          phone_number?: string | null
          roll_number?: string
          status?: Database["public"]["Enums"]["student_status"]
          updated_at?: string | null
          year_of_study?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_attendance: {
        Row: {
          batch_id: string | null
          created_at: string
          date: string
          id: string
          is_od: boolean
          slot_id: number
          status: string
          student_id: string
          subject_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string
          date: string
          id?: string
          is_od?: boolean
          slot_id: number
          status?: string
          student_id: string
          subject_name: string
          updated_at?: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          date?: string
          id?: string
          is_od?: boolean
          slot_id?: number
          status?: string
          student_id?: string
          subject_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_attendance_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_marks: {
        Row: {
          created_at: string | null
          id: string
          mark_category: Database["public"]["Enums"]["mark_category"]
          marks: number
          student_id: string | null
          subject_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          mark_category: Database["public"]["Enums"]["mark_category"]
          marks: number
          student_id?: string | null
          subject_name: string
        }
        Update: {
          created_at?: string | null
          id?: string
          mark_category?: Database["public"]["Enums"]["mark_category"]
          marks?: number
          student_id?: string | null
          subject_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_marks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_pass_status: {
        Row: {
          created_at: string
          id: string
          status: string
          student_id: string
          subject_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: string
          student_id: string
          subject_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          student_id?: string
          subject_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      teacher_batches: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          teacher_id: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_batches_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      test_results: {
        Row: {
          created_at: string | null
          id: string
          marks: number
          student_id: string
          test_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          marks?: number
          student_id: string
          test_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          marks?: number
          student_id?: string
          test_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "test_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_results_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      tests: {
        Row: {
          batch_id: string | null
          created_at: string | null
          id: string
          max_marks: number
          subject_name: string
          test_name: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string | null
          id?: string
          max_marks?: number
          subject_name: string
          test_name: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string | null
          id?: string
          max_marks?: number
          subject_name?: string
          test_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "tests_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      timetable: {
        Row: {
          batch_id: string | null
          created_at: string | null
          day_id: number
          id: string
          slot_id: number
          subject: string
        }
        ComputedFields: never
        Insert: {
          batch_id?: string | null
          created_at?: string | null
          day_id: number
          id?: string
          slot_id: number
          subject?: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string | null
          day_id?: number
          id?: string
          slot_id?: number
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "timetable_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_credentials: {
        Row: {
          created_at: string
          credential_id: string
          credential_type: string
          device_name: string | null
          device_token: string | null
          id: string
          last_used_at: string | null
          public_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id: string
          credential_type?: string
          device_name?: string | null
          device_token?: string | null
          id?: string
          last_used_at?: string | null
          public_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          credential_id?: string
          credential_type?: string
          device_name?: string | null
          device_token?: string | null
          id?: string
          last_used_at?: string | null
          public_key?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      app_role: "admin" | "teacher" | "student"
      attendance_status: "present" | "absent" | "late"
      mark_category:
        | "assignment"
        | "cia_test"
        | "regularity"
        | "task1"
        | "task2"
        | "test1"
        | "test2"
      student_status: "active" | "graduated" | "withdrawn" | "suspended"
      user_role: "student" | "staff"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "teacher", "student"],
      attendance_status: ["present", "absent", "late"],
      mark_category: [
        "assignment",
        "cia_test",
        "regularity",
        "task1",
        "task2",
        "test1",
        "test2",
      ],
      student_status: ["active", "graduated", "withdrawn", "suspended"],
      user_role: ["student", "staff"],
    },
  },
} as const

-- Migration: Add student attendance system tables
-- This migration adds tables and functions needed for the RFID student attendance system

-- Create students table
CREATE TABLE "public"."students" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "name" text NOT NULL,
    "class" text NOT NULL,
    "rfid_tag" text NOT NULL,
    "nis" text UNIQUE, -- Nomor Induk Siswa (Student ID Number)
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create attendance_logs table
CREATE TABLE "public"."attendance_logs" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "student_id" uuid NOT NULL,
    "date" date NOT NULL,
    "check_in" timestamp with time zone,
    "check_out" timestamp with time zone,
    "status" text GENERATED ALWAYS AS (
        CASE
            WHEN check_in IS NOT NULL AND check_out IS NOT NULL THEN 'present'
            WHEN check_in IS NOT NULL AND check_out IS NULL THEN 'checked_in'
            WHEN check_in IS NULL THEN 'absent'
            ELSE 'unknown'
        END
    ) STORED,
    "notes" text,
    "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create attendance_summary table for monthly/semester reports
CREATE TABLE "public"."attendance_summary" (
    "id" uuid DEFAULT gen_random_uuid() NOT NULL,
    "student_id" uuid NOT NULL,
    "month" integer NOT NULL, -- 1-12
    "year" integer NOT NULL,
    "total_days" integer DEFAULT 0 NOT NULL,
    "present_days" integer DEFAULT 0 NOT NULL,
    "absent_days" integer DEFAULT 0 NOT NULL,
    "late_days" integer DEFAULT 0 NOT NULL,
    "early_leave_days" integer DEFAULT 0 NOT NULL,
    "permission_days" integer DEFAULT 0 NOT NULL, -- izin/sakit
    "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security
ALTER TABLE "public"."students" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."attendance_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."attendance_summary" ENABLE ROW LEVEL SECURITY;

-- Create indexes for optimal query performance
CREATE INDEX "students_rfid_tag_idx" ON "public"."students" USING btree ("rfid_tag");
CREATE INDEX "students_class_idx" ON "public"."students" USING btree ("class");
CREATE INDEX "students_active_idx" ON "public"."students" USING btree ("is_active");
CREATE INDEX "attendance_logs_student_id_idx" ON "public"."attendance_logs" USING btree ("student_id");
CREATE INDEX "attendance_logs_date_idx" ON "public"."attendance_logs" USING btree ("date");
CREATE INDEX "attendance_logs_student_date_idx" ON "public"."attendance_logs" USING btree ("student_id", "date");
CREATE INDEX "attendance_summary_student_idx" ON "public"."attendance_summary" USING btree ("student_id");
CREATE INDEX "attendance_summary_month_year_idx" ON "public"."attendance_summary" USING btree ("month", "year");

-- Add primary key constraints
ALTER TABLE "public"."students" ADD CONSTRAINT "students_pkey" PRIMARY KEY USING INDEX "students_pkey" (id);
ALTER TABLE "public"."attendance_logs" ADD CONSTRAINT "attendance_logs_pkey" PRIMARY KEY USING INDEX "attendance_logs_pkey" (id);
ALTER TABLE "public"."attendance_summary" ADD CONSTRAINT "attendance_summary_pkey" PRIMARY KEY USING INDEX "attendance_summary_pkey" (id);

-- Add foreign key constraints
ALTER TABLE "public"."attendance_logs" ADD CONSTRAINT "attendance_logs_student_id_fkey"
    FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE NOT VALID;
ALTER TABLE "public"."attendance_logs" VALIDATE CONSTRAINT "attendance_logs_student_id_fkey";

ALTER TABLE "public"."attendance_summary" ADD CONSTRAINT "attendance_summary_student_id_fkey"
    FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE NOT VALID;
ALTER TABLE "public"."attendance_summary" VALIDATE CONSTRAINT "attendance_summary_student_id_fkey";

-- Add unique constraints
ALTER TABLE "public"."students" ADD CONSTRAINT "students_rfid_tag_unique" UNIQUE ("rfid_tag") NOT VALID;
ALTER TABLE "public"."students" VALIDATE CONSTRAINT "students_rfid_tag_unique";

-- Ensure no duplicate attendance records for same student on same date
ALTER TABLE "public"."attendance_logs" ADD CONSTRAINT "attendance_logs_student_date_unique"
    UNIQUE ("student_id", "date") NOT VALID;
ALTER TABLE "public"."attendance_logs" VALIDATE CONSTRAINT "attendance_logs_student_date_unique";

-- Ensure no duplicate summary records for same student, month, year
ALTER TABLE "public"."attendance_summary" ADD CONSTRAINT "attendance_summary_student_month_year_unique"
    UNIQUE ("student_id", "month", "year") NOT VALID;
ALTER TABLE "public"."attendance_summary" VALIDATE CONSTRAINT "attendance_summary_student_month_year_unique";

-- Add check constraints
ALTER TABLE "public"."attendance_logs" ADD CONSTRAINT "attendance_logs_check_out_after_check_in"
    CHECK (check_out IS NULL OR check_in IS NULL OR check_out >= check_in) NOT VALID;
ALTER TABLE "public"."attendance_logs" VALIDATE CONSTRAINT "attendance_logs_check_out_after_check_in";

ALTER TABLE "public"."attendance_summary" ADD CONSTRAINT "attendance_summary_month_check"
    CHECK (month >= 1 AND month <= 12) NOT VALID;
ALTER TABLE "public"."attendance_summary" VALIDATE CONSTRAINT "attendance_summary_month_check";

ALTER TABLE "public"."attendance_summary" ADD CONSTRAINT "attendance_summary_positive_days"
    CHECK (
        total_days >= 0 AND
        present_days >= 0 AND
        absent_days >= 0 AND
        late_days >= 0 AND
        early_leave_days >= 0 AND
        permission_days >= 0
    ) NOT VALID;
ALTER TABLE "public"."attendance_summary" VALIDATE CONSTRAINT "attendance_summary_positive_days";

-- Create updated_at trigger function (if not exists)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON "public"."students"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_logs_updated_at BEFORE UPDATE ON "public"."attendance_logs"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attendance_summary_updated_at BEFORE UPDATE ON "public"."attendance_summary"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically update attendance summary
CREATE OR REPLACE FUNCTION update_attendance_summary_func()
RETURNS TRIGGER AS $$
BEGIN
    -- Update or create attendance summary when attendance log changes
    INSERT INTO "public"."attendance_summary" (
        student_id,
        month,
        year,
        total_days,
        present_days,
        absent_days,
        late_days,
        early_leave_days,
        permission_days
    )
    SELECT
        NEW.student_id,
        EXTRACT(MONTH FROM NEW.date)::integer,
        EXTRACT(YEAR FROM NEW.date)::integer,
        COUNT(*),
        COUNT(CASE WHEN status = 'present' THEN 1 END),
        COUNT(CASE WHEN status = 'absent' THEN 1 END),
        COUNT(CASE WHEN status = 'late' THEN 1 END),
        COUNT(CASE WHEN status = 'early_leave' THEN 1 END),
        COUNT(CASE WHEN status = 'permission' THEN 1 END)
    FROM "public"."attendance_logs"
    WHERE student_id = NEW.student_id
        AND EXTRACT(MONTH FROM date) = EXTRACT(MONTH FROM NEW.date)
        AND EXTRACT(YEAR FROM date) = EXTRACT(YEAR FROM NEW.date)
    GROUP BY student_id, EXTRACT(MONTH FROM date), EXTRACT(YEAR FROM date)
    ON CONFLICT (student_id, month, year)
    DO UPDATE SET
        total_days = EXCLUDED.total_days,
        present_days = EXCLUDED.present_days,
        absent_days = EXCLUDED.absent_days,
        late_days = EXCLUDED.late_days,
        early_leave_days = EXCLUDED.early_leave_days,
        permission_days = EXCLUDED.permission_days,
        updated_at = timezone('utc'::text, now());

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic summary updates
CREATE TRIGGER update_attendance_summary_trigger
    AFTER INSERT OR UPDATE ON "public"."attendance_logs"
    FOR EACH ROW EXECUTE FUNCTION update_attendance_summary_func();

-- Row Level Security Policies

-- Students table policies
CREATE POLICY "Students: Select all for authenticated users" ON "public"."students"
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Students: Insert for service role only" ON "public"."students"
    FOR INSERT TO service_role WITH CHECK (true);

CREATE POLICY "Students: Update for service role only" ON "public"."students"
    FOR UPDATE TO service_role WITH CHECK (true);

CREATE POLICY "Students: Delete for service role only" ON "public"."students"
    FOR DELETE TO service_role WITH CHECK (true);

-- Attendance logs table policies
CREATE POLICY "Attendance Logs: Select all for authenticated users" ON "public"."attendance_logs"
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Attendance Logs: Insert for service role only" ON "public"."attendance_logs"
    FOR INSERT TO service_role WITH CHECK (true);

CREATE POLICY "Attendance Logs: Update for service role only" ON "public"."attendance_logs"
    FOR UPDATE TO service_role WITH CHECK (true);

CREATE POLICY "Attendance Logs: Delete for service role only" ON "public"."attendance_logs"
    FOR DELETE TO service_role WITH CHECK (true);

-- Attendance summary table policies
CREATE POLICY "Attendance Summary: Select all for authenticated users" ON "public"."attendance_summary"
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Attendance Summary: Insert for service role only" ON "public"."attendance_summary"
    FOR INSERT TO service_role WITH CHECK (true);

CREATE POLICY "Attendance Summary: Update for service role only" ON "public"."attendance_summary"
    FOR UPDATE TO service_role WITH CHECK (true);

CREATE POLICY "Attendance Summary: Delete for service role only" ON "public"."attendance_summary"
    FOR DELETE TO service_role WITH CHECK (true);

-- Grant permissions
GRANT ALL ON "public"."students" TO "service_role";
GRANT SELECT ON "public"."students" TO "authenticated";
GRANT ALL ON "public"."attendance_logs" TO "service_role";
GRANT SELECT ON "public"."attendance_logs" TO "authenticated";
GRANT ALL ON "public"."attendance_summary" TO "service_role";
GRANT SELECT ON "public"."attendance_summary" TO "authenticated";

-- Function to get attendance statistics for a student
CREATE OR REPLACE FUNCTION get_student_attendance_stats(
    p_student_id uuid,
    p_start_date date DEFAULT NULL,
    p_end_date date DEFAULT NULL
)
RETURNS TABLE (
    total_records bigint,
    present_days bigint,
    absent_days bigint,
    late_days bigint,
    early_leave_days bigint,
    attendance_rate numeric
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*) as total_records,
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present_days,
        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent_days,
        COUNT(CASE WHEN status = 'late' THEN 1 END) as late_days,
        COUNT(CASE WHEN status = 'early_leave' THEN 1 END) as early_leave_days,
        CASE
            WHEN COUNT(*) > 0 THEN
                ROUND((COUNT(CASE WHEN status = 'present' THEN 1 END)::numeric / COUNT(*)::numeric) * 100, 2)
            ELSE 0
        END as attendance_rate
    FROM "public"."attendance_logs"
    WHERE student_id = p_student_id
        AND (p_start_date IS NULL OR date >= p_start_date)
        AND (p_end_date IS NULL OR date <= p_end_date);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
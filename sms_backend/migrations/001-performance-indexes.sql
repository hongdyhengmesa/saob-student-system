-- Performance indexes for high-volume hosted deployments.
-- Run once after schema creation. Safe to re-run.
-- These match the @Index decorators on the TypeORM entities; production uses
-- DB_SYNCHRONIZE=false, so indexes must be created by the migration process.

-- Students list filters: GET /students?class_id=...&status=...
CREATE INDEX IF NOT EXISTS idx_students_class_status
  ON students (class_id, status);
CREATE INDEX IF NOT EXISTS idx_students_student_code
  ON students (student_code);
CREATE INDEX IF NOT EXISTS idx_students_email
  ON students (email);

-- Public/in-app announcement feeds: published, pinned, newest first.
CREATE INDEX IF NOT EXISTS idx_announcements_published_pinned
  ON announcements (is_published, is_pinned, created_at);

-- Notification inbox: user feed and unread count.
CREATE INDEX IF NOT EXISTS idx_notifications_user_read
  ON notifications (user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON notifications (user_id, created_at);

-- Score lookups by school period and by student.
CREATE INDEX IF NOT EXISTS idx_scores_period
  ON scores (year, month, class_name);
CREATE INDEX IF NOT EXISTS idx_scores_student
  ON scores (student_id);

-- Password reset code lookup.
CREATE INDEX IF NOT EXISTS idx_password_reset_token_hash
  ON password_reset_tokens (token_hash);

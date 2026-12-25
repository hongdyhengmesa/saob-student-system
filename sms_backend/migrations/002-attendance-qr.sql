CREATE TABLE IF NOT EXISTS attendance_qr (
  "issuerId" integer NOT NULL,
  "classId" integer NOT NULL,
  "subjectId" integer NOT NULL,
  digest varchar(64) NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  PRIMARY KEY ("issuerId", "classId", "subjectId")
);

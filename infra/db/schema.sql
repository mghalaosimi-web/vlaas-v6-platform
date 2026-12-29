-- M.GH.AL | VLaaS v6.0 — PostgreSQL / Supabase Production Schema
-- Authors: Mohammad Ghaleb Alaosimi & Arafat Al-Kamil
-- Institution: Al-Manar College for Science & Technology

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users (Students, Instructors, Admins)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    college_id VARCHAR(32) UNIQUE NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    role VARCHAR(24) NOT NULL CHECK (role IN ('student', 'instructor', 'admin')),
    department VARCHAR(120) DEFAULT 'Information Technology',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Lab Templates (Container & k3s Definitions)
CREATE TABLE IF NOT EXISTS lab_templates (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(64) NOT NULL,
    container_image VARCHAR(220) NOT NULL,
    cpu_limit VARCHAR(32) NOT NULL DEFAULT '2 vCPU',
    memory_limit VARCHAR(32) NOT NULL DEFAULT '4 GiB',
    default_ttl_minutes INTEGER NOT NULL DEFAULT 90,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Active & Historical Lab Pods (k3s / KEDA Lifecycle)
CREATE TABLE IF NOT EXISTS lab_pods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pod_name VARCHAR(96) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id VARCHAR(64) NOT NULL REFERENCES lab_templates(id),
    rack_node VARCHAR(48) NOT NULL,
    status VARCHAR(24) NOT NULL CHECK (status IN ('Pending', 'Running', 'Completed', 'Terminated', 'Failed')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Automated SHA-256 Grade Submissions
CREATE TABLE IF NOT EXISTS grade_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id VARCHAR(64) NOT NULL REFERENCES lab_templates(id),
    artifact_sha256 CHAR(64) NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    score NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (score >= 0 AND score <= 100),
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Cybersecurity & SOC Audit Logs
CREATE TABLE IF NOT EXISTS cyber_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(64) NOT NULL,
    severity VARCHAR(16) NOT NULL CHECK (severity IN ('INFO', 'WARN', 'HIGH', 'CRITICAL')),
    source_ip INET,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Data Center NOC & Hardware Maintenance Logs
CREATE TABLE IF NOT EXISTS noc_maintenance_logs (
    id BIGSERIAL PRIMARY KEY,
    rack_id VARCHAR(32) NOT NULL,
    blade_serial VARCHAR(64) NOT NULL,
    component VARCHAR(48) NOT NULL,
    action_taken VARCHAR(120) NOT NULL,
    severity VARCHAR(16) NOT NULL CHECK (severity IN ('INFO', 'WARN', 'CRITICAL')),
    operator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast dashboards & telemetry queries
CREATE INDEX IF NOT EXISTS idx_lab_pods_user_status ON lab_pods(user_id, status);
CREATE INDEX IF NOT EXISTS idx_grade_submissions_user ON grade_submissions(user_id, template_id);
CREATE INDEX IF NOT EXISTS idx_cyber_audit_severity ON cyber_audit_logs(severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_noc_maintenance_rack ON noc_maintenance_logs(rack_id, recorded_at DESC);

-- Automatic updated_at trigger
CREATE OR REPLACE FUNCTION vlaas_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION vlaas_set_updated_at();

DROP TRIGGER IF EXISTS trg_lab_pods_updated_at ON lab_pods;
CREATE TRIGGER trg_lab_pods_updated_at
BEFORE UPDATE ON lab_pods
FOR EACH ROW EXECUTE FUNCTION vlaas_set_updated_at();

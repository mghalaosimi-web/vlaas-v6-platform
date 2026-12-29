-- M.GH.AL | VLaaS v6.0 — Idempotent Initial Seed Data
-- Institution: Al-Manar College for Science & Technology

INSERT INTO users (college_id, full_name, email, role, department)
VALUES
    ('ALM-LEAD-001', 'Mohammad Ghaleb Alaosimi', 'm.gh.alaosimi@almanar.edu.ye', 'admin', 'Information Technology'),
    ('ALM-FAC-002', 'Arafat Al-Kamil', 'arafat.alkamil@almanar.edu.ye', 'instructor', 'Computer Systems & Networks'),
    ('ALM-STU-101', 'Al-Manar Demo Student', 'student.demo@almanar.edu.ye', 'student', 'Information Technology')
ON CONFLICT (email) DO NOTHING;

INSERT INTO lab_templates (id, title, category, container_image, cpu_limit, memory_limit, default_ttl_minutes)
VALUES
    ('lab-k3s-net', 'k3s Cluster & Network Policy', 'Cloud Infrastructure', 'vlaas/k3s-lab:6.0', '2 vCPU', '4 GiB', 90),
    ('lab-dfir-soc', 'DFIR & SOC Incident Response', 'Cybersecurity', 'vlaas/dfir-soc:6.0', '4 vCPU', '8 GiB', 120),
    ('lab-linux-os', 'Linux Kernel & Shell Hardening', 'Operating Systems', 'vlaas/linux-os:6.0', '2 vCPU', '2 GiB', 60),
    ('lab-ai-gpu', 'AI Inference & CUDA Sandbox', 'Artificial Intelligence', 'vlaas/ai-sandbox:6.0', '4 vCPU', '12 GiB', 90)
ON CONFLICT (id) DO NOTHING;

INSERT INTO noc_maintenance_logs (rack_id, blade_serial, component, action_taken, severity)
VALUES
    ('RACK-01', 'MGHAL-R01-B01-2026', 'NVMe-0', 'Initial SMART health check passed (36C)', 'INFO'),
    ('RACK-04', 'MGHAL-R04-B02-2026', 'CRAC-01', 'Verified cold aisle supply at 19.4C / 44% RH', 'INFO')
ON CONFLICT DO NOTHING;

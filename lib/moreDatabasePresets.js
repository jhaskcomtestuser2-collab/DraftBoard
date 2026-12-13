// 30 additional ready-to-use database templates across 6 categories

function makeRow(id, cells) {
  return { id, cells };
}

export const MORE_DATABASE_PRESETS = [
  // ── Product & Engineering (6) ───────────────────────────────────
  {
    id: "bug-tracker",
    category: "Engineering",
    title: "Bug Tracker",
    description: "Log bugs with severity, status, assignee, and target fix date.",
    columns: [
      { id: "c_name", name: "Bug Title", type: "text", options: [] },
      { id: "c_sev", name: "Severity", type: "select", options: ["Critical", "High", "Medium", "Low"] },
      { id: "c_status", name: "Status", type: "status", options: ["Open", "Investigating", "In Fix", "Resolved"] },
      { id: "c_owner", name: "Assignee", type: "person", options: [] },
      { id: "c_date", name: "Due Date", type: "date", options: [] },
      { id: "c_verified", name: "Verified", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Login redirect loops on Safari", c_sev: "Critical", c_status: "In Fix", c_owner: "Maya", c_date: "2026-12-15", c_verified: false }),
      makeRow("r_2", { c_name: "CSV export drops quoted commas", c_sev: "Medium", c_status: "Open", c_owner: "Rohan", c_date: "2026-12-19", c_verified: false }),
    ],
  },
  {
    id: "sprint-backlog",
    category: "Engineering",
    title: "Sprint Backlog",
    description: "Plan sprint stories, story points, owners, and sprint progress.",
    columns: [
      { id: "c_name", name: "Story", type: "text", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Backlog", "To Do", "In Progress", "QA", "Done"] },
      { id: "c_pts", name: "Points", type: "number", options: [] },
      { id: "c_type", name: "Type", type: "select", options: ["Feature", "Bug", "Chore", "Spike"] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Add webhook retry queue", c_status: "In Progress", c_pts: 5, c_type: "Feature", c_owner: "Sam" }),
      makeRow("r_2", { c_name: "Upgrade Mongoose indexes", c_status: "To Do", c_pts: 3, c_type: "Chore", c_owner: "Shaswat" }),
    ],
  },
  {
    id: "api-endpoints",
    category: "Engineering",
    title: "API Endpoints Catalog",
    description: "Document REST endpoints, HTTP methods, auth level, and status.",
    columns: [
      { id: "c_name", name: "Endpoint", type: "text", options: [] },
      { id: "c_method", name: "Method", type: "select", options: ["GET", "POST", "PATCH", "DELETE"] },
      { id: "c_status", name: "Status", type: "status", options: ["Draft", "Active", "Deprecated"] },
      { id: "c_auth", name: "Auth Required", type: "checkbox", options: [] },
      { id: "c_owner", name: "Maintainer", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "/api/databases", c_method: "GET", c_status: "Active", c_auth: true, c_owner: "Shaswat" }),
      makeRow("r_2", { c_name: "/api/realtime/[roomId]", c_method: "POST", c_status: "Active", c_auth: true, c_owner: "Maya" }),
    ],
  },
  {
    id: "release-checklist",
    category: "Engineering",
    title: "Release Checklist",
    description: "Coordinate deployments, QA sign-offs, and rollback owners.",
    columns: [
      { id: "c_name", name: "Release Step", type: "text", options: [] },
      { id: "c_phase", name: "Phase", type: "select", options: ["Pre-flight", "Deploy", "Verify", "Comms"] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
      { id: "c_date", name: "Target Date", type: "date", options: [] },
      { id: "c_done", name: "Completed", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Run database migrations", c_phase: "Pre-flight", c_owner: "Rohan", c_date: "2026-12-20", c_done: true }),
      makeRow("r_2", { c_name: "Publish release notes", c_phase: "Comms", c_owner: "Ananya", c_date: "2026-12-20", c_done: false }),
    ],
  },
  {
    id: "design-system",
    category: "Engineering",
    title: "Design System Components",
    description: "Track UI component specs, accessibility checks, and code status.",
    columns: [
      { id: "c_name", name: "Component", type: "text", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Proposed", "Designing", "In Dev", "Ready"] },
      { id: "c_cat", name: "Category", type: "select", options: ["Inputs", "Navigation", "Feedback", "Layout"] },
      { id: "c_a11y", name: "A11y Tested", type: "checkbox", options: [] },
      { id: "c_owner", name: "Designer", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "FontFamilyDropdown", c_status: "Ready", c_cat: "Inputs", c_a11y: true, c_owner: "Maya" }),
      makeRow("r_2", { c_name: "CommandPalette", c_status: "Ready", c_cat: "Navigation", c_a11y: true, c_owner: "Shaswat" }),
    ],
  },
  {
    id: "tech-debt",
    category: "Engineering",
    title: "Tech Debt Register",
    description: "Prioritize refactors by impact, effort points, and module.",
    columns: [
      { id: "c_name", name: "Item", type: "text", options: [] },
      { id: "c_impact", name: "Impact", type: "select", options: ["High", "Medium", "Low"] },
      { id: "c_effort", name: "Effort (hrs)", type: "number", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Identified", "Scheduled", "Done"] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Split large canvas editor file", c_impact: "High", c_effort: 6, c_status: "Scheduled", c_owner: "Shaswat" }),
    ],
  },

  // ── Business & Sales (5) ────────────────────────────────────────
  {
    id: "okrs",
    category: "Business",
    title: "OKR Tracker",
    description: "Align company objectives, key results, progress %, and owners.",
    columns: [
      { id: "c_name", name: "Objective / KR", type: "text", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["On Track", "At Risk", "Behind", "Achieved"] },
      { id: "c_prog", name: "Progress (%)", type: "number", options: [] },
      { id: "c_quarter", name: "Quarter", type: "select", options: ["Q1", "Q2", "Q3", "Q4"] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Reach 5,000 active workspaces", c_status: "On Track", c_prog: 72, c_quarter: "Q4", c_owner: "Shaswat" }),
      makeRow("r_2", { c_name: "Cut p95 page load under 1.2s", c_status: "At Risk", c_prog: 48, c_quarter: "Q4", c_owner: "Maya" }),
    ],
  },
  {
    id: "vendor-directory",
    category: "Business",
    title: "Vendor Directory",
    description: "Manage SaaS vendors, renewal dates, monthly spend, and owners.",
    columns: [
      { id: "c_name", name: "Vendor", type: "text", options: [] },
      { id: "c_cat", name: "Category", type: "select", options: ["Cloud", "Analytics", "Design", "Auth", "HR"] },
      { id: "c_cost", name: "Monthly ($)", type: "number", options: [] },
      { id: "c_date", name: "Renewal Date", type: "date", options: [] },
      { id: "c_active", name: "Active", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "MongoDB Atlas", c_cat: "Cloud", c_cost: 57, c_date: "2027-01-01", c_active: true }),
      makeRow("r_2", { c_name: "Clerk Auth", c_cat: "Auth", c_cost: 25, c_date: "2027-01-15", c_active: true }),
    ],
  },
  {
    id: "competitor-matrix",
    category: "Business",
    title: "Competitor Analysis",
    description: "Compare competing products on pricing, strengths, and threat level.",
    columns: [
      { id: "c_name", name: "Competitor", type: "text", options: [] },
      { id: "c_tier", name: "Segment", type: "select", options: ["Enterprise", "SMB", "Prosumer", "Open Source"] },
      { id: "c_price", name: "Base Price ($)", type: "number", options: [] },
      { id: "c_threat", name: "Threat", type: "status", options: ["Low", "Medium", "High"] },
      { id: "c_owner", name: "Analyst", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Notion", c_tier: "SMB", c_price: 10, c_threat: "High", c_owner: "Ananya" }),
      makeRow("r_2", { c_name: "Miro", c_tier: "Enterprise", c_price: 12, c_threat: "Medium", c_owner: "Sam" }),
    ],
  },
  {
    id: "client-projects",
    category: "Business",
    title: "Client Projects",
    description: "Track client engagements, budgets, deliverables, and deadlines.",
    columns: [
      { id: "c_name", name: "Project Name", type: "text", options: [] },
      { id: "c_status", name: "Stage", type: "status", options: ["Discovery", "Active", "Review", "Delivered"] },
      { id: "c_budget", name: "Budget ($)", type: "number", options: [] },
      { id: "c_lead", name: "Account Lead", type: "person", options: [] },
      { id: "c_date", name: "Deadline", type: "date", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Vertex Redesign", c_status: "Active", c_budget: 24000, c_lead: "Maya", c_date: "2027-01-12" }),
    ],
  },
  {
    id: "partnerships",
    category: "Business",
    title: "Partnerships Pipeline",
    description: "Organize co-marketing and integration partners through closing.",
    columns: [
      { id: "c_name", name: "Partner", type: "text", options: [] },
      { id: "c_type", name: "Type", type: "select", options: ["Integration", "Affiliate", "Agency", "Sponsor"] },
      { id: "c_status", name: "Status", type: "status", options: ["Outreach", "In Talks", "Signed", "Paused"] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
      { id: "c_date", name: "Next Call", type: "date", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "CloudTools Hub", c_type: "Integration", c_status: "In Talks", c_owner: "Rohan", c_date: "2026-12-22" }),
    ],
  },

  // ── Marketing & Content (5) ─────────────────────────────────────
  {
    id: "social-scheduler",
    category: "Marketing",
    title: "Social Media Scheduler",
    description: "Schedule posts across Instagram, X, LinkedIn, and YouTube.",
    columns: [
      { id: "c_name", name: "Post Hook", type: "text", options: [] },
      { id: "c_plat", name: "Platform", type: "select", options: ["LinkedIn", "X / Twitter", "Instagram", "YouTube"] },
      { id: "c_status", name: "Status", type: "status", options: ["Idea", "Writing", "Scheduled", "Posted"] },
      { id: "c_date", name: "Post Date", type: "date", options: [] },
      { id: "c_approved", name: "Approved", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Why we built Docs + Canvas together", c_plat: "LinkedIn", c_status: "Scheduled", c_date: "2026-12-18", c_approved: true }),
    ],
  },
  {
    id: "seo-keywords",
    category: "Marketing",
    title: "SEO Keyword Tracker",
    description: "Monitor target keywords, search volume, rank, and content status.",
    columns: [
      { id: "c_name", name: "Keyword", type: "text", options: [] },
      { id: "c_vol", name: "Volume/mo", type: "number", options: [] },
      { id: "c_rank", name: "Rank", type: "number", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Target", "Drafting", "Published", "Top 10"] },
      { id: "c_owner", name: "Writer", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "collaborative whiteboard online", c_vol: 14200, c_rank: 18, c_status: "Published", c_owner: "Ananya" }),
    ],
  },
  {
    id: "campaign-tracker",
    category: "Marketing",
    title: "Campaign Tracker",
    description: "Measure launch campaigns by budget, leads, channel, and status.",
    columns: [
      { id: "c_name", name: "Campaign", type: "text", options: [] },
      { id: "c_channel", name: "Channel", type: "select", options: ["Email", "Paid Search", "Social", "Webinar"] },
      { id: "c_budget", name: "Budget ($)", type: "number", options: [] },
      { id: "c_leads", name: "Leads", type: "number", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Planning", "Live", "Completed"] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Product Hunt Launch", c_channel: "Social", c_budget: 1500, c_leads: 640, c_status: "Planning" }),
    ],
  },
  {
    id: "video-production",
    category: "Marketing",
    title: "Video Production",
    description: "Track scripts, filming dates, editing progress, and uploads.",
    columns: [
      { id: "c_name", name: "Video Title", type: "text", options: [] },
      { id: "c_status", name: "Stage", type: "status", options: ["Script", "Filming", "Editing", "Published"] },
      { id: "c_len", name: "Length (min)", type: "number", options: [] },
      { id: "c_date", name: "Publish Date", type: "date", options: [] },
      { id: "c_owner", name: "Editor", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Build a Notion Database in 3 Minutes", c_status: "Script", c_len: 4, c_date: "2026-12-26", c_owner: "Sam" }),
    ],
  },
  {
    id: "newsletter-issues",
    category: "Marketing",
    title: "Newsletter Issues",
    description: "Plan weekly newsletter themes, open rates, and send dates.",
    columns: [
      { id: "c_name", name: "Issue Subject", type: "text", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Outline", "Draft", "Scheduled", "Sent"] },
      { id: "c_open", name: "Open Rate (%)", type: "number", options: [] },
      { id: "c_date", name: "Send Date", type: "date", options: [] },
      { id: "c_ready", name: "QA Ready", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Issue #12: Real-Time Collaboration Tips", c_status: "Draft", c_open: 0, c_date: "2026-12-21", c_ready: false }),
    ],
  },

  // ── HR & Operations (5) ─────────────────────────────────────────
  {
    id: "applicant-tracker",
    category: "HR & Ops",
    title: "Hiring / ATS Pipeline",
    description: "Track candidates from application through interview and offer.",
    columns: [
      { id: "c_name", name: "Candidate", type: "text", options: [] },
      { id: "c_role", name: "Role", type: "select", options: ["Frontend", "Backend", "Designer", "PM"] },
      { id: "c_status", name: "Stage", type: "status", options: ["Applied", "Screen", "Interview", "Offer", "Hired"] },
      { id: "c_owner", name: "Interviewer", type: "person", options: [] },
      { id: "c_date", name: "Interview Date", type: "date", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Priya Mehta", c_role: "Frontend", c_status: "Interview", c_owner: "Maya", c_date: "2026-12-17" }),
    ],
  },
  {
    id: "employee-onboarding",
    category: "HR & Ops",
    title: "Employee Onboarding",
    description: "Ensure every new hire finishes tools, policies, and intros.",
    columns: [
      { id: "c_name", name: "Checklist Item", type: "text", options: [] },
      { id: "c_cat", name: "Area", type: "select", options: ["IT Setup", "Paperwork", "Culture", "Role"] },
      { id: "c_owner", name: "Buddy", type: "person", options: [] },
      { id: "c_date", name: "Due Date", type: "date", options: [] },
      { id: "c_done", name: "Done", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Provision GitHub & Clerk access", c_cat: "IT Setup", c_owner: "Shaswat", c_date: "2026-12-15", c_done: true }),
    ],
  },
  {
    id: "team-directory",
    category: "HR & Ops",
    title: "Team Directory",
    description: "Keep team roles, departments, start dates, and active status.",
    columns: [
      { id: "c_name", name: "Full Name", type: "text", options: [] },
      { id: "c_dept", name: "Department", type: "select", options: ["Engineering", "Design", "Product", "Growth"] },
      { id: "c_title", name: "Role", type: "text", options: [] },
      { id: "c_date", name: "Start Date", type: "date", options: [] },
      { id: "c_remote", name: "Remote", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Shaswat Prasad", c_dept: "Engineering", c_title: "Founder / Eng", c_date: "2026-01-10", c_remote: true }),
    ],
  },
  {
    id: "event-planner",
    category: "HR & Ops",
    title: "Event Planner",
    description: "Organize conferences, offsites, budgets, and vendor bookings.",
    columns: [
      { id: "c_name", name: "Task / Session", type: "text", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Pending", "Booked", "Confirmed", "Done"] },
      { id: "c_cost", name: "Cost ($)", type: "number", options: [] },
      { id: "c_date", name: "Date", type: "date", options: [] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Reserve workshop venue", c_status: "Booked", c_cost: 3200, c_date: "2027-01-20", c_owner: "Ananya" }),
    ],
  },
  {
    id: "sop-library",
    category: "HR & Ops",
    title: "SOP & Policy Library",
    description: "Central index for company SOPs, owners, and review dates.",
    columns: [
      { id: "c_name", name: "Policy / SOP", type: "text", options: [] },
      { id: "c_team", name: "Team", type: "select", options: ["All", "Engineering", "Support", "Security"] },
      { id: "c_status", name: "Status", type: "status", options: ["Draft", "Active", "Needs Review"] },
      { id: "c_owner", name: "Owner", type: "person", options: [] },
      { id: "c_date", name: "Review Date", type: "date", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Incident Response Playbook", c_team: "Engineering", c_status: "Active", c_owner: "Rohan", c_date: "2027-03-01" }),
    ],
  },

  // ── Finance & Support (4) ───────────────────────────────────────
  {
    id: "expense-tracker",
    category: "Finance",
    title: "Expense Tracker",
    description: "Track receipts, categories, amounts, and reimbursement status.",
    columns: [
      { id: "c_name", name: "Description", type: "text", options: [] },
      { id: "c_cat", name: "Category", type: "select", options: ["Software", "Travel", "Hardware", "Meals"] },
      { id: "c_amt", name: "Amount ($)", type: "number", options: [] },
      { id: "c_date", name: "Date", type: "date", options: [] },
      { id: "c_paid", name: "Reimbursed", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Domain renewal (draftboard.app)", c_cat: "Software", c_amt: 38, c_date: "2026-12-10", c_paid: true }),
    ],
  },
  {
    id: "invoice-log",
    category: "Finance",
    title: "Invoice Tracker",
    description: "Track client invoices, due dates, amounts, and payment status.",
    columns: [
      { id: "c_name", name: "Invoice # / Client", type: "text", options: [] },
      { id: "c_amt", name: "Amount ($)", type: "number", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Draft", "Sent", "Overdue", "Paid"] },
      { id: "c_date", name: "Due Date", type: "date", options: [] },
      { id: "c_owner", name: "Manager", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "INV-1042 · Acme Studio", c_amt: 4500, c_status: "Sent", c_date: "2026-12-30", c_owner: "Rohan" }),
    ],
  },
  {
    id: "support-tickets",
    category: "Finance",
    title: "Support Tickets",
    description: "Manage customer issues, priority, assignee, and resolution state.",
    columns: [
      { id: "c_name", name: "Ticket Subject", type: "text", options: [] },
      { id: "c_prio", name: "Priority", type: "select", options: ["Urgent", "High", "Normal", "Low"] },
      { id: "c_status", name: "Status", type: "status", options: ["New", "Open", "Waiting", "Solved"] },
      { id: "c_owner", name: "Agent", type: "person", options: [] },
      { id: "c_date", name: "Created", type: "date", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Cannot invite teammate email", c_prio: "High", c_status: "Solved", c_owner: "Ananya", c_date: "2026-12-12" }),
    ],
  },
  {
    id: "feature-requests",
    category: "Finance",
    title: "Customer Feedback",
    description: "Collect feature requests, vote counts, and product status.",
    columns: [
      { id: "c_name", name: "Request", type: "text", options: [] },
      { id: "c_area", name: "Area", type: "select", options: ["Docs", "Canvas", "Databases", "Forms"] },
      { id: "c_votes", name: "Votes", type: "number", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Under Review", "Planned", "Shipped"] },
      { id: "c_owner", name: "PM", type: "person", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Dark mode for editor", c_area: "Docs", c_votes: 42, c_status: "Planned", c_owner: "Shaswat" }),
    ],
  },

  // ── Personal & Study (5) ────────────────────────────────────────
  {
    id: "habit-tracker",
    category: "Personal",
    title: "Habit Tracker",
    description: "Build daily routines with category, streak count, and checkboxes.",
    columns: [
      { id: "c_name", name: "Habit", type: "text", options: [] },
      { id: "c_cat", name: "Category", type: "select", options: ["Health", "Focus", "Learning", "Mindset"] },
      { id: "c_streak", name: "Streak (days)", type: "number", options: [] },
      { id: "c_date", name: "Last Done", type: "date", options: [] },
      { id: "c_today", name: "Today", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "30m deep coding", c_cat: "Focus", c_streak: 14, c_date: "2026-12-12", c_today: true }),
      makeRow("r_2", { c_name: "Morning walk", c_cat: "Health", c_streak: 6, c_date: "2026-12-12", c_today: true }),
    ],
  },
  {
    id: "reading-list",
    category: "Personal",
    title: "Reading List",
    description: "Track books, articles, ratings, genre, and reading progress.",
    columns: [
      { id: "c_name", name: "Title", type: "text", options: [] },
      { id: "c_genre", name: "Genre", type: "select", options: ["Tech", "Design", "Business", "Fiction"] },
      { id: "c_status", name: "Status", type: "status", options: ["Want to Read", "Reading", "Finished"] },
      { id: "c_rating", name: "Rating (1-5)", type: "number", options: [] },
      { id: "c_date", name: "Finished On", type: "date", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "The Design of Everyday Things", c_genre: "Design", c_status: "Finished", c_rating: 5, c_date: "2026-11-28" }),
    ],
  },
  {
    id: "job-applications",
    category: "Personal",
    title: "Job Applications",
    description: "Organize companies, roles, interview stages, and follow-up dates.",
    columns: [
      { id: "c_name", name: "Company", type: "text", options: [] },
      { id: "c_role", name: "Role", type: "text", options: [] },
      { id: "c_status", name: "Status", type: "status", options: ["Saved", "Applied", "Interview", "Offer", "Rejected"] },
      { id: "c_date", name: "Applied Date", type: "date", options: [] },
      { id: "c_ref", name: "Referral", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Linear", c_role: "Product Engineer", c_status: "Saved", c_date: "2026-12-12", c_ref: false }),
    ],
  },
  {
    id: "study-planner",
    category: "Personal",
    title: "Exam & Study Planner",
    description: "Plan subjects, topics, confidence score, and exam dates.",
    columns: [
      { id: "c_name", name: "Topic", type: "text", options: [] },
      { id: "c_subj", name: "Subject", type: "select", options: ["DSA", "System Design", "OS", "DBMS"] },
      { id: "c_status", name: "Status", type: "status", options: ["Not Started", "Studying", "Revised", "Mastered"] },
      { id: "c_date", name: "Exam Date", type: "date", options: [] },
      { id: "c_done", name: "Notes Done", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Dynamic Programming", c_subj: "DSA", c_status: "Studying", c_date: "2027-01-08", c_done: true }),
    ],
  },
  {
    id: "travel-itinerary",
    category: "Personal",
    title: "Travel Itinerary",
    description: "Plan trips with dates, bookings, estimated cost, and checklist.",
    columns: [
      { id: "c_name", name: "Activity / Place", type: "text", options: [] },
      { id: "c_type", name: "Type", type: "select", options: ["Flight", "Hotel", "Food", "Sightseeing"] },
      { id: "c_cost", name: "Cost ($)", type: "number", options: [] },
      { id: "c_date", name: "Date", type: "date", options: [] },
      { id: "c_booked", name: "Booked", type: "checkbox", options: [] },
    ],
    rows: [
      makeRow("r_1", { c_name: "Check-in Boutique Hotel", c_type: "Hotel", c_cost: 240, c_date: "2027-01-14", c_booked: true }),
    ],
  },
];

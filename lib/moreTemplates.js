const doc = (id, name, category, description, title, html) => ({
  id,
  name,
  category,
  description,
  title,
  html,
});

const frame = (id, x, y, w, h, text, fill = "rgba(255,255,255,0.7)", stroke = "#94a3b8") => ({
  id,
  type: "frame",
  x,
  y,
  width: w,
  height: h,
  fill,
  stroke,
  strokeWidth: 1.5,
  opacity: 1,
  text,
});

const rect = (id, x, y, w, h, text, fill = "#dbeafe", stroke = "#2f55ff") => ({
  id,
  type: "rect",
  x,
  y,
  width: w,
  height: h,
  fill,
  stroke,
  strokeWidth: 1.5,
  opacity: 1,
  text,
});

const sticky = (id, x, y, w, h, text, fill = "#fef3c7", stroke = "#d97706") => ({
  id,
  type: "sticky",
  x,
  y,
  width: w,
  height: h,
  fill,
  stroke,
  strokeWidth: 1.5,
  opacity: 1,
  text,
});

const circle = (id, x, y, w, h, text, fill = "#dbeafe", stroke = "#2f55ff") => ({
  id,
  type: "circle",
  x,
  y,
  width: w,
  height: h,
  fill,
  stroke,
  strokeWidth: 1.5,
  opacity: 1,
  text,
});

const diamond = (id, x, y, w, h, text, fill = "#fef3c7", stroke = "#d97706") => ({
  id,
  type: "diamond",
  x,
  y,
  width: w,
  height: h,
  fill,
  stroke,
  strokeWidth: 1.5,
  opacity: 1,
  text,
});

const edge = (id, from, to, kind = "arrow", style = "straight", label = "") => ({
  id,
  from,
  to,
  kind,
  style,
  label,
});

export const EXTRA_DOC_TEMPLATES = [
  doc(
    "sdd",
    "Software Design Doc (SDD)",
    "Engineering",
    "Architecture overview, schema table, APIs, and security checklist.",
    "SDD — Core Service",
    `<h1>Software Design Document</h1><p><strong>Author:</strong> @engineer · <strong>Status:</strong> In Review · <strong>Target:</strong> Q4</p><h2>1. System Overview</h2><p>High-level goals, non-goals, and architectural boundaries.</p><h2>2. Data Schema</h2><table><tr><th>Collection</th><th>Primary Key</th><th>Key Indexes</th><th>Notes</th></tr><tr><td>users</td><td>id</td><td>email</td><td>Managed via Clerk</td></tr><tr><td>documents</td><td>_id</td><td>userId, updatedAt</td><td>Soft-delete enabled</td></tr></table><h2>3. Security Checklist</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Authenticate all private routes</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Validate request payloads and ObjectIds</p></div></li></ul>`
  ),
  doc(
    "api-spec",
    "REST API Specification",
    "Engineering",
    "Authentication headers, endpoint contract table, and error codes.",
    "API Spec — v1",
    `<h1>REST API Specification (v1)</h1><p><strong>Base URL:</strong> <code>https://api.example.com/v1</code></p><h2>Authentication</h2><p>Pass Bearer token in the <code>Authorization</code> header on all protected endpoints.</p><h2>Endpoints</h2><table><tr><th>Method</th><th>Path</th><th>Description</th><th>Auth</th></tr><tr><td>GET</td><td>/files</td><td>List workspace documents &amp; canvases</td><td>Required</td></tr><tr><td>POST</td><td>/files</td><td>Create a blank document or canvas</td><td>Required</td></tr><tr><td>PATCH</td><td>/files/:id</td><td>Update title, content, or folder</td><td>Editor+</td></tr><tr><td>DELETE</td><td>/files/:id</td><td>Soft-delete to Trash</td><td>Owner</td></tr></table><h2>Error Codes</h2><ul><li><strong>400</strong> — Invalid input or malformed ID</li><li><strong>401</strong> — Missing or expired session</li><li><strong>403</strong> — Insufficient role permissions</li></ul>`
  ),
  doc(
    "okr-tracker",
    "Quarterly OKR Tracker",
    "Product",
    "Objectives, measurable key results table, and confidence checks.",
    "OKRs — Q1",
    `<h1>Quarterly OKR Plan</h1><p><strong>Quarter:</strong> Q1 · <strong>Owner:</strong> Leadership Team</p><h2>Objective 1: Accelerate Activation</h2><table><tr><th>Key Result</th><th>Baseline</th><th>Target</th><th>Status</th></tr><tr><td>First-doc creation within 5 min</td><td>48%</td><td>75%</td><td>In Progress</td></tr><tr><td>Team invite acceptance rate</td><td>22%</td><td>45%</td><td>Planned</td></tr></table><h2>Objective 2: Improve Reliability</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Maintain 99.9% API uptime</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Cut p95 save latency below 120ms</p></div></li></ul>`
  ),
  doc(
    "sprint-plan",
    "Sprint Planning Doc",
    "Engineering",
    "Team capacity, sprint backlog table, risks, and demo checklist.",
    "Sprint 14 Planning",
    `<h1>Sprint 14 Planning</h1><p><strong>Duration:</strong> 2 weeks · <strong>Sprint Goal:</strong> Ship templates gallery &amp; multi-project tracker.</p><h2>Capacity</h2><table><tr><th>Member</th><th>Focus</th><th>Available Days</th></tr><tr><td>Alex</td><td>Frontend / Canvas</td><td>9</td></tr><tr><td>Maya</td><td>Backend / API</td><td>8</td></tr></table><h2>Committed Backlog</h2><table><tr><th>Ticket</th><th>Story</th><th>Owner</th><th>Points</th></tr><tr><td>DB-101</td><td>Add project lead selector</td><td>Alex</td><td>3</td></tr><tr><td>DB-102</td><td>Form CSV export</td><td>Maya</td><td>5</td></tr></table><h2>Risks</h2><ul><li>Third-party font CDN latency during builds</li></ul>`
  ),
  doc(
    "post-mortem",
    "Incident Post-Mortem",
    "Operations",
    "Blameless root cause analysis, timeline table, and follow-ups.",
    "Post-Mortem — INC-204",
    `<h1>Incident Post-Mortem: INC-204</h1><p><strong>Severity:</strong> SEV-2 · <strong>Duration:</strong> 34 min · <strong>Impact:</strong> Autosave retries increased</p><h2>Timeline</h2><table><tr><th>Time (UTC)</th><th>Event</th></tr><tr><td>10:02</td><td>Alert triggered for elevated 5xx rate</td></tr><tr><td>10:11</td><td>Root cause isolated to unindexed query</td></tr><tr><td>10:36</td><td>Index deployed; latency normalized</td></tr></table><h2>Root Cause</h2><p>A new filter query scanned full collection without a compound index.</p><h2>Action Items</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Add compound index check to PR template</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Configure automated query-time alerts</p></div></li></ul>`
  ),
  doc(
    "qa-test-plan",
    "QA Test Plan",
    "Engineering",
    "Test matrix, browser coverage, edge cases, and release sign-off.",
    "QA Test Plan",
    `<h1>QA Test Plan</h1><h2>Scope</h2><p>Verify authentication, document autosave, canvas export, and per-file sharing before production rollout.</p><h2>Test Matrix</h2><table><tr><th>Area</th><th>Scenario</th><th>Expected Result</th><th>Pass</th></tr><tr><td>Auth</td><td>Sign in via Google</td><td>Redirects to /dashboard</td><td>TBD</td></tr><tr><td>Sharing</td><td>Viewer tries PATCH</td><td>Returns 403 Forbidden</td><td>TBD</td></tr><tr><td>Export</td><td>Download .docx</td><td>Opens cleanly in Word</td><td>TBD</td></tr></table><h2>Exit Criteria</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Zero open P0/P1 defects</p></div></li></ul>`
  ),
  doc(
    "security-audit",
    "Security Audit Report",
    "Engineering",
    "Assessment summary, severity findings table, and remediation steps.",
    "Security Audit Report",
    `<h1>Security Audit Report</h1><p><strong>Scope:</strong> Web app, API routes, MongoDB access layer</p><h2>Executive Summary</h2><p>Overall posture is strong with Clerk session protection and strict route guards.</p><h2>Findings Summary</h2><table><tr><th>ID</th><th>Severity</th><th>Area</th><th>Status</th></tr><tr><td>SEC-01</td><td>Low</td><td>Rate limiting on public form POST</td><td>Planned</td></tr><tr><td>SEC-02</td><td>Info</td><td>Add CSP headers</td><td>Backlog</td></tr></table>`
  ),
  doc(
    "onboarding-guide",
    "Employee Onboarding Guide",
    "Operations",
    "First 30 days checklist, key contacts table, and setup links.",
    "New Hire Onboarding",
    `<h1>Welcome to the Team!</h1><h2>Week 1 Setup</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Accept Draftboard &amp; GitHub workspace invites</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Run local environment and verify tests</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Schedule intro chats with team leads</p></div></li></ul><h2>Key Contacts</h2><table><tr><th>Role</th><th>Contact</th><th>Focus</th></tr><tr><td>Product Lead</td><td>@product</td><td>Roadmap &amp; specs</td></tr><tr><td>Eng Lead</td><td>@eng</td><td>Architecture &amp; deploys</td></tr></table>`
  ),
  doc(
    "employee-handbook",
    "Employee Handbook",
    "Operations",
    "Culture principles, remote guidelines, PTO, and communication norms.",
    "Team Handbook",
    `<h1>Company Handbook</h1><h2>Core Values</h2><ul><li>Clarity over noise</li><li>Default to transparency</li><li>Ship small, learn fast</li></ul><h2>Working Norms</h2><p>Core collaboration hours are 10am–3pm local time; async updates live in Draftboard specs and task boards.</p><h2>Time Off Policy</h2><p>Submit planned PTO at least two weeks in advance and assign backup coverage in Project Tracker.</p>`
  ),
  doc(
    "performance-review",
    "Performance Review",
    "Operations",
    "Self-assessment, achievements, competency table, and growth plan.",
    "H2 Performance Review",
    `<h1>Performance Review — H2</h1><p><strong>Employee:</strong> Name · <strong>Reviewer:</strong> Manager</p><h2>Top Achievements</h2><ul><li>Delivered key product milestone ahead of schedule</li><li>Mentored 2 engineers through architecture reviews</li></ul><h2>Competencies</h2><table><tr><th>Area</th><th>Rating</th><th>Notes</th></tr><tr><td>Execution</td><td>Strong</td><td>Consistent weekly delivery</td></tr><tr><td>Collaboration</td><td>Exceeds</td><td>Clear specs &amp; thorough reviews</td></tr></table><h2>Growth Goals (Next 6 Months)</h2><p>Lead cross-functional launch from discovery through post-launch analytics.</p>`
  ),
  doc(
    "gtm-plan",
    "Go-To-Market (GTM) Plan",
    "Business",
    "Target segments, positioning, launch channels, and readiness checklist.",
    "GTM Launch Plan",
    `<h1>Go-To-Market Plan</h1><h2>Target Audience</h2><p>Product, design, and engineering teams consolidating docs and whiteboards.</p><h2>Channel Strategy</h2><table><tr><th>Channel</th><th>Objective</th><th>Owner</th><th>Launch Date</th></tr><tr><td>Product Hunt</td><td>Top 5 daily launch</td><td>Marketing</td><td>TBD</td></tr><tr><td>Email Newsletter</td><td>Re-engage waitlist</td><td>Growth</td><td>TBD</td></tr></table><h2>Launch Checklist</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Finalize pricing &amp; landing page copy</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Prepare demo video and screenshots</p></div></li></ul>`
  ),
  doc(
    "content-calendar",
    "Content Calendar",
    "Business",
    "Publishing schedule table, SEO keywords, and distribution checklist.",
    "Monthly Content Calendar",
    `<h1>Content Calendar</h1><table><tr><th>Date</th><th>Title</th><th>Format</th><th>Owner</th><th>Status</th></tr><tr><td>Week 1</td><td>Unified Docs + Canvas Workflow</td><td>Blog Post</td><td>Alex</td><td>Draft</td></tr><tr><td>Week 2</td><td>Templates Library Tour</td><td>Video</td><td>Sam</td><td>Planned</td></tr><tr><td>Week 3</td><td>Team Collaboration Guide</td><td>Guide</td><td>Maya</td><td>Review</td></tr></table><h2>Pre-Publish Checklist</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Add meta title, description &amp; OG image</p></div></li></ul>`
  ),
  doc(
    "brand-guide",
    "Brand Style Guide",
    "Design",
    "Voice principles, color tokens table, and typography hierarchy.",
    "Brand Style Guide",
    `<h1>Brand Style Guide</h1><h2>Voice &amp; Tone</h2><p>Direct, calm, practical, and free of buzzwords.</p><h2>Color Palette</h2><table><tr><th>Token</th><th>Hex</th><th>Usage</th></tr><tr><td>Ink</td><td>#141413</td><td>Headings, primary buttons</td></tr><tr><td>Paper</td><td>#FAF9F6</td><td>Global background</td></tr><tr><td>Cobalt</td><td>#2F55FF</td><td>Active states, links, highlights</td></tr></table><h2>Typography</h2><p>Primary UI &amp; editorial copy: Geist Sans · Metadata &amp; code: Geist Mono.</p>`
  ),
  doc(
    "investor-memo",
    "Investor Pitch Memo",
    "Business",
    "Thesis, problem/solution, traction metrics table, and funding ask.",
    "Investor Memo",
    `<h1>Investor Memo</h1><h2>The Problem</h2><p>Teams split context across separate document editors, whiteboards, and task trackers.</p><h2>The Solution</h2><p>One multiplayer workspace connecting A4 specs, infinite canvases, forms, and project tracking.</p><h2>Traction</h2><table><tr><th>Metric</th><th>Current</th><th>MoM Growth</th></tr><tr><td>Active Workspaces</td><td>TBD</td><td>+25%</td></tr><tr><td>Docs Created</td><td>TBD</td><td>+40%</td></tr></table><h2>The Ask</h2><p>Raising seed capital to accelerate real-time sync infrastructure and enterprise controls.</p>`
  ),
  doc(
    "annual-budget",
    "Annual Budget Plan",
    "Business",
    "Category allocations, quarterly forecast table, and approval checklist.",
    "Annual Budget — 2027",
    `<h1>Annual Budget Plan</h1><table><tr><th>Category</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th></tr><tr><td>Infrastructure</td><td>$4,000</td><td>$4,500</td><td>$5,000</td><td>$5,500</td></tr><tr><td>Design &amp; Tools</td><td>$1,200</td><td>$1,200</td><td>$1,400</td><td>$1,400</td></tr><tr><td>Marketing</td><td>$3,000</td><td>$5,000</td><td>$4,500</td><td>$6,000</td></tr></table><h2>Notes</h2><p>Review variance against actuals at the end of each month.</p>`
  ),
  doc(
    "invoice",
    "Professional Invoice",
    "Business",
    "Bill from/to header, itemized services table, and payment terms.",
    "Invoice #2026-001",
    `<h1>INVOICE #2026-001</h1><p><strong>From:</strong> Your Studio · hello@example.com<br/><strong>Bill To:</strong> Client Company · billing@client.com<br/><strong>Due Date:</strong> Net 30</p><table><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr><tr><td>Product Design Sprint</td><td>1</td><td>$4,500</td><td>$4,500</td></tr><tr><td>Frontend Implementation</td><td>1</td><td>$6,000</td><td>$6,000</td></tr><tr><td colspan="3"><strong>Total Due</strong></td><td><strong>$10,500</strong></td></tr></table><p>Thank you for your business!</p>`
  ),
  doc(
    "consulting-sow",
    "Statement of Work (SOW)",
    "Business",
    "Project scope, deliverable milestones, payment schedule, and sign-off.",
    "Statement of Work",
    `<h1>Statement of Work</h1><h2>1. Scope</h2><p>Design and build the customer-facing portal including authentication, workspace management, and exports.</p><h2>2. Deliverables</h2><table><tr><th>Phase</th><th>Deliverable</th><th>Fee %</th></tr><tr><td>Phase 1</td><td>Wireframes &amp; Technical Spec</td><td>30%</td></tr><tr><td>Phase 2</td><td>Core Build &amp; QA</td><td>40%</td></tr><tr><td>Phase 3</td><td>Launch &amp; Handover</td><td>30%</td></tr></table><h2>3. Approval</h2><p>Client Signature: ____________________ · Date: __________</p>`
  ),
  doc(
    "research-paper",
    "Academic Research Paper",
    "Personal",
    "Abstract, introduction, methodology, results table, and references.",
    "Research Paper Draft",
    `<h1>Paper Title</h1><p><strong>Authors:</strong> First Author, Second Author</p><h2>Abstract</h2><p>Concise summary of the research question, methodology, and primary findings.</p><h2>1. Introduction</h2><p>Background context and contribution statement.</p><h2>2. Methodology</h2><p>Describe dataset, controls, and evaluation criteria.</p><h2>3. Results</h2><table><tr><th>Model</th><th>Accuracy</th><th>Latency</th></tr><tr><td>Baseline</td><td>82.4%</td><td>45ms</td></tr><tr><td>Proposed</td><td>91.2%</td><td>38ms</td></tr></table><h2>References</h2><ol><li>Author et al., Title, Year.</li></ol>`
  ),
  doc(
    "case-study",
    "Customer Case Study",
    "Product",
    "Challenge, solution, impact metrics table, and customer quote.",
    "Case Study — Acme Corp",
    `<h1>Case Study: How Acme Corp Cut Review Time by 50%</h1><blockquote>"Moving specs and diagrams into one workspace saved our product team hours every week."</blockquote><h2>The Challenge</h2><p>Specs lived in one tool while architecture diagrams went stale in another.</p><h2>Results</h2><table><tr><th>Metric</th><th>Before</th><th>After</th></tr><tr><td>Spec review cycle</td><td>6 days</td><td>3 days</td></tr><tr><td>Tools needed</td><td>4</td><td>1</td></tr></table>`
  ),
  doc(
    "changelog",
    "Release Notes & Changelog",
    "Product",
    "Release highlights, New/Fixed/Breaking table, and upgrade notes.",
    "Release Notes — v2.5",
    `<h1>Release Notes — v2.5</h1><p><strong>Released:</strong> December 2026</p><h2>Highlights</h2><ul><li>50+ Document &amp; Canvas templates in the new gallery</li><li>Multi-project tracker with dedicated Project Leads</li><li>Form Builder Studio with 8 background themes</li></ul><h2>Details</h2><table><tr><th>Type</th><th>Change</th></tr><tr><td>New</td><td>Drag-to-resize images in A4 editor</td></tr><tr><td>New</td><td>True OOXML .docx export</td></tr><tr><td>Improved</td><td>Paginated A4 sheet dividers</td></tr></table>`
  ),
];

export const EXTRA_CANVAS_TEMPLATES = [
  {
    id: "sys-arch",
    name: "System Architecture",
    category: "Diagram",
    description: "Client, CDN, API Gateway, Auth, DB, Cache, and Queue.",
    content: {
      objects: [
        rect("sa-1", 40, 170, 130, 70, "Web Client", "#f3f1ec", "#141413"),
        rect("sa-2", 220, 170, 130, 70, "CDN / Edge", "#dbeafe", "#2f55ff"),
        rect("sa-3", 410, 170, 150, 70, "API Server", "#dbeafe", "#2f55ff"),
        rect("sa-4", 630, 60, 150, 65, "Clerk Auth", "#fef3c7", "#d97706"),
        rect("sa-5", 630, 170, 150, 70, "MongoDB", "#d1fae5", "#059669"),
        rect("sa-6", 630, 285, 150, 65, "Redis Cache", "#ffe4e6", "#e11d48"),
      ],
      edges: [
        edge("sae-1", "sa-1", "sa-2", "arrow", "straight", "HTTPS"),
        edge("sae-2", "sa-2", "sa-3", "arrow", "straight"),
        edge("sae-3", "sa-3", "sa-4", "arrow", "elbow"),
        edge("sae-4", "sa-3", "sa-5", "arrow", "straight"),
        edge("sae-5", "sa-3", "sa-6", "arrow", "elbow"),
      ],
    },
  },
  {
    id: "microservices",
    name: "Microservices Map",
    category: "Diagram",
    description: "Gateway routing to Auth, Orders, Billing & Notify services.",
    content: {
      objects: [
        rect("ms-gw", 310, 40, 220, 65, "API Gateway", "#141413", "#141413"),
        rect("ms-1", 60, 175, 160, 70, "Auth Service", "#dbeafe", "#2f55ff"),
        rect("ms-2", 250, 175, 160, 70, "Docs Service", "#d1fae5", "#059669"),
        rect("ms-3", 440, 175, 160, 70, "Billing Service", "#fef3c7", "#d97706"),
        rect("ms-4", 630, 175, 160, 70, "Notify Service", "#ffe4e6", "#e11d48"),
        rect("ms-db", 260, 315, 320, 65, "Shared Event Bus", "#ede9fe", "#6366f1"),
      ],
      edges: [
        edge("mse-1", "ms-gw", "ms-1", "arrow", "elbow"),
        edge("mse-2", "ms-gw", "ms-2", "arrow", "elbow"),
        edge("mse-3", "ms-gw", "ms-3", "arrow", "elbow"),
        edge("mse-4", "ms-gw", "ms-4", "arrow", "elbow"),
        edge("mse-5", "ms-2", "ms-db", "arrow", "straight"),
        edge("mse-6", "ms-3", "ms-db", "arrow", "straight"),
      ],
    },
  },
  {
    id: "er-schema",
    name: "ER Database Schema",
    category: "Diagram",
    description: "Users, Workspaces, Projects, and Tasks entity relationships.",
    content: {
      objects: [
        rect("er-u", 70, 90, 170, 100, "Users\nid, email, name", "#f3f1ec", "#141413"),
        rect("er-w", 320, 90, 180, 100, "Workspaces\nid, ownerId, roles", "#dbeafe", "#2f55ff"),
        rect("er-p", 320, 260, 180, 100, "Projects\nid, leadEmail", "#fef3c7", "#d97706"),
        rect("er-t", 590, 260, 180, 100, "Tasks\nid, projectId, status", "#d1fae5", "#059669"),
      ],
      edges: [
        edge("ere-1", "er-u", "er-w", "line", "straight", "1:N"),
        edge("ere-2", "er-w", "er-p", "line", "straight", "1:N"),
        edge("ere-3", "er-p", "er-t", "line", "straight", "1:N"),
      ],
    },
  },
  {
    id: "user-journey",
    name: "User Journey Map",
    category: "Design",
    description: "Awareness, Onboarding, Activation, and Retention stages.",
    content: {
      objects: [
        frame("uj-1", 40, 60, 185, 300, "Awareness", "rgba(219,234,254,0.35)", "#2f55ff"),
        frame("uj-2", 245, 60, 185, 300, "Onboarding", "rgba(254,243,199,0.45)", "#d97706"),
        frame("uj-3", 450, 60, 185, 300, "Activation", "rgba(209,250,229,0.45)", "#059669"),
        frame("uj-4", 655, 60, 185, 300, "Retention", "rgba(237,233,254,0.45)", "#6366f1"),
        sticky("ujs-1", 58, 120, 150, 80, "Visits landing page"),
        sticky("ujs-2", 263, 120, 150, 80, "Signs up via Google"),
        sticky("ujs-3", 468, 120, 150, 80, "Creates first doc"),
        sticky("ujs-4", 673, 120, 150, 80, "Shares with team"),
      ],
      edges: [],
    },
  },
  {
    id: "service-blueprint",
    name: "Service Blueprint",
    category: "Design",
    description: "Frontstage actions, backstage processes, and support layer.",
    content: {
      objects: [
        frame("sb-1", 40, 40, 790, 110, "Frontstage (User sees)", "rgba(219,234,254,0.3)", "#2f55ff"),
        frame("sb-2", 40, 170, 790, 110, "Backstage (System)", "rgba(254,243,199,0.3)", "#d97706"),
        frame("sb-3", 40, 300, 790, 110, "Support Infrastructure", "rgba(209,250,229,0.3)", "#059669"),
        rect("sb-n1", 100, 80, 180, 50, "Submit Form", "#ffffff", "#2f55ff"),
        rect("sb-n2", 100, 210, 180, 50, "Validate Payload", "#ffffff", "#d97706"),
        rect("sb-n3", 100, 340, 180, 50, "MongoDB Write", "#ffffff", "#059669"),
      ],
      edges: [
        edge("sbe-1", "sb-n1", "sb-n2", "arrow", "straight"),
        edge("sbe-2", "sb-n2", "sb-n3", "arrow", "straight"),
      ],
    },
  },
  {
    id: "product-roadmap",
    name: "Quarterly Roadmap",
    category: "Planning",
    description: "Q1–Q4 swimlane roadmap for product initiatives.",
    content: {
      objects: [
        frame("rm-1", 40, 60, 190, 320, "Q1", "rgba(219,234,254,0.35)", "#2f55ff"),
        frame("rm-2", 245, 60, 190, 320, "Q2", "rgba(209,250,229,0.35)", "#059669"),
        frame("rm-3", 450, 60, 190, 320, "Q3", "rgba(254,243,199,0.4)", "#d97706"),
        frame("rm-4", 655, 60, 190, 320, "Q4", "rgba(243,241,236,0.7)", "#64748b"),
        sticky("rmn-1", 58, 120, 155, 75, "A4 Editor v2", "#dbeafe", "#2f55ff"),
        sticky("rmn-2", 263, 120, 155, 75, "Forms Studio", "#d1fae5", "#059669"),
        sticky("rmn-3", 468, 120, 155, 75, "Live Yjs Cursors", "#fef3c7", "#d97706"),
        sticky("rmn-4", 673, 120, 155, 75, "Enterprise SSO", "#f3f1ec", "#64748b"),
      ],
      edges: [],
    },
  },
  {
    id: "swot",
    name: "SWOT Analysis",
    category: "Business",
    description: "2×2 matrix for Strengths, Weaknesses, Opportunities, Threats.",
    content: {
      objects: [
        frame("sw-1", 80, 50, 340, 170, "Strengths", "rgba(209,250,229,0.45)", "#059669"),
        frame("sw-2", 440, 50, 340, 170, "Weaknesses", "rgba(255,228,230,0.45)", "#e11d48"),
        frame("sw-3", 80, 240, 340, 170, "Opportunities", "rgba(219,234,254,0.45)", "#2f55ff"),
        frame("sw-4", 440, 240, 340, 170, "Threats", "rgba(254,243,199,0.45)", "#d97706"),
      ],
      edges: [],
    },
  },
  {
    id: "eisenhower",
    name: "Eisenhower Matrix",
    category: "Planning",
    description: "Urgent vs. Important 2×2 prioritization grid.",
    content: {
      objects: [
        frame("ei-1", 80, 50, 340, 170, "Do First (Urgent + Important)", "rgba(255,228,230,0.45)", "#e11d48"),
        frame("ei-2", 440, 50, 340, 170, "Schedule (Important)", "rgba(219,234,254,0.45)", "#2f55ff"),
        frame("ei-3", 80, 240, 340, 170, "Delegate (Urgent)", "rgba(254,243,199,0.45)", "#d97706"),
        frame("ei-4", 440, 240, 340, 170, "Eliminate", "rgba(243,241,236,0.7)", "#94a3b8"),
      ],
      edges: [],
    },
  },
  {
    id: "lean-canvas",
    name: "Lean Business Canvas",
    category: "Business",
    description: "One-page startup canvas: Problem, UVP, Channels & Revenue.",
    content: {
      objects: [
        frame("lc-1", 40, 40, 160, 250, "Problem"),
        frame("lc-2", 210, 40, 160, 120, "Solution"),
        frame("lc-3", 210, 170, 160, 120, "Key Metrics"),
        frame("lc-4", 380, 40, 160, 250, "Unique Value Prop", "rgba(219,234,254,0.35)", "#2f55ff"),
        frame("lc-5", 550, 40, 160, 120, "Channels"),
        frame("lc-6", 550, 170, 160, 120, "Segments"),
        frame("lc-7", 40, 305, 330, 100, "Cost Structure"),
        frame("lc-8", 380, 305, 330, 100, "Revenue Streams", "rgba(209,250,229,0.4)", "#059669"),
      ],
      edges: [],
    },
  },
  {
    id: "impact-effort",
    name: "Impact vs. Effort",
    category: "Product",
    description: "Sort ideas into Quick Wins, Big Bets, Fill-ins, and Avoid.",
    content: {
      objects: [
        frame("ie-1", 80, 50, 340, 170, "Quick Wins (High Impact, Low Effort)", "rgba(209,250,229,0.45)", "#059669"),
        frame("ie-2", 440, 50, 340, 170, "Major Projects", "rgba(219,234,254,0.45)", "#2f55ff"),
        frame("ie-3", 80, 240, 340, 170, "Fill-ins"),
        frame("ie-4", 440, 240, 340, 170, "Time Sinks (Avoid)", "rgba(255,228,230,0.4)", "#e11d48"),
      ],
      edges: [],
    },
  },
  {
    id: "org-chart",
    name: "Organization Chart",
    category: "Team",
    description: "Hierarchical reporting structure from CEO to team leads.",
    content: {
      objects: [
        rect("oc-1", 340, 40, 180, 65, "CEO / Founder", "#141413", "#141413"),
        rect("oc-2", 100, 165, 180, 65, "VP Engineering", "#dbeafe", "#2f55ff"),
        rect("oc-3", 340, 165, 180, 65, "VP Product", "#d1fae5", "#059669"),
        rect("oc-4", 580, 165, 180, 65, "VP Design", "#fef3c7", "#d97706"),
        rect("oc-5", 100, 290, 180, 60, "Platform Lead", "#f3f1ec", "#64748b"),
        rect("oc-6", 340, 290, 180, 60, "Growth PM", "#f3f1ec", "#64748b"),
      ],
      edges: [
        edge("oce-1", "oc-1", "oc-2", "line", "elbow"),
        edge("oce-2", "oc-1", "oc-3", "line", "straight"),
        edge("oce-3", "oc-1", "oc-4", "line", "elbow"),
        edge("oce-4", "oc-2", "oc-5", "line", "straight"),
        edge("oce-5", "oc-3", "oc-6", "line", "straight"),
      ],
    },
  },
  {
    id: "cicd",
    name: "CI/CD Pipeline",
    category: "Diagram",
    description: "Commit → Lint → Test → Build → Stage → Production.",
    content: {
      objects: [
        rect("ci-1", 30, 175, 110, 65, "Commit", "#f3f1ec", "#141413"),
        rect("ci-2", 170, 175, 110, 65, "Lint", "#dbeafe", "#2f55ff"),
        rect("ci-3", 310, 175, 110, 65, "Tests", "#dbeafe", "#2f55ff"),
        rect("ci-4", 450, 175, 110, 65, "Build", "#fef3c7", "#d97706"),
        diamond("ci-5", 590, 155, 100, 105, "QA?"),
        rect("ci-6", 720, 175, 110, 65, "Deploy", "#d1fae5", "#059669"),
      ],
      edges: [
        edge("cie-1", "ci-1", "ci-2"),
        edge("cie-2", "ci-2", "ci-3"),
        edge("cie-3", "ci-3", "ci-4"),
        edge("cie-4", "ci-4", "ci-5"),
        edge("cie-5", "ci-5", "ci-6", "arrow", "straight", "Pass"),
      ],
    },
  },
  {
    id: "event-storming",
    name: "Event Storming",
    category: "Brainstorm",
    description: "Commands, Domain Events, Aggregates, and Read Models.",
    content: {
      objects: [
        sticky("es-1", 80, 140, 150, 90, "Create Doc (Cmd)", "#dbeafe", "#2f55ff"),
        sticky("es-2", 290, 140, 150, 90, "Document Created", "#fef3c7", "#d97706"),
        sticky("es-3", 500, 140, 150, 90, "Collaborator Invited", "#fef3c7", "#d97706"),
        sticky("es-4", 710, 140, 140, 90, "Shared List (View)", "#d1fae5", "#059669"),
      ],
      edges: [
        edge("ese-1", "es-1", "es-2"),
        edge("ese-2", "es-2", "es-3"),
        edge("ese-3", "es-3", "es-4"),
      ],
    },
  },
  {
    id: "empathy-map",
    name: "Customer Empathy Map",
    category: "Design",
    description: "Says, Thinks, Does, and Feels around a central persona.",
    content: {
      objects: [
        frame("em-1", 60, 40, 350, 175, "Says"),
        frame("em-2", 440, 40, 350, 175, "Thinks"),
        frame("em-3", 60, 235, 350, 175, "Does"),
        frame("em-4", 440, 235, 350, 175, "Feels"),
        circle("em-c", 355, 165, 140, 120, "Persona"),
      ],
      edges: [],
    },
  },
  {
    id: "sales-funnel",
    name: "Sales Funnel",
    category: "Business",
    description: "Leads → MQL → SQL → Demo → Closed Won pipeline.",
    content: {
      objects: [
        rect("sf-1", 120, 45, 600, 58, "Leads (1,000)", "#dbeafe", "#2f55ff"),
        rect("sf-2", 180, 120, 480, 58, "MQL (420)", "#e0e7ff", "#4f46e5"),
        rect("sf-3", 240, 195, 360, 58, "SQL (180)", "#fef3c7", "#d97706"),
        rect("sf-4", 300, 270, 240, 58, "Demo (95)", "#ffedd5", "#ea580c"),
        rect("sf-5", 350, 345, 140, 58, "Won (38)", "#d1fae5", "#059669"),
      ],
      edges: [],
    },
  },
  {
    id: "design-sprint",
    name: "5-Day Design Sprint",
    category: "Team",
    description: "Understand, Sketch, Decide, Prototype, and Test columns.",
    content: {
      objects: [
        frame("ds-1", 30, 60, 155, 320, "Day 1: Map"),
        frame("ds-2", 198, 60, 155, 320, "Day 2: Sketch"),
        frame("ds-3", 366, 60, 155, 320, "Day 3: Decide"),
        frame("ds-4", 534, 60, 155, 320, "Day 4: Build"),
        frame("ds-5", 702, 60, 155, 320, "Day 5: Test", "rgba(209,250,229,0.4)", "#059669"),
      ],
      edges: [],
    },
  },
  {
    id: "now-next-later",
    name: "Now / Next / Later",
    category: "Planning",
    description: "Simple three-horizon product prioritization board.",
    content: {
      objects: [
        frame("nnl-1", 60, 60, 240, 320, "Now", "rgba(209,250,229,0.4)", "#059669"),
        frame("nnl-2", 330, 60, 240, 320, "Next", "rgba(219,234,254,0.4)", "#2f55ff"),
        frame("nnl-3", 600, 60, 240, 320, "Later", "rgba(243,241,236,0.7)", "#94a3b8"),
      ],
      edges: [],
    },
  },
  {
    id: "mobile-wireframe",
    name: "Mobile App Wireframe",
    category: "Design",
    description: "3-screen Login → Feed → Detail user flow.",
    content: {
      objects: [
        frame("mw-1", 90, 50, 190, 340, "1. Login"),
        frame("mw-2", 340, 50, 190, 340, "2. Home Feed"),
        frame("mw-3", 590, 50, 190, 340, "3. Detail View"),
        rect("mw-b1", 115, 290, 140, 38, "Sign In", "#141413", "#141413"),
        rect("mw-c1", 365, 120, 140, 80, "Card 1", "#f3f1ec", "#cbd5e1"),
        rect("mw-c2", 365, 220, 140, 80, "Card 2", "#f3f1ec", "#cbd5e1"),
      ],
      edges: [
        edge("mwe-1", "mw-1", "mw-2", "arrow", "straight"),
        edge("mwe-2", "mw-2", "mw-3", "arrow", "straight"),
      ],
    },
  },
  {
    id: "analytics-wireframe",
    name: "Dashboard Wireframe",
    category: "Design",
    description: "Sidebar, KPI cards, chart area, and data table sketch.",
    content: {
      objects: [
        frame("aw-s", 40, 40, 140, 360, "Sidebar"),
        rect("aw-k1", 200, 50, 190, 75, "KPI 1", "#f3f1ec", "#cbd5e1"),
        rect("aw-k2", 410, 50, 190, 75, "KPI 2", "#f3f1ec", "#cbd5e1"),
        rect("aw-k3", 620, 50, 190, 75, "KPI 3", "#f3f1ec", "#cbd5e1"),
        rect("aw-ch", 200, 145, 610, 130, "Primary Chart", "#dbeafe", "#2f55ff"),
        rect("aw-tb", 200, 295, 610, 105, "Data Table", "#faf9f6", "#cbd5e1"),
      ],
      edges: [],
    },
  },
  {
    id: "risk-matrix",
    name: "Risk Matrix",
    category: "Planning",
    description: "Likelihood × Impact risk heat zones.",
    content: {
      objects: [
        frame("rk-1", 80, 50, 340, 170, "High Impact · Low Likelihood", "rgba(254,243,199,0.5)", "#d97706"),
        frame("rk-2", 440, 50, 340, 170, "High Impact · High Likelihood", "rgba(255,228,230,0.55)", "#e11d48"),
        frame("rk-3", 80, 240, 340, 170, "Low Impact · Low Likelihood", "rgba(209,250,229,0.45)", "#059669"),
        frame("rk-4", 440, 240, 340, 170, "Low Impact · High Likelihood", "rgba(254,243,199,0.45)", "#d97706"),
      ],
      edges: [],
    },
  },
];

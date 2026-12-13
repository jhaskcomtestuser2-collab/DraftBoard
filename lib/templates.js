export const DOC_TEMPLATES = [
  {
    id: "prd",
    name: "Product Spec (PRD)",
    category: "Product",
    title: "PRD — Feature Name",
    html: `<h1>Product Requirements Document</h1>
<p><strong>Owner:</strong> @owner · <strong>Status:</strong> Draft</p>
<h2>1. Problem Statement</h2>
<p>Describe the user problem this release solves and why it matters now.</p>
<h2>2. Goals &amp; Metrics</h2>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Define primary success metric</p></div></li>
  <li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Confirm target launch window</p></div></li>
</ul>
<h2>3. Milestones</h2>
<table>
  <tr><th>Milestone</th><th>Owner</th><th>Target Date</th></tr>
  <tr><td>Design review</td><td>Design</td><td>TBD</td></tr>
  <tr><td>Beta rollout</td><td>Engineering</td><td>TBD</td></tr>
</table>`,
  },
  {
    id: "meeting-notes",
    name: "Meeting Notes",
    category: "Operations",
    title: "Meeting Notes — Weekly Sync",
    html: `<h1>Weekly Team Sync</h1>
<p><strong>Date:</strong> TBD · <strong>Attendees:</strong> Team</p>
<h2>Agenda</h2>
<ul><li>Progress since last week</li><li>Blockers &amp; open questions</li><li>Priorities for next week</li></ul>
<h2>Action Items</h2>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Share summary with stakeholders</p></div></li>
  <li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Update project timeline</p></div></li>
</ul>`,
  },
  {
    id: "resume",
    name: "Clean Resume",
    category: "Personal",
    title: "Resume — Full Name",
    html: `<h1>Full Name</h1>
<p>Product Engineer · email@example.com · City, Country</p>
<h2>Summary</h2>
<p>Builder focused on fast, collaborative web products with strong design craft and end-to-end ownership.</p>
<h2>Experience</h2>
<h3>Senior Software Engineer — Company</h3>
<p><em>2023 – Present</em></p>
<ul><li>Led architecture for real-time collaborative editor serving thousands of active users.</li><li>Reduced page load latency by 40% through caching and streaming.</li></ul>
<h2>Skills</h2>
<p>TypeScript, React, Next.js, Node.js, MongoDB, Tailwind CSS, ProseMirror</p>`,
  },
  {
    id: "rfc",
    name: "Engineering RFC",
    category: "Engineering",
    title: "RFC — System Architecture",
    html: `<h1>RFC: System Design Proposal</h1>
<p><strong>Author:</strong> @author · <strong>Reviewers:</strong> @team</p>
<h2>Context</h2>
<p>Summarize the technical constraint or scaling bottleneck motivating this proposal.</p>
<h2>Proposed Architecture</h2>
<p>Outline the components, data flow, and API contracts.</p>
<blockquote>Trade-off: prioritize reliability and clear failure modes over premature complexity.</blockquote>
<h2>Alternatives Considered</h2>
<ul><li>Option A — incremental refactor</li><li>Option B — dedicated service</li></ul>`,
  },
  {
    id: "proposal",
    name: "Project Proposal",
    category: "Business",
    title: "Project Proposal",
    html: `<h1>Project Proposal</h1>
<h2>Executive Summary</h2>
<p>A concise overview of the proposed initiative, scope, and expected business outcome.</p>
<h2>Scope &amp; Deliverables</h2>
<ul><li>Discovery &amp; technical audit</li><li>Interactive prototype</li><li>Production launch &amp; documentation</li></ul>
<h2>Budget &amp; Timeline</h2>
<table>
  <tr><th>Phase</th><th>Duration</th><th>Deliverable</th></tr>
  <tr><td>Phase 1</td><td>2 weeks</td><td>Spec &amp; wireframes</td></tr>
  <tr><td>Phase 2</td><td>4 weeks</td><td>Launch-ready build</td></tr>
</table>`,
  },
];

export const CANVAS_TEMPLATES = [
  {
    id: "flowchart",
    name: "Flowchart",
    category: "Diagram",
    content: {
      objects: [
        { id: "fc-1", type: "rect", x: 100, y: 120, width: 170, height: 80, fill: "#dbeafe", stroke: "#2f55ff", strokeWidth: 2, opacity: 1, text: "Start" },
        { id: "fc-2", type: "diamond", x: 340, y: 100, width: 160, height: 120, fill: "#fef3c7", stroke: "#d97706", strokeWidth: 2, opacity: 1, text: "Valid?" },
        { id: "fc-3", type: "rect", x: 580, y: 120, width: 170, height: 80, fill: "#d1fae5", stroke: "#059669", strokeWidth: 2, opacity: 1, text: "Complete" },
        { id: "fc-4", type: "sticky", x: 340, y: 280, width: 160, height: 90, fill: "#ffe4e6", stroke: "#e11d48", strokeWidth: 1.5, opacity: 1, text: "Fix & Retry" },
      ],
      edges: [
        { id: "fce-1", from: "fc-1", to: "fc-2", kind: "arrow", style: "straight", label: "Submit" },
        { id: "fce-2", from: "fc-2", to: "fc-3", kind: "arrow", style: "straight", label: "Yes" },
        { id: "fce-3", from: "fc-2", to: "fc-4", kind: "arrow", style: "straight", label: "No" },
      ],
    },
  },
  {
    id: "kanban",
    name: "Kanban Board",
    category: "Planning",
    content: {
      objects: [
        { id: "kb-f1", type: "frame", x: 60, y: 60, width: 240, height: 340, fill: "rgba(255,255,255,0.65)", stroke: "#cbd5e1", strokeWidth: 1.5, opacity: 1, text: "To Do" },
        { id: "kb-f2", type: "frame", x: 330, y: 60, width: 240, height: 340, fill: "rgba(255,255,255,0.65)", stroke: "#cbd5e1", strokeWidth: 1.5, opacity: 1, text: "In Progress" },
        { id: "kb-f3", type: "frame", x: 600, y: 60, width: 240, height: 340, fill: "rgba(255,255,255,0.65)", stroke: "#cbd5e1", strokeWidth: 1.5, opacity: 1, text: "Done" },
        { id: "kb-1", type: "sticky", x: 85, y: 110, width: 190, height: 95, fill: "#fef3c7", stroke: "#d97706", strokeWidth: 1.5, opacity: 1, text: "Draft Q3 roadmap" },
        { id: "kb-2", type: "sticky", x: 355, y: 110, width: 190, height: 95, fill: "#dbeafe", stroke: "#2f55ff", strokeWidth: 1.5, opacity: 1, text: "Build editor slash menu" },
        { id: "kb-3", type: "sticky", x: 625, y: 110, width: 190, height: 95, fill: "#d1fae5", stroke: "#059669", strokeWidth: 1.5, opacity: 1, text: "Ship Clerk auth" },
      ],
      edges: [],
    },
  },
  {
    id: "mindmap",
    name: "Mind Map",
    category: "Brainstorm",
    content: {
      objects: [
        { id: "mm-0", type: "circle", x: 340, y: 170, width: 180, height: 110, fill: "#dbeafe", stroke: "#2f55ff", strokeWidth: 2, opacity: 1, text: "Central Idea" },
        { id: "mm-1", type: "sticky", x: 90, y: 70, width: 165, height: 85, fill: "#fef3c7", stroke: "#d97706", strokeWidth: 1.5, opacity: 1, text: "Users & Pain Points" },
        { id: "mm-2", type: "sticky", x: 610, y: 70, width: 165, height: 85, fill: "#d1fae5", stroke: "#059669", strokeWidth: 1.5, opacity: 1, text: "Core Features" },
        { id: "mm-3", type: "sticky", x: 90, y: 290, width: 165, height: 85, fill: "#ffe4e6", stroke: "#e11d48", strokeWidth: 1.5, opacity: 1, text: "Risks" },
        { id: "mm-4", type: "sticky", x: 610, y: 290, width: 165, height: 85, fill: "#ffffff", stroke: "#64748b", strokeWidth: 1.5, opacity: 1, text: "Launch Plan" },
      ],
      edges: [
        { id: "mme-1", from: "mm-0", to: "mm-1", kind: "line", style: "curved" },
        { id: "mme-2", from: "mm-0", to: "mm-2", kind: "line", style: "curved" },
        { id: "mme-3", from: "mm-0", to: "mm-3", kind: "line", style: "curved" },
        { id: "mme-4", from: "mm-0", to: "mm-4", kind: "line", style: "curved" },
      ],
    },
  },
  {
    id: "retro",
    name: "Sprint Retro",
    category: "Team",
    content: {
      objects: [
        { id: "rt-1", type: "frame", x: 60, y: 60, width: 240, height: 320, fill: "rgba(209,250,229,0.45)", stroke: "#059669", strokeWidth: 1.5, opacity: 1, text: "Went well" },
        { id: "rt-2", type: "frame", x: 330, y: 60, width: 240, height: 320, fill: "rgba(255,228,230,0.45)", stroke: "#e11d48", strokeWidth: 1.5, opacity: 1, text: "Needs work" },
        { id: "rt-3", type: "frame", x: 600, y: 60, width: 240, height: 320, fill: "rgba(219,234,254,0.45)", stroke: "#2f55ff", strokeWidth: 1.5, opacity: 1, text: "Action items" },
        { id: "rt-n1", type: "sticky", x: 85, y: 115, width: 190, height: 85, fill: "#d1fae5", stroke: "#059669", strokeWidth: 1.5, opacity: 1, text: "Smooth launch review" },
        { id: "rt-n2", type: "sticky", x: 355, y: 115, width: 190, height: 85, fill: "#ffe4e6", stroke: "#e11d48", strokeWidth: 1.5, opacity: 1, text: "Earlier QA handoff" },
        { id: "rt-n3", type: "sticky", x: 625, y: 115, width: 190, height: 85, fill: "#dbeafe", stroke: "#2f55ff", strokeWidth: 1.5, opacity: 1, text: "Add automated tests" },
      ],
      edges: [],
    },
  },
  {
    id: "wireframe",
    name: "UI Wireframe",
    category: "Design",
    content: {
      objects: [
        { id: "wf-f", type: "frame", x: 100, y: 50, width: 640, height: 400, fill: "#ffffff", stroke: "#94a3b8", strokeWidth: 1.5, opacity: 1, text: "Landing Page Frame" },
        { id: "wf-nav", type: "rect", x: 120, y: 95, width: 600, height: 44, fill: "#f3f1ec", stroke: "#cbd5e1", strokeWidth: 1, opacity: 1, text: "Navbar · Logo · Links · CTA" },
        { id: "wf-hero", type: "rect", x: 120, y: 160, width: 340, height: 150, fill: "#faf9f6", stroke: "#cbd5e1", strokeWidth: 1, opacity: 1, text: "Hero Copy + Primary Button" },
        { id: "wf-img", type: "rect", x: 480, y: 160, width: 240, height: 150, fill: "#dbeafe", stroke: "#2f55ff", strokeWidth: 1, opacity: 1, text: "Product Preview" },
        { id: "wf-c1", type: "rect", x: 120, y: 330, width: 185, height: 95, fill: "#f8f7f4", stroke: "#cbd5e1", strokeWidth: 1, opacity: 1, text: "Feature 01" },
        { id: "wf-c2", type: "rect", x: 327, y: 330, width: 185, height: 95, fill: "#f8f7f4", stroke: "#cbd5e1", strokeWidth: 1, opacity: 1, text: "Feature 02" },
        { id: "wf-c3", type: "rect", x: 535, y: 330, width: 185, height: 95, fill: "#f8f7f4", stroke: "#cbd5e1", strokeWidth: 1, opacity: 1, text: "Feature 03" },
      ],
      edges: [],
    },
  },
];

import { EXTRA_CANVAS_TEMPLATES, EXTRA_DOC_TEMPLATES } from "./moreTemplates";

DOC_TEMPLATES.push(...EXTRA_DOC_TEMPLATES);
CANVAS_TEMPLATES.push(...EXTRA_CANVAS_TEMPLATES);

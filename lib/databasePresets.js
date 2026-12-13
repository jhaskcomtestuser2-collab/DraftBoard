import { MORE_DATABASE_PRESETS } from "./moreDatabasePresets";

export const COLUMN_TYPES = [
  { id: "text", label: "Text", glyph: "Aa" },
  { id: "number", label: "Number", glyph: "#" },
  { id: "status", label: "Status", glyph: "◐" },
  { id: "select", label: "Select", glyph: "▾" },
  { id: "date", label: "Date", glyph: "D" },
  { id: "checkbox", label: "Checkbox", glyph: "✓" },
  { id: "person", label: "Person", glyph: "@" },
];

export const DATABASE_PRESETS = [
  {
    id: "blank",
    category: "General",
    title: "Blank Database",
    description: "Start clean with Name, Status, Due Date, and Done columns.",
    columns: [
      { id: "c_name", name: "Name", type: "text", options: [] },
      {
        id: "c_status",
        name: "Status",
        type: "status",
        options: ["Not Started", "In Progress", "Review", "Done"],
      },
      { id: "c_date", name: "Due Date", type: "date", options: [] },
      { id: "c_person", name: "Owner", type: "person", options: [] },
      { id: "c_done", name: "Done", type: "checkbox", options: [] },
    ],
    rows: [
      {
        id: "r_1",
        cells: {
          c_name: "Example item",
          c_status: "In Progress",
          c_date: "",
          c_person: "",
          c_done: false,
        },
      },
    ],
  },
  {
    id: "roadmap",
    category: "Engineering",
    title: "Product Roadmap",
    description: "Track features, priority, target quarter, and release status.",
    columns: [
      { id: "c_name", name: "Feature", type: "text", options: [] },
      {
        id: "c_status",
        name: "Status",
        type: "status",
        options: ["Planned", "In Progress", "Beta", "Shipped"],
      },
      {
        id: "c_priority",
        name: "Priority",
        type: "select",
        options: ["P0 Critical", "P1 High", "P2 Medium", "P3 Low"],
      },
      { id: "c_points", name: "Points", type: "number", options: [] },
      { id: "c_owner", name: "Lead", type: "person", options: [] },
      { id: "c_date", name: "Launch Date", type: "date", options: [] },
    ],
    rows: [
      {
        id: "r_1",
        cells: {
          c_name: "Real-time multiplayer cursors",
          c_status: "Shipped",
          c_priority: "P0 Critical",
          c_points: 8,
          c_owner: "Maya",
          c_date: "2026-12-12",
        },
      },
      {
        id: "r_2",
        cells: {
          c_name: "Notion-style databases",
          c_status: "In Progress",
          c_priority: "P1 High",
          c_points: 13,
          c_owner: "Shaswat",
          c_date: "2026-12-18",
        },
      },
      {
        id: "r_3",
        cells: {
          c_name: "AI Writing Assistant",
          c_status: "Planned",
          c_priority: "P2 Medium",
          c_points: 21,
          c_owner: "Sam",
          c_date: "2026-12-28",
        },
      },
    ],
  },
  {
    id: "crm",
    category: "Business",
    title: "CRM Leads",
    description: "Manage sales leads, deal values, stages, and follow-up dates.",
    columns: [
      { id: "c_name", name: "Company", type: "text", options: [] },
      {
        id: "c_stage",
        name: "Stage",
        type: "status",
        options: ["New", "Qualified", "Proposal", "Won", "Lost"],
      },
      { id: "c_value", name: "Deal Value ($)", type: "number", options: [] },
      { id: "c_owner", name: "Rep", type: "person", options: [] },
      { id: "c_date", name: "Follow-up", type: "date", options: [] },
      { id: "c_contacted", name: "Contacted", type: "checkbox", options: [] },
    ],
    rows: [
      {
        id: "r_1",
        cells: {
          c_name: "Acme Studio",
          c_stage: "Proposal",
          c_value: 18500,
          c_owner: "Rohan",
          c_date: "2026-12-16",
          c_contacted: true,
        },
      },
      {
        id: "r_2",
        cells: {
          c_name: "Northstar Labs",
          c_stage: "Qualified",
          c_value: 9200,
          c_owner: "Ananya",
          c_date: "2026-12-20",
          c_contacted: true,
        },
      },
    ],
  },
  {
    id: "content",
    category: "Marketing",
    title: "Content Calendar",
    description: "Plan blog posts, videos, and social launches by date.",
    columns: [
      { id: "c_name", name: "Headline", type: "text", options: [] },
      {
        id: "c_channel",
        name: "Channel",
        type: "select",
        options: ["Blog", "YouTube", "LinkedIn", "Newsletter"],
      },
      {
        id: "c_status",
        name: "Status",
        type: "status",
        options: ["Idea", "Drafting", "Editing", "Published"],
      },
      { id: "c_author", name: "Author", type: "person", options: [] },
      { id: "c_date", name: "Publish Date", type: "date", options: [] },
    ],
    rows: [
      {
        id: "r_1",
        cells: {
          c_name: "Launching Draftboard Databases",
          c_channel: "Blog",
          c_status: "Drafting",
          c_author: "Shaswat",
          c_date: "2026-12-19",
        },
      },
      {
        id: "r_2",
        cells: {
          c_name: "60s Canvas Walkthrough",
          c_channel: "YouTube",
          c_status: "Idea",
          c_author: "Maya",
          c_date: "2026-12-24",
        },
      },
    ],
  },
  ...MORE_DATABASE_PRESETS,
];

export const DATABASE_CATEGORIES = [
  "All",
  "General",
  "Engineering",
  "Business",
  "Marketing",
  "HR & Ops",
  "Finance",
  "Personal",
];

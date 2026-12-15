export const FORM_PRESETS = [
  {
    id: "contact",
    themeColor: "#3459e7",
    bgTemplate: "ocean",
    name: "Contact Form",
    title: "Contact Us",
    description: "Send us a message and we will respond within one business day.",
    fields: [
      { type: "short_text", label: "Full Name", placeholder: "Jane Doe", required: true },
      { type: "email", label: "Email Address", placeholder: "jane@company.com", required: true },
      { type: "long_text", label: "How can we help?", placeholder: "Tell us more…", required: true },
    ],
  },
  {
    id: "feedback",
    themeColor: "#8a45cb",
    bgTemplate: "lavender",
    name: "Feedback Survey",
    title: "Product Feedback",
    description: "Help us improve by sharing a quick rating and note.",
    fields: [
      { type: "rating", label: "How satisfied are you?", required: true },
      {
        type: "radio",
        label: "Would you recommend us?",
        options: ["Definitely", "Maybe", "Not yet"],
        required: true,
      },
      {
        type: "long_text",
        label: "What should we improve next?",
        placeholder: "Share your thoughts…",
        required: false,
      },
    ],
  },
  {
    id: "rsvp",
    themeColor: "#c34925",
    bgTemplate: "sunset",
    name: "Event RSVP",
    title: "Event RSVP",
    description: "Confirm your attendance for our upcoming session.",
    fields: [
      { type: "short_text", label: "Your Name", required: true },
      { type: "email", label: "Email", required: true },
      {
        type: "select",
        label: "Session Preference",
        options: ["Morning", "Afternoon", "Recording only"],
        required: true,
      },
      { type: "date", label: "Preferred Date", required: false },
    ],
  },

  {
    id: "application",
    name: "Job application",
    title: "Job application",
    themeColor: "#087768",
    bgTemplate: "mint",
    description: "Tell us about your experience and the role you’re interested in.",
    fields: [
      { type: "short_text", label: "Full name", required: true },
      { type: "email", label: "Email address", required: true },
      {
        type: "select",
        label: "Department",
        options: ["Design", "Engineering", "Marketing", "Operations"],
        required: true,
      },
      { type: "short_text", label: "Portfolio or profile link" },
      { type: "long_text", label: "Which project are you most proud of?", required: true },
      { type: "date", label: "When could you start?" },
    ],
  },
  {
    id: "brief",
    name: "Project brief",
    title: "Project brief",
    themeColor: "#a3406a",
    bgTemplate: "paper",
    description: "Share the goals, timeline, and scope for your next project.",
    fields: [
      { type: "short_text", label: "Project name", required: true },
      { type: "email", label: "Contact email", required: true },
      {
        type: "checkbox",
        label: "What do you need?",
        options: ["Brand identity", "Website", "Product design", "Content"],
        required: true,
      },
      { type: "long_text", label: "What would success look like?", required: true },
      { type: "date", label: "Target launch date" },
    ],
  },
];
export const BLANK_FORM = {
  id: "blank",
  name: "Blank form",
  title: "Untitled Form",
  themeColor: "#3459e7",
  bgTemplate: "dots",
  description: "",
  fields: [],
};

export function filterForms(forms, query, status, sort) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return forms
    .filter((form) => {
      if (status === "live" && !form.published) return false;
      if (status === "draft" && form.published) return false;
      if (status === "responses" && !form.responseCount) return false;
      const str = [form.title, form.description, form.slug].join(" ").toLowerCase();
      return words.every((word) => str.includes(word));
    })
    .sort((a, b) => {
      if (sort === "name") return a.title.localeCompare(b.title);
      if (sort === "responses") return b.responseCount - a.responseCount;
      if (sort === "activity") return new Date(b.lastResponseAt || 0) - new Date(a.lastResponseAt || 0);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
}

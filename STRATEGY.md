# How to Stand Out from Google Docs and Google Forms

> Based on the project's file names only. Check these points against what actually works in the app.

We already have things Google Docs and Forms don't offer in one place: docs, canvas, databases, slides (Studio), forms and tasks in a single workspace. Don't try to beat Google on basics. Win on the following.

## 1. Position it as an all-in-one workspace

- Google splits this across Docs, Forms, Sheets, Slides and Jamboard (now shut down). We have one app, so we could use a line like "Docs, canvas, database, forms and slides in one place. No tab-switching."
- Link the pieces so they work together. Examples: a form response creates a database row or a task, a canvas embeds inside a doc (`DocEmbeds`, `CanvasEmbedModal`), and a doc becomes a published page (`/p/[slug]`).
- This is the strongest and most defensible angle. Notion works this way, so aim for Notion's feel at INR pricing.

## 2. Forms: where we can clearly beat Google Forms

Google Forms is plain and hard to brand. Lean into these:

- **Real design control**: themes, custom branding, logo, fonts and colors (we have `formThemes.js`). Google's themes are limited.
- **Looks like a conversation**: one question per screen, Typeform-style, with smooth animations.
- **Conditional logic and branching**, calculated scores, and file upload without needing a Google login. Respondents shouldn't need an account.
- **Responses go somewhere useful**: into a database view, a task, or an email or WhatsApp alert, instead of a spreadsheet.
- **Indian-market extras**: UPI/Razorpay payment fields in forms, and WhatsApp share. That's a big gap, since Google Forms has no payment collection.
- **Response analytics and CSV export** (the export route exists). Add charts.

## 3. Docs: where we can beat Google Docs

- **Slash commands and blocks** (Notion-style), with embeds for canvas, databases, forms and videos (we have `InsertPaletteModal`, `DocEmbeds`).
- **Better templates**: we have `templates.js` and `moreTemplates.js`. Make them useful for our market, such as resumes, invoices, GST bills, project proposals, student notes and business plans.
- **One-click publish** to a clean public page with a custom URL, with no Google-style sharing settings to work through.
- **Version history, comments and a command palette** are already there. Polish them, because speed and feel matter.
- **AI**: summarise, rewrite, or generate a form or doc from a prompt. This is the biggest current differentiator.

## 4. Things that make people switch

- **Speed and polish**: fast load, no lag, a clean design. A good first-run experience helps most, with templates ready so a user gets something done in 30 seconds.
- **Price and locale**: INR pricing, UPI, GST invoices, and support for Indian languages (Hindi and others, including Devanagari fonts in the editor).
- **No Google lock-in**: easy import and export (`.docx` export exists, so add Google Docs and Forms import), so people can leave Google without losing their work.
- **Privacy**: data stays in a service we control, with no ads and no data mining. The `security` page can say so.
- **Niche focus**: pick one audience first. Students, freelancers, small businesses, creators and agencies each need different templates. "Best form and doc tool for Indian freelancers" beats "better Google Docs".

## 5. What to do first

1. Make forms the headline feature (themes, one-question-at-a-time view, payment fields), because that's where we can win fastest.
2. Add AI generation of docs and forms from a prompt.
3. Build the cross-links, such as form → database/task and canvas → doc.
4. Add Google import so switching is easy.
5. Then add INR pricing (Razorpay). Keep a generous free tier so people try it.

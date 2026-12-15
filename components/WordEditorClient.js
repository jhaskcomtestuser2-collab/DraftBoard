"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import Highlight from "@tiptap/extension-highlight";
import LinkExtension from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import {
  Color,
  FontFamily,
  FontSize,
  LineHeight,
  TextStyle,
} from "@tiptap/extension-text-style";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { preloadFontsFromHtml } from "../lib/editorFonts";
import { loadOfflineDoc, saveOfflineDoc } from "../lib/idb";
import { Indent } from "../lib/tiptapExtensions";
import { useRealtimeRoom } from "../lib/useRealtimeRoom";
import CollabPanel from "./CollabPanel";
import { CanvasEmbed, PageBreak } from "./DocEmbeds";
import { BrandMark, CursorIcon, IconCanvas, IconCheck, IconClose, IconDoc, IconSearch } from "./Icons";
import { ResizableImage } from "./ResizableImageExtension";
import InsertPaletteModal from "./InsertPaletteModal";
import FontFamilyDropdown from "./FontFamilyDropdown";
import ShareModal from "./ShareModal";
import TextStyleDropdown from "./TextStyleDropdown";
import { FontSizeDropdown, LineHeightDropdown } from "./ToolbarSelects";
import VersionHistoryDrawer from "./VersionHistoryDrawer";
import DocumentSlides from "./DocumentSlides";

const MARGINS = {
  normal: { label: "Normal", pad: "22mm 22mm" },
  narrow: { label: "Narrow", pad: "12mm 12mm" },
  wide: { label: "Wide", pad: "26mm 34mm" },
};

function countWords(text) {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export default function WordEditorClient({ documentId, ref, split, active = true, onSplit, onNote, onSaveStatus }) {
  const { user } = useUser();
  const saveTimerRef = useRef(null);
  const imageInputRef = useRef(null);
  const hydratedRef = useRef(false);

  const [title, setTitle] = useState("Untitled Document");

  const applyingRemoteRef = useRef(false);
  const editorInstanceRef = useRef(null);
  const liveTimerRef = useRef(null);
  const pageRef = useRef(null);

  const handleDocRemoteEvent = useCallback((msg) => {
    const ed = editorInstanceRef.current;
    if (!ed) return;
    if (msg.type === "doc_update" && typeof msg.html === "string") {
      if (ed.getHTML() === msg.html) return;
      applyingRemoteRef.current = true;
      const sel = ed.state.selection;
      ed.commands.setContent(msg.html, { emitUpdate: false });
      try {
        const maxPos = ed.state.doc.content.size;
        ed.commands.setTextSelection({
          from: Math.min(sel.from, maxPos),
          to: Math.min(sel.to, maxPos),
        });
      } catch {
        // Ignore selection restore mismatch
      }
      applyingRemoteRef.current = false;
    } else if (msg.type === "doc_title" && typeof msg.title === "string") {
      setTitle(msg.title);
    }
  }, []);

  const {
    cursors,
    sendCursor,
    sendCursorLeave,
    sendEvent: sendDocEvent,
  } = useRealtimeRoom(
    documentId,
    user?.firstName || "Member",
    handleDocRemoteEvent
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("saved"); // saved | saving | offline | error
  const [marginPreset, setMarginPreset] = useState("normal");
  const [orientation, setOrientation] = useState("portrait"); // portrait | landscape
  const [docZoom, setDocZoom] = useState(1);
  const [focusMode, setFocusMode] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [headings, setHeadings] = useState([]);
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [paragraphCount, setParagraphCount] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  // Find & Replace UI
  const [findOpen, setFindOpen] = useState(false);
  const [findTerm, setFindTerm] = useState("");
  const [replaceTerm, setReplaceTerm] = useState("");
  const [matchCount, setMatchCount] = useState(null);

  // Link dialog UI
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [insertMenuOpen, setInsertMenuOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [pageBg, setPageBg] = useState("#ffffff");
  const [allFiles, setAllFiles] = useState([]);
  const [docHtmlLength, setDocHtmlLength] = useState(0);

  const persistDocument = useCallback(
    async (nextTitle, nextHtml) => {
      const safeTitle = nextTitle.trim() || "Untitled Document";
      // Always persist locally in IndexedDB for offline resilience
      saveOfflineDoc(documentId, { title: safeTitle, content: nextHtml });
      setSaveState("saving");
      try {
        const res = await fetch(`/api/files/${documentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: safeTitle, content: nextHtml }),
        });
        if (!res.ok) throw new Error("Save failed");
        setSaveState("saved");
      } catch {
        setSaveState(
          typeof navigator !== "undefined" && !navigator.onLine
            ? "offline"
            : "error"
        );
      }
    },
    [documentId]
  );

  const scheduleSave = useCallback(
    (nextTitle, nextHtml) => {
      if (!hydratedRef.current) return;
      setSaveState("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        persistDocument(nextTitle, nextHtml);
      }, 650);
    },
    [persistDocument]
  );

  const refreshStats = useCallback((ed) => {
    const plain = ed.getText() || "";
    setWordCount(countWords(plain));
    setCharCount(plain.trim().length);
    setParagraphCount(
      plain
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean).length
    );
    const items = [];
    let breaks = 0;
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        items.push({
          pos,
          level: node.attrs.level,
          text: node.textContent || `Untitled H${node.attrs.level}`,
        });
      }
      if (node.type.name === "pageBreak") {
        breaks += 1;
      }
    });
    setHeadings(items);
    setPageCount(breaks + 1);
  }, []);
  const titleRef = useRef(title);
  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: false,
        underline: false,
      }),
      Underline,
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      LineHeight,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
      }),
      ResizableImage.configure({
        inline: false,
        allowBase64: true,
      }),
      PageBreak,
      CanvasEmbed,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      Indent,
      Placeholder.configure({
        placeholder: "Start typing your document, or insert a heading, list, table, or image…",
      }),
    ],
    content: "",
    onUpdate: ({ editor: ed }) => {
      if (applyingRemoteRef.current) return;
      refreshStats(ed);
      const html = ed.getHTML();
      setDocHtmlLength(html.length);
      scheduleSave(titleRef.current, html);
      // Fast live broadcast to other open tabs / collaborators (120ms debounce)
      if (liveTimerRef.current) clearTimeout(liveTimerRef.current);
      liveTimerRef.current = setTimeout(() => {
        sendDocEvent({ type: "doc_update", html });
      }, 120);
    },
  });

  // Keep latest editor instance in ref for realtime callback
  useEffect(() => {
    editorInstanceRef.current = editor;
  }, [editor]);

  // Load document from MongoDB (falling back to IndexedDB if offline)
  useEffect(() => {
    if (!editor) return;
    let active = true;

    fetch(`/api/files/${documentId}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Document not found");
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const file = data.file;
        if (file.type !== "document") throw new Error("This file is not a document.");
        const html = typeof file.content === "string" ? file.content : "";
        preloadFontsFromHtml(html);
        setTitle(file.title || "Untitled Document");
        editor.commands.setContent(html, { emitUpdate: false });
        refreshStats(editor);
        hydratedRef.current = true;
        setError("");
      })
      .catch(async (err) => {
        const cached = await loadOfflineDoc(documentId);
        if (!active) return;
        if (cached) {
          setTitle(cached.title || "Untitled Document");
          editor.commands.setContent(cached.content || "", { emitUpdate: false });
          const plain = editor.getText() || "";
          setWordCount(countWords(plain));
          setCharCount(plain.trim().length);
          hydratedRef.current = true;
          setSaveState("offline");
          setError("");
        } else {
          setError(err.message || "Unable to load document");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [documentId, editor, refreshStats]);

  const openInsertMenu = useCallback(() => {
    setInsertMenuOpen(true);
    fetch("/api/files")
      .then((r) => (r.ok ? r.json() : { files: [] }))
      .then((d) => setAllFiles(d.files || []))
      .catch(() => {});
  }, []);

  useEffect(() => { onSaveStatus?.(saveState); }, [onSaveStatus, saveState]);
  useImperativeHandle(ref, () => ({
    retrySave() {
      if (editor && hydratedRef.current) persistDocument(titleRef.current, editor.getHTML());
    },
    insertText(text) {
      if (!editor || loading || error) return false;
      const blocks = text.split("\n").map(line => ({
        type: "paragraph", content: line ? [{ type: "text", text: line }] : [],
      }));
      return editor.chain().focus().insertContentAt(editor.state.selection.to, blocks).run();
    },
  }), [editor, loading, error, persistDocument]);

  function copySelectionToNote() {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, "\n").trim();
    if (!text) {
      window.alert("Select some document text to copy to a sticky note.");
      return;
    }
    onNote(text);
  }

  // Ctrl/Cmd+S & Ctrl/Cmd+F shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!active || !hydratedRef.current) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        if (editor) persistDocument(titleRef.current, editor.getHTML());
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        openInsertMenu();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, editor, openInsertMenu, persistDocument]);

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    sendDocEvent({ type: "doc_title", title: nextTitle });
    if (editor && hydratedRef.current) {
      scheduleSave(nextTitle, editor.getHTML());
    }
  };

  const handleHeadingSelect = (value) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    switch (value) {
      case "p":
        chain.setParagraph().unsetFontSize().unsetColor().run();
        break;
      case "title":
        chain.setHeading({ level: 1 }).setFontSize("36px").run();
        break;
      case "subtitle":
        chain.setHeading({ level: 2 }).setFontSize("20px").setColor("#6b7280").run();
        break;
      case "lead":
        chain.setParagraph().setFontSize("18px").run();
        break;
      case "blockquote":
        chain.toggleBlockquote().run();
        break;
      case "codeBlock":
        chain.toggleCodeBlock().run();
        break;
      case "callout":
        chain
          .insertContent(
            '<blockquote><p><strong>Note:</strong> Write an important highlight or tip here…</p></blockquote>'
          )
          .run();
        break;
      case "bulletList":
        chain.toggleBulletList().run();
        break;
      case "orderedList":
        chain.toggleOrderedList().run();
        break;
      case "taskList":
        chain.toggleTaskList().run();
        break;
      case "divider":
        chain.setHorizontalRule().run();
        break;
      default:
        if (value.startsWith("h")) {
          chain
            .toggleHeading({ level: Number(value.replace("h", "")) })
            .unsetFontSize()
            .run();
        }
        break;
    }
  };

  const currentHeadingValue = () => {
    if (!editor) return "p";
    if (editor.isActive("codeBlock")) return "codeBlock";
    if (editor.isActive("blockquote")) return "blockquote";
    if (editor.isActive("taskList")) return "taskList";
    if (editor.isActive("bulletList")) return "bulletList";
    if (editor.isActive("orderedList")) return "orderedList";
    for (let i = 1; i <= 6; i += 1) {
      if (editor.isActive("heading", { level: i })) return `h${i}`;
    }
    return "p";
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        editor.chain().focus().setImage({ src: reader.result, alt: file.name }).run();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const resizeSelectedImage = (width) => {
    if (!editor || !editor.isActive("image")) return;
    editor.chain().focus().updateAttributes("image", { width }).run();
  };

  const openLinkDialog = () => {
    if (!editor) return;
    const existing = editor.getAttributes("link").href || "";
    setLinkUrl(existing);
    setLinkOpen(true);
  };

  const applyLink = (e) => {
    e.preventDefault();
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().setLink({ href: trimmed }).run();
    }
    setLinkOpen(false);
  };

  const runFindCount = (term) => {
    if (!editor || !term) {
      setMatchCount(null);
      return;
    }
    const text = editor.getText();
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = text.match(new RegExp(escaped, "gi"));
    setMatchCount(matches ? matches.length : 0);
  };

  const runReplaceAll = () => {
    if (!editor || !findTerm) return;
    const escaped = findTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const html = editor.getHTML().replace(new RegExp(escaped, "gi"), replaceTerm);
    editor.commands.setContent(html, { emitUpdate: true });
    runFindCount(findTerm);
  };

  const htmlToMarkdown = () => {
    if (!editor) return "";
    let md = editor.getHTML();
    md = md
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
      .replace(/<h4[^>]*>(.*?)<\/h4>/gi, "#### $1\n\n")
      .replace(/<h5[^>]*>(.*?)<\/h5>/gi, "##### $1\n\n")
      .replace(/<h6[^>]*>(.*?)<\/h6>/gi, "###### $1\n\n")
      .replace(/<li[^>]*data-checked="true"[^>]*>([\s\S]*?)<\/li>/gi, "- [x] $1\n")
      .replace(/<li[^>]*data-checked="false"[^>]*>([\s\S]*?)<\/li>/gi, "- [ ] $1\n")
      .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n")
      .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, "> $1\n\n")
      .replace(/<(strong|b)[^>]*>(.*?)<\/\1>/gi, "**$2**")
      .replace(/<(em|i)[^>]*>(.*?)<\/\1>/gi, "*$2*")
      .replace(/<code[^>]*>(.*?)<\/code>/gi, "`$1`")
      .replace(/<hr[^>]*\/?>/gi, "\n---\n\n")
      .replace(/<div[^>]*data-page-break="true"[^>]*>.*?<\/div>/gi, "\n---\n\n")
      .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    return `# ${title.trim() || "Untitled Document"}\n\n${md}`;
  };

  const copyPlainText = () => {
    if (!editor) return;
    navigator.clipboard?.writeText(editor.getText());
    setExportOpen(false);
  };

  const copyMarkdown = () => {
    if (!editor) return;
    navigator.clipboard?.writeText(htmlToMarkdown());
    setExportOpen(false);
  };

  const copyHtml = () => {
    if (!editor) return;
    navigator.clipboard?.writeText(editor.getHTML());
    setExportOpen(false);
  };

  const exportPlainText = () => {
    if (!editor) return;
    const content = `${title.trim() || "Untitled Document"}\n${"=".repeat(32)}\n\n${editor.getText()}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    if (!editor) return;
    const payload = JSON.stringify(
      {
        title: title.trim() || "Untitled Document",
        exportedAt: new Date().toISOString(),
        wordCount,
        charCount,
        pageCount,
        document: editor.getJSON(),
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const insertDateStamp = () => {
    const label = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    editor?.chain().focus().insertContent(`${label} `).run();
    setInsertMenuOpen(false);
  };

  const insertCallout = () => {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<blockquote><strong>Note:</strong> Write an important highlight or takeaway here.</blockquote>`
      )
      .run();
    setInsertMenuOpen(false);
  };

  const exportDocxCompatible = () => {
    const link = document.createElement("a");
    link.href = `/api/files/${documentId}/export-docx`;
    link.download = `${(title.trim() || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.docx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const embedCanvas = (file) => {
    editor
      ?.chain()
      .focus()
      .insertCanvasEmbed({ canvasId: file.id, canvasTitle: file.title })
      .run();
    setInsertMenuOpen(false);
  };

  const insertMentionLink = (file) => {
    const href = file.type === "canvas" ? `/canvas/${file.id}` : `/document/${file.id}`;
    const label = file.type === "canvas" ? `@canvas:${file.title}` : `@doc:${file.title}`;
    editor
      ?.chain()
      .focus()
      .insertContent(`<a href="${href}">${label}</a> `)
      .run();
    setInsertMenuOpen(false);
  };

  const exportMarkdown = () => {
    if (!editor) return;
    const md = htmlToMarkdown();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportHtml = () => {
    if (!editor) return;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${title}</title></head><body>${editor.getHTML()}</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || "document").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const insertImageByUrl = () => {
    if (!editor) return;
    const url = window.prompt("Enter image URL (https://…):");
    if (url && url.trim()) {
      editor.chain().focus().setImage({ src: url.trim() }).run();
    }
  };

  const jumpToHeading = (pos) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos + 1).scrollIntoView().run();
  };

  if (error && !loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <IconDoc className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">{error}</h1>
        <p className="mt-1 text-sm text-muted">
          The document may have been deleted or you don&apos;t have access.
        </p>
        <Link
          href="/dashboard/documents"
          className="mt-6 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-white hover:bg-foreground/90"
        >
          Back to Documents
        </Link>
      </div>
    );
  }

  return (
    <div className="writing-page flex min-h-screen flex-col bg-[#efede8]">
      {/* Top Header */}
      <header className="no-print sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Link
              href="/dashboard/documents"
              className="flex shrink-0 items-center rounded-lg p-1 hover:bg-surface-muted"
              title="Back to Documents"
            >
              <BrandMark className="h-6 w-6" />
            </Link>
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              aria-label="Document title"
              className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-sm font-semibold text-foreground outline-none hover:bg-surface-muted/70 focus:bg-background focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <div className="writing-doc-actions flex shrink-0 items-center gap-1">
            {!split && onSplit && (
              <button className="writing-launch" title="Open canvas alongside"
                aria-label="Open canvas alongside" onClick={onSplit}>
                <IconCanvas /><span>Canvas</span>
              </button>
            )}
            {split && (
              <button className="writing-launch" title="Copy selected text to a sticky note"
                aria-label="Copy selection to canvas" onMouseDown={e => e.preventDefault()} onClick={copySelectionToNote}>
                <IconCanvas /><span>To note</span>
              </button>
            )}
            {user && (
              <span className="mr-1 hidden items-center gap-1.5 text-[11px] text-muted xl:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {saveState === "saving"
                  ? "Saving…"
                  : saveState === "offline"
                    ? "Offline"
                    : saveState === "error"
                      ? "Save error"
                      : "Saved"}
              </span>
            )}

            <button
              type="button"
              onClick={() => setFindOpen((o) => !o)}
              className="rounded-md p-1.5 text-muted transition hover:bg-surface-muted hover:text-foreground"
              title="Find & Replace (Ctrl/⌘+F)"
              aria-label="Find and Replace"
            >
              <IconSearch className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setOutlineOpen((o) => !o)}
              className={`hidden rounded-md px-2.5 py-1.5 text-xs font-medium transition lg:inline-flex ${
                outlineOpen
                  ? "bg-surface-muted text-foreground"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              Outline
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen((h) => !h)}
              className={`hidden rounded-md px-2.5 py-1.5 text-xs font-medium transition lg:inline-flex ${
                historyOpen
                  ? "bg-surface-muted text-foreground"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              History
            </button>

            {/* Export Dropdown */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setExportOpen((o) => !o);
                  setLayoutOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-surface-muted hover:text-foreground"
              >
                Export ▾
              </button>
              {exportOpen && (
                <div className="absolute right-0 top-10 z-50 w-72 overflow-hidden rounded-2xl border border-border bg-surface p-2 text-xs shadow-xl">
                  <div className="px-2.5 pb-1.5 pt-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Download document
                  </div>
                  {[
                    {
                      badge: "DOC",
                      badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
                      title: "Microsoft Word (.docx)",
                      desc: "Editable OOXML document",
                      action: () => {
                        exportDocxCompatible();
                        setExportOpen(false);
                      },
                    },
                    {
                      badge: "PDF",
                      badgeCls: "bg-rose-50 text-rose-700 border-rose-200",
                      title: "PDF / Print (A4)",
                      desc: `${pageCount} ${pageCount === 1 ? "page" : "pages"} · ${orientation}`,
                      action: () => {
                        setExportOpen(false);
                        window.print();
                      },
                    },
                    {
                      badge: "MD",
                      badgeCls: "bg-slate-100 text-slate-700 border-slate-200",
                      title: "Markdown (.md)",
                      desc: "Headings, lists & checklists",
                      action: () => {
                        exportMarkdown();
                        setExportOpen(false);
                      },
                    },
                    {
                      badge: "HTML",
                      badgeCls: "bg-amber-50 text-amber-700 border-amber-200",
                      title: "Web Page (.html)",
                      desc: "Standalone HTML markup",
                      action: () => {
                        exportHtml();
                        setExportOpen(false);
                      },
                    },
                    {
                      badge: "TXT",
                      badgeCls: "bg-surface-muted text-foreground border-border",
                      title: "Plain Text (.txt)",
                      desc: "Clean unformatted text",
                      action: () => {
                        exportPlainText();
                        setExportOpen(false);
                      },
                    },
                    {
                      badge: "JSON",
                      badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
                      title: "JSON Backup (.json)",
                      desc: "Structured AST & stats",
                      action: () => {
                        exportJson();
                        setExportOpen(false);
                      },
                    },
                  ].map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={item.action}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-surface-muted"
                    >
                      <span
                        className={`inline-flex h-7 w-10 shrink-0 items-center justify-center rounded-md border font-mono text-[9px] font-bold ${item.badgeCls}`}
                      >
                        {item.badge}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">{item.title}</p>
                        <p className="text-[10.5px] text-muted">{item.desc}</p>
                      </div>
                    </button>
                  ))}

                  <div className="my-1.5 border-t border-border" />
                  <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Copy to clipboard
                  </div>
                  <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                    <button
                      type="button"
                      onClick={copyMarkdown}
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11px] font-medium hover:bg-surface-muted"
                    >
                      Markdown
                    </button>
                    <button
                      type="button"
                      onClick={copyHtml}
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11px] font-medium hover:bg-surface-muted"
                    >
                      HTML
                    </button>
                    <button
                      type="button"
                      onClick={copyPlainText}
                      className="rounded-lg border border-border bg-background px-2 py-1.5 text-[11px] font-medium hover:bg-surface-muted"
                    >
                      Text
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Layout Dropdown */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setLayoutOpen((o) => !o);
                  setExportOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-surface-muted hover:text-foreground"
              >
                Page ▾
              </button>
              {layoutOpen && (
                <div className="absolute right-0 top-9 z-40 w-52 space-y-3 rounded-xl border border-border bg-surface p-3 text-xs shadow-lg">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Orientation
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {["portrait", "landscape"].map((ori) => (
                        <button
                          key={ori}
                          type="button"
                          onClick={() => setOrientation(ori)}
                          className={`rounded-md border px-2 py-1 capitalize ${
                            orientation === ori
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-border bg-background hover:bg-surface-muted"
                          }`}
                        >
                          {ori}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Margins
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {Object.entries(MARGINS).map(([key, m]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setMarginPreset(key)}
                          className={`rounded-md border px-1.5 py-1 ${
                            marginPreset === key
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-border bg-background hover:bg-surface-muted"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Page tone
                    </p>
                    <div className="flex gap-1.5">
                      {[
                        { label: "White", hex: "#ffffff" },
                        { label: "Warm", hex: "#fdfbf6" },
                        { label: "Soft", hex: "#f4f5f7" },
                      ].map((tone) => (
                        <button
                          key={tone.hex}
                          type="button"
                          title={tone.label}
                          onClick={() => setPageBg(tone.hex)}
                          style={{ backgroundColor: tone.hex }}
                          className={`h-6 flex-1 rounded-md border ${
                            pageBg === tone.hex ? "ring-2 ring-accent border-accent" : "border-border"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFocusMode((f) => !f)}
              className={`hidden rounded-md px-2.5 py-1.5 text-xs font-medium transition xl:inline-flex ${
                focusMode
                  ? "bg-surface-muted text-foreground"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              {focusMode ? "Show bar" : "Focus"}
            </button>

            <button
              type="button"
              onClick={() => setCollabOpen((o) => !o)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                collabOpen
                  ? "bg-surface-muted text-foreground"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              Comments
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="ml-1 rounded-lg bg-foreground px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-foreground/90"
            >
              Share
            </button>

            <div className="ml-1">
              <Suspense fallback={<div className="h-7 w-7 rounded-full bg-surface-muted" />}>
                <UserButton />
              </Suspense>
            </div>
          </div>
        </div>

        {/* Clean Centered Formatting Toolbar — No Scrollbar */}
        {!focusMode && (
        <div className="writing-format border-t border-border bg-[#fbfbfa] px-3 py-1.5 sm:px-5">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-1 text-xs">
            {/* History */}
            <button
              type="button"
              title="Undo"
              onClick={() => editor?.chain().focus().undo().run()}
              className="rounded-md px-2 py-1 text-foreground hover:bg-surface-muted"
            >
              ↶
            </button>
            <button
              type="button"
              title="Redo"
              onClick={() => editor?.chain().focus().redo().run()}
              className="rounded-md px-2 py-1 text-foreground hover:bg-surface-muted"
            >
              ↷
            </button>

            <span className="mx-1 h-4 w-px bg-border" />

            {/* Text Style / Headings / Blocks */}
            <TextStyleDropdown
              value={currentHeadingValue()}
              onSelect={handleHeadingSelect}
            />

            {/* Font Family */}
            <FontFamilyDropdown
              onSelect={(value) =>
                editor?.chain().focus().setFontFamily(value).run()
              }
            />

            {/* Font Size */}
            <FontSizeDropdown
              onSelect={(value) =>
                editor?.chain().focus().setFontSize(value).run()
              }
            />

            {/* Line Spacing */}
            <LineHeightDropdown
              onSelect={(value) =>
                editor?.chain().focus().setLineHeight(value).run()
              }
            />

            <span className="mx-1 h-4 w-px bg-border" />

            {/* Formatting */}
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleBold().run()}
              title="Bold"
              className={`rounded-md px-2 py-1 font-bold ${
                editor?.isActive("bold") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              B
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              title="Italic"
              className={`rounded-md px-2 py-1 font-serif italic ${
                editor?.isActive("italic") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              I
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
              title="Underline"
              className={`rounded-md px-2 py-1 underline ${
                editor?.isActive("underline") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              U
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleStrike().run()}
              title="Strikethrough"
              className={`rounded-md px-2 py-1 line-through ${
                editor?.isActive("strike") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              S
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleHighlight({ color: "#fef08a" }).run()}
              title="Highlight"
              className={`rounded-md px-2 py-1 ${
                editor?.isActive("highlight") ? "bg-amber-200 text-foreground" : "hover:bg-surface-muted"
              }`}
            >
              Hi
            </button>
            <input
              type="color"
              title="Text color"
              aria-label="Text color"
              defaultValue="#141413"
              onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
              className="h-6 w-6 shrink-0 cursor-pointer rounded border border-border bg-surface p-0.5"
            />

            <span className="mx-1 h-4 w-px bg-border" />

            {/* Alignment */}
            <button
              type="button"
              onClick={() => editor?.chain().focus().setTextAlign("left").run()}
              title="Align left"
              className={`rounded-md px-1.5 py-1 ${
                editor?.isActive({ textAlign: "left" }) ? "bg-surface-muted font-semibold" : "text-muted hover:bg-surface-muted"
              }`}
            >
              L
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().setTextAlign("center").run()}
              title="Align center"
              className={`rounded-md px-1.5 py-1 ${
                editor?.isActive({ textAlign: "center" }) ? "bg-surface-muted font-semibold" : "text-muted hover:bg-surface-muted"
              }`}
            >
              C
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().setTextAlign("right").run()}
              title="Align right"
              className={`rounded-md px-1.5 py-1 ${
                editor?.isActive({ textAlign: "right" }) ? "bg-surface-muted font-semibold" : "text-muted hover:bg-surface-muted"
              }`}
            >
              R
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().setTextAlign("justify").run()}
              title="Justify"
              className={`hidden rounded-md px-1.5 py-1 sm:inline-block ${
                editor?.isActive({ textAlign: "justify" }) ? "bg-surface-muted font-semibold" : "text-muted hover:bg-surface-muted"
              }`}
            >
              J
            </button>

            {/* Indent */}
            <button
              type="button"
              onClick={() => editor?.chain().focus().outdent().run()}
              title="Outdent"
              className="rounded-md px-1.5 py-1 text-muted hover:bg-surface-muted hover:text-foreground"
            >
              ⇤
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().indent().run()}
              title="Indent"
              className="rounded-md px-1.5 py-1 text-muted hover:bg-surface-muted hover:text-foreground"
            >
              ⇥
            </button>

            <span className="mx-1 h-4 w-px bg-border" />

            {/* Lists */}
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
              className={`rounded-md px-2 py-1 ${
                editor?.isActive("bulletList") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              • List
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              className={`rounded-md px-2 py-1 ${
                editor?.isActive("orderedList") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              1. List
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().toggleTaskList().run()}
              className={`rounded-md px-2 py-1 ${
                editor?.isActive("taskList") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              Checklist
            </button>

            <span className="mx-1 h-4 w-px bg-border" />

            {/* Insert & More */}
            <button
              type="button"
              onClick={openLinkDialog}
              className={`rounded-md px-2 py-1 ${
                editor?.isActive("link") ? "bg-accent text-white" : "hover:bg-surface-muted"
              }`}
            >
              Link
            </button>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="rounded-md px-2 py-1 hover:bg-surface-muted"
            >
              Image
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
              title="Clear formatting"
              className="rounded-md px-2 py-1 text-muted hover:bg-surface-muted hover:text-foreground"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => editor?.chain().focus().insertPageBreak().run()}
              title="Insert new A4 page break"
              className="rounded-md px-2 py-1 text-foreground hover:bg-surface-muted"
            >
              + Page
            </button>
            <button
              type="button"
              onClick={openInsertMenu}
              className="ml-1 shrink-0 rounded-md border border-border bg-surface px-2.5 py-1 font-medium text-foreground shadow-2xs hover:bg-surface-muted"
            >
              + Insert /
            </button>
            <DocumentSlides
              documentId={documentId}
              saveState={saveState}
              loading={loading}
              wordCount={wordCount}
            />
          </div>

          {/* Contextual Table Controls */}
          {editor?.isActive("table") && (
            <div className="mx-auto mt-1.5 flex max-w-[1440px] flex-wrap items-center gap-1 border-t border-border pt-1.5 text-[11px]">
              <span className="mr-1 font-semibold text-muted">Table:</span>
              <button
                type="button"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
              >
                + Row
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteRow().run()}
                className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
              >
                - Row
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
              >
                + Col
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteColumn().run()}
                className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
              >
                - Col
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeaderRow().run()}
                className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
              >
                Header row
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().mergeOrSplit().run()}
                className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
              >
                Merge/Split
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteTable().run()}
                className="rounded bg-rose-50 px-2 py-0.5 text-rose-600 hover:bg-rose-100"
              >
                Delete table
              </button>
            </div>
          )}

          {/* Contextual Image Resize Controls */}
          {editor?.isActive("image") && (
            <div className="mx-auto mt-1.5 flex max-w-[1440px] items-center gap-1 border-t border-border pt-1.5 text-[11px]">
              <span className="mr-1 font-semibold text-muted">Image size:</span>
              {["25%", "50%", "75%", "100%"].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => resizeSelectedImage(w)}
                  className="rounded bg-surface px-2 py-0.5 hover:bg-surface-muted"
                >
                  {w}
                </button>
              ))}
            </div>
          )}
        </div>
        )}

        {/* Find & Replace Bar */}
        {findOpen && (
          <div className="border-t border-border bg-surface px-4 py-2">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                autoFocus
                value={findTerm}
                onChange={(e) => {
                  setFindTerm(e.target.value);
                  runFindCount(e.target.value);
                }}
                placeholder="Find…"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none focus:border-accent"
              />
              <input
                type="text"
                value={replaceTerm}
                onChange={(e) => setReplaceTerm(e.target.value)}
                placeholder="Replace with…"
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={runReplaceAll}
                className="rounded-lg bg-foreground px-3 py-1.5 font-medium text-white hover:bg-foreground/90"
              >
                Replace all
              </button>
              {matchCount !== null && (
                <span className="text-muted">
                  {matchCount} {matchCount === 1 ? "match" : "matches"}
                </span>
              )}
              <button
                type="button"
                onClick={() => setFindOpen(false)}
                className="ml-auto rounded p-1 text-muted hover:bg-surface-muted hover:text-foreground"
                aria-label="Close find bar"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* A4 Page Workspace + Optional Outline Sidebar */}
      <div className="flex flex-1 overflow-x-auto">
        {outlineOpen && (
          <aside className="no-print hidden w-60 shrink-0 border-r border-border bg-surface p-4 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Outline
              </span>
              <button
                type="button"
                onClick={() => setOutlineOpen(false)}
                className="rounded p-0.5 text-muted hover:bg-surface-muted"
              >
                <IconClose className="h-3.5 w-3.5" />
              </button>
            </div>
            {headings.length === 0 ? (
              <p className="text-xs text-muted">
                Add H1–H6 headings to build a clickable outline.
              </p>
            ) : (
              <ul className="space-y-1">
                {headings.map((h, i) => (
                  <li key={`${h.pos}-${i}`}>
                    <button
                      type="button"
                      onClick={() => jumpToHeading(h.pos)}
                      style={{ paddingLeft: `${(h.level - 1) * 10 + 8}px` }}
                      className="w-full truncate rounded-lg py-1 pr-2 text-left text-xs text-foreground hover:bg-surface-muted"
                    >
                      {h.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <main
          className="flex-1 overflow-x-auto px-4 py-8 sm:py-10"
          onPointerMove={(e) => {
            const rect = pageRef.current?.getBoundingClientRect();
            if (!rect) return;
            const scale = docZoom || 1;
            const x = Math.round((e.clientX - rect.left) / scale);
            const y = Math.round((e.clientY - rect.top) / scale);
            sendCursor(x, y);
          }}
          onPointerLeave={sendCursorLeave}
        >
          <div
            ref={pageRef}
            data-margin={marginPreset}
            onClick={() => {
              if (!loading && editor && !editor.isFocused) {
                editor.commands.focus("end");
              }
            }}
            className="a4-page relative mx-auto cursor-text rounded-sm border border-border/80 bg-surface canvas-shadow transition-all"
            style={{
              width: "100%",
              maxWidth: orientation === "landscape" ? "297mm" : "210mm",
              minHeight: orientation === "landscape" ? "210mm" : "297mm",
              padding: MARGINS[marginPreset].pad,
              backgroundColor: pageBg,
              transform: `scale(${docZoom})`,
              transformOrigin: "top center",
            }}
          >
            {loading ? (
              <div className="space-y-4">
                <div className="h-8 w-1/2 animate-pulse rounded bg-surface-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-surface-muted" />
              </div>
            ) : (
              <EditorContent
                editor={editor}
                className="min-h-[240mm] w-full cursor-text"
              />
            )}

            {/* Live Multiplayer Cursors (GPU-composited BroadcastChannel + SSE) */}
            {Object.entries(cursors).map(([uid, c]) => (
              <div
                key={`doc-cursor-${uid}`}
                className="pointer-events-none absolute left-0 top-0 z-40 will-change-transform"
                style={{ transform: `translate3d(${c.x}px, ${c.y}px, 0)` }}
              >
                <CursorIcon color={c.color || "#2f55ff"} className="h-4 w-4 drop-shadow-sm" />
                <span
                  className="ml-3 -mt-1 inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-medium text-white shadow-sm ring-1 ring-white/70"
                  style={{ backgroundColor: c.color || "#2f55ff" }}
                >
                  {c.name}
                </span>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* Bottom Status Bar */}
      <footer className="no-print sticky bottom-0 z-20 flex h-8 items-center justify-between border-t border-border bg-surface px-4 text-[11px] text-muted">
        <div className="flex items-center gap-4">
          <span>
            {pageCount} {pageCount === 1 ? "page" : "pages"} · A4{" "}
            {orientation === "landscape" ? "Landscape" : "Portrait"} ·{" "}
            {MARGINS[marginPreset].label}
          </span>
          <select
            value={docZoom}
            onChange={(e) => setDocZoom(Number(e.target.value))}
            aria-label="Document zoom"
            className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] text-foreground outline-none"
          >
            {[0.75, 0.9, 1, 1.15, 1.25, 1.5].map((z) => (
              <option key={z} value={z}>
                {Math.round(z * 100)}%
              </option>
            ))}
          </select>
        </div>
        <div className="font-mono">
          {wordCount} words · {charCount} chars · {paragraphCount} ¶ · ~
          {Math.max(1, Math.ceil(wordCount / 200))} min read
        </div>
      </footer>

      {/* Link Dialog */}
      {linkOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
          onClick={() => setLinkOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 canvas-shadow"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-sm font-semibold text-foreground">
              Insert or edit hyperlink
            </h2>
            <form onSubmit={applyLink} className="mt-3 space-y-3">
              <input
                type="url"
                autoFocus
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLinkOpen(false)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-surface-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-white hover:bg-foreground/90"
                >
                  Apply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        fileId={documentId}
        title={title}
        type="document"
      />
      <CollabPanel
        open={collabOpen}
        onClose={() => setCollabOpen(false)}
        resourceId={documentId}
        resourceType="document"
      />
      <VersionHistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        fileId={documentId}
        currentContentLength={docHtmlLength}
        onRestored={(restored) => {
          setTitle(restored.title || title);
          editor?.commands.setContent(restored.content || "", { emitUpdate: false });
          if (editor) refreshStats(editor);
        }}
      />

      {/* Slash / Insert Command Palette Modal */}
      <InsertPaletteModal
        open={insertMenuOpen}
        onClose={() => setInsertMenuOpen(false)}
        editor={editor}
        allFiles={allFiles}
        onEmbedCanvas={embedCanvas}
        onInsertMention={insertMentionLink}
        onInsertDateStamp={insertDateStamp}
        onInsertCallout={insertCallout}
      />
    </div>
  );
}

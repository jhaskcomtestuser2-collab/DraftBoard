import { Workspace } from "../models/Workspace";

/**
 * Determine a user's effective role on a WorkspaceFile.
 * Returns: "owner" | "editor" | "commenter" | "viewer" | null
 */
export async function getFileAccess(file, userId, userEmails = "") {
  if (!file || !userId) return null;
  if (file.userId === userId) return "owner";

  const emailList = Array.isArray(userEmails)
    ? userEmails
    : userEmails
      ? [userEmails]
      : [];
  const normalizedEmails = new Set(
    emailList
      .map((e) => String(e || "").trim().toLowerCase())
      .filter(Boolean)
  );

  // Check explicit per-file share list first
  const explicit = (file.sharedWith || []).find((entry) => {
    if (entry.userId && entry.userId === userId) return true;
    const entryEmail = String(entry.email || "").trim().toLowerCase();
    return Boolean(entryEmail && normalizedEmails.has(entryEmail));
  });
  if (explicit) {
    return explicit.role || "viewer";
  }

  // Check workspace membership if linked to a workspace
  if (file.workspaceId) {
    const ws = await Workspace.findById(file.workspaceId).lean();
    if (ws) {
      if (ws.ownerId === userId) return "editor";
      const member = (ws.members || []).find((m) => {
        if (m.userId && m.userId === userId) return true;
        const memberEmail = String(m.email || "").trim().toLowerCase();
        return Boolean(memberEmail && normalizedEmails.has(memberEmail));
      });
      if (member) {
        if (
          member.role === "owner" ||
          member.role === "admin" ||
          member.role === "editor"
        ) {
          return "editor";
        }
        return "viewer";
      }
    }
  }

  // Allow read-only access if the file is actively published to web
  if (file.isPublished) {
    const notExpired =
      !file.publishExpiresAt || new Date(file.publishExpiresAt) > new Date();
    if (notExpired) return "viewer";
  }

  return null;
}

export function canEditRole(role) {
  return role === "owner" || role === "editor";
}

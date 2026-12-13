import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/document(.*)",
  "/documents(.*)",
  "/canvas(.*)",
  "/canvases(.*)",
  "/invite(.*)",
  "/forms(.*)",
  "/databases(.*)",
  "/studio(.*)",
  "/api/files(.*)",
  "/api/workspaces(.*)",
  "/api/folders(.*)",
  "/api/invitations(.*)",
  "/api/comments(.*)",
  "/api/presence(.*)",
  "/api/tasks(.*)",
  "/api/projects(.*)",
  "/api/forms(.*)",
  "/api/databases(.*)",
  "/api/analytics(.*)",
  "/api/studio(.*)",
  "/api/search(.*)",
  "/api/realtime(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

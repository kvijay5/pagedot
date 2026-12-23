import { Suspense } from "react";
import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { BRAND_NAME } from "@/lib/brand";
import { isSupabaseConfigured } from "@/lib/store";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";

export const metadata: Metadata = {
  title: `Pin Inbox — ${BRAND_NAME}`,
  description: "Manage staging projects, embed snippets, and client feedback pins.",
};

async function AppWorkspaceLoader() {
  const user = await getSessionUser();
  const authMode = isSupabaseConfigured() ? "supabase" : "local";
  return <WorkspaceClient initialUser={user} authMode={authMode} />;
}

export default function AppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0A0A0B] text-[#FAFAFA] flex items-center justify-center font-mono text-xs text-[#71717A]">
          Loading workspace...
        </div>
      }
    >
      <AppWorkspaceLoader />
    </Suspense>
  );
}

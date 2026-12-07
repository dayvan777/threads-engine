"use server";
import { revalidatePath } from "next/cache";
import { adminStore, sessionUserId } from "@/server/admin/auth";
import { approveFirmAsAdmin } from "@/server/admin/firms";
import { appDeps } from "@/server/deps";

/**
 * "Freigeben" on the admin page. A Server Action: Next.js only runs it for a same-origin POST, and it checks the admin
 * session itself (never trusts the page that rendered the button) and validates the firm id.
 */
export async function approveFirmAction(formData: FormData): Promise<void> {
  await approveFirmAsAdmin(sessionUserId, { store: adminStore(), now: appDeps().now }, { firmId: formData.get("firmId") });
  revalidatePath("/[locale]/admin", "page");
}

import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default Cloudflare config (dummy incremental/tag cache). Pagedot's pages are
// dynamic or static and do not rely on ISR, so no R2/KV cache binding is needed.
export default defineCloudflareConfig();

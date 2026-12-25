import { LandingPage } from "@/components/landing/LandingPage";
import { getHostedCheckoutUrl } from "@/lib/brand";

// Render dynamically so Cloudflare runtime env vars for Dodo checkout links
// are resolved per request rather than frozen at build time.
export const dynamic = "force-dynamic";

export default function Home() {
  const soloCheckoutUrl = getHostedCheckoutUrl("solo_lifetime");
  const proCheckoutUrl = getHostedCheckoutUrl("pro_monthly");

  return (
    <LandingPage
      soloCheckoutUrl={soloCheckoutUrl}
      proCheckoutUrl={proCheckoutUrl}
    />
  );
}

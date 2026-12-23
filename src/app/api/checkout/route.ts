import { NextRequest, NextResponse } from "next/server";
import { getHostedCheckoutUrl } from "@/lib/brand";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const planParam = searchParams.get("plan");
  const plan =
    planParam === "pro_monthly" ? "pro_monthly" : "solo_lifetime";
  const userId = searchParams.get("userId") || undefined;
  const email = searchParams.get("email") || undefined;

  const checkoutUrl = getHostedCheckoutUrl(plan, { userId, email });

  return NextResponse.json({
    plan,
    checkoutUrl,
    isExternal: checkoutUrl.startsWith("http"),
  });
}

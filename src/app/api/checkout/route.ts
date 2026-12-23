import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getHostedCheckoutUrl } from "@/lib/brand";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const planParam = searchParams.get("plan");
  const plan = planParam === "pro_monthly" ? "pro_monthly" : "solo_lifetime";

  const sessionUser = await getSessionUser();
  const userId = searchParams.get("userId") || sessionUser?.id || undefined;
  const email = searchParams.get("email") || sessionUser?.email || undefined;

  const checkoutUrl = getHostedCheckoutUrl(plan, { userId, email });

  return NextResponse.json({
    plan,
    checkoutUrl,
    isExternal: checkoutUrl.startsWith("http"),
  });
}

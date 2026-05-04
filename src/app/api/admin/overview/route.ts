import { NextResponse } from "next/server";
import { getAdminOverview } from "@/lib/barbershop/data";

export async function GET() {
  try {
    return NextResponse.json(await getAdminOverview());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load overview." },
      { status: 500 },
    );
  }
}

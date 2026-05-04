import { NextResponse } from "next/server";
import { getTicketDetails } from "@/lib/barbershop/data";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    return NextResponse.json({ ticket: await getTicketDetails(id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load ticket." },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { approveVipTicket } from "@/lib/barbershop/data";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    return NextResponse.json({ ticket: await approveVipTicket(id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to approve VIP ticket." },
      { status: 500 },
    );
  }
}

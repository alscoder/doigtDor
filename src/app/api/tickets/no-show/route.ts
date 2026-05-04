import { NextResponse } from "next/server";
import { markNoShow } from "@/lib/barbershop/data";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.ticketId || typeof body.ticketId !== "string") {
      return NextResponse.json({ error: "A ticket id is required." }, { status: 400 });
    }
    return NextResponse.json(await markNoShow(body.ticketId));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to mark no-show." },
      { status: 500 },
    );
  }
}

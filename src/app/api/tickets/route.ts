import { NextResponse } from "next/server";
import { createTicket } from "@/lib/barbershop/data";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.phoneNumber || typeof body.phoneNumber !== "string") {
      return NextResponse.json({ error: "A phone number is required." }, { status: 400 });
    }

    const ticket = await createTicket({
      phoneNumber: body.phoneNumber,
      isVip: Boolean(body.isVip),
      barberId: typeof body.barberId === "string" ? body.barberId : undefined,
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create ticket." },
      { status: 500 },
    );
  }
}

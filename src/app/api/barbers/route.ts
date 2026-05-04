import { NextResponse } from "next/server";
import { addBarber, getBarbers } from "@/lib/barbershop/data";

export async function GET() {
  try {
    return NextResponse.json({ barbers: await getBarbers() });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load barbers." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json({ error: "A barber name is required." }, { status: 400 });
    }
    if (!body.specialty || typeof body.specialty !== "string") {
      return NextResponse.json({ error: "A barber specialty is required." }, { status: 400 });
    }
    return NextResponse.json({ barber: await addBarber(body) }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create barber." },
      { status: 500 },
    );
  }
}

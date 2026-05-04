import { NextResponse } from "next/server";
import { updateBarberStatus } from "@/lib/barbershop/data";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    if (body.status !== "available" && body.status !== "break") {
      return NextResponse.json({ error: "Invalid barber status." }, { status: 400 });
    }
    return NextResponse.json({ barber: await updateBarberStatus(id, body.status) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update status." },
      { status: 500 },
    );
  }
}

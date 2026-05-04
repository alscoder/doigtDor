import { NextResponse } from "next/server";
import { deleteBarber, updateBarber } from "@/lib/barbershop/data";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json({ error: "A barber name is required." }, { status: 400 });
    }
    if (!body.specialty || typeof body.specialty !== "string") {
      return NextResponse.json({ error: "A barber specialty is required." }, { status: 400 });
    }
    return NextResponse.json({ barber: await updateBarber(id, body) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update barber." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    return NextResponse.json({ deleted: await deleteBarber(id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to delete barber." },
      { status: 500 },
    );
  }
}

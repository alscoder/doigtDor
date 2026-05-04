import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/barbershop/data";

export async function GET() {
  try {
    return NextResponse.json({ settings: await getSettings() });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load settings." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    return NextResponse.json({ settings: await updateSettings(body) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update settings." },
      { status: 500 },
    );
  }
}

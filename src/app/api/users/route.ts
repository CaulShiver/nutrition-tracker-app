import { NextRequest, NextResponse } from "next/server";
import { isUserRole, listUsers, listUsersByRole } from "@/lib/users";

export async function GET(request: NextRequest) {
  const role = request.nextUrl.searchParams.get("role");
  if (!role) {
    return NextResponse.json({ users: listUsers() });
  }
  if (!isUserRole(role)) {
    return NextResponse.json({ error: "role must be client or coach" }, { status: 400 });
  }
  return NextResponse.json({ users: listUsersByRole(role) });
}

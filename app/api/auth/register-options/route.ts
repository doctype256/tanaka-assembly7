// directory: app/api/auth/register-options/route.ts
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { generateRegistrationOptions } from "@simplewebauthn/server";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const host = cookieStore.get("host")?.value || "localhost";
    const rpID = host.split(":")[0];

    const options = await generateRegistrationOptions({
      rpName: "議員相談管理システム",
      rpID,
      userID: new TextEncoder().encode("admin-001"),
      userName: "tanaka-giin",
      userDisplayName: "田中議員",
      attestationType: "none",
      authenticatorSelection: {
        userVerification: "required",
        residentKey: "required",
      },
    });

    // ✅ challenge を cookie に保存（HttpOnly / secure）
    cookieStore.set("registration_challenge", options.challenge, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
    });

    return NextResponse.json(options);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
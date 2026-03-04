// directory: app/api/auth/register-verify/route.ts
import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { client } from "@/db/client";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cookieStore = await cookies();
    const headersList = await headers();

    // 1️⃣ challenge を cookie から取得
    const expectedChallenge = cookieStore.get("registration_challenge")?.value;
    if (!expectedChallenge) {
      return NextResponse.json(
        { verified: false, error: "challengeがありません" },
        { status: 400 }
      );
    }

    // 2️⃣ origin / RP ID の取得（localhost と本番を分けて処理）
    const host = headersList.get("host") || "localhost:3000";
    const protocol = host.includes("localhost") ? "http" : "https";

    // localhost ならポート込み、本番ならポート除外
    const expectedOrigin = host.includes("localhost")
      ? `${protocol}://${host}`           // http://localhost:3000
      : `${protocol}://${host.split(":")[0]}`; // https://example.com

    const expectedRPID = host.split(":")[0]; // localhost または example.com

    // 3️⃣ WebAuthn 検証
    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge,
      expectedOrigin,
      expectedRPID,
      requireUserVerification: true,
    });

    const { verified, registrationInfo } = verification;

    if (verified && registrationInfo) {
      const { credential } = registrationInfo;

      // 4️⃣ DB保存
      await client.execute({
        sql: `INSERT INTO authenticators 
              (id, credential_id, public_key, counter, user_id) 
              VALUES (?, ?, ?, ?, ?)`,
        args: [
          body.id,
          isoBase64URL.toBuffer(credential.id),
          credential.publicKey,
          credential.counter,
          "admin-001",
        ],
      });

      return NextResponse.json({ verified: true });
    }

    return NextResponse.json(
      { verified: false, error: "検証に失敗しました" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("❌ Verification Error:", error);
    return NextResponse.json(
      { verified: false, error: error.message },
      { status: 500 }
    );
  }
}
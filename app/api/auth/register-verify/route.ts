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

    // 2️⃣ 環境に応じて RP ID / Origin を設定
    const host = headersList.get("host"); // localhost:3000, xxxx.ngrok-free.app, tanaka-assembly7.vercel.app
    if (!host) {
      return NextResponse.json(
        { verified: false, error: "host が取得できません" },
        { status: 500 }
      );
    }

    let expectedOrigin: string;
    let expectedRPID: string;

    // 開発環境：localhost または ngrok
    if (host.includes("localhost") || host.includes("ngrok")) {
      expectedOrigin = host.includes("localhost")
        ? `http://${host}`     // localhost:3000
        : `https://${host}`;   // ngrok は https でアクセスする想定
      expectedRPID = host;      // ホストをそのまま RP ID に使用
    } else {
      // 本番 Vercel
      expectedOrigin = `https://${host}`; // https://tanaka-assembly7.vercel.app
      expectedRPID = host;                 // ホストをそのまま RP ID に使用
    }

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

      // 4️⃣ DB 保存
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
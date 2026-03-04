// directory: app/admin/initial/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// サーバーから返る型定義
interface VerifyResponse {
  verified: boolean;
  error?: string;
}

export default function AdminInitialPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // base64url → Uint8Array 変換
  const base64UrlToUint8Array = (base64url: string) => {
    const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64);
    return Uint8Array.from(binary, c => c.charCodeAt(0));
  };

  const handleRegister = async () => {
    try {
      setLoading(true);

      // 1️⃣ register-options API 取得
      const optionsRes = await fetch("/api/auth/register-options");
      const options = await optionsRes.json();

      // challenge と user.id を Uint8Array に変換
      options.challenge = base64UrlToUint8Array(options.challenge);
      options.user.id = base64UrlToUint8Array(options.user.id);

      // 2️⃣ WebAuthn 登録
      const credential: any = await navigator.credentials.create({
        publicKey: options,
      });

      if (!credential) throw new Error("認証器の生成に失敗しました。");

      // 3️⃣ サーバーに検証リクエスト
      const verifyRes = await fetch("/api/auth/register-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credential),
      });

      // 4️⃣ 型安全にレスポンスを取得
      let verifyData: VerifyResponse = { verified: false };
      try {
        verifyData = (await verifyRes.json()) as VerifyResponse;
      } catch (err) {
        console.error("サーバーからのレスポンスが不正です", err);
        alert("サーバーから正しいレスポンスが返りませんでした");
        return;
      }

      // 5️⃣ 検証失敗時
      if (!verifyData.verified) {
        throw new Error(verifyData.error || "登録に失敗しました。");
      }

      // 6️⃣ 成功時
      alert("登録完了！ログイン画面に移動します。");
      router.push("/admin/login");
    } catch (err: any) {
      console.error("初期登録エラー:", err);
      alert(err.message || "初期登録でエラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-xl shadow-md text-center w-[420px]">
        <h1 className="text-2xl font-bold mb-4">🔐 初期セットアップ</h1>
        <p className="text-sm text-gray-500 mb-6">
          管理者用デバイスを登録してください
        </p>
        <button
          className="bg-blue-600 text-white px-6 py-3 rounded-lg w-full hover:bg-blue-700 transition"
          onClick={handleRegister}
          disabled={loading}
        >
          {loading ? "登録中..." : "このデバイスを登録"}
        </button>
      </div>
    </div>
  );
}
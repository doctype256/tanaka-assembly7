// directory: app/admin/dashboard/page.tsx

"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * AdminDashboard: 議員専用の管理拠点。
 * ログアウト・ステータス表示を廃止し、市民相談とセキュリティ管理に特化。
 */
export default function AdminDashboard() {
  const router = useRouter();
  const [lastLoginJST, setLastLoginJST] = useState<string>("読み込み中...");

  /**
   * ログイン時間の管理論理:
   * 日本時間 (JST) への変換責務をカプセル化。
   */
  useEffect(() => {
    const formatJST = () => {
      // 本来はAPIから取得したISO文字列を使用するが、ここでは現在のセッション開始想定時刻を使用
      const now = new Date();
      return new Intl.DateTimeFormat('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Tokyo',
      }).format(now) + " (JST)";
    };

    setLastLoginJST(formatJST());
  }, []);

  /**
   * menuItems: 各管理機能の責務を定義
   */
  const menuItems = [
    {
      title: "📩 相談内容の確認",
      description: "市民から届いた相談（暗号化済み）の閲覧・管理を行います。",
      path: "/admin/consultations",
      color: "#0070f3"
    },
    {
      title: "🛡️ セキュリティ・認証管理",
      description: "パスキー（認証デバイス）の登録および復旧コードの発行・管理を行います。",
      path: "/admin/settings/devices",
      color: "#2D3748"
    },
    {
      title: "📋 システム操作履歴",
      description: "不正アクセス遮断状況や、管理者操作のログ（監査ログ）を確認します。",
      path: "/admin/audit-logs",
      color: "#38A169"
    }
  ];

  return (
    <div style={{
      padding: '40px 20px',
      maxWidth: '900px',
      margin: '0 auto',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* ヘッダーエリア: ログアウトボタンを削除 */}
      <header style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '40px',
        borderBottom: '1px solid #E2E8F0',
        paddingBottom: '20px'
      }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#1A202C' }}>🏛️ 議員専用ダッシュボード</h1>
          <p style={{ color: '#718096', fontSize: '14px', marginTop: '8px', lineHeight: '1.5' }}>
            権限: 管理者（田中しほ）<br />
            最終ログイン記録: <strong style={{ color: '#2D3748' }}>{lastLoginJST}</strong>
          </p>
        </div>
      </header>

      {/* メニューグリッド */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '25px'
      }}>
        {menuItems.map((item, index) => (
          <div 
            key={index}
            onClick={() => router.push(item.path)}
            style={{
              padding: '28px',
              borderRadius: '20px',
              border: '1px solid #E2E8F0',
              backgroundColor: '#fff',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-6px)';
              e.currentTarget.style.boxShadow = '0 12px 20px rgba(0,0,0,0.1)';
              e.currentTarget.style.borderColor = item.color;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.05)';
              e.currentTarget.style.borderColor = '#E2E8F0';
            }}
          >
            <div>
              <h2 style={{ fontSize: '19px', fontWeight: 'bold', marginBottom: '12px', color: item.color }}>{item.title}</h2>
              <p style={{ fontSize: '14px', color: '#4A5568', lineHeight: '1.6' }}>{item.description}</p>
            </div>
            <div style={{ 
              marginTop: '25px', 
              fontSize: '13px', 
              fontWeight: 'bold', 
              color: item.color,
              display: 'flex',
              alignItems: 'center'
            }}>
              管理画面を開く <span style={{ marginLeft: '8px' }}>→</span>
            </div>
          </div>
        ))}
      </div>

      {/* システム監視ステータスエリアは削除済み */}
    </div>
  );
}
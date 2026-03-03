// directory: app/consultation/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { 
  CONSULTATION_QUESTIONS, 
  getSuggestions, 
  SUGGESTION_MASTER 
} from './consultation-logic';

const STORAGE_KEY = 'consultation_form_draft_v5';

/**
 * ConsultationPage
 * 一般ユーザーが相談を投稿するための多ステップフォームコンポーネント。
 * CSRF トークンとハニーポット機能を備える。
 */
export default function ConsultationPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [rawToken, setRawToken] = useState<string | null>(null);

  const initialFormData = {
    q1_id: 0,
    q2_id: 0,
    q3_id: 0,
    selected_suggestion_id: 0, 
    needs_reply: false,
    email: '',
    message: '',
    hp_field: '' 
  };

  const [formData, setFormData] = useState(initialFormData);

  const getCsrfToken = useCallback((): string => {
    if (typeof document === 'undefined') return '';
    const cookies = document.cookie.split('; ');
    const tokenCookie = cookies.find(row => row.startsWith('csrf_token='));
    return tokenCookie ? tokenCookie.split('=')[1] : '';
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const { savedStep, savedData } = JSON.parse(saved);
        const validatedStep = savedStep > 4 ? 4 : savedStep;
        setStep(validatedStep || 1);
        setFormData(savedData);
      } catch (e) {
        console.error("Failed to restore draft:", e);
      }
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized && step < 5) {
      const draft = { savedStep: step, savedData: formData };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    }
  }, [formData, step, isInitialized]);

  const progressPercent = Math.round((step / 5) * 100);

  const handleReset = () => {
    if (confirm("入力内容をすべて消去して、最初からやり直しますか？")) {
      localStorage.removeItem(STORAGE_KEY);
      setFormData(initialFormData);
      setStep(1);
      setRawToken(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const handleSubmit = async () => {
    if (formData.selected_suggestion_id === 0) {
      alert("相談内容に近いテーマを選択してください。");
      return;
    }

    setLoading(true);
    setStatus('送信中...');

    const payload = {
      target_type: CONSULTATION_QUESTIONS.q1.options.find(o => o.id === formData.q1_id)?.text,
      place_type: CONSULTATION_QUESTIONS.q2.options.find(o => o.id === formData.q2_id)?.text,
      content_type: CONSULTATION_QUESTIONS.q3.options.find(o => o.id === formData.q3_id)?.text,
      suggestion_topic: SUGGESTION_MASTER[formData.selected_suggestion_id],
      needs_reply: false,
      email: null,
      message: formData.message,
      hp_field: formData.hp_field 
    };

    try {
      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-csrf-token': getCsrfToken()
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        if (result.raw_token) setRawToken(result.raw_token);
        setStatus(`✅ 送信完了`);
        localStorage.removeItem(STORAGE_KEY);
        setStep(5);
      } else {
        setStatus(`❌ エラー: ${result.error || '送信に失敗しました'}`);
      }
    } catch (error) {
      setStatus('❌ 通信エラーが発生しました。');
    } finally {
      setLoading(false);
    }
  };

  if (!isInitialized) return null;

  const consultationUrl = rawToken 
    ? `${window.location.origin}/consultation/view?t=${rawToken}` 
    : null;

  return (
    <div style={{ padding: '20px', width: '100%', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif', boxSizing: 'border-box' }}>
      
      {step <= 5 && (
        <div style={{ marginBottom: '30px', fontSize: '12px', color: '#666' }}>
          進捗: {step}/5
          <div style={{ width: '100%', height: '6px', background: '#eee', marginTop: '8px', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${progressPercent}%`, height: '100%', background: '#2d3748', transition: '0.3s ease-in-out' }}></div>
          </div>
        </div>
      )}

      <div style={{ minHeight: '400px' }}>
        {step === 1 && (
          <div>
            <h2 style={titleStyle}>{CONSULTATION_QUESTIONS.q1.title}</h2>
            <div style={gridStyle}>
              {CONSULTATION_QUESTIONS.q1.options.map((opt) => (
                <button key={opt.id} onClick={() => { setFormData({ ...formData, q1_id: opt.id }); nextStep(); }} style={buttonStyle}>{opt.text}</button>
              ))}
            </div>
          </div>
        )}

        {[2, 3].includes(step) && (
          <div>
            <h2 style={titleStyle}>{step === 2 ? CONSULTATION_QUESTIONS.q2.title : CONSULTATION_QUESTIONS.q3.title}</h2>
            <div style={gridStyle}>
              {(step === 2 ? CONSULTATION_QUESTIONS.q2.options : CONSULTATION_QUESTIONS.q3.options).map(opt => (
                <button key={opt.id} onClick={() => { setFormData(prev => ({...prev, [step === 2 ? 'q2_id' : 'q3_id']: opt.id})); nextStep(); }} style={buttonStyle}>{opt.text}</button>
              ))}
            </div>
            <button onClick={prevStep} style={backButtonStyle}>前の画面に戻る</button>
          </div>
        )}

        {step === 4 && (
          <div>
            <h2 style={titleStyle}>内容の確認と送信</h2>

            <div style={{ marginBottom: '25px', padding: '20px', background: '#f7fafc', borderRadius: '12px', fontSize: '14px', border: '1px solid #e2e8f0', lineHeight: '1.6' }}>
              <div style={{ color: '#4a5568', fontWeight: 'bold', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '5px' }}>入力内容のサマリー</div>
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '4px' }}>
                <span style={{ color: '#718096' }}>時期:</span><strong>{CONSULTATION_QUESTIONS.q1.options.find(o => o.id === formData.q1_id)?.text}</strong>
                <span style={{ color: '#718096' }}>目的:</span><strong>{CONSULTATION_QUESTIONS.q2.options.find(o => o.id === formData.q2_id)?.text}</strong>
                <span style={{ color: '#718096' }}>場所:</span><strong>{CONSULTATION_QUESTIONS.q3.options.find(o => o.id === formData.q3_id)?.text}</strong>
              </div>
            </div>

            <div style={{ marginBottom: '25px' }}>
              <p style={{ fontSize: '14px', marginBottom: '10px', fontWeight: 'bold', color: '#4a5568' }}>Q. 最も近いテーマ（必須）</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px' }}>
                {getSuggestions(formData.q1_id, formData.q2_id, formData.q3_id).map((text) => {
                  const masterId = Number(Object.keys(SUGGESTION_MASTER).find(key => SUGGESTION_MASTER[Number(key)] === text));
                  const isSelected = formData.selected_suggestion_id === masterId;
                  return (
                    <button
                      key={text}
                      onClick={() => setFormData({...formData, selected_suggestion_id: masterId, message: text})}
                      style={{ ...buttonStyle, fontSize: '14px', textAlign: 'left', padding: '15px', borderColor: isSelected ? '#2d3748' : '#ddd', backgroundColor: isSelected ? '#edf2f7' : '#fff', boxShadow: isSelected ? '0 0 0 1px #2d3748' : 'none' }}
                    >
                      {isSelected ? '✅ ' : ''}{text}
                    </button>
                  );
                })}
              </div>
            </div>

            <p style={{ fontSize: '14px', marginBottom: '10px', fontWeight: 'bold', color: '#4a5568' }}>Q. 具体的な内容</p>
            <div style={{ position: 'relative', marginBottom: '25px', display: 'inline-block', width: '100%' }}>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder="状況や背景など自由にご記入ください"
                style={{ ...inputStyle, height: '180px' }}
              />
              {formData.message && (
                <button
                  onClick={() => setFormData(prev => ({ ...prev, message: '' }))}
                  style={{
                    position: 'absolute',
                    top: '-37px',   // テキストボックスの外側
                    right: '-5px', // テキストボックスの外側
                    padding: '10px 20px',
                    backgroundColor: '#f56565',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    fontSize: '12px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                  }}
                >
                  削除
                </button>
              )}
            </div>

            <div style={{ position: 'absolute', left: '-5000px', top: '0', opacity: 0, zIndex: -1 }} aria-hidden="true">
              <input type="text" name="hp_field" tabIndex={-1} autoComplete="off" value={formData.hp_field} onChange={handleChange} />
            </div>

            <button onClick={handleSubmit} disabled={loading || !formData.message || formData.selected_suggestion_id === 0} style={nextButtonStyle}>
              {loading ? '送信中...' : 'この内容で送信する'}
            </button>
            <button onClick={prevStep} style={backButtonStyle}>前の画面に戻る</button>
          </div>
        )}

        {step === 5 && (
          <div style={{ padding: '40px 20px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2d3748', marginBottom: '20px' }}>{status}</h2>
            {consultationUrl && (
              <div style={{ textAlign: 'left', backgroundColor: '#fffaf0', border: '1px solid #feebc8', padding: '25px', borderRadius: '12px', marginBottom: '30px' }}>
                <p style={{ color: '#c05621', fontWeight: 'bold', marginBottom: '10px' }}>⚠️ 重要：このURLを保存してください</p>
                <p style={{ fontSize: '14px', color: '#744210', marginBottom: '20px', lineHeight: '1.6' }}>返信を確認するには以下の専用URLが必要です。</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <code style={{ fontSize: '12px', wordBreak: 'break-all', color: '#2d3748' }}>{consultationUrl}</code>
                  <button onClick={() => { navigator.clipboard.writeText(consultationUrl); alert("URLをコピーしました。"); }} style={{ backgroundColor: '#2d3748', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}>URLをコピーする</button>
                </div>
              </div>
            )}
            <p style={{ color: '#718096', fontSize: '14px' }}>ありがとうございました。送信が正常に完了しました。</p>
          </div>
        )}
      </div>

      {step <= 4 && (
        <div style={{ marginTop: '50px', textAlign: 'center', borderTop: '2px solid #edf2f7', paddingTop: '30px' }}>
          {step > 1 && (
            <button onClick={handleReset} style={resetButtonStyle}>最初からやり直す（全入力消去）</button>
          )}
          <p style={{ fontSize: '12px', color: '#a0aec0', marginTop: '15px' }}>※入力内容は自動保存されています。</p>
        </div>
      )}
    </div>
  );
}

// --- スタイル定義 ---
const titleStyle: React.CSSProperties = { fontSize: '1.4rem', marginBottom: '1.5rem', fontWeight: 'bold', color: '#1a202c' };
const gridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' };
const buttonStyle: React.CSSProperties = { padding: '20px', fontSize: '16px', cursor: 'pointer', border: '1px solid #e2e8f0', borderRadius: '12px', width: '100%', backgroundColor: '#fff', transition: 'all 0.2s', textAlign: 'center', color: '#2d3748' };
const nextButtonStyle: React.CSSProperties = { width: '100%', padding: '18px', marginTop: '10px', backgroundColor: '#2d3748', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontSize: '17px', fontWeight: 'bold' };
const backButtonStyle: React.CSSProperties = { marginTop: '20px', padding: '12px', width: '100%', background: '#f8f9fa', border: '1px solid #cbd5e0', borderRadius: '10px', color: '#4a5568', cursor: 'pointer', fontSize: '14px', fontWeight: '500' };
const resetButtonStyle: React.CSSProperties = { backgroundColor: '#fff5f5', border: '1px solid #feb2b2', color: '#c53030', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '15px', fontSize: '16px', borderRadius: '12px', border: '2px solid #e2e8f0', marginTop: '10px', boxSizing: 'border-box', outline: 'none' };
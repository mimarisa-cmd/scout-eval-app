'use client';

import { useState } from 'react';

type Verdict = 'OK' | 'NG' | '要検討';
type FinalStatus = 'OK' | 'NG' | 'pending';

interface EvaluationResult {
  id: string;
  profilePreview: string;
  verdict: Verdict;
  summary: string;
  okItems: string[];
  ngItems: string[];
  considerationItems: string[];
  finalStatus: FinalStatus;
}

const MEDIA_OPTIONS = ['Green', 'OpenWork'];
const JOB_OPTIONS = ['EM', 'PdM'];

export default function Home() {
  const [media, setMedia] = useState('Green');
  const [jobType, setJobType] = useState('EM');
  const [candidateProfile, setCandidateProfile] = useState('');
  const [results, setResults] = useState<EvaluationResult[]>([]);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [error, setError] = useState('');

  const okCount = results.filter(
    (r) => r.verdict === 'OK' || (r.verdict === '要検討' && r.finalStatus === 'OK')
  ).length;
  const pendingCount = results.filter(
    (r) => r.verdict === '要検討' && r.finalStatus === 'pending'
  ).length;
  const ngCount = results.filter(
    (r) => r.verdict === 'NG' || (r.verdict === '要検討' && r.finalStatus === 'NG')
  ).length;

  async function handleEvaluate() {
    if (!candidateProfile.trim()) {
      setError('候補者プロフィールを入力してください');
      return;
    }
    setError('');
    setIsEvaluating(true);

    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ media, jobType, candidateProfile }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const newResult: EvaluationResult = {
        id: Date.now().toString(),
        profilePreview: candidateProfile.slice(0, 60) + (candidateProfile.length > 60 ? '…' : ''),
        verdict: data.verdict,
        summary: data.summary,
        okItems: data.okItems || [],
        ngItems: data.ngItems || [],
        considerationItems: data.considerationItems || [],
        finalStatus: data.verdict === '要検討' ? 'pending' : data.verdict === 'OK' ? 'OK' : 'NG',
      };

      setResults((prev) => [newResult, ...prev]);
      setCandidateProfile('');
    } catch (e: any) {
      setError(e.message || '評価中にエラーが発生しました');
    } finally {
      setIsEvaluating(false);
    }
  }

  function updateFinalStatus(id: string, status: 'OK' | 'NG') {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, finalStatus: status } : r))
    );
  }

  async function handleSaveHistory() {
    if (pendingCount > 0) {
      setError('要検討の候補者を全員判断してから確定してください');
      return;
    }
    setError('');
    setIsSaving(true);

    try {
      const res = await fetch('/api/save-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ media, jobType, count: okCount }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setSavedMessage(`Notionに保存しました（${media} × ${jobType}：スカウト予定 ${okCount}件）`);
      setTimeout(() => setSavedMessage(''), 5000);
    } catch (e: any) {
      setError(e.message || '保存中にエラーが発生しました');
    } finally {
      setIsSaving(false);
    }
  }

  const verdictBorder: Record<Verdict, string> = {
    OK: 'border-green-200',
    NG: 'border-red-200',
    要検討: 'border-yellow-200',
  };

  const verdictIcon: Record<Verdict, string> = {
    OK: '✅',
    NG: '❌',
    要検討: '⚠️',
  };

  const verdictBadge: Record<Verdict, string> = {
    OK: 'bg-green-100 text-green-800',
    NG: 'bg-red-100 text-red-800',
    要検討: 'bg-yellow-100 text-yellow-800',
  };

  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">スカウト候補者評価</h1>
          <p className="text-sm text-gray-500 mt-1">ADWAYS DEEE｜VANso採用代行</p>
        </div>

        {/* Settings */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">評価設定</h2>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">媒体</label>
              <select
                value={media}
                onChange={(e) => setMedia(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {MEDIA_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">職種</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {JOB_OPTIONS.map((j) => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Input */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">候補者プロフィール</h2>
          <textarea
            value={candidateProfile}
            onChange={(e) => setCandidateProfile(e.target.value)}
            placeholder="Green・OpenWorkなどから候補者のプロフィールをコピーして貼り付けてください..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm h-40 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
          <button
            onClick={handleEvaluate}
            disabled={isEvaluating}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
          >
            {isEvaluating ? '評価中...' : '評価する'}
          </button>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <>
            <h2 className="text-sm font-semibold text-gray-700 mb-3">
              評価結果（{results.length}件）
            </h2>
            <div className="space-y-4 mb-6">
              {results.map((result) => (
                <div
                  key={result.id}
                  className={`bg-white rounded-xl shadow-sm border-2 p-5 ${verdictBorder[result.verdict]}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">{verdictIcon[result.verdict]}</span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${verdictBadge[result.verdict]}`}>
                      {result.verdict === '要検討' && result.finalStatus !== 'pending'
                        ? `${result.finalStatus}（要検討から変更）`
                        : result.verdict}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 mb-2 truncate">{result.profilePreview}</p>
                  <p className="text-sm font-medium text-gray-800 mb-3">{result.summary}</p>

                  {result.okItems.length > 0 && (
                    <div className="mb-2">
                      <p className="text-xs font-semibold text-green-700 mb-1">✅ 充足している点</p>
                      <ul className="space-y-0.5">
                        {result.okItems.map((item, i) => (
                          <li key={i} className="text-xs text-gray-600">・{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.ngItems.length > 0 && (
                    <div className="mb-2">
                      <p className="text-xs font-semibold text-red-700 mb-1">❌ 不足している点</p>
                      <ul className="space-y-0.5">
                        {result.ngItems.map((item, i) => (
                          <li key={i} className="text-xs text-gray-600">・{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.considerationItems.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs font-semibold text-yellow-700 mb-1">⚠️ 要確認の点</p>
                      <ul className="space-y-0.5">
                        {result.considerationItems.map((item, i) => (
                          <li key={i} className="text-xs text-gray-600">・{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.verdict === '要検討' && result.finalStatus === 'pending' && (
                    <div className="flex gap-2 mt-3 pt-3 border-t border-yellow-200">
                      <button
                        onClick={() => updateFinalStatus(result.id, 'OK')}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold py-2 rounded-lg transition-colors"
                      >
                        スカウトする
                      </button>
                      <button
                        onClick={() => updateFinalStatus(result.id, 'NG')}
                        className="flex-1 bg-gray-400 hover:bg-gray-500 text-white text-xs font-semibold py-2 rounded-lg transition-colors"
                      >
                        NG
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Summary & Save */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex justify-around mb-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{okCount}</p>
                  <p className="text-xs text-gray-500 mt-1">スカウト予定</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-yellow-500">{pendingCount}</p>
                  <p className="text-xs text-gray-500 mt-1">要検討（未判断）</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-500">{ngCount}</p>
                  <p className="text-xs text-gray-500 mt-1">NG</p>
                </div>
              </div>

              {savedMessage && (
                <p className="text-green-600 text-sm text-center mb-4">{savedMessage}</p>
              )}

              <button
                onClick={handleSaveHistory}
                disabled={isSaving || pendingCount > 0}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold py-3 rounded-lg text-sm transition-colors"
              >
                {isSaving
                  ? '保存中...'
                  : pendingCount > 0
                  ? `要検討 ${pendingCount}件を判断してから確定`
                  : `送信確定・Notionに記録（${okCount}件）`}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

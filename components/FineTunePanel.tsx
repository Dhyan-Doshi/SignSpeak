import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, CheckCircle, XCircle, ArrowUpRight } from 'lucide-react';

/**
 * FineTunePanel – UI for launching the webcam fine‑tuning pipeline.
 * It queries the feedback stats to enable the start button only when the
 * dataset meets the required thresholds, launches the background task via
 * `/fine_tune` and polls the task status until completion.
 */
export default function FineTunePanel() {
  const [canStart, setCanStart] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'running' | 'success' | 'failed'>('idle');
  const [result, setResult] = useState<{ candidate_model: string; report: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  // ---------------------------------------------------------------------
  // Check dataset readiness – needs at least 5 samples per class in both
  // training and validation splits (handled server‑side). Here we simply ensure
  // the backend reports a non‑zero total and that all 29 classes are present.
  // ---------------------------------------------------------------------
  const refreshStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/feedback/stats');
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      // Check that every class appears at least once – the server will reject
      // the fine‑tune request if the stricter per‑class requirement fails.
      const allPresent = data.classes && data.classes.length === 29 && data.total_samples >= 100;
      setCanStart(!!allPresent);
    } catch (e) {
      console.error(e);
      setCanStart(false);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  // ---------------------------------------------------------------------
  // Launch fine‑tune task
  // ---------------------------------------------------------------------
  const startFineTune = async () => {
    setStatus('running');
    setErrorMsg(null);
    try {
      const res = await fetch('http://127.0.0.1:8000/fine_tune', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to start fine‑tuning');
      const data = await res.json();
      setTaskId(data.task_id);
    } catch (e) {
      setErrorMsg((e as Error).message);
      setStatus('failed');
    }
  };

  // ---------------------------------------------------------------------
  // Poll task status
  // ---------------------------------------------------------------------
  useEffect(() => {
    if (!taskId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://127.0.0.1:8000/fine_tune/${taskId}`);
        if (!res.ok) throw new Error('Status fetch failed');
        const data = await res.json();
        if (data.status === 'SUCCESS') {
          setResult(data.result);
          setStatus('success');
          clearInterval(interval);
        } else if (data.status === 'FAILED') {
          setErrorMsg(data.error || 'Unknown error');
          setStatus('failed');
          clearInterval(interval);
        }
        // else still RUNNING – continue polling
      } catch (e) {
        setErrorMsg((e as Error).message);
        setStatus('failed');
        clearInterval(interval);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [taskId]);

  // ---------------------------------------------------------------------
  // UI rendering
  // ---------------------------------------------------------------------
  return (
    <div className="p-4 border rounded bg-gray-900 text-gray-100">
      <h2 className="text-lg font-semibold mb-3">Webcam Model Fine‑Tuning</h2>
      {loadingStats ? (
        <div className="flex items-center space-x-2">
          <Loader2 className="animate-spin" size={20} />
          <span>Checking dataset readiness…</span>
        </div>
      ) : (
        <button
          className={`px-4 py-2 rounded ${canStart ? 'bg-green-600 hover:bg-green-500' : 'bg-gray-600 cursor-not-allowed'}`}
          disabled={!canStart || status === 'running'}
          onClick={startFineTune}
        >
          {status === 'running' ? (
            <span className="flex items-center space-x-2"><Loader2 className="animate-spin" size={16} /><span>Training…</span></span>
          ) : (
            'Start Fine‑Tuning'
          )}
        </button>
      )}

      {errorMsg && (
        <div className="mt-3 text-red-400 flex items-center space-x-1">
          <XCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {status === 'success' && result && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center space-x-2 text-green-400">
            <CheckCircle size={16} />
            <span>Fine‑tuning completed!</span>
          </div>
          <a href={result.candidate_model} target="_blank" rel="noreferrer" className="block text-blue-300 underline">
            Download Candidate Model
          </a>
          <a href={result.report} target="_blank" rel="noreferrer" className="block text-blue-300 underline">
            View Evaluation Report
          </a>
        </div>
      )}
    </div>
  );
}

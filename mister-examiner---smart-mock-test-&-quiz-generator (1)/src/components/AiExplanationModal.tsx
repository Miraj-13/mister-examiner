import React, { useState, useEffect } from 'react';
import { Sparkles, X, Brain, CheckCircle2, AlertTriangle, Lightbulb, Loader2 } from 'lucide-react';
import { Question } from '../types';

interface AiExplanationModalProps {
  question: Question;
  selectedOption: string;
  correctOption: string;
  onClose: () => void;
}

export const AiExplanationModal: React.FC<AiExplanationModalProps> = ({
  question,
  selectedOption,
  correctOption,
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [breakdown, setBreakdown] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAiExplanation() {
      try {
        setLoading(true);
        const res = await fetch('/api/explain-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: question.question,
            selectedOption,
            correctOption,
            explanation: question.explanation,
            subjectTag: question.subjectTag,
          }),
        });

        const data = await res.json();
        if (data.success && data.aiBreakdown) {
          setBreakdown(data.aiBreakdown);
        } else {
          setError(data.error || 'Failed to generate AI Tutor explanation.');
        }
      } catch (err: any) {
        setError(err.message || 'Error communicating with AI tutor.');
      } finally {
        setLoading(false);
      }
    }

    fetchAiExplanation();
  }, [question, selectedOption, correctOption]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-indigo-500/30 bg-slate-900 p-6 space-y-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full bg-slate-800 p-2 text-slate-400 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <span className="rounded bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-400 uppercase">
              {question.subjectTag} • {question.topic}
            </span>
            <h2 className="text-xl font-bold text-white">AI Master Tutor Breakdown</h2>
          </div>
        </div>

        {/* Question Snapshot */}
        <div className="rounded-2xl bg-slate-950 p-4 border border-slate-800 space-y-2 text-xs">
          <p className="font-bold text-slate-200">{question.question}</p>
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <span className="text-rose-400 font-medium">Your Choice: {selectedOption}</span>
            <span className="text-emerald-400 font-medium">Correct Choice: {correctOption}</span>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-12 space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
            <p className="text-xs font-bold text-slate-300">Generating pedagogical breakdown & memory tricks...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Breakdown Content */}
        {!loading && breakdown && (
          <div className="space-y-4">
            {/* Core Concept */}
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/30 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                <span>Core Concept</span>
              </div>
              <p className="text-sm text-slate-200">{breakdown.coreConcept}</p>
            </div>

            {/* Why Choice was Wrong */}
            <div className="rounded-2xl border border-amber-500/20 bg-amber-950/20 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span>Why Choice "{selectedOption}" Was Misleading</span>
              </div>
              <p className="text-sm text-slate-300">{breakdown.whyIncorrect}</p>
            </div>

            {/* Step by Step Guide */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>3-Step Solution Method</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside">
                {breakdown.stepByStepGuide?.map((step: string, i: number) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            {/* Pro Tip */}
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <Lightbulb className="h-4 w-4 text-emerald-400" />
                <span>Exam Pro Tip</span>
              </div>
              <p className="text-sm text-emerald-200">{breakdown.proTip}</p>
            </div>
          </div>
        )}

        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-slate-800 py-3 text-xs font-bold text-slate-200 hover:bg-slate-700 transition"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
};

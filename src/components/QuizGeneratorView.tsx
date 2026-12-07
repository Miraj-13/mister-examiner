import React, { useState } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  Trash2,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { getDocumentProxy } from 'unpdf';
import { Quiz, Difficulty } from '../types';
import { normalizeMathNotation } from './MathText';

interface QuizGeneratorViewProps {
  studentName: string;
  onChangeStudentName: (name: string) => void;
  onQuizGenerated: (quiz: Quiz) => void;
}

function shuffleIndices(arr: number[]): number[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Reconstruct page text using PDF Y-coordinates so every visual line gets a real newline
// and raised superscripts (e.g. 10^-34, 10^8) become ^{...}
function extractFormattedPageText(items: any[]): string {
  let out = '';
  let prevY: number | null = null;
  let prevHeight: number = 10;
  let prevStr = '';

  for (const item of items) {
    if (!('str' in item)) continue;
    const rawStr = String(item.str || '');
    if (!rawStr) continue;

    const transform = Array.isArray(item.transform) ? item.transform : null;
    const y = transform ? Number(transform[5]) : null;
    const height = Math.abs(Number(item.height || (transform ? transform[3] : 10)) || 10);

    const trimmed = rawStr.trim();
    const isShortExponent = /^[+\-–—]?\d{1,3}$/.test(trimmed);
    const prevEndsWithBase = /(?:10|m\/s|cm\/s|m|cm|s|kg|mol|K|J|N|V|A|C|Hz|x|y|r|\))$/i.test(
      prevStr.trim()
    );

    if (prevY !== null && y !== null) {
      const dy = y - prevY; // Positive means slightly higher on page (superscript)
      if (
        isShortExponent &&
        prevEndsWithBase &&
        dy > 1.2 &&
        dy < prevHeight * 1.3
      ) {
        const cleanExp = trimmed.replace(/[-–—]/g, '−');
        out = out.trimEnd() + `^{${cleanExp}} `;
        prevStr = trimmed;
        continue;
      }

      // If Y coordinate moved to a new visual line in the PDF, insert a newline
      if (Math.abs(dy) >= Math.max(4.5, prevHeight * 0.65)) {
        if (!out.endsWith('\n')) {
          out += '\n';
        }
      }
    }

    out += item.hasEOL ? `${rawStr}\n` : `${rawStr} `;

    if (trimmed.length > 0 && y !== null) {
      prevY = y;
      prevHeight = height;
      prevStr = trimmed;
    }
  }

  return normalizeMathNotation(out);
}

export const QuizGeneratorView: React.FC<QuizGeneratorViewProps> = ({
  studentName,
  onChangeStudentName,
  onQuizGenerated,
}) => {
  const [inputMode, setInputMode] = useState<'pdf' | 'text'>('pdf');
  const [fileName, setFileName] = useState<string | null>(null);
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [questionPageIndices, setQuestionPageIndices] = useState<number[]>([]);
  const [extractedPdfText, setExtractedPdfText] = useState<string>('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [numQuestions, setNumQuestions] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');

  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setFileName(file.name);
    setPdfBuffer(null);
    setQuestionPageIndices([]);
    setExtractedPdfText('');
    setFileBase64(null);
    setPdfPageCount(0);

    if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const text = await file.text();
      setRawText(normalizeMathNotation(text));
      setFileMimeType('text/plain');
      return;
    }

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setIsParsingFile(true);
      try {
        const buffer = await file.arrayBuffer();
        const bufferCopyForState = buffer.slice(0);
        const bufferCopyForUnpdf = buffer.slice(0);

        setPdfBuffer(bufferCopyForState);
        setFileMimeType('application/pdf');

        try {
          const pdfProxy = await getDocumentProxy(new Uint8Array(bufferCopyForUnpdf));
          const totalPages = pdfProxy.numPages;
          setPdfPageCount(totalPages);

          const maxTextPages = Math.min(totalPages, 35);
          const pageNumbers = Array.from({ length: maxTextPages }, (_, idx) => idx + 1);

          const pageResults = await Promise.all(
            pageNumbers.map(async (pageNum) => {
              const page = await pdfProxy.getPage(pageNum);
              const content = await page.getTextContent();
              const formattedText = extractFormattedPageText(content.items).trim();
              return { pageNum, formattedText };
            })
          );

          const pageTexts: string[] = [];
          const detectedQPages: number[] = [];

          for (const { pageNum, formattedText } of pageResults) {
            if (formattedText) {
              pageTexts.push(`[PDF Page ${pageNum}]\n${formattedText}`);
              if (
                /(?:^|\n)\s*(?:Q(?:uestion|ues)?\.?\s*\d+|\d+[\.\)]\s+\S)/im.test(formattedText) ||
                /\([a-dA-D1-4]\)|[a-dA-D1-4][\.\)]\s+/m.test(formattedText)
              ) {
                detectedQPages.push(pageNum - 1);
              }
            }
          }

          setExtractedPdfText(pageTexts.join('\n\n'));
          setQuestionPageIndices(detectedQPages);
        } catch (textErr) {
          console.warn('Fallback to pdf-lib page count:', textErr);
          const doc = await PDFDocument.load(buffer.slice(0), { ignoreEncryption: true });
          setPdfPageCount(doc.getPageCount());
        }

        setIsParsingFile(false);
        return;
      } catch (err) {
        console.warn('PDF load fallback to FileReader:', err);
      }
      setIsParsingFile(false);
    }

    // Fallback for image files
    const reader = new FileReader();
    reader.onload = (ev) => {
      const resultStr = (ev.target?.result as string) || '';
      const base64Clean = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
      setFileBase64(base64Clean);
      setFileMimeType(file.type || 'application/pdf');
    };
    reader.readAsDataURL(file);
  };

  const handleClearFile = () => {
    setFileName(null);
    setPdfBuffer(null);
    setPdfPageCount(0);
    setQuestionPageIndices([]);
    setExtractedPdfText('');
    setFileBase64(null);
    setFileMimeType('');
    setRawText('');
    setErrorMessage(null);
  };

  const handleCreateMockTest = async () => {
    setErrorMessage(null);

    if (!studentName.trim()) {
      setErrorMessage('Please enter your Candidate Name for the Leaderboard.');
      return;
    }

    if (inputMode === 'pdf' && !pdfBuffer && !fileBase64 && !extractedPdfText) {
      setErrorMessage('Please upload your question PDF file first.');
      return;
    }

    if (inputMode === 'text' && !rawText.trim()) {
      setErrorMessage('Please paste your questions first.');
      return;
    }

    setIsLoading(true);

    try {
      let base64ToSend = fileBase64;
      const hasRichExtractedText = inputMode === 'pdf' && extractedPdfText.trim().length > 250;

      // Only slice & send binary PDF pages if the PDF is scanned (low/no extracted text).
      if (inputMode === 'pdf' && pdfBuffer && !hasRichExtractedText) {
        const srcDoc = await PDFDocument.load(pdfBuffer.slice(0), { ignoreEncryption: true });
        const total = srcDoc.getPageCount();
        const targetQs = numQuestions > 0 ? numQuestions : 15;
        const pagesNeeded = targetQs <= 5 ? 3 : targetQs <= 10 ? 4 : 6;

        const allPageIndices = Array.from({ length: total }, (_, i) => i);
        const candidatePool =
          questionPageIndices.length >= Math.min(pagesNeeded, total)
            ? questionPageIndices
            : allPageIndices;

        const pickedIndices =
          candidatePool.length <= pagesNeeded
            ? candidatePool
            : shuffleIndices(candidatePool).slice(0, pagesNeeded);

        const subDoc = await PDFDocument.create();
        const copiedPages = await subDoc.copyPages(srcDoc, pickedIndices);
        for (const page of copiedPages) {
          subDoc.addPage(page);
        }
        base64ToSend = await subDoc.saveAsBase64();
      }

      const payload = {
        fileName: fileName || 'NTA Mock Test',
        fileBase64: inputMode === 'pdf' && !hasRichExtractedText ? base64ToSend : null,
        mimeType: inputMode === 'pdf' ? fileMimeType || 'application/pdf' : 'text/plain',
        materialText:
          inputMode === 'pdf'
            ? extractedPdfText.slice(0, 45000)
            : normalizeMathNotation(rawText.slice(0, 45000)),
        numQuestions,
        difficulty,
      };

      let response: Response | null = null;
      let lastFetchErr: any = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await fetch('/api/generate-quiz', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (response.ok || (response.status >= 400 && response.status < 500)) {
            break;
          }
        } catch (fetchErr) {
          lastFetchErr = fetchErr;
        }
      }

      if (!response) {
        throw lastFetchErr || new Error('Network connection interrupted. Please click Start again.');
      }

      const rawBody = await response.text();
      let data: any = null;
      if (rawBody) {
        try {
          data = JSON.parse(rawBody);
        } catch {
          data = null;
        }
      }

      if (!response.ok || !data?.success || !data?.quiz) {
        if (data?.error) {
          throw new Error(data.error);
        }
        if (response.status === 413) {
          throw new Error('Uploaded file is too large. Please try a smaller PDF or paste questions directly.');
        }
        if (response.status === 504) {
          throw new Error('Server timed out processing this PDF. Please try fewer questions or paste text directly.');
        }
        if (!response.ok) {
          throw new Error(`Server error (${response.status}). Please try again.`);
        }
        throw new Error('Could not extract questions from the uploaded PDF.');
      }

      const finalQuestions =
        numQuestions > 0
          ? data.quiz.questions.slice(0, numQuestions)
          : data.quiz.questions;

      const newQuiz: Quiz = {
        id: `quiz-${Date.now()}`,
        quizTitle: data.quiz.quizTitle || fileName || 'NTA Mock Test',
        examCategory: 'General Knowledge',
        summary: `Randomly extracted ${finalQuestions.length} exact questions (${difficulty})`,
        questions: finalQuestions,
        createdAt: new Date().toISOString(),
        difficulty: difficulty,
        estimatedTimeMinutes: Math.max(5, Math.ceil(finalQuestions.length * 1.5)),
      };

      onQuizGenerated(newQuiz);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create mock test. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/90 p-6 sm:p-8 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight">
            01. Upload Question PDF
          </h2>
          <p className="text-xs text-zinc-400 mt-1 flex flex-wrap items-center gap-1.5">
            <span>Randomly picks exact questions & unique PDF question numbers</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400 font-semibold">NTA Marking: +4 Right / -1 Wrong</span>
          </p>
        </div>

        <div className="flex rounded-xl bg-zinc-950 p-1 border border-zinc-800 self-start">
          <button
            type="button"
            onClick={() => setInputMode('pdf')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              inputMode === 'pdf'
                ? 'bg-zinc-200 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('text')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              inputMode === 'text'
                ? 'bg-zinc-200 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Paste Questions</span>
          </button>
        </div>
      </div>

      {/* Candidate Name Input for Leaderboard */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-zinc-300">
          Candidate Name (Displayed on Leaderboard)
        </label>
        <input
          type="text"
          value={studentName}
          onChange={(e) => onChangeStudentName(e.target.value)}
          placeholder="Enter your full name (e.g. Miraj Siddiqui)"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-500/80 focus:outline-none transition"
        />
      </div>

      {/* Mode 1: Upload PDF */}
      {inputMode === 'pdf' ? (
        <div className="space-y-3">
          {!fileName ? (
            <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-950/70 hover:border-amber-500/60 hover:bg-zinc-950 p-10 cursor-pointer transition text-center group">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400 mb-3 group-hover:scale-105 transition">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-zinc-100">Click to Select Question PDF</p>
              <p className="text-xs text-zinc-500 mt-1">
                Supports .PDF, .TXT, or question paper images
              </p>
              <input
                type="file"
                accept=".pdf,.txt,.md,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-zinc-700 bg-zinc-950 p-4">
              <div className="flex items-center gap-3">
                {isParsingFile ? (
                  <Loader2 className="h-5 w-5 animate-spin text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-amber-400 shrink-0" />
                )}
                <div>
                  <p className="text-sm font-semibold text-zinc-100">{fileName}</p>
                  <p className="text-xs text-zinc-400">
                    {isParsingFile
                      ? 'Indexing PDF questions...'
                      : `PDF ready (${pdfPageCount || 1} pages) — instant random extraction for ${
                          numQuestions > 0 ? `exactly ${numQuestions} questions` : 'all questions'
                        }`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearFile}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-rose-400 transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste your questions and options here..."
            rows={6}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-500/80 focus:outline-none"
          />
        </div>
      )}

      {/* Question Count & Difficulty Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
        {/* Question Limit Selector */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-zinc-300 block">
            Question Count from PDF
          </span>
          <div className="flex gap-1.5 rounded-xl bg-zinc-950 p-1.5 border border-zinc-800">
            {[
              { label: '5 Qs', value: 5 },
              { label: '10 Qs', value: 10 },
              { label: '20 Qs', value: 20 },
              { label: '30 Qs', value: 30 },
              { label: 'All', value: 0 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setNumQuestions(opt.value)}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  numQuestions === opt.value
                    ? 'bg-zinc-200 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty Level Selector */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-zinc-300 block">
            Mock Test Difficulty Level
          </span>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-zinc-950 p-1.5 border border-zinc-800">
            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((level) => {
              const isSelected = difficulty === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-zinc-950 font-bold shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-medium text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Primary Action Button in Champagne Gold */}
      <button
        type="button"
        onClick={handleCreateMockTest}
        disabled={isLoading || isParsingFile}
        className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 py-4 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/10 transition cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-zinc-950" />
            <span>
              Creating {numQuestions > 0 ? `${numQuestions}` : 'All'} Random Questions...
            </span>
          </>
        ) : (
          <>
            <Play className="h-4 w-4 fill-zinc-950" />
            <span>
              Create & Start NTA Mock Test ({numQuestions > 0 ? `${numQuestions} Random Qs` : 'All Qs'} · {difficulty})
            </span>
          </>
        )}
      </button>
    </section>
  );
};

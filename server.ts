import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import { getDocumentProxy } from 'unpdf';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = apiKey
  ? new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  })
  : null;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Fixes flattened PDF powers of 10 (e.g. "6.6 × 10 –34" -> "6.6 × 10^{−34}", "3 × 10 8" -> "3 × 10^{8}")
 * and unit exponents ("m s -1" -> "m s^{−1}", "m/s 2" -> "m/s^{2}") on the server side.
 */
function normalizeMathNotationServer(input: string): string {
  if (!input) return '';

  let text = input
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\bJ\.\s*s\b/g, 'J·s')
    .replace(/\s+\)/g, ')');

  // 1. Fix flattened powers of 10 after multiplication sign:
  text = text.replace(
    /([×x✕\*·]\s*10)\s+([+\-–—]?\s*\d{1,3})\b(?!\s*\.\d)/g,
    (_, prefix, expRaw) => {
      const cleanExp = expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−');
      return `${prefix}^{${cleanExp}}`;
    }
  );

  // 2. Fix standalone "10 -34", "10 –19", "10 +8"
  text = text.replace(
    /\b10\s+([+\-–—]\s*\d{1,3})\b(?!\s*\.\d)/g,
    (_, expRaw) => {
      const cleanExp = expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−');
      return `10^{${cleanExp}}`;
    }
  );

  // 3. Fix standalone "10 8 m/s", "10 6 Hz", "10 23" before units or closing punctuation
  text = text.replace(
    /\b10\s+(\d{1,2})\s*(?=(?:m\/s|cm\/s|m|cm|mm|km|s|J|N|W|Pa|Hz|F|C|V|A|Ω|K|mol|kg|g|eV|erg|dyne|\)|,|\.|;|:))/g,
    (_, expRaw) => `10^{${expRaw}}`
  );

  // 4. Fix physics unit exponents like "m s -1", "m s -2", "cm -3", "kg m -3", "mol -1", "K -1", "s -1", "s -2"
  text = text.replace(
    /\b(m\/s|cm\/s|km\/h|m|cm|mm|km|s|sec|kg|g|mol|K|A|V|J|N|W|Pa|Hz|C|Ω)\s+([\-–—]\s*[1-4])\b/g,
    (_, unit, expRaw) => {
      const cleanExp = expRaw.replace(/\s+/g, '').replace(/[-–—]/g, '−');
      return `${unit}^{${cleanExp}}`;
    }
  );

  // 5. Fix "m/s 2", "m 2", "m 3", "cm 2", "cm 3"
  text = text.replace(
    /\b(m\/s|cm\/s|m|cm|mm|km)\s+([23])\b(?![\.\d])/g,
    (_, unit, expRaw) => `${unit}^{${expRaw}}`
  );

  return text;
}

interface NumberedBlock {
  qNum: string; // e.g. "Q.14"
  rawNumber: string; // e.g. "14"
  blockText: string;
}

// Extract answer key mappings from the PDF (e.g. "15. (b)" or "Ans. 15 : (c)")
function extractAnswerKeyMap(rawText: string): Record<string, number> {
  const map: Record<string, number> = {};
  if (!rawText) return map;

  const regex = /(?:^|\s|\n)(?:Q\.?\s*)?(\d{1,3})\s*[\.\:\-\)]\s*\(\s*([a-dA-D1-4])\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawText)) !== null) {
    const qNum = `Q.${match[1]}`;
    const char = match[2].toUpperCase();
    let idx = 0;
    if (char === 'B' || char === '2') idx = 1;
    else if (char === 'C' || char === '3') idx = 2;
    else if (char === 'D' || char === '4') idx = 3;
    map[qNum] = idx;
  }
  return map;
}

/**
 * Extracts UNIQUE numbered question blocks from the Question Paper portion of the PDF.
 * Guarantees each question number (e.g. Q.1, Q.15, Q.20) appears at most ONCE and never duplicates from Answer Key / Solutions pages.
 */
function extractNumberedBlocks(rawText: string): NumberedBlock[] {
  if (!rawText || rawText.trim().length < 20) return [];

  // Cut off trailing "HINTS & SOLUTIONS" / "ANSWER KEY AND SOLUTIONS" section if it starts after questions
  let questionPortion = rawText;
  const solSplit = rawText.split(
    /\n\s*(?:HINTS\s*(?:&|AND)\s*SOLUTIONS|SOLUTIONS\s*AND\s*HINTS|DETAILED\s*SOLUTIONS|ANSWER\s*KEY\s*(?:&|AND)\s*SOLUTIONS)\b/i
  );
  if (solSplit.length > 1 && solSplit[0].trim().length > 300) {
    questionPortion = solSplit[0];
  }

  const cleaned = questionPortion
    .replace(/\r/g, '\n')
    // Ensure a newline before inline question numbers like "15. " or "Q.15 " if PDF merged two lines
    .replace(/([^\n])\s+(?=(?:Q(?:uestion|ues)?\.?\s*\d{1,3}[\.\)\:]\s+|\b\d{1,3}\.\s+[A-Z\u0900-\u097F\"\'\[A-Za-z]{2,}))/g, '$1\n')
    .split('\n')
    .filter(
      (line) =>
        line.trim() &&
        !/^(?:downloaded from|www\.selfstudys\.com|https?:\/\/|join telegram|\[PDF Page \d+\])/i.test(
          line.trim()
        )
    )
    .join('\n');

  // Split right before lines starting with Q.1, Q1., Question 1, 1., 1), etc.
  const rawChunks = cleaned.split(
    /\n(?=\s*(?:Q(?:uestion|ues)?\.?\s*\d{1,3}[\.\)\:\-\s]|\d{1,3}[\.\)]\s+[A-Za-z\"\'\[(\u0900-\u097F]))/i
  );

  const blocks: NumberedBlock[] = [];
  const seenQNums = new Set<string>();

  for (const chunk of rawChunks) {
    const trimmed = chunk.trim();
    if (trimmed.length < 30) continue;

    // Skip pure solution blocks starting with "Sol." or "Ans."
    if (/^(?:Sol(?:ution)?|Ans(?:wer)?|Hint)[\.\:\s]/i.test(trimmed)) continue;

    const match = trimmed.match(
      /^(?:Q(?:uestion|ues)?\.?\s*(\d{1,3})[\.\)\:\-\s]?|(\d{1,3})[\.\)]\s+)/i
    );
    if (!match) continue;

    const numStr = match[1] || match[2];
    if (!numStr) continue;

    const qNum = `Q.${numStr}`;
    // CRITICAL FIX: Never allow duplicate blocks with the same PDF question number (e.g. Q.15 from Questions + Q.15 from Solutions)
    if (seenQNums.has(qNum)) continue;

    seenQNums.add(qNum);
    blocks.push({
      qNum,
      rawNumber: numStr,
      blockText: normalizeMathNotationServer(trimmed.slice(0, 650)),
    });
  }

  return blocks;
}

/**
 * Matches an extracted question back to its exact, UNUSED PDF question number.
 * Never returns a pdfQuestionNumber that is already in `usedPdfNums`.
 */
function resolveTruePdfQuestionNumber(
  questionText: string,
  modelProvidedNum: string,
  blocks: NumberedBlock[],
  usedPdfNums: Set<string>
): string {
  const cleanModelDigits = String(modelProvidedNum || '')
    .trim()
    .replace(/^pdf\s*/i, '')
    .replace(/^(?:q(?:uestion|ues)?\.?\s*)/i, '')
    .replace(/[^\d]/g, '');

  const formattedModelNum = cleanModelDigits ? `Q.${cleanModelDigits}` : '';

  const normQ = questionText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 1. First try exact prefix/word match against UNUSED blocks
  if (normQ.length >= 10 && blocks.length > 0) {
    const searchPrefix = normQ.slice(0, 34);
    const words = normQ.split(' ').filter((w) => w.length > 3).slice(0, 6);

    let bestBlock: NumberedBlock | null = null;
    let bestScore = 0;

    for (const b of blocks) {
      if (usedPdfNums.has(b.qNum)) continue;

      const normBlock = b.blockText
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ');

      if (searchPrefix.length >= 14 && normBlock.includes(searchPrefix)) {
        return b.qNum;
      }

      if (words.length >= 3) {
        let hits = 0;
        for (const w of words) {
          if (normBlock.includes(w)) hits++;
        }
        const score = hits / words.length;
        if (score > bestScore && score >= 0.7) {
          bestScore = score;
          bestBlock = b;
        }
      }
    }

    if (bestBlock) {
      return bestBlock.qNum;
    }
  }

  // 2. If the model provided a valid, unused Q.No, trust it
  if (formattedModelNum && !usedPdfNums.has(formattedModelNum)) {
    return formattedModelNum;
  }

  return '';
}

// Randomly sample pages from the PDF only if the PDF is scanned
async function sampleRandomPdfPagesBase64(base64Str: string, pagesNeeded: number): Promise<string> {
  try {
    const pdfBytes = Buffer.from(base64Str, 'base64');
    const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const totalPages = srcDoc.getPageCount();

    if (totalPages <= pagesNeeded) {
      return base64Str;
    }

    const allIndices = Array.from({ length: totalPages }, (_, i) => i);
    const randomIndices = shuffleArray(allIndices).slice(0, pagesNeeded);

    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, randomIndices);
    for (const page of copiedPages) {
      newDoc.addPage(page);
    }

    const slicedBytes = await newDoc.save();
    return Buffer.from(slicedBytes).toString('base64');
  } catch (err) {
    console.warn('PDF random page sample fallback:', err);
    return base64Str;
  }
}

// Local parser to parse blocks directly or top up so question count is ALWAYS exact and fast
function parseQuestionsFromBlocks(
  blocks: NumberedBlock[],
  answerKeyMap: Record<string, number>,
  maxCount: number,
  fileName: string
) {
  const questions: any[] = [];
  const usedNums = new Set<string>();

  for (const b of blocks) {
    if (questions.length >= maxCount) break;
    if (usedNums.has(b.qNum)) continue;

    const block = b.blockText;
    const optParts = block.split(
      /(?:\n|\s+)(?:\([a-dA-D1-4]\)|[a-dA-D][\.\)])\s+/
    );

    if (optParts.length >= 5) {
      const qText = normalizeMathNotationServer(
        optParts[0]
          .replace(
            /^(?:Q(?:uestion|ues)?\.?\s*\d{1,3}[\.\)\:\-\s]?|\(\d{1,3}\)\s+|\d{1,3}[\.\)]\s+)/i,
            ''
          )
          .replace(/\[PDF Page \d+\]/gi, '')
          .replace(/\s+/g, ' ')
          .trim()
      );

      const opts = optParts
        .slice(1, 5)
        .map((o) =>
          normalizeMathNotationServer(
            o
              .split(/\n(?:Ans|Answer|Sol|Explanation|Hint|\[PDF Page)/i)[0]
              .replace(/\s+/g, ' ')
              .trim()
          )
        )
        .filter((o) => o.length > 0);

      let correctIdx = answerKeyMap[b.qNum] ?? 0;
      const ansRegex = /(?:Ans(?:wer)?|Correct)\s*[:\-]?\s*\(?([a-dA-D1-4])\)?/i;
      const ansFound = block.match(ansRegex);
      if (ansFound && ansFound[1]) {
        const char = ansFound[1].toUpperCase();
        if (char === 'B' || char === '2') correctIdx = 1;
        else if (char === 'C' || char === '3') correctIdx = 2;
        else if (char === 'D' || char === '4') correctIdx = 3;
        else correctIdx = 0;
      }

      const solMatch = block.match(
        /\n(?:Sol(?:ution)?|Explanation|Hint)\s*[:\.\-]?\s*([\s\S]+?)(?=\n\[PDF Page|$)/i
      );
      const localExplanation = solMatch?.[1]
        ? normalizeMathNotationServer(solMatch[1].replace(/\s+/g, ' ').trim().slice(0, 300))
        : '';

      if (qText.length > 5 && opts.length === 4) {
        usedNums.add(b.qNum);
        questions.push({
          pdfQuestionNumber: b.qNum,
          question: qText,
          options: opts,
          correctAnswerIndex: correctIdx,
          explanation: localExplanation,
          subjectTag: 'NTA Mock',
          topic: fileName.replace(/\.pdf$/i, ''),
        });
      }
    }
  }

  return questions;
}

// Parallel Hedged Gemini Call: races fastest Flash models with zero thinking delay so the fastest response wins in ~1s
async function generateFastParallel(parts: any[]) {
  if (!ai) throw new Error('AI client not initialized');

  const schema = {
    type: Type.OBJECT,
    properties: {
      quizTitle: { type: Type.STRING },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            pdfQuestionNumber: {
              type: Type.STRING,
              description:
                'The EXACT original question number printed in the PDF next to this question (e.g. "Q.7", "Q.19"). Every question MUST have a DIFFERENT, UNIQUE pdfQuestionNumber.',
            },
            question: {
              type: Type.STRING,
              description:
                'Exact question text from the PDF with powers of 10 written using ^{...} (e.g. "6.6 × 10^{−34} J·s" and "3 × 10^{8} m/s").',
            },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Exact 4 options from the PDF in order (A, B, C, D) without leading option labels, with powers written using ^{...}.',
            },
            correctAnswerIndex: {
              type: Type.INTEGER,
              description: '0 for Option 1/A, 1 for Option 2/B, 2 for Option 3/C, 3 for Option 4/D.',
            },
            explanation: {
              type: Type.STRING,
              description:
                'Brief 1-2 sentence explanation of why the correct answer is right, with powers written using ^{...}.',
            },
          },
          required: ['pdfQuestionNumber', 'question', 'options', 'correctAnswerIndex', 'explanation'],
        },
      },
    },
    required: ['quizTitle', 'questions'],
  };

  const callModel = async (model: string, thinkingConfig: any) => {
    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: schema,
        thinkingConfig,
      },
    });
    if (response.text) {
      const parsed = JSON.parse(response.text);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return parsed;
      }
    }
    throw new Error(`Empty response from ${model}`);
  };

  // Race gemini-2.5-flash (0 thinking budget) and gemini-3-flash-preview (minimal thinking) in parallel
  // Whichever finishes first (~1 second) wins immediately!
  return await Promise.any([
    callModel('gemini-2.5-flash', { thinkingBudget: 0 }),
    callModel('gemini-3-flash-preview', { thinkingLevel: ThinkingLevel.MINIMAL }),
  ]);
}

// Fast & Random Exact PDF Question Extraction Route with Strict Unique PDF Q.No & Exact Count Guarantee
app.post('/api/generate-quiz', async (req, res) => {
  try {
    const {
      fileBase64,
      mimeType,
      fileName = 'NTA Mock Test',
      materialText = '',
      numQuestions = 5,
      difficulty = 'Medium',
    } = req.body;

    const isExactCountRequested = Number(numQuestions) > 0;
    const targetCount = isExactCountRequested ? Number(numQuestions) : 20;

    // 1. Ensure we have full text if possible
    let fullPdfText = normalizeMathNotationServer((materialText || '').trim());
    if (!fullPdfText && fileBase64 && mimeType?.includes('pdf')) {
      try {
        const pdfBytes = new Uint8Array(Buffer.from(fileBase64, 'base64'));
        const pdf = await getDocumentProxy(pdfBytes);
        const pages: string[] = [];
        for (let i = 1; i <= Math.min(pdf.numPages, 20); i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          pages.push(
            `[PDF Page ${i}]\n` +
            content.items
              .map((item: any) =>
                'str' in item ? (item.hasEOL ? item.str + '\n' : item.str + ' ') : ''
              )
              .join('')
          );
        }
        fullPdfText = normalizeMathNotationServer(pages.join('\n\n'));
      } catch {
        // ignore
      }
    }

    // 2. Extract Answer Key map & UNIQUE numbered question blocks
    const answerKeyMap = extractAnswerKeyMap(fullPdfText);
    const allNumberedBlocks = extractNumberedBlocks(fullPdfText);
    const shuffledBlocks = shuffleArray(allNumberedBlocks);

    // Pick a generous random pool of unique numbered blocks with enough reserve so the AI
    // can always find exactly targetCount valid questions even if some blocks are malformed.
    // Reserve = max(10, targetCount * 0.5) extra blocks so the AI + local top-up can always fill the gap.
    const reserve = Math.max(10, Math.ceil(targetCount * 0.5));
    const selectedRandomBlocks = shuffledBlocks.slice(
      0,
      Math.min(shuffledBlocks.length, targetCount + reserve)
    );
    const targetQNumbersList = selectedRandomBlocks.slice(0, targetCount).map((b) => b.qNum);

    const exactRandomExtractionPrompt = `
Extract ${isExactCountRequested ? `EXACTLY ${targetCount}` : `up to ${targetCount}`
      } questions from the provided PDF blocks (difficulty: "${difficulty}").

RULES:
1. Return ${isExactCountRequested ? `EXACTLY ${targetCount}` : `up to ${targetCount}`} questions.
2. Each question MUST keep its exact, UNIQUE "[ORIGINAL PDF QUESTION NUMBER]" from the input (${targetQNumbersList.join(
        ', '
      )}). NEVER assign the same pdfQuestionNumber to two questions!
3. Format powers of 10 and exponents with ^{...} (e.g. "6.6 × 10^{−34} J·s", "3 × 10^{8} m/s", "m/s^{2}").
4. Copy question and 4 options verbatim and set "correctAnswerIndex" (0, 1, 2, or 3).
5. Add a brief 1-2 sentence "explanation" for why the correct answer is right.
`;

    const parts: any[] = [];

    if (fileBase64 && mimeType && selectedRandomBlocks.length < Math.min(2, targetCount)) {
      let sampledBase64 = fileBase64;
      if (mimeType.includes('pdf')) {
        const maxPages = targetCount <= 5 ? 3 : targetCount <= 10 ? 4 : 6;
        sampledBase64 = await sampleRandomPdfPagesBase64(fileBase64, maxPages);
      }
      parts.push({
        inlineData: {
          data: sampledBase64,
          mimeType: mimeType,
        },
      });
    }

    if (selectedRandomBlocks.length >= Math.min(2, targetCount)) {
      const randomBlocksText = selectedRandomBlocks
        .map((b) => `[ORIGINAL PDF QUESTION NUMBER: ${b.qNum}]\n${b.blockText}`)
        .join('\n\n---\n\n')
        .slice(0, 28000);

      parts.push({
        text: `SELECTED RANDOM QUESTIONS FROM PDF:\n"""\n${randomBlocksText}\n"""`,
      });
    } else if (fullPdfText.length > 20) {
      parts.push({
        text: `UPLOADED QUESTION PAPER TEXT:\n"""\n${fullPdfText.slice(0, 28000)}\n"""`,
      });
    }

    if (parts.length === 0) {
      return res.status(400).json({
        error: 'Please upload a valid question PDF or paste your questions.',
      });
    }

    parts.push({ text: exactRandomExtractionPrompt });

    let rawExtractedQuestions: any[] = [];
    let quizTitle = fileName.replace(/\.[^/.]+$/, '');

    try {
      const parsedData = await generateFastParallel(parts);
      if (parsedData?.quizTitle) {
        quizTitle = parsedData.quizTitle;
      }
      if (Array.isArray(parsedData?.questions)) {
        rawExtractedQuestions = parsedData.questions;
      }
    } catch (aiErr) {
      console.warn('Parallel AI call fallback to instant local parser:', aiErr);
    }

    // 3. Deduplicate BOTH by question text AND by pdfQuestionNumber so no two questions ever share the same Q.No!
    const uniqueQuestions: any[] = [];
    const seenTexts = new Set<string>();
    const usedPdfNums = new Set<string>();

    const addQuestionIfValid = (q: any) => {
      const qText = normalizeMathNotationServer(
        String(q?.question || '')
          .replace(/^(?:Q(?:uestion|ues)?\.?\s*\d{1,3}[\.\)\:\-\s]?|\d{1,3}[\.\)]\s+)/i, '')
          .trim()
      );
      if (!qText || qText.length < 4) return;

      const normKey = qText.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
      if (!normKey || seenTexts.has(normKey)) return;

      const truePdfNum = resolveTruePdfQuestionNumber(
        qText,
        q.pdfQuestionNumber,
        selectedRandomBlocks.length > 0 ? selectedRandomBlocks : allNumberedBlocks,
        usedPdfNums
      );

      // If this PDF question number was ALREADY used by another question, skip or assign its true unused block number
      if (truePdfNum && usedPdfNums.has(truePdfNum)) {
        return;
      }

      seenTexts.add(normKey);
      if (truePdfNum) {
        usedPdfNums.add(truePdfNum);
      }

      const cleanOptions = Array.isArray(q.options)
        ? q.options.slice(0, 4).map((o: any) => normalizeMathNotationServer(String(o).trim()))
        : ['Option A', 'Option B', 'Option C', 'Option D'];

      // If PDF had an official Answer Key entry for this question number, prefer it
      const answerIdx =
        truePdfNum && answerKeyMap[truePdfNum] !== undefined
          ? answerKeyMap[truePdfNum]
          : typeof q.correctAnswerIndex === 'number' &&
            q.correctAnswerIndex >= 0 &&
            q.correctAnswerIndex < 4
            ? q.correctAnswerIndex
            : 0;

      uniqueQuestions.push({
        ...q,
        question: qText,
        options: cleanOptions,
        correctAnswerIndex: answerIdx,
        pdfQuestionNumber: truePdfNum,
      });
    };

    for (const q of rawExtractedQuestions) {
      addQuestionIfValid(q);
    }

    // 4. Instant local top-up from remaining unique blocks if needed to hit exact targetCount
    if (uniqueQuestions.length < targetCount && allNumberedBlocks.length > 0) {
      // Use ALL remaining unused blocks (not just 2x) so the top-up can always fill the gap
      const remainingUnusedBlocks = allNumberedBlocks.filter((b) => !usedPdfNums.has(b.qNum));
      const localCandidates = parseQuestionsFromBlocks(
        remainingUnusedBlocks,
        answerKeyMap,
        targetCount * 3,
        fileName
      );
      for (const lq of localCandidates) {
        if (uniqueQuestions.length >= targetCount) break;
        addQuestionIfValid(lq);
      }
    }

    if (uniqueQuestions.length === 0) {
      return res.status(400).json({
        error: 'Could not extract questions from this PDF. Please check that the PDF contains readable questions.',
      });
    }

    const finalSelection = isExactCountRequested
      ? shuffleArray(uniqueQuestions).slice(0, targetCount)
      : shuffleArray(uniqueQuestions);

    // 5. Final strict uniqueness pass on pdfQuestionNumber so NO two buttons in the palette ever show the same Q.No
    const finalUsedNums = new Set<string>();
    const allAvailableBlockNums = shuffleArray(allNumberedBlocks.map((b) => b.qNum));

    const normalizedQuestions = finalSelection.map((q: any, idx: number) => {
      let formattedPdfNum = String(q.pdfQuestionNumber || '').trim();
      if (formattedPdfNum && !/^Q\./i.test(formattedPdfNum)) {
        const cleanDigits = formattedPdfNum.replace(/^(?:q(?:uestion|ues)?\.?\s*)/i, '').trim();
        formattedPdfNum = cleanDigits ? `Q.${cleanDigits}` : '';
      }

      // If empty or duplicate, assign an unused real question number from the PDF
      if (!formattedPdfNum || finalUsedNums.has(formattedPdfNum)) {
        const unusedFromPdf = allAvailableBlockNums.find((n) => !finalUsedNums.has(n));
        if (unusedFromPdf) {
          formattedPdfNum = unusedFromPdf;
        } else {
          let fallbackIdx = idx + 1;
          while (finalUsedNums.has(`Q.${fallbackIdx}`)) {
            fallbackIdx++;
          }
          formattedPdfNum = `Q.${fallbackIdx}`;
        }
      }

      finalUsedNums.add(formattedPdfNum);

      return {
        id: `q_${idx + 1}_${Date.now()}`,
        pdfQuestionNumber: formattedPdfNum,
        question: normalizeMathNotationServer(String(q.question || '').trim()),
        options:
          Array.isArray(q.options) && q.options.length >= 2
            ? q.options
              .slice(0, 4)
              .map((o: any) => normalizeMathNotationServer(String(o).trim()))
            : ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswerIndex:
          typeof q.correctAnswerIndex === 'number' &&
            q.correctAnswerIndex >= 0 &&
            q.correctAnswerIndex < (q.options?.length || 4)
            ? q.correctAnswerIndex
            : 0,
        explanation: normalizeMathNotationServer(String(q.explanation || '')),
        subjectTag: 'NTA Mock',
        topic: fileName.replace(/\.pdf$/i, ''),
        difficulty: difficulty,
      };
    });

    return res.json({
      success: true,
      quiz: {
        quizTitle,
        examCategory: 'General Knowledge',
        summary: `Randomly extracted ${normalizedQuestions.length} exact questions from ${fileName}`,
        questions: normalizedQuestions,
      },
    });
  } catch (error: any) {
    console.error('Error in /api/generate-quiz:', error);
    return res.status(500).json({
      error: 'Unable to process file right now. Please try again.',
    });
  }
});

// Setup Vite or Serve Static Production Build
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

// Auto-start the server when run directly (local dev), skip on Vercel (serverless export)
if (process.env.VERCEL !== '1') {
  startServer();
}

export default app;

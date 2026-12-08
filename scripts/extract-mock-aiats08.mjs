import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);

const PDF_REL = 'public/assets/aistudio/AIATSPrime_Unit_Test_--_08___15-11-26___a3d46a05.pdf';
const PDF_NAME = 'AIATSPrime_Unit_Test_--_08___15-11-26___a3d46a05.pdf';
const TMP_PAGES_DIR = '/tmp/aiats08_pages';
const PREVIEW_DIR = path.resolve('.tmp_mock_preview');
const PACK_NAME = 'mock-aiats-unit-test-08.pack';
const PACK_PATH = path.resolve('public/image-packs', PACK_NAME);

const MOCK_TEST_ID = 'mock-aiats-prime-08';
const MOCK_TEST_TITLE = 'AIATS Prime Unit Test 08';

const SEGMENTS = [
  { page: 1, side: 'L', y0: 1110, y1: 2108, qStart: 1, qEnd: 3 },
  { page: 1, side: 'R', y0: 1110, y1: 2108, qStart: 4, qEnd: 5 },
  { page: 2, side: 'L', y0: 85, y1: 2108, qStart: 6, qEnd: 10 },
  { page: 2, side: 'R', y0: 85, y1: 2108, qStart: 11, qEnd: 13 },
  { page: 3, side: 'L', y0: 85, y1: 2108, qStart: 14, qEnd: 17 },
  { page: 3, side: 'R', y0: 85, y1: 2108, qStart: 18, qEnd: 22 },
  { page: 4, side: 'L', y0: 85, y1: 2108, qStart: 23, qEnd: 27 },
  { page: 4, side: 'R', y0: 85, y1: 2108, qStart: 28, qEnd: 31 },
  { page: 5, side: 'L', y0: 85, y1: 2108, qStart: 32, qEnd: 35 },
  { page: 5, side: 'R', y0: 85, y1: 2108, qStart: 36, qEnd: 40 },
  { page: 6, side: 'L', y0: 85, y1: 1352, qStart: 41, qEnd: 43 },
  { page: 6, side: 'R', y0: 85, y1: 1352, qStart: 44, qEnd: 45 },
  { page: 6, side: 'L', y0: 1445, y1: 2108, qStart: 46, qEnd: 47 },
  { page: 6, side: 'R', y0: 1445, y1: 2108, qStart: 48, qEnd: 49 },
  { page: 7, side: 'L', y0: 85, y1: 2108, qStart: 50, qEnd: 54 },
  { page: 7, side: 'R', y0: 85, y1: 2108, qStart: 55, qEnd: 59 },
  { page: 8, side: 'L', y0: 85, y1: 2108, qStart: 60, qEnd: 66 },
  { page: 8, side: 'R', y0: 85, y1: 2108, qStart: 67, qEnd: 70 },
  { page: 9, side: 'L', y0: 85, y1: 2108, qStart: 71, qEnd: 73 },
  { page: 9, side: 'R', y0: 85, y1: 2108, qStart: 74, qEnd: 76 },
  { page: 10, side: 'L', y0: 85, y1: 2108, qStart: 77, qEnd: 78 },
  { page: 10, side: 'R', y0: 85, y1: 2108, qStart: 79, qEnd: 83 },
  { page: 11, side: 'L', y0: 85, y1: 2108, qStart: 84, qEnd: 85 },
  { page: 11, side: 'R', y0: 85, y1: 2108, qStart: 86, qEnd: 90 },
  { page: 12, side: 'L', y0: 230, y1: 2108, qStart: 91, qEnd: 94 },
  { page: 12, side: 'R', y0: 230, y1: 2108, qStart: 95, qEnd: 101 },
  { page: 13, side: 'L', y0: 85, y1: 2108, qStart: 102, qEnd: 108 },
  { page: 13, side: 'R', y0: 85, y1: 2108, qStart: 109, qEnd: 113 },
  { page: 14, side: 'L', y0: 85, y1: 2108, qStart: 114, qEnd: 118 },
  { page: 14, side: 'R', y0: 85, y1: 2108, qStart: 119, qEnd: 125 },
  { page: 15, side: 'L', y0: 85, y1: 1652, qStart: 126, qEnd: 130 },
  { page: 15, side: 'R', y0: 85, y1: 1652, qStart: 131, qEnd: 135 },
  { page: 15, side: 'L', y0: 1745, y1: 2108, qStart: 136, qEnd: 136 },
  { page: 15, side: 'R', y0: 1745, y1: 2108, qStart: 137, qEnd: 137 },
  { page: 16, side: 'L', y0: 85, y1: 2108, qStart: 138, qEnd: 143 },
  { page: 16, side: 'R', y0: 85, y1: 2108, qStart: 144, qEnd: 149 },
  { page: 17, side: 'L', y0: 85, y1: 2108, qStart: 150, qEnd: 154 },
  { page: 17, side: 'R', y0: 85, y1: 2108, qStart: 155, qEnd: 159 },
  { page: 18, side: 'L', y0: 85, y1: 2108, qStart: 160, qEnd: 165 },
  { page: 18, side: 'R', y0: 85, y1: 2108, qStart: 166, qEnd: 171 },
  { page: 19, side: 'L', y0: 85, y1: 2108, qStart: 172, qEnd: 175 },
  { page: 19, side: 'R', y0: 85, y1: 2108, qStart: 176, qEnd: 180 },
];

function getSubjectMeta(qNum) {
  if (qNum <= 45) {
    return {
      subject: 'Physics',
      chapterId: 'mock-aiats-prime-08__physics',
      chapterTitle: 'AIATS Prime 08 · Physics',
      topics: 'Moving Charges & Magnetism, Magnetism and Matter',
    };
  }
  if (qNum <= 90) {
    return {
      subject: 'Chemistry',
      chapterId: 'mock-aiats-prime-08__chemistry',
      chapterTitle: 'AIATS Prime 08 · Chemistry',
      topics: 'Amines (Organic Compound containing Nitrogen), The d & f-Block Elements',
    };
  }
  if (qNum <= 135) {
    return {
      subject: 'Botany',
      chapterId: 'mock-aiats-prime-08__botany',
      chapterTitle: 'AIATS Prime 08 · Botany',
      topics: 'Microbes in Human Welfare, Organisms and Populations',
    };
  }
  return {
    subject: 'Zoology',
    chapterId: 'mock-aiats-prime-08__zoology',
    chapterTitle: 'AIATS Prime 08 · Zoology',
    topics: 'Human Health & Disease, Evolution',
  };
}

async function ensurePagesRendered() {
  fs.mkdirSync(TMP_PAGES_DIR, { recursive: true });
  const p19 = path.join(TMP_PAGES_DIR, 'page_19.png');
  if (!fs.existsSync(p19)) {
    await execFileAsync(
      'gs',
      [
        '-dSAFER',
        '-dBATCH',
        '-dNOPAUSE',
        '-dQUIET',
        '-sDEVICE=png16m',
        '-r90',
        `-sOutputFile=${path.join(TMP_PAGES_DIR, 'page_%d.png')}`,
        path.resolve(PDF_REL),
      ],
      { maxBuffer: 64 * 1024 * 1024 }
    );
  }
}

function findBestCutMidpoint(rowDark, yFrom, yTo) {
  // Search in [yFrom, yTo] for the quietest horizontal whitespace band (rowDark <= 4)
  // Prefer the widest contiguous quiet band closest to the bottom of the range (right above next question)
  let bestMid = Math.floor((yFrom + yTo) / 2);
  let bestScore = -1;
  let runStart = -1;

  for (let y = yFrom; y <= yTo; y++) {
    const isQuiet = rowDark[y] <= 4;
    if (isQuiet) {
      if (runStart === -1) runStart = y;
    } else if (runStart !== -1) {
      const len = y - runStart;
      const mid = Math.floor((runStart + y - 1) / 2);
      if (len > bestScore) {
        bestScore = len;
        bestMid = mid;
      }
      runStart = -1;
    }
  }
  if (runStart !== -1) {
    const len = yTo + 1 - runStart;
    const mid = Math.floor((runStart + yTo) / 2);
    if (len > bestScore) {
      bestScore = len;
      bestMid = mid;
    }
  }
  return bestMid;
}

async function main() {
  await ensurePagesRendered();
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });

  const pageGrayCache = new Map();
  const croppedBuffers = [];
  const extractedQuestions = [];

  for (const seg of SEGMENTS) {
    const pagePath = path.join(TMP_PAGES_DIR, `page_${seg.page}.png`);
    if (!pageGrayCache.has(seg.page)) {
      pageGrayCache.set(
        seg.page,
        await sharp(pagePath).grayscale().raw().toBuffer({ resolveWithObject: true })
      );
    }
    const { data, info } = pageGrayCache.get(seg.page);
    const W = info.width;

    const colX0 = seg.side === 'L' ? 48 : 800;
    const colX1 = seg.side === 'L' ? 788 : 1546;
    const numX0 = seg.side === 'L' ? 56 : 804;
    const numX1 = seg.side === 'L' ? 96 : 848;

    // Full-page rowDark array indexed by absolute y (0..2249) for this column
    const rowDark = new Uint16Array(info.height);
    for (let y = seg.y0; y < seg.y1; y++) {
      let c = 0;
      for (let x = colX0; x <= colX1; x++) {
        if (data[y * W + x] < 95) c++;
      }
      rowDark[y] = c;
    }

    const numHits = [];
    for (let y = seg.y0; y < seg.y1; y++) {
      let c = 0;
      for (let x = numX0; x <= numX1; x++) {
        if (data[y * W + x] < 105) c++;
      }
      numHits.push(c >= 3 ? 1 : 0);
    }

    const blobs = [];
    let inRun = false;
    let start = 0;
    let lastOne = 0;
    for (let i = 0; i < numHits.length; i++) {
      if (numHits[i]) {
        if (!inRun) {
          inRun = true;
          start = i;
        }
        lastOne = i;
      } else if (inRun && i - lastOne > 10) {
        if (lastOne - start >= 8) blobs.push([seg.y0 + start, seg.y0 + lastOne]);
        inRun = false;
      }
    }
    if (inRun && lastOne - start >= 8) blobs.push([seg.y0 + start, seg.y0 + lastOne]);

    const expected = seg.qEnd - seg.qStart + 1;
    const validStarts = [];
    for (let bIdx = 0; bIdx < blobs.length; bIdx++) {
      const yStart = blobs[bIdx][0];
      let maxQuietRun = 0;
      let curQuiet = 0;
      for (let y = Math.max(seg.y0, yStart - 28); y < yStart; y++) {
        if (rowDark[y] <= 4) {
          curQuiet++;
          if (curQuiet > maxQuietRun) maxQuietRun = curQuiet;
        } else {
          curQuiet = 0;
        }
      }
      if (bIdx === 0 || maxQuietRun >= 5) {
        validStarts.push(yStart);
      }
    }

    if (validStarts.length !== expected) {
      throw new Error(
        `Question count mismatch on Page ${seg.page} (${seg.side}) Q${seg.qStart}-${seg.qEnd}: expected ${expected}, found ${validStarts.length}`
      );
    }

    // Compute cut boundaries between questions
    const cuts = [];
    // Top of first question: look slightly above validStarts[0], ensuring no dark content above is clipped
    let firstTop = Math.max(seg.y0, validStarts[0] - 18);
    // Scan upward up to 24px above validStarts[0] in case a tall numerator sits slightly higher than the question number
    let topContent = validStarts[0];
    for (let y = Math.max(seg.y0, validStarts[0] - 24); y < validStarts[0]; y++) {
      if (rowDark[y] > 4) {
        topContent = y;
        break;
      }
    }
    firstTop = Math.max(seg.y0, Math.min(firstTop, topContent - 8));
    cuts.push(firstTop);

    for (let i = 1; i < expected; i++) {
      const prevStart = validStarts[i - 1];
      const nextStart = validStarts[i];
      const searchFrom = Math.max(prevStart + 22, nextStart - 48);
      const searchTo = nextStart - 2;
      const cutY = findBestCutMidpoint(rowDark, searchFrom, searchTo);
      cuts.push(cutY);
    }

    // Bottom of last question: find lowest row with real ink in seg.y0..seg.y1
    let lastInk = validStarts[expected - 1] + 40;
    for (let y = seg.y1 - 1; y >= validStarts[expected - 1]; y--) {
      if (rowDark[y] > 4) {
        lastInk = y;
        break;
      }
    }
    const finalBot = Math.min(seg.y1, lastInk + 16);
    cuts.push(finalBot);

    for (let i = 0; i < expected; i++) {
      const qNum = seg.qStart + i;
      const top = Math.max(seg.y0, cuts[i]);
      const bot = Math.min(seg.y1, cuts[i + 1]);
      const height = Math.max(40, bot - top);
      const width = colX1 - colX0;

      const webpBuf = await sharp(pagePath)
        .extract({ left: colX0, top, width, height })
        .webp({ quality: 84 })
        .toBuffer();

      const fileName = `q${String(qNum).padStart(3, '0')}_p${seg.page}.webp`;
      const logicalUrl = `/question-images/mock/aiats-unit-test-08/${fileName}`;

      // Save sample previews for visual QA
      if ([1, 4, 12, 24, 44, 45, 71, 74, 77, 91, 112, 113, 136, 137, 160, 179, 180].includes(qNum)) {
        fs.writeFileSync(path.join(PREVIEW_DIR, fileName), webpBuf);
      }

      croppedBuffers.push({ logicalUrl, buf: webpBuf });

      const meta = getSubjectMeta(qNum);
      extractedQuestions.push({
        id: `mock_aiats08_${qNum}`,
        subject: meta.subject,
        chapterId: meta.chapterId,
        chapterTitle: meta.chapterTitle,
        sourceKind: 'mock_test',
        dppId: null,
        dppTitle: null,
        mockTestId: MOCK_TEST_ID,
        mockTestTitle: MOCK_TEST_TITLE,
        sectionTopics: meta.topics,
        topic: meta.topics,
        sourcePdfName: PDF_NAME,
        sourcePageNumbers: [seg.page],
        originalQuestionNumber: `Q${qNum}`,
        orderIndex: qNum,
        questionType: 'mcq',
        imageUrls: [logicalUrl],
        solutionImageUrls: [],
        ocrSearchText: `${MOCK_TEST_TITLE} ${meta.subject} ${meta.topics} Q${qNum} Question ${qNum}`,
        correctOption: null,
        numericAnswer: null,
        answerUnit: null,
        rawAnswerKey: null,
        solutionText: null,
        verificationStatus: 'UNVERIFIED',
        contentHash: null,
        duplicateGroupId: null,
      });
    }
  }

  // Sort extractedQuestions strictly Q1..Q180
  extractedQuestions.sort((a, b) => a.orderIndex - b.orderIndex);

  // Build binary image pack
  const packStream = Buffer.concat(croppedBuffers.map((item) => item.buf));
  fs.writeFileSync(PACK_PATH, packStream);

  // Update imageManifest.json idempotently
  const manifestPath = path.resolve('src/data/imageManifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  let packIdx = manifest.packs.indexOf(PACK_NAME);
  if (packIdx === -1) {
    packIdx = manifest.packs.length;
    manifest.packs.push(PACK_NAME);
  }
  for (const key of Object.keys(manifest.files)) {
    if (manifest.files[key][0] === packIdx) {
      delete manifest.files[key];
    }
  }
  let offset = 0;
  for (const item of croppedBuffers) {
    manifest.files[item.logicalUrl] = [packIdx, offset, item.buf.length];
    offset += item.buf.length;
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));

  // Write mockTests.json
  const mockTestsPath = path.resolve('src/data/mockTests.json');
  const existingMocks = fs.existsSync(mockTestsPath)
    ? JSON.parse(fs.readFileSync(mockTestsPath, 'utf8'))
    : [];
  const nextMockMeta = {
    id: MOCK_TEST_ID,
    title: MOCK_TEST_TITLE,
    subtitle: 'AIATS Prime for NEET-2027 (XII Passed) · Unit Test-08',
    examDate: '2026-11-15',
    code: 'Code-E',
    sourcePdfName: PDF_NAME,
    maxMarks: 720,
    durationMinutes: 180,
    questionCount: 180,
    verifiedCount: 0,
    sections: [
      {
        subject: 'Physics',
        topics: 'Moving Charges & Magnetism, Magnetism and Matter',
        questionStart: 1,
        questionEnd: 45,
        questionCount: 45,
        verifiedCount: 0,
      },
      {
        subject: 'Chemistry',
        topics: 'Amines (Organic Compound containing Nitrogen), The d & f-Block Elements',
        questionStart: 46,
        questionEnd: 90,
        questionCount: 45,
        verifiedCount: 0,
      },
      {
        subject: 'Botany',
        topics: 'Microbes in Human Welfare, Organisms and Populations',
        questionStart: 91,
        questionEnd: 135,
        questionCount: 45,
        verifiedCount: 0,
      },
      {
        subject: 'Zoology',
        topics: 'Human Health & Disease, Evolution',
        questionStart: 136,
        questionEnd: 180,
        questionCount: 45,
        verifiedCount: 0,
      },
    ],
  };
  const filteredMocks = existingMocks.filter((m) => m.id !== MOCK_TEST_ID);
  filteredMocks.push(nextMockMeta);
  fs.writeFileSync(mockTestsPath, JSON.stringify(filteredMocks, null, 2));

  // Merge into questions.json idempotently
  const questionsPath = path.resolve('src/data/questions.json');
  const existingQuestions = JSON.parse(fs.readFileSync(questionsPath, 'utf8')).filter(
    (q) => q.mockTestId !== MOCK_TEST_ID
  );
  const allQuestions = [...existingQuestions, ...extractedQuestions];
  fs.writeFileSync(questionsPath, JSON.stringify(allQuestions));

  // Update extractionReport.json
  const reportPath = path.resolve('src/data/extractionReport.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const verifiedTotal = allQuestions.filter((q) => q.verificationStatus === 'VERIFIED').length;
  const unverifiedTotal = allQuestions.filter((q) => q.verificationStatus === 'UNVERIFIED').length;
  const cqCount = allQuestions.filter((q) => q.sourceKind === 'class_question').length;
  const dppCount = allQuestions.filter((q) => q.sourceKind === 'dpp').length;
  const mockCount = allQuestions.filter((q) => q.sourceKind === 'mock_test').length;

  report.generatedAt = new Date().toISOString();
  report.totalPdfs = 82;
  report.totalPages = 1953 + 19;
  report.pagesProcessed = 1953 + 19;
  report.totalQuestions = allQuestions.length;
  report.classQuestionCount = cqCount;
  report.dppQuestionCount = dppCount;
  report.mockQuestionCount = mockCount;
  report.imagesExtracted = Object.keys(manifest.files).length;
  report.answerKeysMatched = verifiedTotal;
  report.questionsRequiringVerification = unverifiedTotal;
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(
    JSON.stringify(
      {
        mockExtracted: extractedQuestions.length,
        packBytes: packStream.length,
        packMB: (packStream.length / (1024 * 1024)).toFixed(2),
        totalQuestions: allQuestions.length,
        verifiedTotal,
        unverifiedTotal,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

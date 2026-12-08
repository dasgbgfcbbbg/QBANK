import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);

const SOL_PDF_REL =
  'public/assets/aistudio/AIATSPrime_Unit_Test_--_08_Sol___15-11-26___e138afd7.pdf';
const TMP_PAGES_DIR = '/tmp/aiats08_sol_pages';
const PREVIEW_CROPS_DIR = path.resolve('.tmp_sol_preview/crops');
const PACK_NAME = 'mock-aiats-unit-test-08-sol.pack';
const PACK_PATH = path.resolve('public/image-packs', PACK_NAME);
const MOCK_TEST_ID = 'mock-aiats-prime-08';

// Official Answer Key (1..180) from Pages 1-3 of AIATS Prime Unit Test-08 Code-E (15/11/2026)
// Digits 1..4 map to A..D
const RAW_KEYS = [
  // Physics (1-45)
  3, 1, 1, 1, 4, 4, 1, 4, 4, 4, 3, 4, 3, 3, 4,
  2, 3, 4, 1, 2, 1, 1, 3, 3, 1, 4, 3, 3, 3, 3,
  1, 3, 1, 2, 1, 1, 1, 2, 1, 1, 1, 3, 1, 1, 4,
  // Chemistry (46-90)
  3, 2, 1, 1, 2, 3, 4, 3, 4, 2, 3, 2, 1, 2, 1,
  3, 1, 1, 2, 3, 4, 1, 1, 1, 4, 1, 3, 1, 1, 1,
  3, 2, 4, 3, 2, 2, 4, 1, 3, 1, 1, 2, 1, 1, 3,
  // Botany (91-135)
  1, 3, 4, 3, 4, 3, 1, 4, 2, 3, 2, 1, 2, 1, 1,
  2, 3, 2, 1, 2, 2, 4, 3, 2, 2, 2, 4, 3, 4, 1,
  2, 4, 2, 3, 2, 3, 3, 1, 3, 3, 1, 3, 4, 1, 4,
  // Zoology (136-180)
  1, 2, 4, 3, 1, 3, 2, 4, 3, 4, 4, 1, 2, 4, 4,
  1, 4, 2, 3, 2, 2, 3, 1, 4, 4, 4, 3, 2, 1, 1,
  3, 2, 1, 4, 4, 1, 3, 1, 2, 1, 2, 3, 3, 1, 2,
];

const OPTION_LETTERS = { 1: 'A', 2: 'B', 3: 'C', 4: 'D' };

const PREVIEW_Q_SET = new Set([1, 6, 15, 46, 56, 77, 84, 90, 91, 120, 125, 126, 136, 172, 180]);

async function ensurePagesRendered() {
  fs.mkdirSync(TMP_PAGES_DIR, { recursive: true });
  const p21 = path.join(TMP_PAGES_DIR, 'page_21.png');
  if (!fs.existsSync(p21)) {
    await execFileAsync(
      'gs',
      [
        '-dSAFER',
        '-dBATCH',
        '-dNOPAUSE',
        '-dQUIET',
        '-sDEVICE=png16m',
        '-r180',
        `-sOutputFile=${path.join(TMP_PAGES_DIR, 'page_%d.png')}`,
        path.resolve(SOL_PDF_REL),
      ],
      { maxBuffer: 64 * 1024 * 1024 }
    );
  }
}

function findBestCutMidpoint(rowDark, yFrom, yTo) {
  let bestMid = Math.floor((yFrom + yTo) / 2);
  let bestScore = -1;
  let runStart = -1;

  for (let y = yFrom; y <= yTo; y++) {
    const isQuiet = rowDark[y] <= 2;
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
  if (RAW_KEYS.length !== 180) {
    throw new Error(`Expected 180 answer keys, found ${RAW_KEYS.length}`);
  }

  await ensurePagesRendered();
  fs.mkdirSync(PREVIEW_CROPS_DIR, { recursive: true });

  const Y_MIN = 95;
  const Y_MAX = 2005;
  const CROP_LEFT = 28;
  const CROP_WIDTH = 1430;

  const solUrlsByQ = new Map();
  for (let q = 1; q <= 180; q++) solUrlsByQ.set(q, []);

  const croppedBuffers = [];
  let qCounter = 0;

  for (let page = 4; page <= 21; page++) {
    const pagePath = path.join(TMP_PAGES_DIR, `page_${page}.png`);
    const { data, info } = await sharp(pagePath)
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const W = info.width;
    const H = info.height;

    // Row dark pixel count across full solution body width (threshold < 150 avoids >=164 watermark)
    const rowDark = new Uint16Array(H);
    const rowDarkSides = new Uint16Array(H);
    for (let y = Y_MIN; y < Y_MAX; y++) {
      let c = 0;
      let cs = 0;
      for (let x = 35; x < 1445; x++) {
        if (data[y * W + x] < 150) {
          c++;
          if (x < 590 || x > 890) cs++;
        }
      }
      rowDark[y] = c;
      rowDarkSides[y] = cs;
    }

    // Detect left-margin (N) header blobs
    const numHits = [];
    for (let y = Y_MIN; y < Y_MAX; y++) {
      let c = 0;
      for (let x = 38; x <= 98; x++) {
        if (data[y * W + x] < 105) c++;
      }
      numHits.push(c >= 3 ? 1 : 0);
    }

    const blobs = [];
    let inRun = false;
    let runStart = 0;
    let lastOne = 0;
    for (let i = 0; i < numHits.length; i++) {
      if (numHits[i]) {
        if (!inRun) {
          inRun = true;
          runStart = i;
        }
        lastOne = i;
      } else if (inRun && i - lastOne > 8) {
        if (lastOne - runStart >= 10) blobs.push([Y_MIN + runStart, Y_MIN + lastOne]);
        inRun = false;
      }
    }
    if (inRun && lastOne - runStart >= 10) blobs.push([Y_MIN + runStart, Y_MIN + lastOne]);

    const starts = blobs.map((b) => b[0]);
    if (starts.length === 0) {
      throw new Error(`No question starts detected on Page ${page}`);
    }

    // Check for top-of-page continuation belonging to qCounter (previous question)
    if (page > 4) {
      let contFirstY = -1;
      let contLastY = -1;
      for (let y = Y_MIN; y < starts[0] - 8; y++) {
        if (rowDarkSides[y] > 4) {
          if (contFirstY === -1) contFirstY = y;
          contLastY = y;
        }
      }
      if (contFirstY !== -1 && contLastY - contFirstY >= 4) {
        // Also find true bottom of continuation across full width up to starts[0] - 8
        let fullLastY = contLastY;
        for (let y = contLastY; y < starts[0] - 6; y++) {
          if (rowDark[y] > 2) fullLastY = y;
        }
        const top = Math.max(Y_MIN, contFirstY - 12);
        const cutMid = findBestCutMidpoint(rowDark, fullLastY, starts[0] - 2);
        const bot = Math.min(cutMid, fullLastY + 14);
        const height = Math.max(36, bot - top);

        const webpBuf = await sharp(pagePath)
          .extract({ left: CROP_LEFT, top, width: CROP_WIDTH, height })
          .webp({ quality: 84 })
          .toBuffer();

        const fileName = `s${String(qCounter).padStart(3, '0')}_p${page}.webp`;
        const logicalUrl = `/question-images/mock/aiats-unit-test-08-sol/${fileName}`;
        croppedBuffers.push({ logicalUrl, buf: webpBuf });
        solUrlsByQ.get(qCounter).push(logicalUrl);

        if (PREVIEW_Q_SET.has(qCounter)) {
          fs.writeFileSync(path.join(PREVIEW_CROPS_DIR, fileName), webpBuf);
        }
      }
    }

    // Crop each question started on this page
    for (let i = 0; i < starts.length; i++) {
      const qNum = qCounter + 1 + i;
      let top;
      if (i === 0) {
        if (page === 4) top = Math.max(292, starts[0] - 16); // Below PHYSICS badge (y=283)
        else if (page === 10 || page === 18) top = Math.max(228, starts[0] - 16); // Below CHEMISTRY/ZOOLOGY badge (y=219)
        else top = Math.max(Y_MIN, starts[0] - 14);
      } else {
        // Special case on Page 14: BOTANY badge (y=1720..1782) sits between Q90 and Q91
        if (page === 14 && qNum === 91) {
          top = Math.max(1792, starts[i] - 16);
        } else {
          const prevStart = starts[i - 1];
          const searchFrom = Math.max(prevStart + 22, starts[i] - 48);
          const searchTo = starts[i] - 2;
          const cutMid = findBestCutMidpoint(rowDark, searchFrom, searchTo);
          top = Math.min(cutMid, starts[i] - 8);
        }
      }

      let maxAllowedBot;
      if (i < starts.length - 1) {
        if (page === 14 && qNum === 90) {
          maxAllowedBot = 1705; // Above BOTANY badge (y=1720)
        } else {
          const nextStart = starts[i + 1];
          const searchFrom = Math.max(starts[i] + 22, nextStart - 48);
          const searchTo = nextStart - 2;
          maxAllowedBot = findBestCutMidpoint(rowDark, searchFrom, searchTo);
        }
      } else {
        maxAllowedBot = Y_MAX;
      }

      // Trim trailing whitespace below last real ink (< 150) inside [top, maxAllowedBot]
      let lastInk = starts[i] + 18;
      for (let y = maxAllowedBot - 1; y >= starts[i]; y--) {
        if (rowDark[y] > 2) {
          lastInk = y;
          break;
        }
      }
      const bot = Math.min(maxAllowedBot, lastInk + 14);
      const height = Math.max(36, bot - top);

      const webpBuf = await sharp(pagePath)
        .extract({ left: CROP_LEFT, top, width: CROP_WIDTH, height })
        .webp({ quality: 84 })
        .toBuffer();

      const fileName = `s${String(qNum).padStart(3, '0')}_p${page}.webp`;
      const logicalUrl = `/question-images/mock/aiats-unit-test-08-sol/${fileName}`;
      croppedBuffers.push({ logicalUrl, buf: webpBuf });
      solUrlsByQ.get(qNum).push(logicalUrl);

      if (PREVIEW_Q_SET.has(qNum)) {
        fs.writeFileSync(path.join(PREVIEW_CROPS_DIR, fileName), webpBuf);
      }
    }

    qCounter += starts.length;
  }

  if (qCounter !== 180) {
    throw new Error(`Expected 180 solutions, detected ${qCounter}`);
  }

  // Write binary pack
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

  // Update questions.json
  const questionsPath = path.resolve('src/data/questions.json');
  const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
  let mockUpdated = 0;
  for (const q of questions) {
    if (q.mockTestId === MOCK_TEST_ID) {
      const idx = q.orderIndex - 1;
      const numAns = RAW_KEYS[idx];
      const letterAns = OPTION_LETTERS[numAns];
      const sols = solUrlsByQ.get(q.orderIndex);
      if (!letterAns || !sols || sols.length === 0) {
        throw new Error(`Missing key or solution for Q${q.orderIndex}`);
      }
      q.correctOption = letterAns;
      q.rawAnswerKey = `(${numAns}) ${letterAns}`;
      q.verificationStatus = 'VERIFIED';
      q.solutionImageUrls = sols;
      if (!q.ocrSearchText.includes('Verified Solution')) {
        q.ocrSearchText = `${q.ocrSearchText} Answer (${numAns}) Option ${letterAns} Verified Solution`;
      }
      mockUpdated++;
    }
  }
  if (mockUpdated !== 180) {
    throw new Error(`Expected 180 mock questions updated, got ${mockUpdated}`);
  }
  fs.writeFileSync(questionsPath, JSON.stringify(questions));

  // Update mockTests.json
  const mockTestsPath = path.resolve('src/data/mockTests.json');
  const mockTests = JSON.parse(fs.readFileSync(mockTestsPath, 'utf8'));
  for (const mt of mockTests) {
    if (mt.id === MOCK_TEST_ID) {
      mt.verifiedCount = 180;
      for (const sec of mt.sections) {
        sec.verifiedCount = sec.questionCount;
      }
    }
  }
  fs.writeFileSync(mockTestsPath, JSON.stringify(mockTests, null, 2));

  // Update extractionReport.json
  const reportPath = path.resolve('src/data/extractionReport.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const verifiedTotal = questions.filter((q) => q.verificationStatus === 'VERIFIED').length;
  const unverifiedTotal = questions.filter((q) => q.verificationStatus === 'UNVERIFIED').length;
  const solutionsTotal = questions.filter(
    (q) => (q.solutionImageUrls && q.solutionImageUrls.length > 0) || Boolean(q.solutionText)
  ).length;

  report.generatedAt = new Date().toISOString();
  report.totalPdfs = 83;
  report.totalPages = 1972 + 21;
  report.pagesProcessed = 1972 + 21;
  report.totalQuestions = questions.length;
  report.imagesExtracted = Object.keys(manifest.files).length;
  report.answerKeysMatched = verifiedTotal;
  report.solutionsMatched = solutionsTotal;
  report.questionsRequiringVerification = unverifiedTotal;
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(
    JSON.stringify(
      {
        mockUpdated,
        solutionCrops: croppedBuffers.length,
        packBytes: packStream.length,
        packMB: (packStream.length / (1024 * 1024)).toFixed(2),
        totalQuestions: questions.length,
        verifiedTotal,
        unverifiedTotal,
        solutionsTotal,
        manifestImages: Object.keys(manifest.files).length,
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

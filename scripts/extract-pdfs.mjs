import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const execFileAsync = promisify(execFile);

const PDF_DIR = path.resolve('public/assets/aistudio');
const OUT_IMG_DIR = '/tmp/neet_img_stage';
const PACK_DIR = path.resolve('public/image-packs');
const TMP_DIR = '/tmp/neet_pdf_render';
const STATE_FILE = path.resolve('scripts/.extract-state.json');
const DATA_DIR = path.resolve('src/data');

fs.mkdirSync(OUT_IMG_DIR, { recursive: true });
fs.mkdirSync(PACK_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const CHAPTER_DEFS = [
  {
    id: 'pc-some-basic-concepts',
    slug: 'some-basic-concepts',
    title: 'Some Basic Concepts of Chemistry',
    order: 1,
    match: /some[_\s]+basic[_\s]+concept/i,
  },
  {
    id: 'pc-structure-of-atom',
    slug: 'structure-of-atom',
    title: 'Structure of Atom',
    order: 2,
    match: /structure[_\s]+of[_\s]+atom/i,
  },
  {
    id: 'pc-thermodynamics',
    slug: 'thermodynamics',
    title: 'Thermodynamics & Thermochemistry',
    order: 3,
    match: /thermodynamics/i,
  },
  {
    id: 'pc-chemical-equilibrium',
    slug: 'chemical-equilibrium',
    title: 'Chemical Equilibrium',
    order: 4,
    match: /chemical[_\s]+equilibrium/i,
  },
  {
    id: 'pc-ionic-equilibrium',
    slug: 'ionic-equilibrium',
    title: 'Ionic Equilibrium',
    order: 5,
    match: /ionic[_\s]+equilibrium/i,
  },
  {
    id: 'pc-redox-reaction',
    slug: 'redox-reaction',
    title: 'Redox Reactions',
    order: 6,
    match: /redox[_\s]+reaction/i,
  },
  {
    id: 'pc-solutions',
    slug: 'solutions',
    title: 'Solutions',
    order: 7,
    match: /solutions/i,
  },
  {
    id: 'pc-electrochemistry',
    slug: 'electrochemistry',
    title: 'Electrochemistry',
    order: 8,
    match: /electrochemistry/i,
  },
  {
    id: 'pc-chemical-kinetics',
    slug: 'chemical-kinetics',
    title: 'Chemical Kinetics',
    order: 9,
    match: /chemical[_\s]+kinetics/i,
  },
];

function detectChapter(filename) {
  for (const ch of CHAPTER_DEFS) {
    if (ch.match.test(filename)) return ch;
  }
  return null;
}

function parseDppInfo(filename) {
  const base = filename.replace(/_[0-9a-f]{8}\.pdf$/i, '').replace(/\.pdf$/i, '');
  let label = 'DPP';
  let sortNum = 999;

  const extraMatch = base.match(/Extra[_\s-]*DPP[_\s-]*0*(\d+)/i);
  const lecMatch = base.match(/DPP[_\s]+of[_\s]+Lec[_\s]*0*(\d+)/i);
  const dppNumMatch = base.match(/DPP[_\s_]+0*(\d+)/i);

  if (extraMatch) {
    const n = parseInt(extraMatch[1], 10);
    label = `Extra DPP ${String(n).padStart(2, '0')}`;
    sortNum = 100 + n;
  } else if (lecMatch) {
    const n = parseInt(lecMatch[1], 10);
    label = `DPP of Lec ${String(n).padStart(2, '0')}`;
    sortNum = n;
  } else if (dppNumMatch) {
    const n = parseInt(dppNumMatch[1], 10);
    const lecSub = base.match(/of[_\s]+lec[_\s]*0*(\d+)/i);
    label = lecSub ? `DPP ${String(n).padStart(2, '0')} (Lec ${lecSub[1]})` : `DPP ${String(n).padStart(2, '0')}`;
    sortNum = n;
  }

  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { label, sortNum, slug };
}

function normalizeHash(text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length < 25) return null;
  return crypto.createHash('sha1').update(clean).digest('hex').slice(0, 16);
}

async function renderPdfPagesGs(pdfPath, outDir, dpi) {
  fs.mkdirSync(outDir, { recursive: true });
  const pattern = path.join(outDir, 'page_%d.png');
  await execFileAsync('gs', [
    '-dSAFER',
    '-dBATCH',
    '-dNOPAUSE',
    '-dQUIET',
    '-sDEVICE=png16m',
    `-r${dpi}`,
    `-sOutputFile=${pattern}`,
    pdfPath,
  ], { maxBuffer: 64 * 1024 * 1024 });
}

async function processClassQuestionPdf(file) {
  const pdfPath = path.join(PDF_DIR, file);
  const chapter = detectChapter(file);
  if (!chapter) {
    throw new Error(`Could not detect chapter for Class Question PDF: ${file}`);
  }

  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(pdfPath)), verbosity: 0 }).promise;
  const tmpSub = path.join(TMP_DIR, `cq_${chapter.slug}`);
  const outSub = path.join(OUT_IMG_DIR, 'cq', chapter.slug);
  fs.mkdirSync(outSub, { recursive: true });

  await renderPdfPagesGs(pdfPath, tmpSub, 34);

  const questions = [];
  const failedPages = [];
  let currentTopic = '';
  let qCounter = 0;

  for (let p = 1; p <= doc.numPages; p++) {
    try {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const rawText = tc.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();

      const isCover = p === 1 && /Sudhanshu\s*Sir/i.test(rawText);
      const isNote = p === 2 && /Don’t\s*ask\s*for\s*the\s*answers|Don't\s*ask\s*for\s*the\s*answers/i.test(rawText);
      const isThankYou = p === doc.numPages && /^(Thank\s*)?You$/i.test(rawText);
      const isTopicDivider = /^NCERT\s*QUESTIONS$/i.test(rawText);

      if (isTopicDivider) {
        currentTopic = 'NCERT Questions';
        continue;
      }
      if (isCover || isNote || isThankYou) {
        continue;
      }

      const pngPath = path.join(tmpSub, `page_${p}.png`);
      if (!fs.existsSync(pngPath)) {
        failedPages.push({ file, page: p, reason: 'Missing rendered PNG' });
        continue;
      }

      qCounter++;
      const outFilename = `q${String(qCounter).padStart(3, '0')}_p${p}.webp`;
      const outFile = path.join(outSub, outFilename);
      await sharp(pngPath)
        .resize({ width: 1120, withoutEnlargement: true })
        .webp({ quality: 74 })
        .toFile(outFile);

      const relUrl = `/question-images/cq/${chapter.slug}/${outFilename}`;
      const hasOptions = /\b1\b.*\b2\b.*\b3\b.*\b4\b/.test(rawText) || /\(A\)|\(a\)|\(1\)/.test(rawText);

      questions.push({
        id: `cq_${chapter.slug}_${qCounter}`,
        subject: 'Chemistry',
        branch: 'Physical Chemistry',
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        sourceKind: 'class_question',
        dppId: null,
        dppTitle: null,
        topic: currentTopic || null,
        sourcePdfName: file,
        sourcePageNumbers: [p],
        originalQuestionNumber: `Q${qCounter}`,
        orderIndex: qCounter,
        questionType: hasOptions ? 'mcq' : 'subjective_or_mcq',
        imageUrls: [relUrl],
        solutionImageUrls: [],
        ocrSearchText: rawText,
        correctOption: null,
        rawAnswerKey: null,
        solutionText: null,
        verificationStatus: 'UNVERIFIED',
        contentHash: normalizeHash(rawText),
      });
    } catch (err) {
      failedPages.push({ file, page: p, reason: String(err) });
    }
  }

  fs.rmSync(tmpSub, { recursive: true, force: true });
  return {
    file,
    kind: 'class_question',
    chapterId: chapter.id,
    totalPages: doc.numPages,
    pagesProcessed: doc.numPages - failedPages.length,
    questions,
    failedPages,
    answerKeysMatched: 0,
    solutionsMatched: 0,
  };
}

function getPageTextItems(tc, vpHeight) {
  return tc.items
    .filter((i) => i.str && i.str.trim().length > 0)
    .map((i) => ({
      str: i.str.trim(),
      x: i.transform[4],
      y: vpHeight - i.transform[5],
      w: i.width || 10,
      h: i.height || 10,
    }));
}

function isHeaderOrFooterItem(item, vpHeight) {
  if (item.y < 32) return true;
  if (item.y > vpHeight - 28) return true;
  if (/^(Android App|iOS App|PW Website|Master NCERT|NEET|Yakeen)/i.test(item.str) && (item.y < 60 || item.y > vpHeight - 40)) {
    return true;
  }
  return false;
}

async function cropBoxToWebp(pngPath, imgW, imgH, ptW, ptH, boxPt, outFile) {
  const scaleX = imgW / ptW;
  const scaleY = imgH / ptH;

  const left = Math.max(0, Math.floor(boxPt.x0 * scaleX));
  const top = Math.max(0, Math.floor(boxPt.y0 * scaleY));
  const right = Math.min(imgW, Math.ceil(boxPt.x1 * scaleX));
  const bottom = Math.min(imgH, Math.ceil(boxPt.y1 * scaleY));

  const width = Math.max(20, right - left);
  const height = Math.max(20, bottom - top);

  await sharp(pngPath)
    .extract({ left, top, width, height })
    .webp({ quality: 76 })
    .toFile(outFile);
}

function computeSplitX(items, vpWidth) {
  const rightAnchors = items.filter((i) => /^Q\d+$/.test(i.str) && i.x > 100);
  if (rightAnchors.length > 0) {
    const minRightX = Math.min(...rightAnchors.map((i) => i.x));
    if (minRightX > 140 && minRightX < vpWidth * 0.65) {
      return minRightX - 8;
    }
  }
  return vpWidth * 0.44;
}

async function processDppPdf(file) {
  const pdfPath = path.join(PDF_DIR, file);
  const chapter = detectChapter(file);
  if (!chapter) {
    throw new Error(`Could not detect chapter for DPP PDF: ${file}`);
  }
  const dppInfo = parseDppInfo(file);
  const dppId = `${chapter.id}__${dppInfo.slug}`;

  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(pdfPath)), verbosity: 0 }).promise;
  const tmpSub = path.join(TMP_DIR, `dpp_${chapter.slug}_${dppInfo.slug}_${crypto.createHash('md5').update(file).digest('hex').slice(0, 6)}`);
  const outSub = path.join(OUT_IMG_DIR, 'dpp', chapter.slug, dppInfo.slug);
  fs.mkdirSync(outSub, { recursive: true });

  await renderPdfPagesGs(pdfPath, tmpSub, 145);

  // Locate Answer Key and Hints & Solutions pages
  let ansPage = -1;
  let solPage = -1;
  const pageData = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    const items = getPageTextItems(tc, vp.height);
    const fullText = items.map((i) => i.str).join(' ');

    if (ansPage === -1 && /\bAnswer\s*Key\b/i.test(fullText)) ansPage = p;
    if (solPage === -1 && /\bHints\s*&\s*Solutions\b/i.test(fullText)) solPage = p;

    pageData.push({ p, vp, items, fullText });
  }

  // Parse Answer Key using row-and-horizontal proximity (handles any column split X)
  const answerMap = new Map();
  if (ansPage !== -1) {
    const endAns = solPage !== -1 ? solPage - 1 : doc.numPages;
    for (let p = ansPage; p <= endAns; p++) {
      const { items } = pageData[p - 1];
      for (const item of items) {
        const qMatch = item.str.match(/^Q(\d+)$/i);
        if (!qMatch) continue;
        const qNum = parseInt(qMatch[1], 10);
        const candidates = items
          .filter(
            (other) =>
              other !== item &&
              Math.abs(other.y - item.y) < 14 &&
              other.x > item.x + 2 &&
              other.x - item.x < 130
          )
          .sort((a, b) => a.x - b.x);
        if (candidates.length > 0) {
          const raw = candidates[0].str.trim();
          const optMatch = raw.match(/^\(?([A-D])\)?$/i);
          answerMap.set(qNum, {
            raw,
            option: optMatch ? optMatch[1].toUpperCase() : null,
          });
        }
      }
    }
  }

  // Extract question bounding boxes across question pages
  const qEndPage = ansPage !== -1 ? ansPage - 1 : doc.numPages;
  const questionMap = new Map(); // qNum -> { qNum, pages, boxes, textParts }
  const failedPages = [];
  let lastQuestionNum = null;

  for (let p = 1; p <= qEndPage; p++) {
    try {
      const { vp, items } = pageData[p - 1];
      const pngPath = path.join(tmpSub, `page_${p}.png`);
      if (!fs.existsSync(pngPath)) {
        failedPages.push({ file, page: p, reason: 'Missing PNG' });
        continue;
      }
      const meta = await sharp(pngPath).metadata();
      const imgW = meta.width;
      const imgH = meta.height;

      const splitX = computeSplitX(items, vp.width);
      const topLimit = p === 1 ? 85 : 32;
      const bottomLimit = vp.height - 28;

      // Find Q markers per column
      const qMarkers = items.filter(
        (i) => /^Q\d+$/.test(i.str) && (i.x < 45 || (i.x >= splitX - 10 && i.x < splitX + 85))
      );
      const leftQs = qMarkers.filter((i) => i.x < splitX).sort((a, b) => a.y - b.y);
      const rightQs = qMarkers.filter((i) => i.x >= splitX).sort((a, b) => a.y - b.y);

      const leftItems = items.filter((i) => i.x < splitX && !isHeaderOrFooterItem(i, vp.height));
      const rightItems = items.filter((i) => i.x >= splitX && !isHeaderOrFooterItem(i, vp.height));

      // Handle continuation at top of Left Column from previous page's lastQuestionNum
      if (lastQuestionNum !== null && leftQs.length > 0) {
        const firstLY = leftQs[0].y;
        const aboveItems = leftItems.filter((i) => i.y >= topLimit && i.y < firstLY - 10);
        if (aboveItems.length > 0) {
          const contMinY = Math.max(topLimit - 4, Math.min(...aboveItems.map((i) => i.y)) - 14);
          const contMaxY = firstLY - 8;
          if (contMaxY - contMinY > 12) {
            const entry = questionMap.get(lastQuestionNum);
            const partName = `q${String(lastQuestionNum).padStart(3, '0')}_p${p}_contL.webp`;
            await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
              x0: 6,
              y0: contMinY,
              x1: splitX + 4,
              y1: contMaxY,
            }, path.join(outSub, partName));
            entry.imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${partName}`);
            entry.pages.add(p);
            entry.textParts.push(aboveItems.map((i) => i.str).join(' '));
          }
        }
      }

      // Process Left Column Questions
      for (let idx = 0; idx < leftQs.length; idx++) {
        const qm = leftQs[idx];
        const qNum = parseInt(qm.str.slice(1), 10);
        const y0 = Math.max(topLimit - 4, qm.y - 16);
        let y1;
        if (idx + 1 < leftQs.length) {
          y1 = leftQs[idx + 1].y - 8;
        } else {
          // Bottom of column: find lowest content item in left column
          const colContent = leftItems.filter((i) => i.y >= qm.y - 4 && i.y <= bottomLimit);
          const lowestY = colContent.length > 0 ? Math.max(...colContent.map((i) => i.y)) : qm.y + 80;
          // Pad generously in case of diagrams below last text line
          y1 = Math.min(bottomLimit, Math.max(lowestY + 55, qm.y + 90));
          // If there are NO rightQs or next question starts below, allow safe margin
          if (idx + 1 === leftQs.length && rightQs.length > 0 && rightQs[0].y > 120) {
            y1 = bottomLimit;
          }
        }

        const sliceText = leftItems.filter((i) => i.y >= y0 && i.y <= y1).map((i) => i.str).join(' ');
        const fileName = `q${String(qNum).padStart(3, '0')}_p${p}.webp`;
        await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
          x0: 6,
          y0,
          x1: splitX + 4,
          y1,
        }, path.join(outSub, fileName));

        if (!questionMap.has(qNum)) {
          questionMap.set(qNum, {
            qNum,
            pages: new Set([p]),
            imageUrls: [`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`],
            textParts: [sliceText],
          });
        } else {
          const entry = questionMap.get(qNum);
          entry.pages.add(p);
          entry.imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`);
          entry.textParts.push(sliceText);
        }
        lastQuestionNum = qNum;
      }

      // Handle continuation at top of Right Column from left column's last question
      if (lastQuestionNum !== null && rightQs.length > 0) {
        const firstRY = rightQs[0].y;
        const aboveR = rightItems.filter((i) => i.y >= topLimit && i.y < firstRY - 10);
        if (aboveR.length > 0) {
          const contMinY = Math.max(topLimit - 4, Math.min(...aboveR.map((i) => i.y)) - 14);
          const contMaxY = firstRY - 8;
          if (contMaxY - contMinY > 12) {
            const entry = questionMap.get(lastQuestionNum);
            const partName = `q${String(lastQuestionNum).padStart(3, '0')}_p${p}_contR.webp`;
            await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
              x0: splitX - 8,
              y0: contMinY,
              x1: vp.width - 6,
              y1: contMaxY,
            }, path.join(outSub, partName));
            entry.imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${partName}`);
            entry.pages.add(p);
            entry.textParts.push(aboveR.map((i) => i.str).join(' '));
          }
        }
      } else if (lastQuestionNum !== null && rightQs.length === 0) {
        // Right column has content without any new Q marker -> continuation of lastQuestionNum
        const rightContent = rightItems.filter((i) => i.y >= topLimit && i.y <= bottomLimit);
        if (rightContent.length > 2) {
          const minY = Math.max(topLimit - 4, Math.min(...rightContent.map((i) => i.y)) - 14);
          const maxY = Math.min(bottomLimit, Math.max(...rightContent.map((i) => i.y)) + 60);
          const entry = questionMap.get(lastQuestionNum);
          const partName = `q${String(lastQuestionNum).padStart(3, '0')}_p${p}_contR.webp`;
          await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
            x0: splitX - 8,
            y0: minY,
            x1: vp.width - 6,
            y1: maxY,
          }, path.join(outSub, partName));
          entry.imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${partName}`);
          entry.pages.add(p);
          entry.textParts.push(rightContent.map((i) => i.str).join(' '));
        }
      }

      // Process Right Column Questions
      for (let idx = 0; idx < rightQs.length; idx++) {
        const qm = rightQs[idx];
        const qNum = parseInt(qm.str.slice(1), 10);
        const y0 = Math.max(topLimit - 4, qm.y - 16);
        let y1;
        if (idx + 1 < rightQs.length) {
          y1 = rightQs[idx + 1].y - 8;
        } else {
          const colContent = rightItems.filter((i) => i.y >= qm.y - 4 && i.y <= bottomLimit);
          const lowestY = colContent.length > 0 ? Math.max(...colContent.map((i) => i.y)) : qm.y + 80;
          y1 = Math.min(bottomLimit, Math.max(lowestY + 55, qm.y + 90));
          // Check if next page starts with a continuation in left col -> if so, capture down to bottomLimit
          if (p < qEndPage) {
            const nextPage = pageData[p];
            const nextSplit = computeSplitX(nextPage.items, nextPage.vp.width);
            const nextLeftQs = nextPage.items.filter((i) => /^Q\d+$/.test(i.str) && i.x < nextSplit).sort((a, b) => a.y - b.y);
            if (nextLeftQs.length > 0 && nextLeftQs[0].y > 75) {
              y1 = bottomLimit;
            }
          }
        }

        const sliceText = rightItems.filter((i) => i.y >= y0 && i.y <= y1).map((i) => i.str).join(' ');
        const fileName = `q${String(qNum).padStart(3, '0')}_p${p}.webp`;
        await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
          x0: splitX - 8,
          y0,
          x1: vp.width - 6,
          y1,
        }, path.join(outSub, fileName));

        if (!questionMap.has(qNum)) {
          questionMap.set(qNum, {
            qNum,
            pages: new Set([p]),
            imageUrls: [`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`],
            textParts: [sliceText],
          });
        } else {
          const entry = questionMap.get(qNum);
          entry.pages.add(p);
          entry.imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`);
          entry.textParts.push(sliceText);
        }
        lastQuestionNum = qNum;
      }
    } catch (err) {
      failedPages.push({ file, page: p, reason: String(err) });
    }
  }

  // Extract Solution Images & Text
  const solutionMap = new Map(); // qNum -> { imageUrls, textParts }
  let lastSolNum = null;
  if (solPage !== -1) {
    for (let p = solPage; p <= doc.numPages; p++) {
      try {
        const { vp, items } = pageData[p - 1];
        const pngPath = path.join(tmpSub, `page_${p}.png`);
        if (!fs.existsSync(pngPath)) continue;
        const meta = await sharp(pngPath).metadata();
        const imgW = meta.width;
        const imgH = meta.height;

        const splitX = computeSplitX(items, vp.width);
        const topLimit = p === solPage ? 78 : 32;
        const bottomLimit = vp.height - 28;

        const sMarkers = items.filter(
          (i) => /^Q\d+$/.test(i.str) && (i.x < 45 || (i.x >= splitX - 10 && i.x < splitX + 85))
        );
        const leftSs = sMarkers.filter((i) => i.x < splitX).sort((a, b) => a.y - b.y);
        const rightSs = sMarkers.filter((i) => i.x >= splitX).sort((a, b) => a.y - b.y);
        const leftItems = items.filter((i) => i.x < splitX && !isHeaderOrFooterItem(i, vp.height));
        const rightItems = items.filter((i) => i.x >= splitX && !isHeaderOrFooterItem(i, vp.height));

        for (let idx = 0; idx < leftSs.length; idx++) {
          const sm = leftSs[idx];
          const qNum = parseInt(sm.str.slice(1), 10);
          const y0 = Math.max(topLimit - 4, sm.y - 14);
          const y1 = idx + 1 < leftSs.length ? leftSs[idx + 1].y - 8 : bottomLimit;
          const sliceText = leftItems.filter((i) => i.y >= y0 && i.y <= y1).map((i) => i.str).join(' ');
          const fileName = `sol_q${String(qNum).padStart(3, '0')}_p${p}.webp`;
          await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
            x0: 6,
            y0,
            x1: splitX + 4,
            y1,
          }, path.join(outSub, fileName));
          if (!solutionMap.has(qNum)) solutionMap.set(qNum, { imageUrls: [], textParts: [] });
          solutionMap.get(qNum).imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`);
          solutionMap.get(qNum).textParts.push(sliceText);
          lastSolNum = qNum;
        }

        if (lastSolNum !== null && rightSs.length > 0) {
          const firstRY = rightSs[0].y;
          const aboveR = rightItems.filter((i) => i.y >= topLimit && i.y < firstRY - 10);
          if (aboveR.length > 0 && firstRY - topLimit > 18) {
            const fileName = `sol_q${String(lastSolNum).padStart(3, '0')}_p${p}_contR.webp`;
            await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
              x0: splitX - 8,
              y0: topLimit - 4,
              x1: vp.width - 6,
              y1: firstRY - 8,
            }, path.join(outSub, fileName));
            solutionMap.get(lastSolNum).imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`);
            solutionMap.get(lastSolNum).textParts.push(aboveR.map((i) => i.str).join(' '));
          }
        }

        for (let idx = 0; idx < rightSs.length; idx++) {
          const sm = rightSs[idx];
          const qNum = parseInt(sm.str.slice(1), 10);
          const y0 = Math.max(topLimit - 4, sm.y - 14);
          const y1 = idx + 1 < rightSs.length ? rightSs[idx + 1].y - 8 : bottomLimit;
          const sliceText = rightItems.filter((i) => i.y >= y0 && i.y <= y1).map((i) => i.str).join(' ');
          const fileName = `sol_q${String(qNum).padStart(3, '0')}_p${p}.webp`;
          await cropBoxToWebp(pngPath, imgW, imgH, vp.width, vp.height, {
            x0: splitX - 8,
            y0,
            x1: vp.width - 6,
            y1,
          }, path.join(outSub, fileName));
          if (!solutionMap.has(qNum)) solutionMap.set(qNum, { imageUrls: [], textParts: [] });
          solutionMap.get(qNum).imageUrls.push(`/question-images/dpp/${chapter.slug}/${dppInfo.slug}/${fileName}`);
          solutionMap.get(qNum).textParts.push(sliceText);
          lastSolNum = qNum;
        }
      } catch (err) {
        failedPages.push({ file, page: p, reason: String(err) });
      }
    }
  }

  // Assemble DPP questions in strict numerical order
  const sortedQNums = [...questionMap.keys()].sort((a, b) => a - b);
  let ansMatchedCount = 0;
  let solMatchedCount = 0;

  const questions = sortedQNums.map((qNum) => {
    const qEntry = questionMap.get(qNum);
    const ans = answerMap.get(qNum);
    const sol = solutionMap.get(qNum);
    const ocrSearchText = qEntry.textParts.join(' ').replace(/\s+/g, ' ').trim();
    const correctOption = ans?.option || null;
    const rawAnswerKey = ans?.raw || null;
    if (ans) ansMatchedCount++;
    if (sol) solMatchedCount++;

    const verified = correctOption !== null;
    return {
      id: `dpp_${chapter.slug}_${dppInfo.slug}_q${qNum}`,
      subject: 'Chemistry',
      branch: 'Physical Chemistry',
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      sourceKind: 'dpp',
      dppId,
      dppTitle: dppInfo.label,
      dppOrder: dppInfo.sortNum,
      topic: null,
      sourcePdfName: file,
      sourcePageNumbers: [...qEntry.pages],
      originalQuestionNumber: `Q${qNum}`,
      orderIndex: qNum,
      questionType: correctOption ? 'mcq' : (rawAnswerKey ? 'numerical' : 'mcq'),
      imageUrls: qEntry.imageUrls,
      solutionImageUrls: sol ? sol.imageUrls : [],
      ocrSearchText,
      correctOption,
      rawAnswerKey,
      solutionText: sol ? sol.textParts.join(' ').replace(/\s+/g, ' ').trim() : null,
      verificationStatus: verified ? 'VERIFIED' : 'UNVERIFIED',
      contentHash: normalizeHash(ocrSearchText),
    };
  });

  fs.rmSync(tmpSub, { recursive: true, force: true });
  return {
    file,
    kind: 'dpp',
    chapterId: chapter.id,
    dppId,
    dppTitle: dppInfo.label,
    dppOrder: dppInfo.sortNum,
    totalPages: doc.numPages,
    pagesProcessed: doc.numPages - failedPages.length,
    questions,
    failedPages,
    answerKeysMatched: ansMatchedCount,
    solutionsMatched: solMatchedCount,
  };
}

async function main() {
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlyFile = onlyArg ? onlyArg.slice('--only='.length) : null;

  if (onlyFile) {
    const existingQs = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'questions.json'), 'utf8'));
    const existingReport = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'extractionReport.json'), 'utf8'));
    const isCQ = onlyFile.includes('Class_Questions');
    const result = isCQ ? await processClassQuestionPdf(onlyFile) : await processDppPdf(onlyFile);
    console.log(`Re-processed ${onlyFile}: ${result.questions.length} Qs, ${result.answerKeysMatched} keys, ${result.solutionsMatched} sols`);

    const remainingQs = existingQs.filter((q) => q.sourcePdfName !== onlyFile);
    const mergedRaw = [...remainingQs, ...result.questions];

    // Recompute duplicate grouping and sorting cleanly
    const hashSeen = new Map();
    let duplicatesDetected = 0;
    const allQuestions = mergedRaw.map((q) => {
      const copy = { ...q };
      if (copy.contentHash) {
        if (hashSeen.has(copy.contentHash)) {
          copy.duplicateGroupId = hashSeen.get(copy.contentHash);
          duplicatesDetected++;
        } else {
          hashSeen.set(copy.contentHash, `dup_${copy.contentHash}`);
          copy.duplicateGroupId = null;
        }
      } else {
        copy.duplicateGroupId = null;
      }
      return copy;
    });

    const chapterOrderMap = new Map(CHAPTER_DEFS.map((c) => [c.id, c.order]));
    allQuestions.sort((a, b) => {
      const ca = chapterOrderMap.get(a.chapterId) ?? 99;
      const cb = chapterOrderMap.get(b.chapterId) ?? 99;
      if (ca !== cb) return ca - cb;
      if (a.sourceKind !== b.sourceKind) return a.sourceKind === 'class_question' ? -1 : 1;
      if ((a.dppOrder ?? 0) !== (b.dppOrder ?? 0)) return (a.dppOrder ?? 0) - (b.dppOrder ?? 0);
      return a.orderIndex - b.orderIndex;
    });

    const chapters = CHAPTER_DEFS.map((c) => {
      const chQs = allQuestions.filter((q) => q.chapterId === c.id);
      const cqCount = chQs.filter((q) => q.sourceKind === 'class_question').length;
      const dppMap = new Map();
      for (const q of chQs.filter((x) => x.sourceKind === 'dpp')) {
        if (!dppMap.has(q.dppId)) {
          dppMap.set(q.dppId, {
            id: q.dppId,
            title: q.dppTitle,
            order: q.dppOrder,
            sourcePdfName: q.sourcePdfName,
            questionCount: 0,
            verifiedCount: 0,
          });
        }
        const d = dppMap.get(q.dppId);
        d.questionCount++;
        if (q.verificationStatus === 'VERIFIED') d.verifiedCount++;
      }
      const dpps = [...dppMap.values()].sort((a, b) => a.order - b.order);
      return {
        id: c.id,
        slug: c.slug,
        subject: 'Chemistry',
        branch: 'Physical Chemistry',
        title: c.title,
        order: c.order,
        classQuestionCount: cqCount,
        dppCount: dpps.length,
        dppQuestionCount: chQs.length - cqCount,
        dpps,
      };
    });

    const report = {
      ...existingReport,
      generatedAt: new Date().toISOString(),
      totalQuestions: allQuestions.length,
      classQuestionCount: allQuestions.filter((q) => q.sourceKind === 'class_question').length,
      dppQuestionCount: allQuestions.filter((q) => q.sourceKind === 'dpp').length,
      imagesExtracted: allQuestions.reduce((s, q) => s + q.imageUrls.length + q.solutionImageUrls.length, 0),
      answerKeysMatched: allQuestions.filter((q) => q.rawAnswerKey !== null).length,
      solutionsMatched: allQuestions.filter((q) => q.solutionImageUrls.length > 0).length,
      duplicatesDetected,
      questionsRequiringVerification: allQuestions.filter((q) => q.verificationStatus === 'UNVERIFIED').length,
      byChapter: chapters.map((c) => ({
        chapterId: c.id,
        title: c.title,
        classQuestions: c.classQuestionCount,
        dppSheets: c.dppCount,
        dppQuestions: c.dppQuestionCount,
      })),
    };

    fs.writeFileSync(path.join(DATA_DIR, 'chapters.json'), JSON.stringify(chapters));
    fs.writeFileSync(path.join(DATA_DIR, 'questions.json'), JSON.stringify(allQuestions));
    fs.writeFileSync(path.join(DATA_DIR, 'extractionReport.json'), JSON.stringify(report, null, 2));
    return;
  }

  const files = fs.readdirSync(PDF_DIR).filter((f) => f.endsWith('.pdf')).sort();
  let state = { completed: {} };
  if (fs.existsSync(STATE_FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    } catch {
      state = { completed: {} };
    }
  }

  console.log(`Found ${files.length} PDFs. Already completed: ${Object.keys(state.completed).length}`);

  const pendingIndices = [];
  for (let i = 0; i < files.length; i++) {
    if (!state.completed[files[i]]) pendingIndices.push(i);
  }

  const CONCURRENCY = 2;
  let cursor = 0;
  let stateWriteLock = Promise.resolve();

  async function worker() {
    while (cursor < pendingIndices.length) {
      const idx = pendingIndices[cursor++];
      const file = files[idx];
      const isCQ = file.includes('Class_Questions');
      const result = isCQ ? await processClassQuestionPdf(file) : await processDppPdf(file);
      stateWriteLock = stateWriteLock.then(() => {
        state.completed[file] = result;
        fs.writeFileSync(STATE_FILE, JSON.stringify(state));
        console.log(`[${idx + 1}/${files.length}] ${isCQ ? 'CQ' : 'DPP'}: ${file} -> ${result.questions.length} Qs, ${result.answerKeysMatched} keys, ${result.solutionsMatched} sols (${result.pagesProcessed}/${result.totalPages} pages)`);
      });
      await stateWriteLock;
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pendingIndices.length) }, () => worker()));

  // Assemble unified question bank + duplicate detection + extraction report
  const allResults = Object.values(state.completed);
  const allQuestions = [];
  const hashSeen = new Map();
  let duplicatesDetected = 0;

  for (const res of allResults) {
    for (const q of res.questions) {
      if (q.contentHash) {
        if (hashSeen.has(q.contentHash)) {
          q.duplicateGroupId = hashSeen.get(q.contentHash);
          duplicatesDetected++;
        } else {
          const gid = `dup_${q.contentHash}`;
          hashSeen.set(q.contentHash, gid);
          q.duplicateGroupId = null;
        }
      } else {
        q.duplicateGroupId = null;
      }
      allQuestions.push(q);
    }
  }

  // Sort questions cleanly: chapter order -> class_question first -> dppOrder -> orderIndex
  const chapterOrderMap = new Map(CHAPTER_DEFS.map((c) => [c.id, c.order]));
  allQuestions.sort((a, b) => {
    const ca = chapterOrderMap.get(a.chapterId) ?? 99;
    const cb = chapterOrderMap.get(b.chapterId) ?? 99;
    if (ca !== cb) return ca - cb;
    if (a.sourceKind !== b.sourceKind) return a.sourceKind === 'class_question' ? -1 : 1;
    if ((a.dppOrder ?? 0) !== (b.dppOrder ?? 0)) return (a.dppOrder ?? 0) - (b.dppOrder ?? 0);
    return a.orderIndex - b.orderIndex;
  });

  // Pack all staged WebP files into 18 chapter binary packs + imageManifest.json
  fs.rmSync(PACK_DIR, { recursive: true, force: true });
  fs.mkdirSync(PACK_DIR, { recursive: true });

  const chapterSlugById = new Map(CHAPTER_DEFS.map((c) => [c.id, c.slug]));
  const packBuckets = new Map(); // packName -> Array<{ url, absPath }>

  for (const q of allQuestions) {
    const chSlug = chapterSlugById.get(q.chapterId) || 'other';
    const prefix = q.sourceKind === 'class_question' ? 'cq' : 'dpp';
    const packName = `${prefix}-${chSlug}.pack`;
    if (!packBuckets.has(packName)) packBuckets.set(packName, []);
    const bucket = packBuckets.get(packName);
    for (const url of [...q.imageUrls, ...q.solutionImageUrls]) {
      const rel = url.replace(/^\/question-images\//, '');
      const absPath = path.join(OUT_IMG_DIR, rel);
      bucket.push({ url, absPath });
    }
  }

  const packs = [];
  const manifestFiles = {};
  let totalPackBytes = 0;

  for (const [packName, entries] of [...packBuckets.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const packIdx = packs.length;
    packs.push(packName);
    const chunks = [];
    let offset = 0;
    for (const entry of entries) {
      if (manifestFiles[entry.url]) continue;
      const buf = fs.readFileSync(entry.absPath);
      chunks.push(buf);
      manifestFiles[entry.url] = [packIdx, offset, buf.length];
      offset += buf.length;
    }
    const combined = Buffer.concat(chunks);
    fs.writeFileSync(path.join(PACK_DIR, packName), combined);
    totalPackBytes += combined.length;
  }

  fs.writeFileSync(
    path.join(DATA_DIR, 'imageManifest.json'),
    JSON.stringify({ packs, files: manifestFiles })
  );
  console.log(`Packed ${Object.keys(manifestFiles).length} images into ${packs.length} .pack files (${(totalPackBytes / 1024 / 1024).toFixed(2)} MB total)`);

  // Build chapters & DPPs metadata
  const chapters = CHAPTER_DEFS.map((c) => {
    const chQs = allQuestions.filter((q) => q.chapterId === c.id);
    const cqCount = chQs.filter((q) => q.sourceKind === 'class_question').length;
    const dppMap = new Map();
    for (const q of chQs.filter((x) => x.sourceKind === 'dpp')) {
      if (!dppMap.has(q.dppId)) {
        dppMap.set(q.dppId, {
          id: q.dppId,
          title: q.dppTitle,
          order: q.dppOrder,
          sourcePdfName: q.sourcePdfName,
          questionCount: 0,
          verifiedCount: 0,
        });
      }
      const d = dppMap.get(q.dppId);
      d.questionCount++;
      if (q.verificationStatus === 'VERIFIED') d.verifiedCount++;
    }
    const dpps = [...dppMap.values()].sort((a, b) => a.order - b.order);
    return {
      id: c.id,
      slug: c.slug,
      subject: 'Chemistry',
      branch: 'Physical Chemistry',
      title: c.title,
      order: c.order,
      classQuestionCount: cqCount,
      dppCount: dpps.length,
      dppQuestionCount: chQs.length - cqCount,
      dpps,
    };
  });

  const totalPages = allResults.reduce((s, r) => s + r.totalPages, 0);
  const pagesProcessed = allResults.reduce((s, r) => s + r.pagesProcessed, 0);
  const failedPages = allResults.flatMap((r) => r.failedPages);
  const classQuestionCount = allQuestions.filter((q) => q.sourceKind === 'class_question').length;
  const dppQuestionCount = allQuestions.filter((q) => q.sourceKind === 'dpp').length;
  const imagesExtracted = allQuestions.reduce((s, q) => s + q.imageUrls.length + q.solutionImageUrls.length, 0);
  const answerKeysMatched = allResults.reduce((s, r) => s + r.answerKeysMatched, 0);
  const solutionsMatched = allResults.reduce((s, r) => s + r.solutionsMatched, 0);
  const questionsRequiringVerification = allQuestions.filter((q) => q.verificationStatus === 'UNVERIFIED').length;

  const report = {
    generatedAt: new Date().toISOString(),
    totalPdfs: files.length,
    totalPages,
    pagesProcessed,
    totalQuestions: allQuestions.length,
    classQuestionCount,
    dppQuestionCount,
    imagesExtracted,
    answerKeysMatched,
    solutionsMatched,
    duplicatesDetected,
    questionsRequiringVerification,
    failedOrIncompletePages: failedPages,
    byChapter: chapters.map((c) => ({
      chapterId: c.id,
      title: c.title,
      classQuestions: c.classQuestionCount,
      dppSheets: c.dppCount,
      dppQuestions: c.dppQuestionCount,
    })),
  };

  fs.writeFileSync(path.join(DATA_DIR, 'chapters.json'), JSON.stringify(chapters));
  fs.writeFileSync(path.join(DATA_DIR, 'questions.json'), JSON.stringify(allQuestions));
  fs.writeFileSync(path.join(DATA_DIR, 'extractionReport.json'), JSON.stringify(report, null, 2));

  console.log('\n=== EXTRACTION COMPLETE ===');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

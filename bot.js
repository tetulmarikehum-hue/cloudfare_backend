
const admin = require("./d1");
const crypto = require("crypto");
const Parser = require("rss-parser");
const axios = require("axios");
const cheerio = require("cheerio");
const pdfParse = require("pdf-parse");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);

// --------------------------------------------------
// CLOUDFLARE D1
// --------------------------------------------------

const db = admin.firestore();

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const rssParser = new Parser({
  timeout: 20000,
  headers: {
    "User-Agent": "AyurvedaAppBot/4.0"
  }
});

const CONCURRENCY = 5;
const DETAIL_CONCURRENCY = 3;

const MAX_PDF_BYTES = 12 * 1024 * 1024;
const MAX_PDF_PAGES = 8;
const OCR_DPI = 180;
const REQUEST_TIMEOUT = 20000;
// Stop starting new sources before the 45-minute GitHub Actions limit
const RUN_BUDGET_MS = 32 * 60 * 1000;
const runStartedAt = Date.now();

// Dynamic defaults (overridden by Firestore bot_settings/config at runtime)
const runtimeConfig = {
  maxHtmlItems: 60,
  maxVacancyDetails: 25,
  newsRetentionDays: 45,
  vacancyRetentionDays: 15,
  extraKeywords: [],
  extraJunkTitles: []
};

// --------------------------------------------------
// JUNK / BOILERPLATE FILTERS (Fixes nav/header links)
// --------------------------------------------------

const JUNK_TITLE_REGEX =
  /^(?:skip\s+to|about\s+us|about\s+the|home|contact(?:\s+us)?|login|sign\s*in|sign\s*up|register|view\s+all(?:\s+content)?|read\s+more|know\s+more|see\s+more|more\s+details|click\s+here|department(?:s)?|academic(?:s)?|faculty|staff|rules\s*(?:and|&)\s*reg(?:ulation)?s?|acts?\s*(?:and|&)\s*rules?|faq(?:s)?|gallery|photo\s+gallery|video\s+gallery|feedback|sitemap|site\s+map|privacy\s+policy|terms\s+(?:of\s+use|and\s+conditions)|copyright|disclaimer|accessibility|screen\s+reader|search|menu|toggle|close|back\s+to\s+top|tender(?:s)?|rti|vigilance|archive(?:s)?|help|downloads?)$/i;

const JUNK_URL_PATH_REGEX =
  /\/(?:login|signin|sign-in|register|sitemap|privacy-policy|terms-of-use|terms-and-conditions|contact-us|about-us|feedback|accessibility|screen-reader|gallery|photo-gallery|faq)(?:\/|$|\?)/i;

// --------------------------------------------------
// KEYWORDS & QUALIFICATIONS (Word-boundary safe)
// --------------------------------------------------

const AYUSH_RELEVANCE_REGEX =
  /\b(?:ayurveda|ayurvedic|ayush|b\.?\s*a\.?\s*m\.?\s*s\.?|b\.?\s*h\.?\s*m\.?\s*s\.?|b\.?\s*u\.?\s*m\.?\s*s\.?|b\.?\s*s\.?\s*m\.?\s*s\.?|b\.?\s*n\.?\s*y\.?\s*s\.?|ccras|ccryn|ccrum|ccrs|ccrh|ncism|nch|aaccc|aiapget|panchakarma|rasashastra|dravyaguna|kayachikitsa|shalya|shalakya|prasuti|kaumarabhritya|swasthavritta|agadtantra|rog\s*nidan|siddha|unani|homoeopathy|homeopathy|naturopathy|sowa[\s-]?rigpa|amo|ayurvedic\s+medical\s+officer|ayush\s+medical\s+officer|itra|aiia|nia\s+jaipur|rav\s+delhi|pcimh)\b|आयुर्वेद|आयुष|बीएएमएस|पंचकर्म/i;

const OPPORTUNITY_REGEX =
  /\b(?:aiapget|aaccc|counselling|counseling|admission|scholarship|fellowship|internship|stipend|phd|ph\.d\.|md\/ms|pg\s+seat|pg\s+admission|ug\s+admission|neet[\s-]?ug|crat|next\s+exam|exit\s+test|jrf|srf|junior\s+research\s+fellow|senior\s+research\s+fellow|research\s+associate|corrigendum|admit\s+card|result|merit\s+list|seat\s+matrix|date\s+extended|extension\s+of\s+last\s+date|syllabus|notification|circular|notice)\b/i;

const VACANCY_KEYWORDS =
  /\b(?:recruitment|vacanc(?:y|ies)|walk[\s-]?in|career|apply\s+online|application(?:s)?\s+(?:are\s+)?invited|appointment|engagement|hiring|advertisement|advt\.?|selection\s+process|medical\s+officer|amo|ayush\s+doctor|community\s+health\s+officer|cho|research\s+fellow|project\s+fellow|srf|jrf|research\s+associate|consultant|professor|associate\s+professor|assistant\s+professor|reader|lecturer|resident|job\s+opening|posts?\s+are\s+invited|invited\s+for\s+the\s+post|contractual\s+basis)\b/i;

const CANDIDATE_KEYWORDS =
  /\b(?:recruitment|vacanc(?:y|ies)|walk[\s-]?in|career|apply|application|appointment|engagement|hiring|advertisement|advt|notification|circular|notice|corrigendum|medical\s+officer|amo|cho|research\s+fellow|srf|jrf|consultant|professor|lecturer|resident|job|posts?|aiapget|aaccc|counsel(?:l)?ing|admission|fellowship|scholarship|internship)\b/i;

const QUALIFICATIONS = [
  {
    label: "BAMS",
    regex: /\bB\.?\s*A\.?\s*M\.?\s*S\.?\b|Bachelor\s+of\s+Ayurvedic\s+Medicine\s+and\s+Surgery/i
  },
  {
    label: "BHMS",
    regex: /\bB\.?\s*H\.?\s*M\.?\s*S\.?\b|Bachelor\s+of\s+Homoeopathic\s+Medicine/i
  },
  {
    label: "BUMS",
    regex: /\bB\.?\s*U\.?\s*M\.?\s*S\.?\b|Bachelor\s+of\s+Unani\s+Medicine/i
  },
  {
    label: "BSMS",
    regex: /\bB\.?\s*S\.?\s*M\.?\s*S\.?\b|Bachelor\s+of\s+Siddha\s+Medicine/i
  },
  {
    label: "BNYS",
    regex: /\bB\.?\s*N\.?\s*Y\.?\s*S\.?\b|Bachelor\s+of\s+Naturopathy/i
  },
  {
    label: "MD/MS Ayurveda",
    regex: /\b(?:M\.?\s*D\.?\s*\/?\s*M\.?\s*S\.?|MD|MS)\s*(?:\(|in\s+)?\s*(?:Ayurveda|Ayurvedic|AYUSH|Kayachikitsa|Shalya|Shalakya|Panchakarma|Prasuti|Kaumarabhritya|Dravyaguna|Rasashastra|Samhita|Swasthavritta|Agadtantra|Rog\s*Nidan)\b/i
  },
  {
    label: "BAMS",
    regex: /बी\.?\s*ए\.?\s*एम\.?\s*एस|(?:degree|graduat(?:e|ion))\s+in\s+(?:ayurveda|ayurvedic)|ayurved(?:a|ic)?\s+medical\s+officer|(?:आयुर्वेद(?:िक)?)\s*(?:चिकित्सा\s*अधिकारी|चिकित्सक|में\s*स्नातक)/i
  },
  {
    label: "AYUSH",
    regex: /आयुष\s*(?:चिकित्सा\s*अधिकारी|चिकित्सक)|\bAYUSH\s+MO\b|\bAYUSH\s+(?:graduate|graduates|doctor|doctors|medical\s+officer|practitioner|candidates?|student|students)\b|\bAyurveda\s+graduate\b/i
  }
];

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const OLD_LABEL = "Unverified - official notice check karein";
const ENGINEER_POST = /\bengineer(?:s|ing)?\b|इंजीनियर|अभियंता|अभियन्ता|अभियांत्रिकी/i;
const MEDICAL_AYUSH_POST = /\b(?:bams|bhms|bums|bsms|bnys|medical\s+officer|physician|ayush\s+doctor)\b|चिकित्सा\s*अधिकारी|चिकित्सक/i;
// A notice listing both engineer and AYUSH medical posts is kept
const isEngineerOnly = title => ENGINEER_POST.test(title) && !MEDICAL_AYUSH_POST.test(title);
const UNVERIFIED_DAYS = 30;
const HINDI_VACANCY = /भर्ती|रिक्ति|रिक्त\s*पद|नियुक्ति|विज्ञापन|साक्षात्कार|आवेदन\s*आमंत्रित|वैकेंसी/;
const NOT_A_VACANCY = /^\W*(?:result|syllabus)\b|\b(?:stray\s+vacancy|counsel(?:l)?ing|seat\s+allotment|recruitment\s+(?:rules|scheme)|selected\s+candidates?|final\s+result|result\s+(?:of|for|out)|merit\s+list|select(?:ion|ed)\s+list|list\s+of\s+(?:selected|shortlisted)|answer\s+key|admit\s+card)\b|काउंसलिंग|परिणाम|चयन\s*सूची|प्रवेश\s*पत्र/i;
const AYUSH_EXCLUDED = /\b(?:ayush|bams|ayurved\w*)\b[^.;]{0,50}\b(?:not\s+(?:eligible|apply|be\s+considered)|need\s+not\s+apply|are\s+ineligible)\b/i;

function cleanText(value = "") {
  return String(value)
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeUrl(rawUrl = "") {
  try {
    const u = new URL(rawUrl.trim());
    u.hash = "";
    // Remove common tracking params
    ["utm_source", "utm_medium", "utm_campaign", "fbclid"].forEach(p =>
      u.searchParams.delete(p)
    );
    return u.toString();
  } catch {
    return rawUrl.trim();
  }
}

function makeHash(value) {
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");
}

function isJunkItem(title, link) {
  if (!title || !link) return true;
  if (!/^https?:\/\//i.test(link)) return true;
  if (JUNK_URL_PATH_REGEX.test(link)) return true;
  if (JUNK_TITLE_REGEX.test(title)) return true;
  if (runtimeConfig.extraJunkTitles.some(w => title.toLowerCase().includes(String(w).toLowerCase()))) return true;

  const isPdf = /\.pdf(?:$|[?#])/i.test(link);
  // Short anchor text like "Click here" or "PDF" is useless unless it's a PDF with decent text
  if (!isPdf && title.length < 16 && !AYUSH_RELEVANCE_REGEX.test(title) && !HINDI_VACANCY.test(title)) return true;
  if (isPdf && title.length < 6) return true;

  return false;
}

function isAyurvedaRelevant(value = "") {
  if (AYUSH_RELEVANCE_REGEX.test(value)) return true;
  if (!runtimeConfig.extraKeywords.length) return false;
  const lower = value.toLowerCase();
  return runtimeConfig.extraKeywords.some(k => lower.includes(String(k).toLowerCase()));
}

function hasVacancyEvidence(value = "") {
  return VACANCY_KEYWORDS.test(value) || HINDI_VACANCY.test(value);
}

function isVacancyCandidate(title = "", link = "", desc = "") {
  const isPdf = /\.pdf(?:$|[?#])/i.test(link);
  const combined = `${title} ${link} ${desc}`;
  // On State PSC pages, PDF links often have generic anchor text like "Advt No. 04/2026"
  return CANDIDATE_KEYWORDS.test(combined) || HINDI_VACANCY.test(combined) || (isPdf && /\b(?:advt|rec|vac|noti|mo|ayush|bams)\b/i.test(combined));
}

function extractQualifications(value = "") {
  const found = [];

  for (const item of QUALIFICATIONS) {
    if (item.regex.test(value)) {
      found.push(item.label);
    }
  }

  return [...new Set(found)];
}

function classifyOpportunityCategory(title = "", fallbackCategory = "Government") {
  const text = title.toLowerCase();
  if (/\b(?:aiapget|aaccc|counsel(?:l)?ing|admission|admit\s+card|seat\s+matrix|merit\s+list|result|neet)\b/i.test(text)) {
    return "Exam & Counseling";
  }
  if (/\b(?:fellowship|scholarship|internship|stipend|jrf|srf|phd|crat)\b/i.test(text)) {
    return "Fellowship & Scholarship";
  }
  if (/\b(?:recruitment|vacanc(?:y|ies)|walk[\s-]?in|medical\s+officer|amo|cho)\b/i.test(text)) {
    return "Vacancy & Recruitment";
  }
  if (/\b(?:circular|corrigendum|notice|notification|guideline|order|gazette)\b/i.test(text)) {
    return "Official Notice";
  }
  return fallbackCategory;
}

// --------------------------------------------------
// LAST DATE EXTRACTION (All-match, UTC safe)
// --------------------------------------------------

function parseDateToken(dateText) {
  const cleaned = dateText.replace(/\./g, "/").trim();
  let day, month, year;

  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    [year, month, day] = cleaned.split("-").map(Number);
  } else if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(cleaned)) {
    [day, month, year] = cleaned.split(/[/-]/).map(Number);
    if (year < 100) year += 2000;
  } else {
    const parsed = new Date(`${cleaned} UTC`);
    if (Number.isNaN(parsed.getTime())) return null;
    day = parsed.getUTCDate();
    month = parsed.getUTCMonth() + 1;
    year = parsed.getUTCFullYear();
  }

  if (!day || !month || !year || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function extractLastDate(value = "") {
  const marker =
    /(?:अंतिम\s+(?:तिथि|दिनांक)|last\s+date(?:\s+for\s+(?:submission|online\s+application|receipt\s+of\s+application))?|closing\s+date|date\s+of\s+closing|application\s+deadline|apply\s+(?:on\s+or\s+)?before|extended\s+(?:up\s*to|till)|walk[\s-]?in[\s-]+interview(?:\s+(?:will\s+be\s+held|scheduled))?\s*(?:on|date)|closing\s+on)[\s\S]{0,120}?(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s*,?\s*\d{4})/gi;

  let matches = [...value.matchAll(marker)];
  // An application deadline outranks a walk-in/interview date
  const deadlines = matches.filter(m => !/^walk/i.test(m[0]));
  if (deadlines.length) matches = deadlines;
  if (!matches.length) return null;

  const nowMs = Date.now();
  const parsedDates = matches
    .map(m => parseDateToken(m[1]))
    .filter(Boolean);

  if (!parsedDates.length) return null;

  // Prefer the latest upcoming deadline if multiple dates exist in a notice
  const futureDates = parsedDates.filter(d => d.getTime() >= nowMs - 86400000);
  const chosen = futureDates.length
    ? futureDates.sort((a, b) => b.getTime() - a.getTime())[0]
    : parsedDates[parsedDates.length - 1];

  return admin.firestore.Timestamp.fromDate(chosen);
}

// --------------------------------------------------
// PDF OCR
// --------------------------------------------------

async function performPdfOcr(buffer) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "ayurveda-pdf-"));

  try {
    const pdfPath = path.join(tempDir, "notice.pdf");
    const outputPrefix = path.join(tempDir, "page");

    await fs.writeFile(pdfPath, buffer);

    await execFileAsync(
      "pdftoppm",
      [
        "-f", "1",
        "-l", String(MAX_PDF_PAGES),
        "-r", String(OCR_DPI),
        "-png",
        pdfPath,
        outputPrefix
      ],
      { timeout: 120000, maxBuffer: 5 * 1024 * 1024 }
    );

    const files = (await fs.readdir(tempDir))
      .filter(file => /^page-\d+\.png$/i.test(file))
      .sort((a, b) => {
        const numberA = Number(a.match(/-(\d+)\.png/i)[1]);
        const numberB = Number(b.match(/-(\d+)\.png/i)[1]);
        return numberA - numberB;
      })
      .slice(0, MAX_PDF_PAGES);

    if (!files.length) {
      throw new Error("PDF pages could not be converted into images");
    }

    const extracted = [];

    for (const file of files) {
      const imagePath = path.join(tempDir, file);
      const result = await execFileAsync(
        "tesseract",
        [imagePath, "stdout", "-l", "eng+hin", "--psm", "6"],
        { timeout: 120000, maxBuffer: 5 * 1024 * 1024 }
      );
      extracted.push(result.stdout || "");
    }

    return cleanText(extracted.join("\n"));
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

// --------------------------------------------------
// PDF + HTML NOTICE READER
// --------------------------------------------------

async function fetchNoticeDetails(url) {
  try {
    const response = await axios.get(url, {
      timeout: REQUEST_TIMEOUT,
      maxContentLength: MAX_PDF_BYTES,
      responseType: "arraybuffer",
      headers: {
        "User-Agent": "Mozilla/5.0 AyurvedaAppBot/4.0"
      }
    });

    const contentType = (response.headers["content-type"] || "").toLowerCase();
    const buffer = Buffer.from(response.data);

    const isPdf =
      contentType.includes("application/pdf") ||
      /\.pdf(?:$|[?#])/i.test(url) ||
      buffer.subarray(0, 5).toString() === "%PDF-";

    if (isPdf) {
      console.log(`PDF notice found: ${url}`);
      let text = "";

      try {
        const parsed = await pdfParse(buffer);
        text = cleanText(parsed.text || "");
      } catch (error) {
        console.log("Normal PDF extraction failed:", error.message);
      }

      let ocrUsed = false;

      if (text.length < 250) {
        console.log(`Starting PDF OCR: ${url}`);
        try {
          text = await performPdfOcr(buffer);
          ocrUsed = true;
        } catch (error) {
          console.log("PDF OCR failed:", error.message);
        }
      }

      return {
        text: text.slice(0, 30000),
        heading: "",
        pdf: true,
        ocrUsed
      };
    }

    const html = buffer.toString("utf8");
    const $ = cheerio.load(html);

    $("script, style, noscript, svg, nav, footer, header, aside, iframe").remove();

    const heading = cleanText(
      $("h1").first().text() || $("title").first().text()
    );

    const text = cleanText($("body").text()).slice(0, 20000);

    return { text, heading, pdf: false, ocrUsed: false };
  } catch (error) {
    console.log(`Notice could not be read: ${url} - ${error.message}`);
    return { text: "", heading: "", pdf: false, ocrUsed: false };
  }
}

// --------------------------------------------------
// URL-BASED DEDUPLICATION (1 read, runs BEFORE OCR)
// --------------------------------------------------

async function alreadyExists(collection, contentHash, link) {
  const byHash = await db.collection(collection).doc(contentHash).get();
  if (byHash.exists) return true;

  const urlField = collection === "ayurveda_news" ? "sourceUrl" : "applicationUrl";
  const byUrl = await db
    .collection(collection)
    .where(urlField, "==", link)
    .limit(1)
    .get();

  return !byUrl.empty;
}

// --------------------------------------------------
// SAVE NEWS & STUDENT OPPORTUNITIES
// --------------------------------------------------

async function saveNews(src, item, stats) {
  const title = cleanText(item.title);
  const desc = cleanText(item.desc);
  const link = normalizeUrl(cleanText(item.link));

  if (isJunkItem(title, link)) return;

  // Dedicated AYUSH sources (NCISM, CCRAS, AIIA, NIA, AACCC, AIAPGET, Ministry of AYUSH)
  // don't always repeat "Ayurveda" in every circular title, so trust them after junk filtering.
  const isDedicatedAyush =
    src.trustedAyush === true ||
    ["Government AYUSH Institution", "Ayurveda Research", "Counseling & Admissions", "Entrance Exam"].includes(src.category);

  if (isDedicatedAyush) {
    // Still require at least a notice/news/opportunity signal or PDF so random links stay out
    const isPdf = /\.pdf(?:$|[?#])/i.test(link);
    if (!isPdf && !isAyurvedaRelevant(title) && !OPPORTUNITY_REGEX.test(title) && !VACANCY_KEYWORDS.test(title)) {
      return;
    }
  } else {
    // General sources (e.g., PIB RSS) must explicitly mention Ayurveda/AYUSH in title or clean snippet
    if (!isAyurvedaRelevant(`${title} ${desc}`)) {
      return;
    }
  }

  // If a dedicated AYUSH source posts a recruitment/fellowship, also check if it belongs in vacancies
  if (hasVacancyEvidence(title)) {
    await saveVacancy(src, item, stats, true);
  }

  const contentHash = makeHash(link);
  if (await alreadyExists("ayurveda_news", contentHash, link)) {
    return;
  }

  const parsedDate = item.isoDate ? new Date(item.isoDate) : null;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime());

  const cleanDesc = desc && desc !== title ? desc.slice(0, 600) : "";

  const data = {
    title: title.slice(0, 220),
    description: cleanDesc,
    sourceName: src.name,
    category: classifyOpportunityCategory(title, src.category || "Government"),
    sourceUrl: link,
    language: src.language || "en",
    publishedAt: validDate
      ? admin.firestore.Timestamp.fromDate(parsedDate)
      : admin.firestore.FieldValue.serverTimestamp(),
    fetchedAt: admin.firestore.FieldValue.serverTimestamp(),
    status: "published",
    contentHash
  };

  try {
    await db.collection("ayurveda_news").doc(contentHash).create(data);
    stats.newsAdded++;
  } catch (error) {
    if (error.code !== 6 && error.code !== "already-exists") {
      throw error;
    }
  }
}

// --------------------------------------------------
// SAVE VERIFIED VACANCY
// --------------------------------------------------

async function saveVacancy(src, item, stats, fromTrustedAyush = false) {
  const link = normalizeUrl(cleanText(item.link));
  let title = cleanText(item.title);
  const listingText = cleanText(item.desc);

  if (isJunkItem(title, link)) return;

  if (!fromTrustedAyush && !isVacancyCandidate(title, link, listingText)) {
    stats.vacanciesSkippedUnverified++;
    return;
  }

  const contentHash = makeHash(link);

  // Deduplicate BEFORE downloading PDFs or running Tesseract OCR!
  if (await alreadyExists("ayurveda_vacancies", contentHash, link)) {
    return;
  }

  if (NOT_A_VACANCY.test(title) || isEngineerOnly(title)) {
    stats.vacanciesSkippedUnverified++;
    return;
  }

  // Google News links are redirect pages, so there is no notice to read
  const isGoogleNews = /^https?:\/\/news\.google\.com\//i.test(link);
  const notice = isGoogleNews
    ? { text: "", heading: "", pdf: false, ocrUsed: false }
    : await fetchNoticeDetails(link);

  const combinedText = cleanText(
    `${title} ${listingText} ${notice.heading} ${notice.text}`
  );

  const excluded = AYUSH_EXCLUDED.test(combinedText);
  const qualifications = excluded ? [] : extractQualifications(combinedText);
  const confirmed =
    notice.text.length >= 100 &&
    hasVacancyEvidence(combinedText) &&
    qualifications.length > 0;

  // Keep possible AYUSH posts for manual checking instead of dropping them
  const possible =
    !excluded &&
    hasVacancyEvidence(`${title} ${listingText} ${notice.heading}`) &&
    (isAyurvedaRelevant(`${title} ${listingText} ${notice.heading}`) || qualifications.length > 0);

  if (!confirmed && !possible) {
    stats.vacanciesSkippedUnverified++;
    return;
  }

  if (notice.heading && title.length < 18) {
    title = notice.heading;
  }

  const isAyushPost =
    /\b(ayush|ayurveda|ayurvedic|siddha|unani|homoeopathy|homeopathy|naturopathy|yoga|bams|bhms|bums|bsms|bnys)\b/i
      .test(`${title} ${listingText} ${notice.heading} ${qualifications.join(" ")}`);

  const data = {
    title: title.slice(0, 220),
    organization: src.organization || src.name,
    sourceName: src.name,
    qualification: qualifications.join(" / "),
    eligibilityEvidence: qualifications,
    verificationStatus: confirmed ? "confirmed" : "unverified",
    vacancyCategory: isAyushPost ? "AYUSH" : "GENERAL_MEDICAL",
    location: src.location || "India",
    applicationUrl: link,
    noticeUrl: link,
    description: combinedText.slice(0, 1500),
    publishedAt: item.isoDate && !Number.isNaN(new Date(item.isoDate).getTime())
      ? admin.firestore.Timestamp.fromDate(new Date(item.isoDate))
      : admin.firestore.FieldValue.serverTimestamp(),
    fetchedAt: admin.firestore.FieldValue.serverTimestamp(),
    status: "published",
    contentHash,
    noticeFormat: notice.pdf ? "PDF" : "HTML",
    ocrUsed: notice.ocrUsed
  };

  const lastDate = extractLastDate(combinedText);
  if (lastDate) {
    data.lastDate = lastDate;
  }

  try {
    await db.collection("ayurveda_vacancies").doc(contentHash).create(data);
    if (confirmed) stats.vacanciesAdded++;
    else stats.vacanciesUnverified++;
    if (notice.ocrUsed) {
      stats.pdfOcrRead++;
    }
    console.log(`Vacancy saved: ${title} | ${qualifications.join(", ")}`);
  } catch (error) {
    if (error.code !== 6 && error.code !== "already-exists") {
      throw error;
    }
  }
}

// --------------------------------------------------
// ROUTE ITEM TO COLLECTION
// --------------------------------------------------

async function saveItem(src, item, stats) {
  if (src.type === "vacancy") {
    await saveVacancy(src, item, stats);
  } else {
    await saveNews(src, item, stats);
  }
}

// --------------------------------------------------
// PROCESS ONE SOURCE
// --------------------------------------------------

async function processSource(src, stats) {
  try {
    if (!src.url) {
      throw new Error("Source URL missing");
    }

    // RSS SOURCE
    if (src.method === "rss") {
      const feed = await rssParser.parseURL(src.url);

      const latest = [...(feed.items || [])]
        .sort((a, b) => new Date(b.isoDate || 0) - new Date(a.isoDate || 0))
        .slice(0, 25);

      for (const item of latest) {
        await saveItem(src, {
          title: cleanText(item.title),
          desc: cleanText(item.contentSnippet || item.content || item.summary || ""),
          link: cleanText(item.link),
          isoDate: item.isoDate
        }, stats);
      }

      console.log(`RSS checked: ${src.name}`);
      return;
    }

    // HTML SOURCE
    if (src.method === "html" && src.selector) {
      const response = await axios.get(src.url, {
        timeout: REQUEST_TIMEOUT,
        maxContentLength: 3 * 1024 * 1024,
        headers: {
          "User-Agent": "Mozilla/5.0 AyurvedaAppBot/4.0"
        }
      });

      const $ = cheerio.load(response.data);

      // CRITICAL FIX: Strip navigation, header, footer, sidebar, and skip-links BEFORE scraping
      $(
        "script, style, noscript, svg, nav, footer, header, aside, iframe, .nav, .navbar, .menu, .breadcrumb, .breadcrumbs, .sidebar, #header, #footer, #nav, .skip-link"
      ).remove();

      const items = [];

      $(src.selector).each((_, element) => {
        const node = $(element);
        const anchor = node.is("a") ? node : node.find("a").first();
        const rawHref = cleanText(anchor.attr("href"));

        if (!rawHref || rawHref.startsWith("#") || /^(?:javascript|mailto|tel):/i.test(rawHref)) {
          return;
        }

        const title = cleanText(anchor.text()) || cleanText(node.text());
        let link = rawHref;

        if (!link.startsWith("http")) {
          try {
            link = new URL(link, src.url).toString();
          } catch {
            return; // Ignore malformed href instead of crashing the whole source
          }
        }

        link = normalizeUrl(link);
        if (isJunkItem(title, link)) return;

        // Only capture concise sibling/list-item context, never giant header containers
        const liText = cleanText(anchor.closest("li, tr, .views-row, article").text());
        const desc = liText && liText.length <= 400 ? liText : "";

        items.push({ title, desc, link });
      });

      const uniqueItems = [
        ...new Map(items.map(item => [item.link, item])).values()
      ];

      if (src.type === "vacancy") {
        const candidates = uniqueItems
          .filter(item => isVacancyCandidate(item.title, item.link, item.desc));
        const unseen = [];
        for (const item of candidates) {
          if (unseen.length >= runtimeConfig.maxVacancyDetails) break;
          if (!(await alreadyExists("ayurveda_vacancies", makeHash(item.link), item.link))) {
            unseen.push(item);
          }
        }

        for (let i = 0; i < unseen.length; i += DETAIL_CONCURRENCY) {
          const batch = unseen.slice(i, i + DETAIL_CONCURRENCY);
          await Promise.all(batch.map(item => saveItem(src, item, stats)));
        }
      } else {
        for (const item of uniqueItems.slice(0, runtimeConfig.maxHtmlItems)) {
          await saveItem(src, item, stats);
        }
      }

      console.log(`HTML checked: ${src.name} (${uniqueItems.length} clean links)`);
      return;
    }

    throw new Error(`Unsupported method: ${src.method}`);
  } catch (error) {
    stats.errors.push({
      source: src.name || "Unknown",
      message: error.message
    });
    console.error(`Source failed: ${src.name}`, error.message);
  }
}

// --------------------------------------------------
// PROCESS SOURCES IN BATCHES
// --------------------------------------------------

async function processInBatches(sources, stats) {
  for (let i = 0; i < sources.length; i += CONCURRENCY) {
    if (Date.now() - runStartedAt > RUN_BUDGET_MS) {
      stats.sourcesDeferred = sources.length - i;
      console.log(`Time budget reached; ${stats.sourcesDeferred} sources go first next run`);
      break;
    }
    const batch = sources.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(source => processSource(source, stats)));
    await Promise.all(batch.map(source =>
      db.collection("bot_sources").doc(source.id)
        .set({ lastCheckedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true })
    ));
    console.log(`Processed ${Math.min(i + CONCURRENCY, sources.length)} / ${sources.length} sources`);
  }
}

// --------------------------------------------------
// MARK EXPIRED VACANCIES
// --------------------------------------------------

// Tidy saved entries: publish old needs_review ones, reject unwanted posts
async function tidySavedVacancies() {
  const snap = await db
    .collection("ayurveda_vacancies")
    .where("status", "in", ["needs_review", "published"])
    .get();

  for (const doc of snap.docs) {
    const d = doc.data();
    const title = d.title || "";
    const changes = {};

    if (isEngineerOnly(title) || (d.status === "needs_review" && NOT_A_VACANCY.test(title))) {
      changes.status = "rejected";
    } else if (d.status === "needs_review") {
      changes.status = "published";
    }
    if (d.qualification === OLD_LABEL) changes.qualification = "";

    if (Object.keys(changes).length) await doc.ref.update(changes);
  }
}

// Unverified posts without a last date would otherwise stay forever
async function expireOldUnverified(stats) {
  const cutoff = Date.now() - UNVERIFIED_DAYS * 24 * 60 * 60 * 1000;
  const snap = await db
    .collection("ayurveda_vacancies")
    .where("verificationStatus", "==", "unverified")
    .get();

  for (const doc of snap.docs) {
    const d = doc.data();
    if (d.status === "published" && !d.lastDate && d.fetchedAt && d.fetchedAt.toMillis() < cutoff) {
      await doc.ref.update({ status: "expired" });
      stats.expiredMarked++;
    }
  }
}

async function markExpiredVacancies(stats) {
  try {
    const now = admin.firestore.Timestamp.now();
    const snapshot = await db
      .collection("ayurveda_vacancies")
      .where("status", "==", "published")
      .where("lastDate", "<", now)
      .get();

    if (snapshot.empty) return;

    for (let i = 0; i < snapshot.docs.length; i += 450) {
      const batch = db.batch();
      const chunk = snapshot.docs.slice(i, i + 450);

      for (const doc of chunk) {
        batch.update(doc.ref, { status: "expired" });
        stats.expiredMarked++;
      }

      await batch.commit();
    }
  } catch (error) {
    stats.errors.push({
      source: "Expired vacancy checker",
      message: error.message
    });
    console.error("Expired vacancy check failed:", error.message);
  }
}

// --------------------------------------------------
// AUTO-RETENTION CLEANUP (45d News, 15d Expired Vacancies)
// --------------------------------------------------

async function cleanupOldRecords(stats) {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const newsCutoff = admin.firestore.Timestamp.fromDate(new Date(Date.now() - runtimeConfig.newsRetentionDays * DAY_MS));
  const vacancyCutoff = admin.firestore.Timestamp.fromDate(new Date(Date.now() - runtimeConfig.vacancyRetentionDays * DAY_MS));

  try {
    const oldNewsSnap = await db
      .collection("ayurveda_news")
      .where("publishedAt", "<", newsCutoff)
      .get();

    for (let i = 0; i < oldNewsSnap.docs.length; i += 450) {
      const batch = db.batch();
      for (const doc of oldNewsSnap.docs.slice(i, i + 450)) {
        batch.delete(doc.ref);
        stats.oldNewsDeleted++;
      }
      await batch.commit();
    }
  } catch (error) {
    stats.errors.push({ source: "Old news cleanup", message: error.message });
    console.error("Old news cleanup failed:", error.message);
  }

  try {
    const oldVacSnap = await db
      .collection("ayurveda_vacancies")
      .where("lastDate", "<", vacancyCutoff)
      .get();

    const expiredDocs = oldVacSnap.docs.filter(d => d.data().status === "expired");
    for (let i = 0; i < expiredDocs.length; i += 450) {
      const batch = db.batch();
      for (const doc of expiredDocs.slice(i, i + 450)) {
        batch.delete(doc.ref);
        stats.oldVacanciesDeleted++;
      }
      await batch.commit();
    }
  } catch (error) {
    stats.errors.push({ source: "Old vacancy cleanup", message: error.message });
    console.error("Old vacancy cleanup failed:", error.message);
  }
}

// --------------------------------------------------
// ONE-TIME JUNK CLEANUP (Run: node bot.js --clean-junk)
// --------------------------------------------------

async function cleanExistingJunkNews() {
  console.log("Scanning ayurveda_news for old nav/boilerplate junk...");
  const snap = await db.collection("ayurveda_news").get();
  let deleted = 0;

  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = db.batch();
    let batchCount = 0;

    for (const doc of snap.docs.slice(i, i + 400)) {
      const d = doc.data();
      const title = cleanText(d.title || "");
      const url = cleanText(d.sourceUrl || "");

      if (isJunkItem(title, url)) {
        batch.delete(doc.ref);
        batchCount++;
        deleted++;
      }
    }

    if (batchCount > 0) {
      await batch.commit();
    }
  }

  console.log(`Junk cleanup complete. Deleted ${deleted} invalid news records.`);
}

// --------------------------------------------------
// MAIN BOT
// --------------------------------------------------

async function run() {
  if (process.argv.includes("--clean-junk")) {
    await cleanExistingJunkNews();
    return;
  }

  const startTime = Date.now();

  const settings = await db.collection("bot_settings").doc("config").get();
  if (settings.exists) {
    const cfg = settings.data() || {};
    if (cfg.enabled === false) {
      console.log("Bot is paused by Admin.");
      return;
    }
    if (Number.isFinite(cfg.maxHtmlItems) && cfg.maxHtmlItems > 0) runtimeConfig.maxHtmlItems = cfg.maxHtmlItems;
    if (Number.isFinite(cfg.maxVacancyDetails) && cfg.maxVacancyDetails > 0) runtimeConfig.maxVacancyDetails = cfg.maxVacancyDetails;
    if (Number.isFinite(cfg.newsRetentionDays) && cfg.newsRetentionDays > 0) runtimeConfig.newsRetentionDays = cfg.newsRetentionDays;
    if (Number.isFinite(cfg.vacancyRetentionDays) && cfg.vacancyRetentionDays > 0) runtimeConfig.vacancyRetentionDays = cfg.vacancyRetentionDays;
    if (Array.isArray(cfg.extraKeywords)) runtimeConfig.extraKeywords = cfg.extraKeywords.filter(Boolean);
    if (Array.isArray(cfg.extraJunkTitles)) runtimeConfig.extraJunkTitles = cfg.extraJunkTitles.filter(Boolean);
  }

  const stats = {
    sourcesChecked: 0,
    newsAdded: 0,
    vacanciesAdded: 0,
    vacanciesUnverified: 0,
    sourcesDeferred: 0,
    vacanciesSkippedUnverified: 0,
    pdfOcrRead: 0,
    expiredMarked: 0,
    oldNewsDeleted: 0,
    oldVacanciesDeleted: 0,
    errors: []
  };

  const sourcesSnapshot = await db
    .collection("bot_sources")
    .where("enabled", "==", true)
    .get();

  const sources = sourcesSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })).sort((a, b) =>
    (a.lastCheckedAt?.toMillis() || 0) - (b.lastCheckedAt?.toMillis() || 0)
  );

  stats.sourcesChecked = sources.length;
  console.log(`Starting Ayurveda bot v4.0 with ${sources.length} enabled sources`);

  await tidySavedVacancies();
  await processInBatches(sources, stats);
  await expireOldUnverified(stats);
  await markExpiredVacancies(stats);
  await cleanupOldRecords(stats);

  stats.durationSeconds = Math.round((Date.now() - startTime) / 1000);

  await db.collection("bot_logs").add({
    runAt: admin.firestore.FieldValue.serverTimestamp(),
    ...stats
  });

  console.log("Bot run complete:", stats);
}

run().catch(error => {
  console.error("Fatal bot error:", error);
  process.exit(1);
});

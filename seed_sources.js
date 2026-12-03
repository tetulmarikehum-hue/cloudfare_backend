const admin = require("./d1");

const db = admin.firestore();

// ======================================================
// 1. ALL 29 STATE PSC SOURCES
// ======================================================

const pscSources = [
  ["ap_psc", "Andhra Pradesh PSC", "https://psc.ap.gov.in/", "Andhra Pradesh"],
  ["arunachal_psc", "Arunachal Pradesh PSC", "https://appsc.gov.in/", "Arunachal Pradesh"],
  ["apsc", "Assam PSC", "https://apsc.nic.in/", "Assam"],
  ["bpsc_vacancies", "Bihar PSC", "https://bpsc.bihar.gov.in/", "Bihar"],
  ["cgpsc", "Chhattisgarh PSC", "https://psc.cg.gov.in/", "Chhattisgarh"],
  ["gpsc_goa", "Goa PSC", "https://gpsc.goa.gov.in/", "Goa"],
  ["gpsc_gujarat", "Gujarat PSC", "https://gpsc.gujarat.gov.in/", "Gujarat"],
  ["hpsc", "Haryana PSC", "https://hpsc.gov.in/", "Haryana"],
  ["hppsc", "Himachal Pradesh PSC", "https://hppsc.hp.gov.in/", "Himachal Pradesh"],
  ["jkpsc", "Jammu and Kashmir PSC", "https://jkpsc.nic.in/", "Jammu and Kashmir"],
  ["jpsc", "Jharkhand PSC", "https://www.jpsc.gov.in/", "Jharkhand"],
  ["kpsc", "Karnataka PSC", "https://kpsc.kar.nic.in/", "Karnataka"],
  ["keralapsc", "Kerala PSC", "https://www.keralapsc.gov.in/", "Kerala"],
  ["mppsc", "Madhya Pradesh PSC", "https://mppsc.mp.gov.in/", "Madhya Pradesh"],
  ["mpsc_maharashtra", "Maharashtra PSC", "https://mpsc.gov.in/", "Maharashtra"],
  ["mpsc_manipur", "Manipur PSC", "https://mpscmanipur.gov.in/", "Manipur"],
  ["mpsc_meghalaya", "Meghalaya PSC", "https://mpsc.meghalaya.gov.in/", "Meghalaya"],
  ["mpsc_mizoram", "Mizoram PSC", "https://mpsc.mizoram.gov.in/", "Mizoram"],
  ["npsc", "Nagaland PSC", "https://npsc.nagaland.gov.in/", "Nagaland"],
  ["opsc", "Odisha PSC", "https://www.opsc.gov.in/", "Odisha"],
  ["ppsc", "Punjab PSC", "https://www.ppsc.gov.in/", "Punjab"],
  ["rpsc", "Rajasthan PSC", "https://rpsc.rajasthan.gov.in/", "Rajasthan"],
  ["spsc", "Sikkim PSC", "https://spsc.sikkim.gov.in/", "Sikkim"],
  ["tnpsc", "Tamil Nadu PSC", "https://www.tnpsc.gov.in/", "Tamil Nadu"],
  ["tgpsc", "Telangana PSC", "https://www.tgpsc.gov.in/", "Telangana"],
  ["tpsc", "Tripura PSC", "https://tpsc.tripura.gov.in/", "Tripura"],
  ["uppsc", "Uttar Pradesh PSC", "https://uppsc.up.nic.in/", "Uttar Pradesh"],
  ["ukpsc", "Uttarakhand PSC", "https://psc.uk.gov.in/", "Uttarakhand"],
  ["pscwb", "West Bengal PSC", "https://pscwbapplication.in/", "West Bengal"]
].map(([id, name, url, location]) => ({
  id,
  name,
  type: "vacancy",
  method: "html",
  url,
  selector: "a[href]",
  organization: name,
  qualification: "BAMS / BUMS / BSMS / AYUSH",
  location: `${location}, India`,
  category: "State PSC Recruitment",
  language: "en",
  enabled: true
}));

// ======================================================
// 2. CENTRAL GOVERNMENT AYUSH INSTITUTIONS
// ======================================================

const ayushInstitutions = [
  ["ministry_ayush", "Ministry of AYUSH", "https://ayush.gov.in/"],
  ["ccras_news", "Central Council for Research in Ayurvedic Sciences", "https://ccras.nic.in/"],
  ["ccryn", "Central Council for Research in Yoga and Naturopathy", "https://ccryn.gov.in/"],
  ["ccrum", "Central Council for Research in Unani Medicine", "https://ccrum.res.in/"],
  ["ccrs", "Central Council for Research in Siddha", "https://siddhacouncil.com/"],
  ["ccrh", "Central Council for Research in Homoeopathy", "https://ccrhindia.nic.in/"],
  ["ncism", "National Commission for Indian System of Medicine", "https://ncismindia.org/"],
  ["nch", "National Commission for Homoeopathy", "https://nch.org.in/"],
  ["pcimh", "Pharmacopoeia Commission for Indian Medicine and Homoeopathy", "https://pcimh.gov.in/"],
  ["nia", "National Institute of Ayurveda Jaipur", "https://nia.nic.in/"],
  ["aiia", "All India Institute of Ayurveda", "https://aiia.gov.in/"],
  ["itra", "Institute of Teaching and Research in Ayurveda", "https://itra.ac.in/"],
  ["neiah", "North Eastern Institute of Ayurveda and Homoeopathy", "https://neiah.nic.in/"],
  ["neiafmr", "North Eastern Institute of Ayurveda and Folk Medicine Research", "https://neiafmr.org.in/"],
  ["rav", "Rashtriya Ayurveda Vidyapeeth", "https://ravdelhi.nic.in/"],
  ["mdniy", "Morarji Desai National Institute of Yoga", "https://yogamdniy.nic.in/"],
  ["nin", "National Institute of Naturopathy", "https://ninpune.ayush.gov.in/"],
  ["nium", "National Institute of Unani Medicine", "https://nium.in/"],
  ["nis", "National Institute of Siddha", "https://nischennai.org/"],
  ["nisr", "National Institute of Sowa Rigpa", "https://sowarigpainstitute.in/"],
  ["nih", "National Institute of Homoeopathy", "https://nih.nic.in/"],
  ["impcl", "Indian Medicines Pharmaceutical Corporation Limited", "https://impclmohan.nic.in/"]
].map(([id, name, url]) => ({
  id,
  name,
  type: "news",
  method: "html",
  url,
  selector: "a[href]",
  category: "Government AYUSH Institution",
  trustedAyush: true,
  language: "en",
  enabled: true
}));

// ======================================================
// 3. EXISTING CENTRAL SOURCES
// ======================================================

const existingSources = [
  {
    id: "pib_ayush_rss",
    name: "PIB - Ministry of AYUSH",
    type: "news",
    method: "rss",
    url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
    category: "Government",
    language: "en",
    enabled: true
  },
  {
    id: "upsc_vacancies",
    name: "UPSC Recruitment",
    type: "vacancy",
    method: "html",
    url: "https://upsc.gov.in/whats-new",
    selector: ".views-row a",
    organization: "UPSC",
    qualification: "BAMS / AYUSH",
    location: "India",
    enabled: true
  },
  {
    id: "ccras_institutes_directory",
    name: "CCRAS - All Research Institutes Directory",
    type: "news",
    method: "html",
    url: "https://ccras.nic.in/institutions/",
    selector: "a[href]",
    category: "Ayurveda Research",
    trustedAyush: true,
    language: "en",
    enabled: true
  },
  {
    id: "aaccc_counseling",
    name: "AACCC - AYUSH UG & PG Counseling",
    type: "news",
    method: "html",
    url: "https://aaccc.gov.in/",
    selector: "a[href]",
    category: "Counseling & Admissions",
    trustedAyush: true,
    language: "en",
    enabled: true
  },
  {
    id: "nta_aiapget",
    name: "NTA - AIAPGET PG Entrance Exam",
    type: "news",
    method: "html",
    url: "https://exams.nta.nic.in/aiapget/",
    selector: "a[href]",
    category: "Entrance Exam",
    trustedAyush: true,
    language: "en",
    enabled: true
  }
];

// ======================================================
// 4. EXISTING GOOGLE NEWS RSS FEEDS
// ======================================================

function gnewsRss(id, name, query, category, lang = "en") {
  const hl = lang === "hi" ? "hi" : "en-IN";
  const ceid = lang === "hi" ? "IN:hi" : "IN:en";

  return {
    id,
    name,
    type: "news",
    method: "rss",
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=${hl}&gl=IN&ceid=${ceid}`,
    category,
    language: lang,
    enabled: true
  };
}

const googleNewsRssSources = [
  gnewsRss(
    "gnews_bams_vacancies",
    "Google News - BAMS Vacancies & CHO",
    '"BAMS" (vacancy OR recruitment OR "medical officer" OR CHO) when:7d',
    "Vacancy & Recruitment"
  ),
  gnewsRss(
    "gnews_ayush_mo_nhm",
    "Google News - AYUSH MO & NHM",
    '"AYUSH" ("medical officer" OR NHM OR RBSK OR contractual OR walk-in) when:7d',
    "Vacancy & Recruitment"
  ),
  gnewsRss(
    "gnews_aiapget_exam",
    "Google News - AIAPGET Exam Updates",
    '"AIAPGET" (notification OR "admit card" OR result OR date OR NTA) when:14d',
    "Exam & Counseling"
  ),
  gnewsRss(
    "gnews_aaccc_counseling",
    "Google News - AACCC & AYUSH Counseling",
    '("AACCC" OR "AYUSH counseling" OR "AYUSH counselling") (BAMS OR PG OR UG OR round) when:14d',
    "Exam & Counseling"
  ),
  gnewsRss(
    "gnews_ncism_ayush",
    "Google News - NCISM & Ministry Circulars",
    '("NCISM" OR "Ministry of AYUSH") (circular OR notification OR BAMS OR college OR internship) when:14d',
    "Official Notice"
  ),
  gnewsRss(
    "gnews_ccras_fellowship",
    "Google News - CCRAS, NIA, AIIA & ITRA",
    '("CCRAS" OR "NIA Jaipur" OR "AIIA" OR "ITRA") (fellowship OR SRF OR JRF OR vacancy OR PhD OR admission) when:14d',
    "Fellowship & Scholarship"
  ),
  gnewsRss(
    "gnews_ayush_scholarship",
    "Google News - AYUSH Scholarships & PhD",
    '("Ayurveda" OR "AYUSH" OR "BAMS") (scholarship OR stipend OR internship OR PhD) when:14d',
    "Fellowship & Scholarship"
  ),
  gnewsRss(
    "gnews_central_psu_jobs",
    "Google News - AIIMS, ESIC, UPSC & Railway",
    '("BAMS" OR "AYUSH") (AIIMS OR ESIC OR UPSC OR railway OR army OR CCRAS) (recruitment OR vacancy) when:14d',
    "Vacancy & Recruitment"
  ),
  gnewsRss(
    "gnews_all_ayush_streams",
    "Google News - BHMS, BUMS, BSMS & BNYS",
    '("BHMS" OR "BUMS" OR "BSMS" OR "BNYS") (vacancy OR recruitment OR "medical officer") when:14d',
    "Vacancy & Recruitment"
  ),
  gnewsRss(
    "gnews_ayurveda_research",
    "Google News - Ayurveda Research & Policy",
    '("Ayurveda" OR "Ayurvedic") (research OR clinical OR guidelines OR WHO OR pharmacopoeia) when:7d',
    "Ayurveda Research"
  ),
  gnewsRss(
    "gnews_hindi_ayurveda_jobs",
    "Google News Hindi - आयुर्वेद भर्ती व सूचना",
    '(आयुर्वेद OR "आयुष" OR "BAMS") (भर्ती OR वैकेंसी OR नियुक्ति OR परीक्षा OR छात्रवृत्ति) when:14d',
    "Vacancy & Recruitment",
    "hi"
  )
];

// ======================================================
// 5. 180 ADDITIONAL STATE-WISE RSS FEEDS
// 36 REGIONS x 5 CATEGORIES = 180
// ======================================================

const indiaRegions = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry"
];

const stateFeedCategories = [
  {
    id: "ayush_jobs",
    name: "AYUSH & Ayurveda Recruitment",
    type: "vacancy",
    category: "AYUSH Vacancy",
    query: '(AYUSH OR BAMS OR Ayurveda) (recruitment OR vacancy OR "medical officer" OR "walk-in interview")'
  },
  {
    id: "nhm_cho",
    name: "NHM & CHO Recruitment",
    type: "vacancy",
    category: "NHM Recruitment",
    query: '(NHM OR CHO OR "Community Health Officer") (recruitment OR vacancy OR BAMS OR AYUSH)'
  },
  {
    id: "medical_jobs",
    name: "AYUSH Medical Graduate Government Jobs",
    type: "vacancy",
    category: "Government Medical Jobs",
    query: '(BAMS OR BHMS OR BUMS OR BSMS OR BNYS) ("government job" OR recruitment OR vacancy)'
  },
  {
    id: "ayush_updates",
    name: "AYUSH News & Government Notifications",
    type: "news",
    category: "AYUSH Official Updates",
    query: '(AYUSH OR Ayurveda OR BAMS) (notification OR circular OR policy OR research)'
  },
  {
    id: "ayush_exams",
    name: "AYUSH Exams & Admissions",
    type: "news",
    category: "AYUSH Exams & Admissions",
    query: '(AYUSH OR AIAPGET OR BAMS) (admission OR counselling OR counseling OR examination OR result)'
  }
];

function createStateNewsFeeds() {
  const feeds = [];

  for (const region of indiaRegions) {
    const regionSlug = region
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

    for (const category of stateFeedCategories) {
      const query = `${category.query} "${region}" India when:30d`;

      feeds.push({
        id: `state_${regionSlug}_${category.id}`,
        name: `${region} - ${category.name}`,
        type: category.type,
        method: "rss",
        url: `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`,
        category: category.category,
        location: `${region}, India`,
        language: "en",
        enabled: true
      });
    }
  }

  return feeds;
}

const additionalStateFeeds = createStateNewsFeeds();

// ======================================================
// 6. STATE NHM & HEALTH RECRUITMENT PORTALS
// ======================================================

const nhmSources = [
  ["nhm_up", "NHM Uttar Pradesh", "https://nhm.up.gov.in/", "Uttar Pradesh"],
  ["nhm_br", "State Health Society Bihar", "https://shs.bihar.gov.in/", "Bihar"],
  ["nhm_uk", "NHM Uttarakhand", "https://nhm.uk.gov.in/", "Uttarakhand"],
  ["nhm_jk", "NHM Jammu and Kashmir", "https://jknhm.jk.gov.in/", "Jammu and Kashmir"],
  ["nhm_mh", "NHM Maharashtra", "https://nhm.maharashtra.gov.in/en/", "Maharashtra"],
  ["nhm_kl", "NHM Kerala (Arogyakeralam)", "https://arogyakeralam.gov.in/", "Kerala"],
  ["nhm_hr", "NHM Haryana", "http://www.nhmharyana.gov.in/", "Haryana"],
  ["nhm_hp", "NHM Himachal Pradesh", "http://www.nrhmhp.gov.in/", "Himachal Pradesh"],
  ["nhm_jh", "NHM Jharkhand (JRHMS)", "http://jrhms.jharkhand.gov.in/", "Jharkhand"],
  ["nhm_cg", "Chhattisgarh Health & NHM", "https://cghealth.nic.in/", "Chhattisgarh"],
  ["nhm_wb", "West Bengal Health Recruitment", "https://hr.wbhealth.gov.in/", "West Bengal"],
  ["nhm_od", "NHM Odisha HRIS", "https://hris.nhmodisha.in/", "Odisha"],
  ["nhm_as", "NHM Assam", "http://www.nrhmassam.in/", "Assam"],
  ["nhm_tn", "NHM Tamil Nadu Careers", "https://nhm.tn.gov.in/careers/", "Tamil Nadu"],
  ["nhm_mp", "NHM Madhya Pradesh (MPOnline)", "https://iforms.mponline.gov.in/", "Madhya Pradesh"],
  ["nhm_pb", "Punjab Health & NHM", "http://punjabhealth.co.in/index.aspx", "Punjab"],
  ["nhm_ga", "NHM Goa", "https://nhm.goa.gov.in/", "Goa"],
  ["nhm_ml", "NHM Meghalaya", "https://nhmmeghalaya.nic.in/", "Meghalaya"],
  ["nhm_nl", "NHM Nagaland", "http://www.nhmnagaland.in/", "Nagaland"],
  ["nhm_sk", "NHM Sikkim", "https://nhmsikkim.org/", "Sikkim"],
  ["nhm_mn", "NHM Manipur", "http://nrhmmanipur.org/", "Manipur"],
  ["nhm_india", "National Health Mission (Central)", "https://nhm.gov.in/", "India"],
  ["nhm_ap", "Andhra Pradesh Health Department", "https://hmfw.ap.gov.in/", "Andhra Pradesh"],
  ["nhm_ar", "NHM Arunachal Pradesh", "https://nhm.arunachal.gov.in/", "Arunachal Pradesh"],
  ["nhm_gj", "NHM Gujarat", "https://nhm.gujarat.gov.in/", "Gujarat"],
  ["nhm_gj_arogyasathi", "NHM Gujarat Arogya Sathi", "https://arogyasathi.gujarat.gov.in/", "Gujarat"],
  ["nhm_ka", "Karnataka Health and Family Welfare", "https://hfwcom.karnataka.gov.in/english", "Karnataka"],
  ["nhm_mz", "NHM Mizoram", "https://www.nhmmizoram.org/", "Mizoram"],
  ["nhm_rj", "Rajasthan Medical and Health Department", "https://rajswasthya.rajasthan.gov.in/", "Rajasthan"],
  ["nhm_tg", "Telangana Health and Family Welfare", "https://www.chfw.telangana.gov.in/home.do", "Telangana"],
  ["nhm_tr", "NHM Tripura Jobs", "http://tripuranrhm.gov.in/job.htm", "Tripura"]
].map(([id, name, url, location]) => ({
  id,
  name,
  type: "vacancy",
  method: "html",
  url,
  selector: "a[href]",
  organization: name,
  qualification: "BAMS / BHMS / BUMS / BSMS / AYUSH",
  location: location === "India" ? "India" : `${location}, India`,
  category: "State NHM Recruitment",
  language: "en",
  enabled: true
}));

// ======================================================
// 7. NEW: ESIC (Employees' State Insurance Corporation)
// ======================================================

const esicSources = [
  {
    id: "esic_recruitments",
    name: "ESIC Central Recruitments",
    type: "vacancy",
    method: "html",
    url: "https://www.esic.gov.in/recruitments",
    selector: "a[href]",
    organization: "Employees' State Insurance Corporation",
    qualification: "BAMS / BHMS / AYUSH / Medical Officer",
    location: "India",
    category: "ESIC Recruitment",
    language: "en",
    enabled: true
  },
  {
    id: "esic_main",
    name: "ESIC Official Website",
    type: "vacancy",
    method: "html",
    url: "https://www.esic.gov.in/",
    selector: "a[href]",
    organization: "Employees' State Insurance Corporation",
    qualification: "BAMS / BHMS / AYUSH",
    location: "India",
    category: "ESIC Recruitment",
    language: "en",
    enabled: true
  }
];

// ======================================================
// 8. NEW: CGHS (Central Government Health Scheme)
// ======================================================

const cghsSources = [
  {
    id: "cghs_main",
    name: "CGHS - Central Government Health Scheme",
    type: "vacancy",
    method: "html",
    url: "https://cghs.gov.in/",
    selector: "a[href]",
    organization: "Central Government Health Scheme",
    qualification: "BAMS / BUMS / BHMS / AYUSH",
    location: "India",
    category: "CGHS Recruitment",
    language: "en",
    enabled: true
  },
  {
    id: "cghs_mohfw",
    name: "CGHS (MoHFW Portal)",
    type: "vacancy",
    method: "html",
    url: "https://cghs.mohfw.gov.in/",
    selector: "a[href]",
    organization: "Central Government Health Scheme",
    qualification: "BAMS / BUMS / BHMS / AYUSH",
    location: "India",
    category: "CGHS Recruitment",
    language: "en",
    enabled: true
  }
];

// ======================================================
// 9. NEW: NATIONAL AYUSH MISSION (NAM) + HRGAAP
// ======================================================

const namSources = [
  {
    id: "nam_ayush",
    name: "National AYUSH Mission (NAM)",
    type: "news",
    method: "html",
    url: "https://namayush.gov.in/",
    selector: "a[href]",
    category: "National AYUSH Mission",
    trustedAyush: true,
    language: "en",
    enabled: true
  },
  {
    id: "nam_ayush_alt",
    name: "National AYUSH Mission (alt)",
    type: "news",
    method: "html",
    url: "https://nam.ayush.gov.in/",
    selector: "a[href]",
    category: "National AYUSH Mission",
    trustedAyush: true,
    language: "en",
    enabled: true
  },
  {
    id: "hrgaap_ayush",
    name: "AYUSH HRGAAP Recruitment Portal",
    type: "vacancy",
    method: "html",
    url: "https://recruitment.ayush.gov.in/",
    selector: "a[href]",
    organization: "Ministry of AYUSH - HRGAAP",
    qualification: "BAMS / BHMS / BUMS / BSMS / AYUSH",
    location: "India",
    category: "Ministry of AYUSH Recruitment",
    language: "en",
    enabled: true
  },
  {
    id: "ministry_ayush_careers",
    name: "Ministry of AYUSH Careers / Vacancies",
    type: "vacancy",
    method: "html",
    url: "https://ayush.gov.in/",
    selector: "a[href]",
    organization: "Ministry of AYUSH",
    qualification: "BAMS / AYUSH",
    location: "India",
    category: "Ministry of AYUSH Recruitment",
    language: "en",
    enabled: true
  }
];

// ======================================================
// 10. NEW: STATE DIRECTORATES / DEPARTMENTS OF AYUSH
// ======================================================

const stateAyushDirectorates = [
  ["ayush_delhi", "Directorate of AYUSH Delhi", "https://ayush.delhi.gov.in/", "Delhi"],
  ["ayush_maharashtra", "Directorate of AYUSH Maharashtra", "https://www.mahaayush.in/", "Maharashtra"],
  ["ayush_assam", "Directorate of AYUSH Assam", "http://ayush.assam.gov.in/", "Assam"],
  ["ayush_haryana", "Directorate General of AYUSH Haryana", "https://ayushharyana.gov.in/", "Haryana"],
  ["ayush_up", "Directorate of Ayurveda Uttar Pradesh", "https://upayush.gov.in/", "Uttar Pradesh"],
  ["ayush_kerala", "Directorate of AYUSH / ISM Kerala", "https://www.ism.kerala.gov.in/", "Kerala"],
  ["ayush_tn", "Directorate of Indian Medicine & Homoeopathy Tamil Nadu", "https://www.tnhealth.tn.gov.in/", "Tamil Nadu"],
  ["ayush_wb", "Directorate of AYUSH West Bengal", "https://www.wbhealth.gov.in/", "West Bengal"],
  ["ayush_rajasthan", "Directorate of Ayurved Rajasthan", "https://ayurved.rajasthan.gov.in/", "Rajasthan"],
  ["ayush_gujarat", "Directorate of AYUSH Gujarat", "https://gujaratayush.gov.in/", "Gujarat"],
  ["ayush_mp", "AYUSH Department Madhya Pradesh", "https://www.mponline.gov.in/Portal/Services/Ayush_Recruit/frmHome.aspx", "Madhya Pradesh"],
  ["ayush_bihar", "Directorate of AYUSH Bihar", "https://statehealthsocietybihar.org/", "Bihar"],
  ["ayush_jk", "Directorate of AYUSH Jammu & Kashmir", "https://jkhealth.org/", "Jammu and Kashmir"],
  ["ayush_hp", "Directorate of AYUSH Himachal Pradesh", "https://ayush.hp.gov.in/", "Himachal Pradesh"],
  ["ayush_odisha", "Directorate of AYUSH Odisha", "https://ayushodisha.nic.in/", "Odisha"],
  ["ayush_punjab", "Directorate of AYUSH Punjab", "https://ayush.punjab.gov.in/", "Punjab"],
  ["ayush_chhattisgarh", "Directorate of AYUSH Chhattisgarh", "https://cgayush.gov.in/", "Chhattisgarh"],
  ["ayush_telangana", "Department of AYUSH Telangana", "https://ayush.telangana.gov.in/", "Telangana"],
  ["ayush_ap", "Department of AYUSH Andhra Pradesh", "https://online.ayush.ap.gov.in/", "Andhra Pradesh"],
  ["ayush_karnataka", "Directorate of AYUSH Karnataka", "https://ayush.karnataka.gov.in/", "Karnataka"]
].map(([id, name, url, location]) => ({
  id,
  name,
  type: "vacancy",
  method: "html",
  url,
  selector: "a[href]",
  organization: name,
  qualification: "BAMS / BHMS / BUMS / BSMS / AYUSH",
  location: `${location}, India`,
  category: "State AYUSH Directorate",
  language: "en",
  enabled: true
}));

// ======================================================
// 11. NEW: AIIMS & CENTRAL MEDICAL INSTITUTES
// ======================================================

const aiimsSources = [
  {
    id: "aiims_exams",
    name: "AIIMS Examinations & Recruitment Portal",
    type: "vacancy",
    method: "html",
    url: "https://www.aiimsexams.ac.in/",
    selector: "a[href]",
    organization: "All India Institute of Medical Sciences",
    qualification: "BAMS / AYUSH / Medical",
    location: "India",
    category: "AIIMS Recruitment",
    language: "en",
    enabled: true
  },
  {
    id: "aiims_delhi",
    name: "AIIMS New Delhi Recruitment",
    type: "vacancy",
    method: "html",
    url: "https://www.aiims.edu/",
    selector: "a[href]",
    organization: "AIIMS New Delhi",
    qualification: "BAMS / AYUSH / Medical",
    location: "Delhi, India",
    category: "AIIMS Recruitment",
    language: "en",
    enabled: true
  }
];

// ======================================================
// 12. NEW: RAILWAY MEDICAL / RRB
// ======================================================

const railwaySources = [
  {
    id: "rrb_indian_railways",
    name: "Railway Recruitment Boards (Unified)",
    type: "vacancy",
    method: "html",
    url: "https://rrb.indianrailways.gov.in/",
    selector: "a[href]",
    organization: "Railway Recruitment Boards",
    qualification: "BAMS / BHMS / AYUSH / Medical Officer",
    location: "India",
    category: "Railway Recruitment",
    language: "en",
    enabled: true
  },
  {
    id: "indian_railways_main",
    name: "Indian Railways Official",
    type: "vacancy",
    method: "html",
    url: "https://indianrailways.gov.in/",
    selector: "a[href]",
    organization: "Indian Railways",
    qualification: "BAMS / AYUSH",
    location: "India",
    category: "Railway Recruitment",
    language: "en",
    enabled: true
  }
];

// ======================================================
// STATE RECRUITMENT BOARDS
// ======================================================

const recruitmentBoards = [
  ["dsssb", "Delhi Subordinate Services Selection Board", "https://dsssb.delhi.gov.in/dsssb-vacancies", "Delhi"],
  ["btsc_bihar", "Bihar Technical Service Commission", "https://btsc.bihar.gov.in/", "Bihar"],
  ["mrb_tn", "Tamil Nadu Medical Services Recruitment Board", "https://www.mrb.tn.gov.in/", "Tamil Nadu"],
  ["upsssc", "UP Subordinate Services Selection Commission", "https://upsssc.gov.in/", "Uttar Pradesh"],
  ["mpesb", "MP Employees Selection Board", "https://esb.mp.gov.in/", "Madhya Pradesh"],
  ["cg_vyapam", "Chhattisgarh Vyapam", "https://vyapamcg.cgstate.gov.in/", "Chhattisgarh"],
  ["rssb_rajasthan", "Rajasthan Staff Selection Board", "https://rssb.rajasthan.gov.in/", "Rajasthan"]
].map(([id, name, url, location]) => ({
  id,
  name,
  type: "vacancy",
  method: "html",
  url,
  selector: "a[href]",
  organization: name,
  location: `${location}, India`,
  category: "State Recruitment Board",
  language: "en",
  enabled: true
}));

// ======================================================
// 13. COMBINE ALL SOURCES
// ======================================================

const allSources = [
  ...existingSources,
  ...googleNewsRssSources,
  ...additionalStateFeeds,
  ...pscSources,
  ...nhmSources,
  ...ayushInstitutions,
  // ===== NEWLY ADDED =====
  ...esicSources,
  ...cghsSources,
  ...namSources,
  ...stateAyushDirectorates,
  ...aiimsSources,
  ...railwaySources,
  ...recruitmentBoards
];

// ======================================================
// URL FIXES FROM THE FIRST RUN LOG
// ======================================================

const urlFixes = {
  ayush_gujarat: "https://ayush.gujarat.gov.in/",
  ayush_punjab: "https://health.punjab.gov.in/?q=node/932",
  nhm_as: "https://nhm.assam.gov.in/",
  nhm_hp: "https://nhm.hp.gov.in/",
  nih: "https://nih.ayush.gov.in/",
  ccrum: "https://ccrum.ayush.gov.in/"
};

// No confirmed working address yet. Kept with enabled: false, because
// deleting them here would not remove them from Firestore.
const brokenSources = [
  "ayush_up", "ayush_chhattisgarh", "ayush_bihar", "nam_ayush", "ccryn"
];

for (const source of allSources) {
  if (urlFixes[source.id]) source.url = urlFixes[source.id];
  if (brokenSources.includes(source.id)) source.enabled = false;
}

// ======================================================
// 14. SEED D1
// ======================================================

async function seed() {
  const cfgRef = db.collection("bot_settings").doc("config");
  const cfgSnap = await cfgRef.get();

  if (!cfgSnap.exists) {
    await cfgRef.set({
      enabled: true,
      newsRetentionDays: 45,
      vacancyRetentionDays: 15,
      maxHtmlItems: 60,
      maxVacancyDetails: 25,
      extraKeywords: [],
      extraJunkTitles: [],
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }

  // Remove old duplicate appsc document if it exists.
  // The correct Assam PSC source is now stored as "apsc".
  await db.collection("bot_sources").doc("appsc").delete().catch(() => {});

  let added = 0;
  let failed = 0;

  for (const source of allSources) {
    try {
      const { id, ...data } = source;

      await db.collection("bot_sources")
        .doc(id)
        .set(data, { merge: true });

      added++;
      console.log(`Saved: ${source.name} (${id})`);
    } catch (error) {
      failed++;
      console.error(`Failed: ${source.name}`, error.message);
    }
  }

  console.log("");
  console.log("========================================");
  console.log("AYUSH BOT SOURCE SEED COMPLETED");
  console.log("========================================");
  console.log(`Total configured source definitions: ${allSources.length}`);
  console.log(`Successfully saved: ${added}`);
  console.log(`Failed: ${failed}`);
  console.log("----------------------------------------");
  console.log(`State PSC records: ${pscSources.length}`);
  console.log(`Central AYUSH records: ${ayushInstitutions.length}`);
  console.log(`Existing central records: ${existingSources.length}`);
  console.log(`Existing Google News feeds: ${googleNewsRssSources.length}`);
  console.log(`Additional state-wise RSS feeds: ${additionalStateFeeds.length}`);
  console.log(`NHM portal records: ${nhmSources.length}`);
  console.log(`ESIC records: ${esicSources.length}`);
  console.log(`CGHS records: ${cghsSources.length}`);
  console.log(`NAM + HRGAAP records: ${namSources.length}`);
  console.log(`State AYUSH Directorates: ${stateAyushDirectorates.length}`);
  console.log(`AIIMS records: ${aiimsSources.length}`);
  console.log(`Railway records: ${railwaySources.length}`);
  console.log(`Recruitment board records: ${recruitmentBoards.length}`);
  console.log("========================================");

  if (failed > 0) {
    throw new Error(`${failed} source records could not be saved.`);
  }
}

seed().catch(error => {
  console.error("Seed failed:", error);
  process.exit(1);
});

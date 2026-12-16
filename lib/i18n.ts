"use client";
// Every word on screen, in English and simple everyday Hindi. The choice is saved on this device.
import { useSyncExternalStore } from "react";
import type { Lang } from "./types";

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const andList = (xs: string[], and: string) =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`;

const en = {
  langName: "English",
  switchTo: "हिन्दी",
  switchToLabel: "हिन्दी में देखें",
  appName: "Field notes to report",
  display: "Text size and colours",

  // input page
  title: "Turn your team’s updates into a one-page report",
  lede: "Add your WhatsApp group chat and your Excel sheet. You get a one-page update you can share with funders. Numbers come only from your data, and anything missing is listed.",
  exampleOn: "You are looking at made-up example data for a reading programme in Pune.",
  exampleOff: "Want to try it first?",
  useExample: "Fill in the example",
  clearAll: "Clear and use my own",
  downloadExample: "Download the example files",
  aboutTitle: "About this report",
  orgLabel: "Organisation or programme name",
  orgHint: "Printed at the top of the report. Optional.",
  orgPlaceholder: "e.g. Akshar Reading Clubs, Pune",
  periodLabel: "Period",
  periodHint: "Optional. We fill it in from your sheet.",
  periodPlaceholder: "e.g. January–March 2026",

  updatesTitle: "Team updates",
  updatesHint: "Your WhatsApp group chat, or notes from the field. Hindi, Marathi or Hinglish is fine.",
  chooseChat: "Choose WhatsApp chat file",
  howExport: "How do I get the chat file?",
  exportAndroid: "Android: open the group, tap ⋮ › More › Export chat › Without media. Save the file, then choose it here.",
  exportIphone: "iPhone: open the group, tap its name › Export chat › Without media › Save to Files. Choose that .zip here.",
  pasteInstead: "Or paste messages instead",
  showText: "See or edit the text",
  hideText: "Hide the text",

  numbersTitle: "Numbers",
  numbersHint: "Your Excel or Google Sheet with monthly numbers, for example one row per centre per month.",
  chooseExcel: "Choose Excel file",
  useLink: "Use a Google Sheet link",
  linkLabel: "Google Sheet link",
  linkHint: "In Google Sheets, click Share and set it to “Anyone with the link can view”. Then copy the link.",
  getSheet: "Get the sheet",
  gettingSheet: "Getting the sheet…",
  pasteCells: "Or paste cells instead",
  whichSheet: "Which sheet has the numbers?",

  nothingYet: "Nothing added yet",
  clear: "Remove",
  readChat: (count: number, people: number, from: string, to: string) =>
    `${n(count, "message", "messages")} from ${n(people, "person", "people")}, ${from === to ? from : `${from} to ${to}`}`,
  readNotes: (count: number) => `${n(count, "note", "notes")} found`,
  readSheet: (rows: number, cols: number, periods: string[]) =>
    `${n(rows, "row", "rows")} and ${n(cols, "column", "columns")}${
      periods.length > 1 ? `, ${periods[0]} to ${periods[periods.length - 1]}` : periods.length ? `, ${periods[0]}` : ""
    }`,
  fromFile: (name: string) => ` · from “${name}”`,
  sheetNeedsHeader: "We need the top row with column names, and at least one row under it.",

  fileNotExcel: "We could not read that file. Please choose an Excel file (.xlsx), or a .csv file.",
  fileNotChat: "We could not find a chat in that file. Please choose the .txt or .zip file that WhatsApp made.",
  fileEmpty: "That file has no numbers we can read.",
  linkErrors: {
    400: "That does not look like a Google Sheets link. It should start with https://docs.google.com/spreadsheets/",
    403: "We could not open that sheet. Click Share in Google Sheets, set it to “Anyone with the link can view”, and try again. Or download it as Excel and choose that file.",
    413: "That sheet is very big. Please keep one month or one quarter in it.",
    422: "That sheet is empty.",
    502: "Google Sheets did not answer. Please try again, or download the sheet as Excel.",
  } as Record<number, string>,

  ready: (msgs: number, rows: number) =>
    msgs && rows
      ? `Ready: ${n(msgs, "message", "messages")} and ${n(rows, "row", "rows")}`
      : msgs
        ? `Ready: ${n(msgs, "message", "messages")}, no sheet`
        : `Ready: ${n(rows, "row", "rows")}, no messages`,
  notReady: "Add your messages or your sheet to begin",
  tooLong: "That is a lot of text. Please use one month or one quarter at a time.",
  privacy: "Not saved by this site. It is sent once to an AI service to write the report. Please remove children’s names first.",
  make: "Make the report",

  // working
  workingTitle: "Making your report",
  workingLede: "This usually takes 10 to 30 seconds. Please keep this page open.",
  stepRead: (msgs: number, rows: number) =>
    `Reading ${[msgs ? n(msgs, "message", "messages") : "", rows ? n(rows, "row", "rows") : ""].filter(Boolean).join(" and ")}`,
  stepMaths: "Working out totals and changes",
  stepWrite: "Writing your update",
  stepCheck: "Checking each number against your data",
  cancel: "Cancel",

  // errors from making the report
  errorTitle: "We could not make the report.",
  reportErrors: {
    413: "That is more than the free AI service can read at once. Please use one month at a time.",
    422: "We could not find any messages or sheet rows in what you added.",
    503: "The free AI service is busy right now. Please wait a minute and try again.",
  } as Record<number, string>,
  notSetUp: "The AI service is not set up on this site yet. You can still try the example.",
  offline: "We could not reach the internet. Please check your connection and try again.",
  tryExample: "Try the example",

  // report page
  reportReady: "Your report is ready",
  back: "Change my data",
  copy: "Copy for WhatsApp",
  copied: "Copied",
  pdf: "Save as PDF",
  copiedToast: "Copied. Now paste it in your WhatsApp group.",
  copyFailed: "Your browser did not allow copying. Select the report text and copy it yourself.",
  toCheck: (k: number) =>
    `${n(k, "line is", "lines are")} marked “Check”. Please look at ${k === 1 ? "it" : "them"} before you share.`,
  pdfHint: "“Save as PDF” opens your print window. Choose “Save as PDF” there.",
  footer: "A prototype for small NGO teams. The AI writes the words; the app does the maths and checks the numbers.",
};

type Strings = typeof en;

const hi: Strings = {
  langName: "हिन्दी",
  switchTo: "English",
  switchToLabel: "View in English",
  appName: "फ़ील्ड नोट्स से रिपोर्ट",
  display: "अक्षर का आकार और रंग",

  title: "टीम के अपडेट से एक पेज की रिपोर्ट बनाइए",
  lede: "अपनी WhatsApp ग्रुप चैट और Excel शीट डालिए। आपको एक पेज का अपडेट मिलेगा जो आप फ़ंडर को भेज सकते हैं। हर संख्या आपके अपने डेटा से आती है, और जो जानकारी नहीं है वह साफ़ लिखी जाती है।",
  exampleOn: "आप पुणे के एक पढ़ाई कार्यक्रम का बनाया हुआ (काल्पनिक) उदाहरण डेटा देख रहे हैं।",
  exampleOff: "पहले आज़माकर देखना है?",
  useExample: "उदाहरण भरें",
  clearAll: "हटाएँ, अपना डेटा डालें",
  downloadExample: "उदाहरण की फ़ाइलें डाउनलोड करें",
  aboutTitle: "रिपोर्ट के बारे में",
  orgLabel: "संस्था या कार्यक्रम का नाम",
  orgHint: "रिपोर्ट में सबसे ऊपर छपेगा। ज़रूरी नहीं।",
  orgPlaceholder: "जैसे: अक्षर रीडिंग क्लब, पुणे",
  periodLabel: "समय",
  periodHint: "ज़रूरी नहीं। हम शीट से भर देते हैं।",
  periodPlaceholder: "जैसे: जनवरी–मार्च 2026",

  updatesTitle: "टीम के अपडेट",
  updatesHint: "आपकी WhatsApp ग्रुप चैट, या फ़ील्ड के नोट्स। हिन्दी, मराठी या हिंग्लिश, सब चलेगा।",
  chooseChat: "WhatsApp चैट की फ़ाइल चुनें",
  howExport: "चैट की फ़ाइल कैसे निकालें?",
  exportAndroid: "Android: ग्रुप खोलें, ⋮ › More › Export chat › Without media दबाएँ। फ़ाइल सेव करें और यहाँ चुनें।",
  exportIphone: "iPhone: ग्रुप खोलें, उसके नाम पर टैप करें › Export chat › Without media › Save to Files। वह .zip यहाँ चुनें।",
  pasteInstead: "या मैसेज यहाँ पेस्ट करें",
  showText: "टेक्स्ट देखें या बदलें",
  hideText: "टेक्स्ट छिपाएँ",

  numbersTitle: "संख्याएँ",
  numbersHint: "महीने की संख्याओं वाली आपकी Excel या Google Sheet, जैसे हर सेंटर की हर महीने एक पंक्ति।",
  chooseExcel: "Excel फ़ाइल चुनें",
  useLink: "Google Sheet का लिंक डालें",
  linkLabel: "Google Sheet का लिंक",
  linkHint: "Google Sheets में Share दबाएँ और “Anyone with the link can view” चुनें। फिर लिंक कॉपी करें।",
  getSheet: "शीट लाएँ",
  gettingSheet: "शीट ला रहे हैं…",
  pasteCells: "या सेल कॉपी करके यहाँ पेस्ट करें",
  whichSheet: "संख्याएँ किस शीट में हैं?",

  nothingYet: "अभी कुछ नहीं डाला",
  clear: "हटाएँ",
  readChat: (count, people, from, to) => `${count} मैसेज, ${people} लोगों से, ${from === to ? from : `${from} से ${to}`}`,
  readNotes: (count) => `${count} नोट मिले`,
  readSheet: (rows, cols, periods) =>
    `${rows} पंक्तियाँ, ${cols} कॉलम${periods.length > 1 ? `, ${periods[0]} से ${periods[periods.length - 1]}` : periods.length ? `, ${periods[0]}` : ""}`,
  fromFile: (name) => ` · “${name}” से`,
  sheetNeedsHeader: "सबसे ऊपर कॉलम के नाम वाली पंक्ति चाहिए, और उसके नीचे कम से कम एक पंक्ति।",

  fileNotExcel: "यह फ़ाइल नहीं पढ़ पाए। कृपया Excel फ़ाइल (.xlsx) या .csv फ़ाइल चुनें।",
  fileNotChat: "इस फ़ाइल में चैट नहीं मिली। कृपया WhatsApp की बनाई .txt या .zip फ़ाइल चुनें।",
  fileEmpty: "इस फ़ाइल में पढ़ने लायक संख्याएँ नहीं हैं।",
  linkErrors: {
    400: "यह Google Sheets का लिंक नहीं लगता। लिंक https://docs.google.com/spreadsheets/ से शुरू होना चाहिए।",
    403: "शीट नहीं खुली। Google Sheets में Share दबाएँ, “Anyone with the link can view” चुनें और फिर कोशिश करें। या शीट को Excel में डाउनलोड करके वह फ़ाइल चुनें।",
    413: "शीट बहुत बड़ी है। कृपया उसमें एक महीने या एक तिमाही का डेटा रखें।",
    422: "शीट खाली है।",
    502: "Google Sheets से जवाब नहीं आया। फिर कोशिश करें, या शीट Excel में डाउनलोड करें।",
  },

  ready: (msgs, rows) =>
    msgs && rows ? `तैयार: ${msgs} मैसेज और ${rows} पंक्तियाँ` : msgs ? `तैयार: ${msgs} मैसेज, शीट नहीं` : `तैयार: ${rows} पंक्तियाँ, मैसेज नहीं`,
  notReady: "शुरू करने के लिए मैसेज या शीट डालें",
  tooLong: "यह बहुत ज़्यादा टेक्स्ट है। कृपया एक बार में एक महीना या एक तिमाही डालें।",
  privacy: "यह साइट कुछ सेव नहीं करती। रिपोर्ट लिखने के लिए डेटा एक बार AI सेवा को भेजा जाता है। कृपया पहले बच्चों के नाम हटा दें।",
  make: "रिपोर्ट बनाएँ",

  workingTitle: "आपकी रिपोर्ट बन रही है",
  workingLede: "आमतौर पर 10 से 30 सेकंड लगते हैं। कृपया यह पेज खुला रखें।",
  stepRead: (msgs, rows) => [msgs ? `${msgs} मैसेज पढ़ रहे हैं` : "", rows ? `${rows} पंक्तियाँ पढ़ रहे हैं` : ""].filter(Boolean).join(", "),
  stepMaths: "कुल और बदलाव का हिसाब",
  stepWrite: "आपका अपडेट लिख रहे हैं",
  stepCheck: "हर संख्या को आपके डेटा से मिला रहे हैं",
  cancel: "रद्द करें",

  errorTitle: "रिपोर्ट नहीं बन पाई।",
  reportErrors: {
    413: "यह मुफ़्त AI सेवा के लिए एक बार में बहुत ज़्यादा है। कृपया एक बार में एक महीना डालें।",
    422: "आपके डाले डेटा में कोई मैसेज या शीट की पंक्ति नहीं मिली।",
    503: "मुफ़्त AI सेवा अभी व्यस्त है। एक मिनट रुककर फिर कोशिश करें।",
  },
  notSetUp: "इस साइट पर AI सेवा अभी चालू नहीं है। आप उदाहरण आज़मा सकते हैं।",
  offline: "इंटरनेट से जुड़ नहीं पाए। कनेक्शन देखकर फिर कोशिश करें।",
  tryExample: "उदाहरण आज़माएँ",

  reportReady: "आपकी रिपोर्ट तैयार है",
  back: "मेरा डेटा बदलें",
  copy: "WhatsApp के लिए कॉपी करें",
  copied: "कॉपी हो गया",
  pdf: "PDF सेव करें",
  copiedToast: "कॉपी हो गया। अब अपने WhatsApp ग्रुप में पेस्ट करें।",
  copyFailed: "ब्राउज़र ने कॉपी नहीं करने दिया। रिपोर्ट का टेक्स्ट चुनकर खुद कॉपी करें।",
  toCheck: (k) => `${k} ${k === 1 ? "लाइन पर" : "लाइनों पर"} “जाँचें” लिखा है। भेजने से पहले ${k === 1 ? "उसे" : "उन्हें"} ज़रूर देखें।`,
  pdfHint: "“PDF सेव करें” से प्रिंट विंडो खुलेगी। वहाँ “Save as PDF” चुनें।",
  footer: "छोटी NGO टीमों के लिए एक प्रोटोटाइप। शब्द AI लिखता है; हिसाब और संख्याओं की जाँच ऐप करता है।",
};

/** Words inside the report itself. These follow the report's language, not the screen's. */
const reportEn = {
  prepared: (d: string) => `Prepared on ${d}`,
  keyFigures: "Key figures",
  did: "What we did",
  reached: "Who we reached",
  changed: "What changed",
  voices: "Voices from the field",
  gaps: "What we don’t know yet",
  gapsNote: "Found in the data. These are not mistakes in the report; they are things the data does not cover.",
  questions: "Questions worth asking",
  sources: "Sources",
  reworded: "reworded, not their exact words",
  check: "Check",
  checkMissing: (nums: string[]) =>
    `We could not find ${andList(nums, "and")} in the data this line points to. Fix or remove it before you share.`,
  checkNoSource: (nums: string[]) =>
    `This line has a number (${andList(nums, "and")}) but does not point to any of your data. Fix or remove it before you share.`,
  checkMixed:
    "This compares totals that cover a different number of places, which makes the change look bigger or smaller than it is. Use the figures for the same places in both months.",
  calcHead: "Worked out by the app from your sheet, not by AI",
  gapHead: "Found by the app in your sheet, not by AI",
  inPlaces: (k: number, place: string, from: string, to: string) => `in the same ${k} ${place}s, ${from} to ${to}`,
  totalIn: (period: string, k: number, of: number, place: string) =>
    k === of ? `${period}, all ${of} ${place}s` : `${period}, ${k} of ${of} ${place}s reported`,
  madeBy: (live: boolean, provider: string | undefined, msgs: number, rows: number) =>
    `${live ? `Written with AI${provider ? ` (${provider})` : ""}` : "A saved example, written earlier with AI,"} from ${n(msgs, "message", "messages")} and ${n(rows, "sheet row", "sheet rows")}. Totals and percentages were worked out by the app, not by AI.`,
  whatsappFoot: (flagged: boolean): string =>
    flagged
      ? "_Written with AI from our own updates. Numbers come from our data, except in lines marked (check)._"
      : "_Written with AI from our own updates. Numbers come from our data._",
};

type ReportStrings = typeof reportEn;

const reportHi: ReportStrings = {
  prepared: (d) => `तैयार की गई: ${d}`,
  keyFigures: "मुख्य आँकड़े",
  did: "हमने क्या किया",
  reached: "हम किन तक पहुँचे",
  changed: "क्या बदला",
  voices: "फ़ील्ड से आवाज़ें",
  gaps: "जो हमें अभी पता नहीं है",
  gapsNote: "डेटा में मिली कमियाँ। ये रिपोर्ट की गलतियाँ नहीं हैं; यह वह जानकारी है जो डेटा में नहीं है।",
  questions: "आगे पूछने लायक सवाल",
  sources: "स्रोत",
  reworded: "शब्द बदले गए हैं, हूबहू नहीं",
  check: "जाँचें",
  checkMissing: (nums) => `${andList(nums, "और")} उस डेटा में नहीं मिला जिसका इस लाइन में हवाला है। भेजने से पहले ठीक करें या हटा दें।`,
  checkNoSource: (nums) => `इस लाइन में संख्या (${andList(nums, "और")}) है, पर यह आपके किसी डेटा का हवाला नहीं देती। भेजने से पहले ठीक करें या हटा दें।`,
  checkMixed:
    "यह लाइन ऐसे कुल आँकड़ों की तुलना करती है जिनमें अलग-अलग संख्या में जगहें गिनी गई हैं, इसलिए बदलाव असल से बड़ा या छोटा दिखता है। दोनों महीनों की उन्हीं जगहों के आँकड़े इस्तेमाल करें।",
  calcHead: "यह हिसाब ऐप ने आपकी शीट से किया है, AI ने नहीं",
  gapHead: "यह कमी ऐप ने आपकी शीट में पाई है, AI ने नहीं",
  inPlaces: (k, place, from, to) => `वही ${k} ${place}, ${from} से ${to}`,
  totalIn: (period, k, of, place) => (k === of ? `${period}, सभी ${of} ${place}` : `${period}, ${of} में से ${k} ${place} का डेटा`),
  madeBy: (live, provider, msgs, rows) =>
    `${live ? `AI से लिखी गई${provider ? ` (${provider})` : ""}` : "पहले से सहेजी गई उदाहरण रिपोर्ट"}, ${msgs} मैसेज और ${rows} पंक्तियों से। कुल और प्रतिशत का हिसाब ऐप ने किया है, AI ने नहीं।`,
  whatsappFoot: (flagged) =>
    flagged
      ? "_हमारे अपने अपडेट से AI द्वारा लिखा गया। संख्याएँ हमारे डेटा से हैं, सिवाय (जाँचें) वाली लाइनों के।_"
      : "_हमारे अपने अपडेट से AI द्वारा लिखा गया। संख्याएँ हमारे डेटा से हैं।_",
};

const STRINGS: Record<Lang, Strings> = { en, hi };
export const REPORT_STRINGS: Record<Lang, ReportStrings> = { en: reportEn, hi: reportHi };
export type { Strings, ReportStrings };

// ---- the saved choice, shared by every component that shows words

export const LANG_KEY = "fnr-lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

function read(): Lang {
  if (current) return current;
  try {
    return localStorage.getItem(LANG_KEY) === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Storage blocked: the choice still applies until the page is closed.
  }
  document.documentElement.lang = lang;
  listeners.forEach((f) => f());
}

function subscribe(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** The screen language and its words. The server always renders English; the saved choice applies right after. */
export function useLang() {
  const lang = useSyncExternalStore<Lang>(subscribe, read, () => "en");
  return { lang, t: STRINGS[lang] };
}

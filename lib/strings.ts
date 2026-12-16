// Every word on screen and in the report, in one place, so the wording stays plain and consistent.

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const andList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The screens. */
export const t = {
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

  updatesTitle: "WhatsApp chat or field notes",
  updatesHint: "The chat from your team’s WhatsApp group, or notes from the field. Hindi, Marathi or Hinglish messages are fine.",
  chooseChat: "Choose WhatsApp chat file",
  howExport: "How do I get the chat file?",
  exportAndroid: "Android: open the group, tap ⋮ › More › Export chat › Without media. Save the file, then choose it here.",
  exportIphone: "iPhone: open the group, tap its name › Export chat › Without media › Save to Files. Choose that .zip here.",
  pasteInstead: "Or paste messages instead",
  showText: "See or edit the text",
  hideText: "Hide the text",

  sheetTitle: "Spreadsheet",
  sheetHint: "The Excel or Google Sheet where your team records monthly figures, for example one row per centre per month.",
  chooseExcel: "Choose Excel file",
  useLink: "Use a Google Sheet link",
  linkLabel: "Google Sheet link",
  linkHint: "In Google Sheets, click Share and set it to “Anyone with the link can view”. Then copy the link.",
  getSheet: "Get the sheet",
  gettingSheet: "Getting the sheet…",
  pasteCells: "Or paste cells instead",
  whichSheet: "Which sheet has the figures?",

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
  fileEmpty: "That file has no figures we can read.",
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
        ? `Ready: ${n(msgs, "message", "messages")}, no spreadsheet`
        : `Ready: ${n(rows, "row", "rows")}, no messages`,
  notReady: "Add your messages or your spreadsheet to begin",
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
    422: "We could not find any messages or spreadsheet rows in what you added.",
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
};

/** Words inside the report itself. */
export const R = {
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
    `We could not find ${andList(nums)} in the data this line points to. Fix or remove it before you share.`,
  checkNoSource: (nums: string[]) =>
    `This line has a number (${andList(nums)}) but does not point to any of your data. Fix or remove it before you share.`,
  checkMixed:
    "This compares totals that cover a different number of places, which makes the change look bigger or smaller than it is. Use the figures for the same places in both months.",
  calcHead: "Worked out by the app from your sheet, not by AI",
  gapHead: "Found by the app in your sheet, not by AI",
  inPlaces: (k: number, place: string, from: string, to: string) => `in the same ${k} ${place}s, ${from} to ${to}`,
  totalIn: (period: string, k: number, of: number, place: string) =>
    k === of ? `${period}, all ${of} ${place}s` : `${period}, ${k} of ${of} ${place}s reported`,
  madeBy: (live: boolean, provider: string | undefined, msgs: number, rows: number) =>
    `${live ? `Written with AI${provider ? ` (${provider})` : ""}` : "A saved example, written earlier with AI,"} from ${n(msgs, "message", "messages")} and ${n(rows, "spreadsheet row", "spreadsheet rows")}. Totals and percentages were worked out by the app, not by AI.`,
  whatsappFoot: (flagged: boolean) =>
    flagged
      ? "_Written with AI from our own updates. Numbers come from our data, except in lines marked (check)._"
      : "_Written with AI from our own updates. Numbers come from our data._",
};

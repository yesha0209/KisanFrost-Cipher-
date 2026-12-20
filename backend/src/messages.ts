/**
 * E-mail copy in English, Hindi and Punjabi. Other languages fall back to English.
 * TODO(review): have native speakers check the Hindi and Punjabi text.
 */
import { cropName, findDistrict, findState, type Advice } from "../shared/catalog";
import type { Assessment, Risk } from "../shared/risk";
import { formatIst } from "../shared/weather";

type L = "en" | "hi" | "pa";
const pick = (lang: string): L => (lang === "hi" || lang === "pa" ? lang : "en");

const RISK: Record<L, Record<Risk, string>> = {
  en: { LOW: "low", MEDIUM: "medium", HIGH: "high" },
  hi: { LOW: "कम", MEDIUM: "मध्यम", HIGH: "अधिक" },
  pa: { LOW: "ਘੱਟ", MEDIUM: "ਦਰਮਿਆਨਾ", HIGH: "ਵੱਧ" },
};

const T = {
  en: {
    subject: (r: string, crop: string, place: string) => `KisanFrost: ${r} frost risk for ${crop} near ${place}`,
    title: "KisanFrost frost advisory",
    risk: (r: string) => `Risk in the next 24 hours: ${r}`,
    low: (min: number, at: string) => `Lowest temperature: ${min}°C, around ${at}.`,
    guidance: "What the guidance says:",
    sample: "This guidance is sample text and has not yet been reviewed by agriculture experts.",
    noGuidance: "We do not have guidance text for this crop yet. Please ask your local Krishi Vigyan Kendra (KVK).",
    disclaimer: "Advisory only. This is a forecast for the district, not a reading from your field. Confirm with your local Krishi Vigyan Kendra (KVK) before acting.",
    stop: "Stop these alerts:",
    cSubject: "Confirm your KisanFrost alerts",
    cBody: (n: string) => `Hello ${n},\n\nPlease confirm that you want frost alerts from KisanFrost by opening this link:`,
    cTail: "If you did not ask for this, ignore this message and nothing will be sent.",
  },
  hi: {
    subject: (r: string, crop: string, place: string) => `किसानफ्रॉस्ट: ${place} के पास ${crop} के लिए पाले का ${r} जोखिम`,
    title: "किसानफ्रॉस्ट पाला सलाह",
    risk: (r: string) => `अगले 24 घंटों का जोखिम: ${r}`,
    low: (min: number, at: string) => `सबसे कम तापमान: ${min}°C, लगभग ${at}।`,
    guidance: "सलाह में क्या कहा गया है:",
    sample: "यह सलाह नमूना पाठ है और अभी कृषि विशेषज्ञों ने इसकी समीक्षा नहीं की है।",
    noGuidance: "इस फसल के लिए अभी हमारे पास सलाह उपलब्ध नहीं है। कृपया अपने कृषि विज्ञान केंद्र (KVK) से पूछें।",
    disclaimer: "केवल सलाह। यह ज़िले का पूर्वानुमान है, आपके खेत का माप नहीं। कोई कदम उठाने से पहले अपने कृषि विज्ञान केंद्र (KVK) से पुष्टि करें।",
    stop: "ये अलर्ट बंद करें:",
    cSubject: "अपने किसानफ्रॉस्ट अलर्ट की पुष्टि करें",
    cBody: (n: string) => `नमस्ते ${n},\n\nकिसानफ्रॉस्ट से पाले के अलर्ट पाने के लिए कृपया यह लिंक खोलकर पुष्टि करें:`,
    cTail: "अगर आपने यह नहीं माँगा था, तो इस संदेश को अनदेखा करें। कुछ नहीं भेजा जाएगा।",
  },
  pa: {
    subject: (r: string, crop: string, place: string) => `ਕਿਸਾਨਫ੍ਰਾਸਟ: ${place} ਨੇੜੇ ${crop} ਲਈ ਕੋਰੇ ਦਾ ${r} ਖ਼ਤਰਾ`,
    title: "ਕਿਸਾਨਫ੍ਰਾਸਟ ਕੋਰੇ ਦੀ ਸਲਾਹ",
    risk: (r: string) => `ਅਗਲੇ 24 ਘੰਟਿਆਂ ਦਾ ਖ਼ਤਰਾ: ${r}`,
    low: (min: number, at: string) => `ਸਭ ਤੋਂ ਘੱਟ ਤਾਪਮਾਨ: ${min}°C, ਲਗਭਗ ${at}।`,
    guidance: "ਸਲਾਹ ਵਿੱਚ ਕੀ ਲਿਖਿਆ ਹੈ:",
    sample: "ਇਹ ਸਲਾਹ ਨਮੂਨੇ ਦਾ ਪਾਠ ਹੈ ਅਤੇ ਖੇਤੀ ਮਾਹਿਰਾਂ ਨੇ ਹਾਲੇ ਇਸਦੀ ਸਮੀਖਿਆ ਨਹੀਂ ਕੀਤੀ।",
    noGuidance: "ਇਸ ਫ਼ਸਲ ਲਈ ਸਾਡੇ ਕੋਲ ਹਾਲੇ ਸਲਾਹ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਖੇਤੀ ਵਿਗਿਆਨ ਕੇਂਦਰ (KVK) ਤੋਂ ਪੁੱਛੋ।",
    disclaimer: "ਸਿਰਫ਼ ਸਲਾਹ। ਇਹ ਜ਼ਿਲ੍ਹੇ ਦਾ ਅਨੁਮਾਨ ਹੈ, ਤੁਹਾਡੇ ਖੇਤ ਦਾ ਮਾਪ ਨਹੀਂ। ਕੋਈ ਕਦਮ ਚੁੱਕਣ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੇ ਖੇਤੀ ਵਿਗਿਆਨ ਕੇਂਦਰ (KVK) ਤੋਂ ਪੁਸ਼ਟੀ ਕਰੋ।",
    stop: "ਇਹ ਅਲਰਟ ਬੰਦ ਕਰੋ:",
    cSubject: "ਆਪਣੇ ਕਿਸਾਨਫ੍ਰਾਸਟ ਅਲਰਟ ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ",
    cBody: (n: string) => `ਸਤ ਸ੍ਰੀ ਅਕਾਲ ${n},\n\nਕਿਸਾਨਫ੍ਰਾਸਟ ਤੋਂ ਕੋਰੇ ਦੇ ਅਲਰਟ ਲੈਣ ਲਈ ਕਿਰਪਾ ਕਰਕੇ ਇਹ ਲਿੰਕ ਖੋਲ੍ਹ ਕੇ ਪੁਸ਼ਟੀ ਕਰੋ:`,
    cTail: "ਜੇ ਤੁਸੀਂ ਇਹ ਨਹੀਂ ਮੰਗਿਆ ਸੀ, ਤਾਂ ਇਸ ਸੁਨੇਹੇ ਨੂੰ ਅਣਡਿੱਠਾ ਕਰੋ। ਕੁਝ ਨਹੀਂ ਭੇਜਿਆ ਜਾਵੇਗਾ।",
  },
} as const;

export function buildAlertMail(args: {
  lang: string; state: string; district: string; crop: string;
  a: Assessment; advice: Advice | null; unsubscribeUrl: string;
}): { subject: string; text: string } {
  const l = pick(args.lang), t = T[l];
  const d = findDistrict(args.state, args.district);
  const place = d?.name ?? args.district;
  const crop = cropName(args.crop, l);
  const at = formatIst(Date.parse(args.a.coldestAt)).slice(11, 16);
  const lines = [
    t.title, `${place}, ${findState(args.state)?.name ?? args.state} · ${crop}`, "",
    t.risk(RISK[l][args.a.risk]), t.low(args.a.minTempC, at), "",
  ];
  if (args.advice) {
    lines.push(t.guidance, ...args.advice.steps.map((s) => `- ${s}`));
    if (args.advice.reviewStatus === "SAMPLE") lines.push("", t.sample);
  } else lines.push(t.noGuidance);
  lines.push("", t.disclaimer, "", `${t.stop} ${args.unsubscribeUrl}`);
  return { subject: t.subject(RISK[l][args.a.risk], crop, place), text: lines.join("\n") };
}

export function buildConfirmMail(args: { lang: string; name: string; url: string }): { subject: string; text: string } {
  const t = T[pick(args.lang)];
  return { subject: t.cSubject, text: [t.cBody(args.name), args.url, "", t.cTail].join("\n") };
}

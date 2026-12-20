/**
 * Rule-based farming assistant. No AI model and no outside calls: every sentence comes from
 * the forecast, the thresholds or the sample guidance, so it costs nothing and cannot invent advice.
 * TODO(review): Hindi and Punjabi wording needs a native-speaker pass.
 */
type L = "en" | "hi" | "pa";
export interface Facts {
  lang: string; district: string; crop: string | null; risk: "LOW" | "MEDIUM" | "HIGH" | null;
  minTempC: number | null; coldestAt: string | null; steps: string[]; adviceSample: boolean;
  medium: number | null; high: number | null; weekLows: number[];
}
const RK: Record<L, Record<string, string>> = {
  en: { LOW: "low", MEDIUM: "medium", HIGH: "high" },
  hi: { LOW: "कम", MEDIUM: "मध्यम", HIGH: "अधिक" },
  pa: { LOW: "ਘੱਟ", MEDIUM: "ਦਰਮਿਆਨਾ", HIGH: "ਵੱਧ" },
};
const lang = (l: string): L => (l === "hi" || l === "pa" ? l : "en");

export function reply(q: string, f: Facts): string {
  const L = lang(f.lang), t = q.toLowerCase();
  const sample = "This advice is sample text, not yet reviewed by agriculture experts. Confirm with your Krishi Vigyan Kendra (KVK).";
  if (f.risk === null || f.minTempC === null) {
    return L === "hi" ? "अभी आपके ज़िले का पूर्वानुमान उपलब्ध नहीं है। कुछ देर बाद फिर कोशिश करें।"
      : L === "pa" ? "ਇਸ ਵੇਲੇ ਤੁਹਾਡੇ ਜ਼ਿਲ੍ਹੇ ਦਾ ਅਨੁਮਾਨ ਉਪਲਬਧ ਨਹੀਂ। ਕੁਝ ਦੇਰ ਬਾਅਦ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।"
      : "The forecast for your district is not available right now. Please try again shortly.";
  }
  const risk = RK[L][f.risk]!;
  const headline = L === "hi" ? `${f.district} में ${f.crop ?? "फसल"} के लिए पाले का जोखिम ${risk} है। सबसे कम तापमान लगभग ${f.minTempC}°C।`
    : L === "pa" ? `${f.district} ਵਿੱਚ ${f.crop ?? "ਫ਼ਸਲ"} ਲਈ ਕੋਰੇ ਦਾ ਖ਼ਤਰਾ ${risk} ਹੈ। ਸਭ ਤੋਂ ਘੱਟ ਤਾਪਮਾਨ ਲਗਭਗ ${f.minTempC}°C।`
    : `Frost risk for ${f.crop ?? "your crop"} in ${f.district} is ${risk}. The lowest temperature in the next 24 hours is about ${f.minTempC}°C.`;
  if (L !== "en") return headline; // keep non-English replies to the verified headline only

  if (/irrigat|water|sinchai|पानी|ਪਾਣੀ/.test(t)) {
    const base = f.risk === "LOW" ? "Cold risk is low tonight, so there is no frost reason to change your usual irrigation."
      : "Wet soil holds heat better than dry soil, but standing water in low pockets can be a problem. Check drainage and the crop stage first.";
    return `${headline} ${base} ${f.adviceSample ? sample : ""}`.trim();
  }
  if (/inspect|check|look|scout/.test(t)) {
    return `${headline} Check the field early in the morning, starting with low corners and the field edges. Look for water-soaked or dark leaf tips and note where they are. Do not rely on this forecast alone: it is for the whole district, not your exact field.`;
  }
  if (/protect|cover|what (do|should)|advice|guidance|steps|tonight/.test(t) && f.steps.length) {
    return `${headline} From the guidance: ${f.steps.slice(0, 4).join(" ")} ${f.adviceSample ? sample : ""}`.trim();
  }
  if (/week|forecast|next days|coming days|cold spell/.test(t) && f.weekLows.length) {
    return `${headline} Daily lows for the coming days: ${f.weekLows.map((x) => `${x}°C`).join(", ")}.`;
  }
  if (/threshold|limit|why/.test(t) && f.medium !== null) {
    return `${headline} For this crop the medium-risk line is ${f.medium}°C and the high-risk line is ${f.high}°C. These are sample values awaiting expert review.`;
  }
  if (/frost|risk|cold|tonight|temperature|weather/.test(t)) return `${headline} ${f.steps[0] ?? ""} ${f.adviceSample ? sample : ""}`.trim();
  return `${headline} I can help with tonight's risk, whether to irrigate, what to check in the field, and the coming days' lows. ${f.steps.length ? "Ask me what to do tonight for the guidance." : ""}`.trim();
}

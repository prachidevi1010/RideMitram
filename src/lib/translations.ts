export type LangCode = "hi" | "en" | "ta" | "te" | "bn" | "mr";

export const LANGUAGES: { code: LangCode; label: string; locale: string }[] = [
  { code: "hi", label: "हिंदी", locale: "hi-IN" },
  { code: "en", label: "English", locale: "en-IN" },
  { code: "ta", label: "தமிழ்", locale: "ta-IN" },
  { code: "te", label: "తెలుగు", locale: "te-IN" },
  { code: "bn", label: "বাংলা", locale: "bn-IN" },
  { code: "mr", label: "मराठी", locale: "mr-IN" },
];

export interface Translation {
  welcome: string;
  chooseLanguage: string;
  languageSet: string;
  dutyStarted: string;
  dutyStopped: string;
  newRide: (p: { pickup: string; drop: string; km: string; fare: string; eta: string }) => string;
  detailsReply: (p: { km: string; fare: string; eta: string }) => string;
  accepted: string;
  skipped: string;
  noResponse: string;
  didntCatch: string;
  confirmAccept: string;
  useButtons: string;
  repeatLimit: string;
  confirmStartTrip: string;
  tripStarted: string;
  confirmEndTrip: string;
  tripEnded: (fare: string) => string;
  confirmCall: string;
  calling: string;
  earnings: (total: string) => string;
  confirmCancel: string;
  rideCancelled: string;
  voiceMissing: string;
  micBlocked: string;
  needInternet: string;
  unsupported: string;
}

const en: Translation = {
  welcome: "Welcome to RideMitram. Your voice ride assistant.",
  chooseLanguage: "Choose your language.",
  languageSet: "Language set to English.",
  dutyStarted: "Duty started. I will tell you when a new ride comes.",
  dutyStopped: "Duty stopped. Goodbye.",
  newRide: (p) => `New ride. ${p.pickup} to ${p.drop}. ${p.km} kilometres. ${p.fare} rupees. Pickup in ${p.eta} minutes. Accept?`,
  detailsReply: (p) => `${p.km} kilometres, ${p.fare} rupees, pickup in ${p.eta} minutes.`,
  accepted: "Ride accepted. Starting navigation to pickup.",
  skipped: "Okay, skipped.",
  noResponse: "No answer, ride skipped.",
  didntCatch: "Didn't catch that. Please say yes or no.",
  confirmAccept: "Sure you want to accept?",
  useButtons: "Please tap the big button.",
  repeatLimit: "Please say accept or skip.",
  confirmStartTrip: "Start the trip?",
  tripStarted: "Trip started.",
  confirmEndTrip: "End the trip?",
  tripEnded: (fare) => `Trip ended. You earned ${fare} rupees.`,
  confirmCall: "Call the customer?",
  calling: "Calling customer (demo).",
  earnings: (total) => `Today you earned ${total} rupees.`,
  confirmCancel: "Cancel this ride?",
  rideCancelled: "Ride cancelled.",
  voiceMissing: "Voice for this language is not installed; captions are shown instead.",
  micBlocked: "Microphone is blocked. Please allow microphone access.",
  needInternet: "Voice needs an internet connection.",
  unsupported: "Please open this page in Chrome on an Android phone or on desktop Chrome.",
};

const hi: Translation = {
  welcome: "RideMitram mein aapka swagat hai. Aapki bolne wali ride sahayak.",
  chooseLanguage: "Apni bhasha chuniye.",
  languageSet: "भाषा हिंदी पर सेट हो गई है।",
  dutyStarted: "ड्यूटी शुरू। नई राइड आते ही बताऊंगा।",
  dutyStopped: "ड्यूटी बंद। फिर मिलेंगे।",
  newRide: (p) => `नई राइड। ${p.pickup} से ${p.drop}। ${p.km} किलोमीटर। ${p.fare} रुपये। पिकअप ${p.eta} मिनट में। स्वीकार करें?`,
  detailsReply: (p) => `${p.km} किलोमीटर, ${p.fare} रुपये, पिकअप ${p.eta} मिनट में।`,
  accepted: "राइड स्वीकार। पिकअप तक नेविगेशन शुरू।",
  skipped: "ठीक है, छोड़ दिया।",
  noResponse: "कोई जवाब नहीं, राइड छोड़ी गई।",
  didntCatch: "समझ नहीं आया। कृपया हाँ या नहीं बोलें।",
  confirmAccept: "क्या आप स्वीकार करना चाहते हैं?",
  useButtons: "कृपया बड़े बटन पर टैप करें।",
  repeatLimit: "कृपया स्वीकार या छोड़ें बोलें।",
  confirmStartTrip: "ट्रिप शुरू करें?",
  tripStarted: "ट्रिप शुरू।",
  confirmEndTrip: "ट्रिप समाप्त करें?",
  tripEnded: (fare) => `ट्रिप समाप्त। आपको ${fare} रुपये मिले।`,
  confirmCall: "कस्टमर को कॉल करें?",
  calling: "कस्टमर को कॉल हो रही है (डेमो)।",
  earnings: (total) => `आज आपने ${total} रुपये कमाए।`,
  confirmCancel: "यह राइड कैंसिल करें?",
  rideCancelled: "राइड कैंसिल।",
  voiceMissing: "इस भाषा की वॉइस इनस्टॉल नहीं है; केवल कैप्शन दिख रहे हैं।",
  micBlocked: "माइक्रोफोन ब्लॉक है। कृपया माइक्रोफोन एक्सेस दें।",
  needInternet: "वॉइस के लिए इंटरनेट कनेक्शन चाहिए।",
  unsupported: "कृपया इस पेज को Chrome में खोलें — Android फोन या डेस्कटॉप Chrome।",
};

// TODO: review by native speaker
const ta: Translation = {
  welcome: "RideMitram-க்கு வரவேற்கிறோம். உங்கள் குரல் ரைடு உதவியாளர்.",
  chooseLanguage: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்.",
  languageSet: "மொழி தமிழ் என அமைக்கப்பட்டது.",
  dutyStarted: "டியூட்டி தொடங்கியது. புதிய ரைடு வந்ததும் சொல்கிறேன்.",
  dutyStopped: "டியூட்டி நிறுத்தப்பட்டது. மீண்டும் சந்திப்போம்.",
  newRide: (p) => `புதிய ரைடு. ${p.pickup} இருந்து ${p.drop}. ${p.km} கிலோமீட்டர். ${p.fare} ரூபாய். ${p.eta} நிமிடத்தில் பிக்அப். ஏற்கவா?`,
  detailsReply: (p) => `${p.km} கிலோமீட்டர், ${p.fare} ரூபாய், ${p.eta} நிமிடத்தில் பிக்அப்.`,
  accepted: "ரைடு ஏற்கப்பட்டது. பிக்அப் வரை வழிகாட்டி தொடங்கியது.",
  skipped: "சரி, தவிர்க்கப்பட்டது.",
  noResponse: "பதில் இல்லை, ரைடு தவிர்க்கப்பட்டது.",
  didntCatch: "புரியவில்லை. ஆமா அல்லது இல்லை என்று சொல்லுங்க.",
  confirmAccept: "நிச்சயமாக ஏற்கணுமா?",
  useButtons: "பெரிய பட்டனைத் தட்டவும்.",
  repeatLimit: "ஆமா அல்லது தவிர் என்று சொல்லுங்க.",
  confirmStartTrip: "ட்ரிப் தொடங்கவா?",
  tripStarted: "ட்ரிப் தொடங்கியது.",
  confirmEndTrip: "ட்ரிப் முடிக்கவா?",
  tripEnded: (fare) => `ட்ரிப் முடிந்தது. நீங்கள் ${fare} ரூபாய் சம்பாதித்தீர்கள்.`,
  confirmCall: "கஸ்டமரை அழைக்கவா?",
  calling: "கஸ்டமரை அழைக்கிறது (டெமோ).",
  earnings: (total) => `இன்று நீங்கள் ${total} ரூபாய் சம்பாதித்தீர்கள்.`,
  confirmCancel: "இந்த ரைடை ரத்து செய்யவா?",
  rideCancelled: "ரைடு ரத்து செய்யப்பட்டது.",
  voiceMissing: "இந்த மொழிக்கான குரல் இல்லை; கேப்ஷன் காட்டப்படுகிறது.",
  micBlocked: "மைக் தடை செய்யப்பட்டுள்ளது. மைக் அனுமதி கொடுக்கவும்.",
  needInternet: "குரலுக்கு இணைய இணைப்பு தேவை.",
  unsupported: "இந்தப் பக்கத்தை Chrome-ல் திறக்கவும் — Android அல்லது டெஸ்க்டாப் Chrome.",
};

// TODO: review by native speaker
const te: Translation = {
  welcome: "RideMitramకి స్వాగతం. మీ వాయిస్ రైడ్ అసిస్టెంట్.",
  chooseLanguage: "మీ భాషను ఎంచుకోండి.",
  languageSet: "భాష తెలుగుకి సెట్ అయింది.",
  dutyStarted: "డ్యూటీ మొదలైంది. కొత్త రైడ్ వస్తే చెబుతాను.",
  dutyStopped: "డ్యూటీ ఆపబడింది. మళ్ళీ కలుదుదాం.",
  newRide: (p) => `కొత్త రైడ్. ${p.pickup} నుండి ${p.drop}. ${p.km} కిలోమీటర్లు. ${p.fare} రూపాయలు. ${p.eta} నిమిషాల్లో పికప్. అంగీకరించాలా?`,
  detailsReply: (p) => `${p.km} కిలోమీటర్లు, ${p.fare} రూపాయలు, ${p.eta} నిమిషాల్లో పికప్.`,
  accepted: "రైడ్ అంగీకరించబడింది. పికప్ వరకు నావిగేషన్ మొదలైంది.",
  skipped: "సరే, దాటవేయబడింది.",
  noResponse: "సమాధానం లేదు, రైడ్ దాటవేయబడింది.",
  didntCatch: "అర్థం కాలేదు. అవును లేదా వద్దు అనండి.",
  confirmAccept: "నిశ్చయంగా అంగీకరించాలా?",
  useButtons: "పెద్ద బటన్ నొక్కండి.",
  repeatLimit: "అంగీకరించు లేదా దాటవేయు అనండి.",
  confirmStartTrip: "ట్రిప్ మొదలుపెట్టాలా?",
  tripStarted: "ట్రిప్ మొదలైంది.",
  confirmEndTrip: "ట్రిప్ ముగించాలా?",
  tripEnded: (fare) => `ట్రిప్ ముగిసింది. మీరు ${fare} రూపాయలు సంపాదించారు.`,
  confirmCall: "కస్టమర్‌కి కాల్ చేయాలా?",
  calling: "కస్టమర్‌కి కాల్ అవుతోంది (డెమో).",
  earnings: (total) => `ఈరోజు మీరు ${total} రూపాయలు సంపాదించారు.`,
  confirmCancel: "ఈ రైడ్ రద్దు చేయాలా?",
  rideCancelled: "రైడ్ రద్దయింది.",
  voiceMissing: "ఈ భాషకు వాయిస్ లేదు; క్యాప్షన్లు చూపబడుతున్నాయి.",
  micBlocked: "మైక్ బ్లాక్ అయింది. మైక్ అనుమతి ఇవ్వండి.",
  needInternet: "వాయిస్‌కి ఇంటర్నెట్ కనెక్షన్ కావాలి.",
  unsupported: "ఈ పేజీని Chromeలో తెరవండి — Android లేదా డెస్క్‌టాప్ Chrome.",
};

// TODO: review by native speaker
const bn: Translation = {
  welcome: "RideMitram-এ স্বাগতম। আপনার ভয়েস রাইড অ্যাসিস্ট্যান্ট।",
  chooseLanguage: "আপনার ভাষা বেছে নিন।",
  languageSet: "ভাষা বাংলায় সেট হয়েছে।",
  dutyStarted: "ডিউটি শুরু। নতুন রাইড এলে বলব।",
  dutyStopped: "ডিউটি বন্ধ। আবার দেখা হবে।",
  newRide: (p) => `নতুন রাইড। ${p.pickup} থেকে ${p.drop}। ${p.km} কিলোমিটার। ${p.fare} টাকা। ${p.eta} মিনিটে পিকআপ। গ্রহণ করবেন?`,
  detailsReply: (p) => `${p.km} কিলোমিটার, ${p.fare} টাকা, ${p.eta} মিনিটে পিকআপ।`,
  accepted: "রাইড গৃহীত। পিকআপ পর্যন্ত নেভিগেশন শুরু।",
  skipped: "ঠিক আছে, বাদ দেওয়া হলো।",
  noResponse: "কোনো উত্তর নেই, রাইড বাদ দেওয়া হলো।",
  didntCatch: "বুঝতে পারিনি। হ্যাঁ বা না বলুন।",
  confirmAccept: "নিশ্চয়ই গ্রহণ করতে চান?",
  useButtons: "বড় বোতামে ট্যাপ করুন।",
  repeatLimit: "গ্রহণ বা বাদ দিন বলুন।",
  confirmStartTrip: "ট্রিপ শুরু করবেন?",
  tripStarted: "ট্রিপ শুরু।",
  confirmEndTrip: "ট্রিপ শেষ করবেন?",
  tripEnded: (fare) => `ট্রিপ শেষ। আপনি ${fare} টাকা পেয়েছেন।`,
  confirmCall: "কাস্টমারকে কল করবেন?",
  calling: "কাস্টমারকে কল হচ্ছে (ডেমো)।",
  earnings: (total) => `আজ আপনি ${total} টাকা আয় করেছেন।`,
  confirmCancel: "এই রাইড বাতিল করবেন?",
  rideCancelled: "রাইড বাতিল।",
  voiceMissing: "এই ভাষার ভয়েস নেই; ক্যাপশন দেখানো হচ্ছে।",
  micBlocked: "মাইক ব্লক করা। মাইক অনুমতি দিন।",
  needInternet: "ভয়েসের জন্য ইন্টারনেট দরকার।",
  unsupported: "এই পেজটি Chrome-এ খুলুন — Android বা ডেস্কটপ Chrome।",
};

// TODO: review by native speaker
const mr: Translation = {
  welcome: "RideMitram मध्ये स्वागत आहे. तुमचा आवाज राइड असिस्टंट.",
  chooseLanguage: "तुमची भाषा निवडा.",
  languageSet: "भाषा मराठीवर सेट झाली आहे.",
  dutyStarted: "ड्युटी सुरू. नवीन राइड आली की सांगतो.",
  dutyStopped: "ड्युटी बंद. पुन्हा भेटूया.",
  newRide: (p) => `नवीन राइड. ${p.pickup} पासून ${p.drop}. ${p.km} किलोमीटर. ${p.fare} रुपये. ${p.eta} मिनिटांत पिकअप. स्वीकारायचे?`,
  detailsReply: (p) => `${p.km} किलोमीटर, ${p.fare} रुपये, ${p.eta} मिनिटांत पिकअप.`,
  accepted: "राइड स्वीकारली. पिकअपपर्यंत नेव्हिगेशन सुरू.",
  skipped: "ठीक आहे, वगळले.",
  noResponse: "कोणतेही उत्तर नाही, राइड वगळली.",
  didntCatch: "समजले नाही. कृपया होय किंवा नाही म्हणा.",
  confirmAccept: "नक्की स्वीकारायचे?",
  useButtons: "कृपया मोठ्या बटणावर टॅप करा.",
  repeatLimit: "कृपया स्वीकार किंवा वगळा म्हणा.",
  confirmStartTrip: "ट्रिप सुरू करायचे?",
  tripStarted: "ट्रिप सुरू.",
  confirmEndTrip: "ट्रिप संपवायचे?",
  tripEnded: (fare) => `ट्रिप संपली. तुम्हाला ${fare} रुपये मिळाले.`,
  confirmCall: "कस्टमरला कॉल करायचे?",
  calling: "कस्टमरला कॉल होत आहे (डेमो).",
  earnings: (total) => `आज तुम्ही ${total} रुपये कमवले.`,
  confirmCancel: "ही राइड रद्द करायची?",
  rideCancelled: "राइड रद्द.",
  voiceMissing: "या भाषेसाठी आवाज नाही; फक्त कॅप्शन दिसत आहेत.",
  micBlocked: "माइक्रोफोन ब्लॉक आहे. कृपया माइक्रोफोन परवानगी द्या.",
  needInternet: "आवाजासाठी इंटरनेट जोडणी हवी.",
  unsupported: "हे पेज Chrome मध्ये उघडा — Android किंवा डेस्कटॉप Chrome.",
};

export const translations: Record<LangCode, Translation> = { en, hi, ta, te, bn, mr };

export function t(lang: LangCode): Translation {
  return translations[lang] ?? translations.en;
}

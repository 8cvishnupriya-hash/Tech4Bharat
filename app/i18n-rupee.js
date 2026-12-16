/* Text for the Rupee Meter working: how the downtime bill is worked out. Missing keys fall back to English. */
(function (root) {
  var I = root.EDGE_I18N;
  if (!I) return;

  Object.assign(I.en, {
    rmHow: "How {amount} is worked out",
    rmFormula: "Downtime bill = hours stopped × lost output per hour + wages paid while idle + breakdown repair + late-delivery penalty",
    rmOutput: "Lost output: {hours} h × {rate} per hour",
    rmWages: "Wages paid while idle: {workers} workers × {days} days × {wage}",
    rmRepair: "Breakdown repair: bearing ₹540 + rush mechanic ₹1,160 + spindle seat rework ₹3,600",
    rmPenalty: "Late-delivery penalty: 5% of a ₹2,16,000 order",
    rmTotal: "If it breaks down",
    rmEarly: "Caught early: part {part} + visit {visit}, fitted in an idle window, no hours lost",
    rmAssume: "Example figures for a 10-person CNC job shop. They are assumptions, not measured. Put in your own numbers below.",
    rmOwnTitle: "Your own downtime bill",
    rmOwnLede: "Fill in what you know. An empty box counts as zero.",
    rmHours: "Hours the machine would stand",
    rmPerHour: "Output lost per hour (₹)",
    rmWorkers: "Workers paid while it stands",
    rmDays: "Days",
    rmWage: "Wage per worker per day (₹)",
    rmBreakdown: "Repair after a breakdown (₹)",
    rmPenaltyIn: "Penalty or lost order (₹)",
    rmMissing: "Enter at least one number.",
    rmCalc: "Work out the bill",
    rmYours: "Your downtime bill: {amount}.",
    rmYoursParts: "Output {output} + wages {wages} + repair {repair} + penalty {penalty}."
  });

  Object.assign(I.hi, {
    rmHow: "{amount} कैसे निकला",
    rmFormula: "डाउनटाइम बिल = बंद घंटे × प्रति घंटा खोया उत्पादन + खाली बैठे मज़दूरों की दिहाड़ी + ख़राबी के बाद मरम्मत + देर से डिलीवरी का जुर्माना",
    rmOutput: "खोया उत्पादन: {hours} घंटे × {rate} प्रति घंटा",
    rmWages: "खाली बैठे मज़दूरों की दिहाड़ी: {workers} मज़दूर × {days} दिन × {wage}",
    rmRepair: "ख़राबी के बाद मरम्मत: बेयरिंग ₹540 + जल्दी बुलाया मिस्त्री ₹1,160 + स्पिंडल सीट रीवर्क ₹3,600",
    rmPenalty: "देर से डिलीवरी का जुर्माना: ₹2,16,000 के ऑर्डर का 5%",
    rmTotal: "अगर मशीन टूट जाए",
    rmEarly: "पहले पकड़ा: पुर्ज़ा {part} + विज़िट {visit}, खाली समय में लगा, कोई घंटा नहीं गया",
    rmAssume: "10 लोगों की CNC जॉब शॉप के उदाहरण आँकड़े। ये अनुमान हैं, मापे नहीं गए। नीचे अपने आँकड़े डालें।",
    rmOwnTitle: "आपका अपना डाउनटाइम बिल",
    rmOwnLede: "जो पता है वह भरें। खाली खाना शून्य गिना जाएगा।",
    rmHours: "मशीन कितने घंटे बंद रहेगी",
    rmPerHour: "प्रति घंटा खोया उत्पादन (₹)",
    rmWorkers: "बंद रहते जिन्हें दिहाड़ी देनी है",
    rmDays: "दिन",
    rmWage: "प्रति मज़दूर प्रति दिन दिहाड़ी (₹)",
    rmBreakdown: "ख़राबी के बाद मरम्मत (₹)",
    rmPenaltyIn: "जुर्माना या खोया ऑर्डर (₹)",
    rmMissing: "कम से कम एक संख्या डालें।",
    rmCalc: "बिल निकालें",
    rmYours: "आपका डाउनटाइम बिल: {amount}।",
    rmYoursParts: "उत्पादन {output} + दिहाड़ी {wages} + मरम्मत {repair} + जुर्माना {penalty}।"
  });

  Object.assign(I.ta, {
    rmHow: "{amount} எப்படி கணக்கிடப்பட்டது",
    rmFormula: "நிறுத்த இழப்பு = நின்ற மணிநேரம் × மணிக்கு இழந்த உற்பத்தி + சும்மா இருக்கும் தொழிலாளர் கூலி + பழுதுக்குப் பின் சீரமைப்பு + தாமத டெலிவரி அபராதம்",
    rmOutput: "இழந்த உற்பத்தி: {hours} மணி × மணிக்கு {rate}",
    rmWages: "சும்மா இருக்கும் நேரக் கூலி: {workers} தொழிலாளர் × {days} நாள் × {wage}",
    rmRepair: "பழுதுக்குப் பின் சீரமைப்பு: பேரிங் ₹540 + அவசர மெக்கானிக் ₹1,160 + ஸ்பிண்டில் சீட் வேலை ₹3,600",
    rmPenalty: "தாமத டெலிவரி அபராதம்: ₹2,16,000 ஆர்டரின் 5%",
    rmTotal: "இயந்திரம் உடைந்தால்",
    rmEarly: "முன்பே கண்டுபிடித்தால்: பாகம் {part} + வருகை {visit}, ஓய்வு நேரத்தில் பொருத்தம், மணிநேர இழப்பு இல்லை",
    rmAssume: "10 பேர் CNC ஜாப் ஷாப்பின் எடுத்துக்காட்டு எண்கள். இவை அனுமானங்கள், அளக்கப்படவில்லை. கீழே உங்கள் எண்களை இடுங்கள்.",
    rmOwnTitle: "உங்கள் சொந்த நிறுத்த இழப்பு",
    rmOwnLede: "தெரிந்ததை நிரப்புங்கள். காலியான பெட்டி பூஜ்யம்.",
    rmHours: "இயந்திரம் நிற்கும் மணிநேரம்",
    rmPerHour: "மணிக்கு இழக்கும் உற்பத்தி (₹)",
    rmWorkers: "நிற்கும்போதும் கூலி பெறும் தொழிலாளர்",
    rmDays: "நாட்கள்",
    rmWage: "ஒருவருக்கு ஒரு நாள் கூலி (₹)",
    rmBreakdown: "பழுதுக்குப் பின் சீரமைப்பு (₹)",
    rmPenaltyIn: "அபராதம் அல்லது இழந்த ஆர்டர் (₹)",
    rmMissing: "குறைந்தது ஒரு எண்ணை இடுங்கள்.",
    rmCalc: "இழப்பைக் கணக்கிடு",
    rmYours: "உங்கள் நிறுத்த இழப்பு: {amount}.",
    rmYoursParts: "உற்பத்தி {output} + கூலி {wages} + சீரமைப்பு {repair} + அபராதம் {penalty}."
  });

  Object.assign(I.te, {
    rmHow: "{amount} ఎలా లెక్కించాం",
    rmFormula: "డౌన్‌టైమ్ బిల్లు = ఆగిన గంటలు × గంటకు కోల్పోయిన ఉత్పత్తి + ఖాళీగా ఉన్న కార్మికుల జీతం + బ్రేక్‌డౌన్ మరమ్మత్తు + ఆలస్య డెలివరీ జరిమానా",
    rmOutput: "కోల్పోయిన ఉత్పత్తి: {hours} గంటలు × గంటకు {rate}",
    rmWages: "ఖాళీగా ఉన్నప్పుడు జీతం: {workers} కార్మికులు × {days} రోజులు × {wage}",
    rmRepair: "బ్రేక్‌డౌన్ మరమ్మత్తు: బేరింగ్ ₹540 + అత్యవసర మెకానిక్ ₹1,160 + స్పిండిల్ సీట్ రీవర్క్ ₹3,600",
    rmPenalty: "ఆలస్య డెలివరీ జరిమానా: ₹2,16,000 ఆర్డర్‌లో 5%",
    rmTotal: "యంత్రం చెడిపోతే",
    rmEarly: "ముందే పట్టుకుంటే: భాగం {part} + విజిట్ {visit}, ఖాళీ సమయంలో అమర్చారు, గంటలు పోలేదు",
    rmAssume: "10 మంది CNC జాబ్ షాప్ ఉదాహరణ సంఖ్యలు. ఇవి అంచనాలు, కొలిచినవి కావు. కింద మీ సంఖ్యలు వేయండి.",
    rmOwnTitle: "మీ సొంత డౌన్‌టైమ్ బిల్లు",
    rmOwnLede: "తెలిసినవి నింపండి. ఖాళీ పెట్టె సున్నాగా లెక్కిస్తాం.",
    rmHours: "యంత్రం ఆగే గంటలు",
    rmPerHour: "గంటకు కోల్పోయే ఉత్పత్తి (₹)",
    rmWorkers: "ఆగినా జీతం ఇవ్వాల్సిన కార్మికులు",
    rmDays: "రోజులు",
    rmWage: "ఒక్కొక్కరికి రోజు జీతం (₹)",
    rmBreakdown: "బ్రేక్‌డౌన్ తర్వాత మరమ్మత్తు (₹)",
    rmPenaltyIn: "జరిమానా లేదా పోయిన ఆర్డర్ (₹)",
    rmMissing: "కనీసం ఒక సంఖ్య వేయండి.",
    rmCalc: "బిల్లు లెక్కించు",
    rmYours: "మీ డౌన్‌టైమ్ బిల్లు: {amount}.",
    rmYoursParts: "ఉత్పత్తి {output} + జీతం {wages} + మరమ్మత్తు {repair} + జరిమానా {penalty}."
  });
})(typeof globalThis !== "undefined" ? globalThis : this);

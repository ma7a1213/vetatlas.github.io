/* =========================================================
   VetAtlas — offline cattle & sheep disease reference
   Plain JavaScript. All disease content lives in data.json.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- Saved preferences ---------- */
  const PREF = {
    get(key, fallback) {
      try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* private mode */ }
    },
    sessionGet(key, fallback) {
      try { return sessionStorage.getItem(key) ?? fallback; } catch { return fallback; }
    },
    sessionSet(key, value) {
      try { sessionStorage.setItem(key, value); } catch { /* private mode */ }
    }
  };

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = PREF.get('vetatlas.theme', prefersDark ? 'dark' : 'light');
  document.documentElement.dataset.theme = initialTheme === 'dark' ? 'dark' : 'light';

  /* ---------- Administrator session ---------- */
  const AUTH = { user: '' };
  /* ---------- Interface translations ---------- */
  const STRINGS = {
    en: {
      uiJournalDirectory: "Explore the disease encyclopedia",
      uiJournalTools: "Clinical study tools",
      uiJournalAll: "View all articles",
      uiJournalSpecies: "Browse by species",
      uiJournalPromise: "Clear, practical, evidence-informed veterinary knowledge.",
      uiJournalIntro: "A field journal for the health of companion, farm and poultry animals.",
      uiJournalTitle: "VetAtlas — Veterinary Disease Encyclopedia",
      uiBrandAboutTitle: "About VetAtlas",
      uiBrandAboutScope: "VetAtlas is a free educational veterinary reference for students and veterinary professionals. Browse dogs, cats, cattle, sheep and poultry, with clinical signs, diagnosis, differential diagnosis, treatment, prevention, prognosis and cited references.",
      uiBrandAboutLanguage: "The guide supports English, Sorani Kurdish and Arabic; clinical translations are shown when available and the original English is clearly labeled otherwise. Use the disease comparison, symptom checker and printable study sheets for learning, not as a substitute for veterinary examination.",
      uiStaticServer: "Open this site through a static web server, such as Vercel, Netlify, or GitHub Pages.",
      uiDiseaseDeleteFailed: "Disease deletion failed.",
      uiDiseaseDeleted: "Disease deleted.",
      uiAnimalDeleteFailed: "Animal deletion failed.",
      uiAnimalDeleted: "Animal deleted.",
      uiDeleteAnimalConfirm: "Delete {name} and all its diseases?",
      uiDeleteDiseaseConfirm: "Delete {name}?",
      uiDeleteDisease: "Delete disease",
      uiBreadcrumb: "Breadcrumb navigation",
      siteTitle: 'VetAtlas — Veterinary Disease Guide',
      navDirectory: 'Disease directory',
      askAI: 'Ask AI',
      feedbackInbox: 'Disease feedback', feedbackUnavailable: 'Feedback is temporarily unavailable.',
      navAI: 'AI Assistant', aiSettings: 'AI Settings', aiUnavailable: 'The AI assistant is currently unavailable.',
      skipLink: 'Skip to content',
      eduStrip: 'For education only. Consult a licensed veterinarian.',
      brandTagline: "Veterinary Disease Encyclopedia",
      navHome: 'Home', navCattle: 'Cattle', navSheep: 'Sheep', navCompare: 'Compare', navChecker: 'Symptom checker', navAdd: 'Add disease',
      language: 'Language', themeToggle: 'Toggle dark mode', themeDark: 'Use dark mode', themeLight: 'Use light mode',
      menuOpen: 'Open menu', menuClose: 'Close menu', loading: 'Loading the field guide…',
      footerAlertTitle: 'A field companion, not a diagnosis',
      footerAlertBody: 'Disease signs overlap and treatments depend on local rules, drug availability and the individual animal. Always involve a licensed veterinarian before treating, moving or culling animals. In a notifiable-disease emergency, contact the relevant veterinary authority.',
      footerTagline: 'Clear, practical disease information for better animal care.',
      retry: 'Try again', backHome: 'Back to home',
      catalogConflict: 'This entry changed after you opened it. Reload before trying again.',
      deleteAction: 'Delete',

      heroEyebrow: 'A field-ready veterinary reference',
      heroTitle: 'Veterinary disease guide',
      heroLede: "A clear, practical disease guide for veterinary students, farmers and field workers, from first signs to prevention.",
      heroSearchLabel: 'Search the field guide',
      heroSearchPlaceholder: 'Search diseases or symptoms…',
      heroQuickLabel: 'Try a search:',
      heroQuickFever: 'fever', heroQuickMastitis: 'mastitis', heroQuickBloat: 'bloat',
      statDiseases: 'disease entries', statSpecies: 'species covered', statLanguages: 'languages',
      browseEyebrow: 'Browse the reference', browseTitle: 'Choose your animal',
      browseLead: 'Every entry gives you the causative agent, signs, diagnosis, post-mortem findings, treatment, prevention, meat-safety status and reporting information.',
      cattleDesc: 'From milk fever and mastitis to tick-borne disease, calf scours and notifiable emergencies.',
      sheepDesc: 'From foot rot and fly strike to pregnancy toxaemia, PPR and other flock-threatening diseases.',
      conditionsCount: '{count} conditions', exploreCattle: 'Explore cattle diseases', exploreSheep: 'Explore sheep diseases',
      featuresEyebrow: 'Practical tools', featuresTitle: 'Go beyond a list', featuresLead: 'Search by symptom, compare two conditions side by side, or start with the signs in front of you.',
      compareFeatureTitle: 'Compare diseases', compareFeatureDesc: "Compare signs, causes and care for two conditions, including across species.",
      checkerFeatureTitle: 'Symptom checker', checkerFeatureDesc: 'Tick the signs you see to explore possible diseases. Educational only — never a diagnosis.',
      guideFeatureDesc: 'Browse an alphabetical list of diseases grouped by animal.',
      ctaEyebrow: 'Start with what you see', ctaTitle: 'Not sure where to begin?',
      ctaBody: 'Use the educational symptom checker to explore possible conditions, then open a full disease entry and confirm with a veterinarian.',
      ctaButton: 'Open the symptom checker',
      searchMatches: '{count} matches', searchNoResults: 'No diseases match that search. Try a different name or symptom.',
      searchResultsLabel: 'Search results',

      cattleListTitle: 'Cattle diseases', sheepListTitle: 'Sheep diseases',
      cattleListIntro: 'Browse cattle conditions by name, type, body system and severity. Search with English, Kurdish or Arabic disease names and symptom terms.',
      sheepListIntro: 'Browse sheep conditions by name, type, body system and severity. Search with English, Kurdish or Arabic disease names and symptom terms.',
      searchDiseases: 'Search by disease or symptom', searchPlaceholder: 'e.g. mastitis, fever, lameness…',
      typeFilter: 'Disease type', systemFilter: 'Body system', severityFilter: 'Severity',
      allTypes: 'All types', allSystems: 'All systems', allSeverities: 'All severities',
      sortBy: 'Sort by', sortAz: 'Name A–Z', sortZa: 'Name Z–A',
      clearAllFilters: 'Clear all filters', filterResults: 'Filter results',
      showingCount: '{visible} of {total} conditions', activeFilters: 'Active filters',
      typeShort: 'Type', systemShort: 'System', severityShort: 'Severity', searchShort: 'Search',
      noDiseasesTitle: 'No conditions match these filters',
      noDiseasesBody: 'Try a broader search, remove a filter, or check the spelling of the disease or symptom.',
      resetFilters: 'Reset filters',
      compareShort: 'Compare', comparedShort: 'In comparison',
      viewDetails: 'View full entry', zoonoticShort: 'Zoonotic', reportableShort: 'Reportable',
      animalCattle: 'Cattle', animalSheep: 'Sheep',
      removeFilter: 'Remove filter {name}',

      backToCattle: 'All cattle diseases', backToSheep: 'All sheep diseases',
      quickFacts: 'At a glance', causativeAgent: 'Causative agent', affectedAnimals: 'Affected animals & age group',
      bodySystems: 'Body systems', diseaseType: 'Disease type', severityLabel: 'Severity',
      zoonoticRisk: 'Zoonotic risk', meatSafety: 'Meat safe to eat after inspection', meatSafetyShort: 'Meat safety', meatInspection: 'Depends on inspection', reportingStatus: 'Notifiable / reportable', yes: 'Yes', no: 'No',
      reportable: 'Reportable', notUsuallyReportable: 'Not usually reportable',
      symptomsHeading: 'Symptoms to look for', diagnosisHeading: 'Diagnosis', treatmentHeading: 'Treatment',
      preventionHeading: 'Prevention & vaccination', aliasesLabel: 'Also known as',
      postMortemHeading: 'Post-mortem examination',
      postMortemNote: 'Necropsy findings support but do not replace laboratory testing. Use protective equipment and follow local rules; never open a suspected anthrax carcass.',
      addToCompare: 'Add to comparison', inComparison: 'In comparison',
      reportAlert: 'Notifiable / reportable disease. Do not move animals or samples. Contact your veterinary authority immediately.',
      fieldSafetyTitle: 'Field safety', fieldSafetyBody: 'Wear clean gloves and wash hands after handling sick animals, birth fluids or carcasses. Keep children, pregnant women and immunosuppressed people away from high-risk material.',
      languageContentNote: 'Clinical sections without a current translation are identified as original English. Veterinary source names and scientific aliases may remain in their original language.',
      updatedNote: "See the cited sources for publication dates.",
      animalLabel: 'Animal',

      compareTitle: 'Compare two diseases', compareIntro: 'Select two conditions to see their causes, signs, post-mortem findings, meat safety, treatment and prevention side by side.',
      firstDisease: 'First disease', secondDisease: 'Second disease', chooseDisease: 'Choose a disease…',
      swapSides: 'Swap sides', comparePromptTitle: 'Choose two diseases to begin',
      comparePromptBody: "Choose two diseases to compare. You can select diseases from different species.",
      compareDisclaimer: 'This comparison is for education only. It does not replace a clinical examination, local veterinary advice or official disease reporting rules.',
      sharedSigns: 'Signs shared by both diseases', noSharedSigns: 'No matching symptom tags in this reference.',
      compareClear: 'Clear comparison', sameDisease: 'Please choose two different diseases.',
      overviewLabel: 'Overview', diagnosisLabel: 'Diagnosis', treatmentLabel: 'Treatment', preventionLabel: 'Prevention',
      fullEntry: 'Open full entry',

      checkerTitle: 'Symptom checker', checkerIntro: 'Educational exploration only. Tick the signs you can see and we will show diseases that list those signs. Always confirm with a veterinarian.',
      checkerWarning: 'Do not use this tool to decide treatment, to delay calling a veterinarian, or as a diagnosis. Many diseases share signs and some are emergencies.',
      animalScope: 'Animal', allAnimals: 'All', selectSignsTitle: 'Tick the signs you see',
      selectSignsHint: 'Choose one or more signs. The possible-disease list updates immediately.',
      clearSymptoms: 'Clear signs', signsSelected: '{count} selected',
      possibleResults: 'Possible diseases', possibleResultsHint: 'Ranked by how many of your chosen signs they share. This is not a diagnosis.',
      checkerPlaceholderTitle: 'Start with the signs', checkerPlaceholderBody: 'Tick at least one symptom to see possible conditions. Use the animal filter to narrow the reference.',
      matchLabel: '{percent}% sign match', signsMatched: '{matched} of {selected} chosen signs',
      showAllResults: 'Show all {count} matches', showFewerResults: 'Show fewer matches',
      noMatchTitle: 'No matching conditions', noMatchBody: 'No reference entry lists every combination. Try removing one sign or choosing a different animal.',
      clearAndStart: 'Clear all signs', groupGeneral: 'General signs',
      checkerDisclaimer: 'For education only. Consult a licensed veterinarian. In an emergency — severe breathing difficulty, sudden death, severe bloat or suspected anthrax — seek immediate veterinary help.',

      addEyebrow: 'Contribute to the reference',
      addTitle: 'Add a disease entry',
      addIntro: "Fill in the fields below to create a new entry. The live catalog is saved through Supabase and changes become available to visitors.",
      addServerChecking: 'Checking Supabase…',
      addServerOk: 'Connected to Supabase. Disease changes are shared with all visitors.',
      addServerDown: 'Supabase is unavailable. Editing is disabled.',
      cloudFallbackNotice: 'Showing the offline catalog. Newer articles and photos are not available until the live catalog connects.',
      cloudPhotoError: 'This photo could not load.', cloudRetry: 'Try again',
      addSectionBasics: 'Basics',
      addSectionClinical: 'Clinical details',
      addSectionSafety: 'Safety & reporting',
      addSectionPhoto: 'Photo',
      addNameEn: 'Name (English)', addNameKu: 'Name (Kurdish)', addNameAr: 'Name (Arabic)',
      addSummaryEn: 'Summary (English)', addSummaryKu: 'Summary (Kurdish)', addSummaryAr: 'Summary (Arabic)',
      addAliases: 'Also known as', addAliasesHint: 'Separate names with commas.',
      addAnimal: 'Animal', addAnimalNew: 'Add animal', addAnimalEn: 'Animal name (English)', addAnimalKu: 'Animal name (Kurdish)', addAnimalAr: 'Animal name (Arabic)', addAnimalSave: 'Add animal', addAnimalSaved: 'Animal added.', addType: 'Disease type', addSeverity: 'Severity',
      addSystems: 'Body systems', addSystemsHint: 'Choose every body system the disease affects.',
      addCausative: 'Causative agent', addAffected: 'Affected animals & age group',
      addSymptoms: 'Symptoms', addSymptomsHint: 'One sign per line.',
      addSymptomTags: 'Symptom checker tags', addSymptomTagsHint: 'Choose the signs used by the symptom checker.',
      addTagFilter: 'Filter signs…', addTagsSelected: '{count} selected',
      addDiagnosis: 'Diagnosis', addPostMortem: 'Post-mortem examination', addTreatment: 'Treatment', addPrevention: 'Prevention & vaccination',
      addZoonotic: 'Zoonotic risk', addZoonoticNote: 'Zoonotic note',
      addNotifiable: 'Notifiable / reportable', addNotifiableNote: 'Reporting note',
      addMeatSafe: 'Meat safe after inspection', addMeatNote: 'Meat-safety note',
      addImage: 'Photo', addImageHint: 'JPG, PNG, WebP or GIF, up to 5 MB. Optional.',
      addImageChoose: 'Choose a photo', addImageRemove: 'Remove photo',
      addImageAlt: 'Photo description (alt text)', addImageAltHint: 'Describe what the photo shows, for screen readers.',
      addRequiredNote: 'Fields marked * are required.',
      addSubmit: 'Save disease entry', addSaving: 'Saving…',
      addCancel: 'Cancel', addSuccess: 'Disease entry saved.',
      addError: 'The entry could not be saved.',
      addErrorValidation: 'Check the marked fields and try again.',
      addNeedSystems: 'Choose at least one body system.',
      addNeedSymptoms: 'Add at least one symptom.',
      addNeedTags: 'Choose at least one symptom-checker tag.',
      addNeedMeat: 'Choose whether the meat is safe after inspection.',
      photoCreditHeading: 'Verified photo attribution', photoCreditSource: 'Source URL or DOI', photoCreditTitle: 'Photo or article title (optional)', photoCreditAuthor: 'Verified photographer or credit author', photoCreditLicense: 'Verified reuse license or rights statement', photoCreditLicenseURL: 'License or rights URL (HTTPS)', photoCreditChanges: 'Changes made to the photo (optional)', photoCreditGraphic: 'Graphic clinical image (click to reveal)', photoCreditHint: 'Enter verified source, author, license and license URL together; leave blank if unverified. A new photo clears previous attribution. Never guess rights or author.', photoCreditInvalid: 'Photo attribution requires an image and valid source, author, license and license URL together. Correct the fields or leave them blank.',
      addImageTooLarge: 'The photo is larger than 5 MB.',
      addImageDimensions: 'Resize the photo to 40 megapixels or less before uploading.',
      addImageBadType: 'Use a JPG, PNG, WebP or GIF image.',
      addServerRequired: 'Connect to Supabase and sign in as an administrator to edit the catalog.',
      addChoose: 'Choose…',
      addNoTags: 'No signs match that filter.',
      addFieldRequired: '{field} is required.',

      navAccount: 'Sign in', navAccountAdmin: 'Account',
      loginEyebrow: 'Administrator access',
      loginTitle: 'Sign in to manage diseases',
      adminEmail: 'Email',
      loginIntro: 'Only the administrator can add or edit disease entries. The rest of the reference stays open to everyone.',
      loginUser: "Email address", loginPassword: 'Password',
      loginSubmit: 'Sign in', loginSaving: 'Signing in…',
      loginEmpty: 'Enter your administrator email address and password.',
      loginEmailFormat: 'Enter your full administrator email address, including the @ and domain.',
      loginError: 'Sign-in failed. Check your connection and try again.',
      loginInvalid: 'Sign in with an account that has administrator access.',
      loginLocked: 'Too many failed attempts. Wait a minute and try again.',
      loginNote: 'Use the email address of your VetAtlas administrator account in Supabase.',
      loginNeeded: 'Sign in as the administrator to add or edit diseases.',
      loginWelcome: 'Signed in as administrator.',
      loginSignOut: 'Sign out', loginSignedOut: 'Signed out.',
      accountTitle: 'Administrator account',
      accountSignedIn: 'Signed in as',
      accountBody: 'You can add new disease entries and edit any existing entry, including its photo.',
      authExpired: 'Your session expired. Sign in again to continue.',
      editDisease: 'Edit disease',
      editTitle: 'Edit disease entry',
      editEyebrow: 'Administrator edit',
      editIntro: 'Update any field, replace or remove the photo, then save. The entry keeps its ID and links.',
      editSubmit: 'Save changes', editSaving: 'Saving…',
      editSuccess: 'Disease entry updated.',
      addCurrentPhoto: 'Current photo',

      comparison: 'Comparison', compareNow: 'Compare now', clear: 'Clear',
      compareTrayPrompt: 'Select up to two diseases to compare.',
      toastAdded: 'Added to comparison', toastRemoved: 'Removed from comparison',
      toastMax: 'You can compare two diseases at a time. Remove one first.',
      toastNeedTwo: 'Choose two diseases to compare.', toastSame: 'Choose two different diseases.',
      toastCleared: 'Comparison cleared.', toastNoFile: 'That file could not be loaded.',
      invalidData: 'This does not look like a valid VetAtlas data file.',

      errorTitle: 'The field guide could not load',
      errorBody: 'data.json could not be read. If you opened index.html directly from disk, your browser may block local JSON for security.',
      errorServer: 'Host this folder on any static web server, then reload the page.',
      errorChoose: 'Choose data.json below to load the guide directly:',
      chooseDataFile: 'Choose data.json',
      notFoundTitle: 'That page is not in the field guide',
      notFoundBody: 'The link may be old or mistyped. Return home or browse the disease library.',
      notFoundBack: 'Return home'
    },
    ku: {
      catList: "کتێبخانەی نەخۆشییەکانی پشیلە",
      dogList: "کتێبخانەی نەخۆشییەکانی سەگ",
      uiJournalDirectory: "ئینسایکڵۆپیدیای نەخۆشییەکان ببینە",
      uiJournalTools: "ئامرازەکانی خوێندنی کلینیکی",
      uiJournalAll: "هەموو بابەتەکان ببینە",
      uiJournalSpecies: "گەڕان بەپێی جۆری ئاژەڵ",
      uiJournalPromise: "زانیاریی پزیشکی ئاژەڵان، ڕوون و کرداری و پشتبەستوو بە بەڵگە.",
      uiJournalIntro: "گۆڤارێکی مەیدانی بۆ تەندروستی ئاژەڵە ماڵییەکان، ئاژەڵانی کێڵگە و باڵندە ماڵییەکان.",
      uiJournalTitle: "VetAtlas — ئینسایکڵۆپیدیای نەخۆشییە ئاژەڵییەکان",
      uiBrandAboutTitle: "دەربارەی VetAtlas",
      uiBrandAboutScope: "VetAtlas سەرچاوەیەکی فێرکاریی خۆڕایی پزیشکی ئاژەڵانە بۆ خوێندکاران و پزیشکانی ئاژەڵان. نەخۆشییەکانی سەگ، پشیلە، مانگا، مەڕ و باڵندەی ماڵی بخوێنەوە، لەگەڵ نیشانە کلینیکییەکان، دەستنیشانکردن، دەستنیشانکردنی جیاکەرەوە، چارەسەر، خۆپاراستن، پێشبینیی ئەنجام و سەرچاوەکان.",
      uiBrandAboutLanguage: "ڕێنماییەکە بە ئینگلیزی، کوردیی سۆرانی و عەرەبی بەردەستە؛ وەرگێڕانی کلینیکی ئەگەر ئامادە بێت نیشان دەدرێت، ئەگەر نا دەقی ڕەسەنی ئینگلیزی بە ڕوونی دیاری دەکرێت. بەراوردی نەخۆشی، پشکنینی نیشانە و پەڕەی چاپکراوی خوێندن بۆ فێربوون بەکاربهێنە، نەک وەک جێگرەوەی پشکنینی ڤێتەرینەری.",
      uiStaticServer: "ئەم ماڵپەڕە بە سێرڤەری وێبی ستاتیکی بکەرەوە، وەک Vercel، Netlify یان GitHub Pages.",
      uiDiseaseDeleteFailed: "سڕینەوەی نەخۆشییەکە سەرکەوتوو نەبوو.",
      uiDiseaseDeleted: "نەخۆشییەکە سڕایەوە.",
      uiAnimalDeleteFailed: "سڕینەوەی ئاژەڵەکە سەرکەوتوو نەبوو.",
      uiAnimalDeleted: "ئاژەڵەکە سڕایەوە.",
      uiDeleteAnimalConfirm: "دەتەوێت {name} و هەموو نەخۆشییەکانی بسڕیتەوە؟",
      uiDeleteDiseaseConfirm: "دەتەوێت {name} بسڕیتەوە؟",
      uiDeleteDisease: "سڕینەوەی نەخۆشی",
      uiBreadcrumb: "ڕێڕەوی گەشتکردن",
      loading: "ڕێنماییەکە بار دەکرێت…",
      siteTitle: "VetAtlas — ڕێنمایی نەخۆشییە ئاژەڵییەکان",
      navDirectory: 'فەرهەنگی نەخۆشییەکان',
      askAI: 'لە AI بپرسە',
      feedbackInbox: 'ڕاپۆرتەکانی نەخۆشی', feedbackUnavailable: 'بەشی ڕاپۆرت ئێستا بەردەست نییە.',
      navAI: 'یاریدەدەری ژیری دەستکرد', aiSettings: 'ڕێکخستنەکانی ژیری دەستکرد', aiUnavailable: 'یاریدەدەر ئێستا بەردەست نییە.',
      skipLink: 'بازدان بۆ ناوەڕۆک',
      eduStrip: 'تەنها بۆ فێربوون. پرسیار لە ڤێتەرینەرێکی مۆڵەتدار بکە.',
      brandTagline: "ئینسایکڵۆپیدیای نەخۆشییە ئاژەڵییەکان",
      navHome: 'سەرەتا', navCattle: 'مانگا', navSheep: 'مەڕ', navCompare: 'بەراورد', navChecker: 'پشکنینی نیشانە', navAdd: 'زیادکردنی نەخۆشی',
      language: 'زمان', themeToggle: 'گۆڕینی ڕووکار', themeDark: 'دۆخی تاریک بەکاربهێنە', themeLight: 'دۆخی ڕووناک بەکاربهێنە',
      menuOpen: "لیستەکە بکەرەوە", menuClose: "لیستەکە دابخە",
      footerAlertTitle: "ڕێنمایی مەیدانییە، نەک دەستنیشانکردن",
      footerAlertBody: "نیشانەکانی نەخۆشی لە یەک دەچن و چارەسەر بەپێی یاسای ناوچە، بەردەستبوونی دەرمان و بارودۆخی ئاژەڵ دەگۆڕێت. پێش چارەسەر، گواستنەوە یان لەنێوبردنی ئاژەڵ هەمیشە ڕاوێژ بە پزیشکی ئاژەڵانی مۆڵەتپێدراو بکە. لە حاڵەتی پەلەی نەخۆشییەک کە پێویستە ڕابگەیەنرێت، دەستبەجێ پەیوەندی بە دەسەڵاتی پزیشکی ئاژەڵان بکە.",
      footerTagline: 'زانیاری نەخۆشی ڕوون و کرداری بۆ چاودێری باشتر.',
      retry: 'دووبارە هەوڵبدە', backHome: 'گەڕانەوە بۆ سەرەتا',
      heroEyebrow: 'سەرچاوەیەکی ڤێتەرینەری بۆ مەیدان',
      heroTitle: 'ڕێنمایی نەخۆشییە ئاژەڵییەکان',
      heroLede: "ڕێنماییەکی ڕوون و کرداری بۆ خوێندکارانی پزیشکی ئاژەڵان، جوتیاران و کارکەرانی مەیدان؛ لە نیشانە سەرەتاییەکانەوە تا پێشگیری.",
      heroSearchLabel: 'گەڕان لە ڕێنماییەکە',
      heroSearchPlaceholder: 'ناوی نەخۆشی، نیشانە یان ئازارێک بنووسە…',
      heroQuickLabel: 'بەم شێوەیەش تاقیبکەرەوە:',
      heroQuickFever: 'تا', heroQuickMastitis: 'هەوکردنی مەمک', heroQuickBloat: 'ئاوسانی سک',
      statDiseases: 'تۆمار', statSpecies: 'جۆری ئاژەڵ', statLanguages: 'زمان',
      browseEyebrow: 'سەرچاوەکە بگەڕێ', browseTitle: 'ئاژەڵەکەت هەڵبژێرە',
      browseLead: 'هەر تۆمارێک هۆکار، نیشانە، دەستنیشانکردن، دۆزینەوەی دوای مردن، چارەسەر، خۆپارێزی، دۆخی سەلامەتی گۆشت و زانیاری ڕاپۆرتکردنت پێدەدات.',
      cattleDesc: 'لە تبای شیر و هەوکردنی مەمکەوە تا نەخۆشی مێش، سکچوونی گوێرە و حاڵەتە فریاکەوتنەکان.',
      sheepDesc: 'لە نەخۆشی پێ و هێرشی مێشەوە تا تۆکسیمی دووگیانی، PPR و نەخۆشییەکانی دیکەی مەترسیدار بۆ ڕەو.',
      conditionsCount: '{count} حاڵەت', exploreCattle: 'نەخۆشییەکانی مانگا ببینە', exploreSheep: 'نەخۆشییەکانی مەڕ ببینە',
      featuresEyebrow: 'ئامرازی کرداری', featuresTitle: 'زیاتر لە لیست', featuresLead: 'بە نیشانە بگەڕێ، دوو نەخۆشی بەراورد بکە، یان لە نیشانەکانی بەرچاوت دەست پێبکە.',
      compareFeatureTitle: 'بەراوردکردنی نەخۆشی', compareFeatureDesc: "نیشانە، هۆکار و چاودێری دوو نەخۆشی بەراورد بکە، تەنانەت لە دوو جۆری جیاوازی ئاژەڵدا.",
      checkerFeatureTitle: 'پشکنینی نیشانە', checkerFeatureDesc: "ئەو نیشانانەی دەیبینیت هەڵبژێرە بۆ دۆزینەوەی نەخۆشییە ئەگەرییەکان. تەنها بۆ فێربوونە، نەک دەستنیشانکردنی نەخۆشی.",
      guideFeatureDesc: 'لیستی نەخۆشییەکان بە ڕیزی پیتەکان و بەپێی جۆری ئاژەڵ ببینە.',
      ctaEyebrow: 'لەوەوە دەست پێبکە کە دەیبینیت', ctaTitle: 'نازانیت لە کوێوە دەست پێبکەیت؟',
      ctaBody: 'پشکنینی نیشانە بەکاربهێنە بۆ گەڕان بەدوای حاڵەتەکان، پاشان تۆمارێکی تەواو بکەرەوە و لەگەڵ ڤێتەرینەر دڵنیابەرەوە.',
      ctaButton: 'پشکنینی نیشانە بکەرەوە',
      searchMatches: '{count} ئەنجام', searchNoResults: 'هیچ نەخۆشییەک نەدۆزرایەوە. ناوێک یان نیشانەیەکی دیکە تاقیبکەرەوە.',
      searchResultsLabel: 'ئەنجامەکانی گەڕان',
      cattleListTitle: 'نەخۆشییەکانی مانگا', sheepListTitle: 'نەخۆشییەکانی مەڕ',
      cattleListIntro: 'حاڵەتەکانی مانگا بەپێی ناو، جۆر، سیستەمی لەش و توندی بگەڕێ. بە ناوی ئینگلیزی، کوردی یان عەرەبی و نیشانەکان بگەڕێ.',
      sheepListIntro: 'حاڵەتەکانی مەڕ بەپێی ناو، جۆر، سیستەمی لەش و توندی بگەڕێ. بە ناوی ئینگلیزی، کوردی یان عەرەبی و نیشانەکان بگەڕێ.',
      searchDiseases: 'بە نەخۆشی یان نیشانە بگەڕێ', searchPlaceholder: 'بۆ نموونە: هەوکردنی مەمک، تا، لەنگبوون…',
      typeFilter: 'جۆری نەخۆشی', systemFilter: 'سیستەمی لەش', severityFilter: 'توندی',
      allTypes: 'هەموو جۆرەکان', allSystems: 'هەموو سیستەمەکان', allSeverities: 'هەموو ئاستەکان',
      sortBy: 'ڕیزکردن', sortAz: 'ناو A–Z', sortZa: 'ناو Z–A',
      clearAllFilters: 'سڕینەوەی فلتەرەکان', filterResults: 'فلتەرکردنی ئەنجامەکان',
      showingCount: '{visible} لە {total} حاڵەت', activeFilters: 'فلتەرە چالاکەکان',
      typeShort: 'جۆر', systemShort: 'سیستەم', severityShort: 'توندی', searchShort: 'گەڕان',
      noDiseasesTitle: 'هیچ حاڵەتێک لەگەڵ ئەم فلتەرانە ناگونجێت',
      noDiseasesBody: 'گەڕانێکی فراوانتر تاقیبکەرەوە، فلتەرێک لابەرە، یان ڕێنووسی نەخۆشی یان نیشانەکە بپشکنە.',
      resetFilters: 'ڕێکخستنەوەی فلتەرەکان', compareShort: 'بەراورد', comparedShort: 'لە بەراورددا',
      viewDetails: 'تۆمارەکە ببینە', zoonoticShort: "دەگوازرێتەوە بۆ مرۆڤ", reportableShort: "ڕاگەیاندنی پێویست",
      animalCattle: 'مانگا', animalSheep: 'مەڕ', removeFilter: 'لابردنی فلتەری {name}',
      backToCattle: 'هەموو نەخۆشییەکانی مانگا', backToSheep: 'هەموو نەخۆشییەکانی مەڕ',
      quickFacts: 'بە کورتی', causativeAgent: 'هۆکاری نەخۆشی', affectedAnimals: 'ئاژەڵ و تەمەنی تووشبوو',
      bodySystems: 'سیستەمەکانی لەش', diseaseType: 'جۆری نەخۆشی', severityLabel: 'توندی',
      zoonoticRisk: "مەترسیی گواستنەوە بۆ مرۆڤ", meatSafety: 'سەلامەتی گۆشت بۆ خواردن دوای پشکنین', meatSafetyShort: 'سەلامەتی گۆشت', meatInspection: 'بە پشکنین بەستراوە', reportingStatus: "دۆخی ڕاگەیاندن", yes: 'بەڵێ', no: 'نەخێر',
      reportable: "پێویستە ڕابگەیەنرێت", notUsuallyReportable: "بە گشتی ڕاگەیاندنی پێویست نییە",
      symptomsHeading: "نیشانە کلینیکییەکان", diagnosisHeading: "دەستنیشانکردنی نەخۆشی", treatmentHeading: 'چارەسەر',
      preventionHeading: 'خۆپارێزی و پێدانی ڤاکسین', aliasesLabel: 'بە ناوەکانی دیکەش ناسراوە',
      postMortemHeading: 'پشکنینی دوای مردن',
      postMortemNote: 'دۆزینەوەکانی پشکنینی دوای مردن پشتگیری دەستنیشانکردن دەکەن بەڵام جێگەی تاقیکردنەوەی تاقیگە ناگرنەوە. کەرەستەی پاراستن بەکاربهێنە و یاساکانی ناوچە پەیڕەو بکە؛ هەرگیز تەرمێکی گومانلەسەر بە ئەنتراکس مەکەرەوە.',
      addToCompare: 'زیادکردن بۆ بەراورد', inComparison: 'لە بەراورددا',
      reportAlert: "ئەم نەخۆشییە پێویستە ڕابگەیەنرێت. ئاژەڵ یان نموونە مەگوازەوە. دەستبەجێ پەیوەندی بە دەسەڵاتی پزیشکی ئاژەڵان بکە.",
      fieldSafetyTitle: 'سەلامەتی مەیدان', fieldSafetyBody: 'دەستکێشی پاک بپۆشە و دوای دەستلەکارکێشانەوە لە ئاژەڵی نەخۆش، شلەکانی منداڵبوون یان تەرم دەست بشۆ. منداڵان و ژنانی دووگیان و کەسانی نەخۆش لە مادەی مەترسیدار دوور بهێڵەرەوە.',
      languageContentNote: 'بەشە کلینیکییە بێ وەرگێڕانی نوێ بە دەقی ڕەسەنی ئینگلیزی دیاری کراون. ناوی سەرچاوە و ناوە زانستییەکان لەوانەیە بە زمانی خۆیان بمێننەوە.',
      updatedNote: "بۆ بەرواری بڵاوکردنەوە سەرچاوە ئاماژەپێکراوەکان ببینە.", animalLabel: 'ئاژەڵ',
      compareTitle: 'بەراوردکردنی دوو نەخۆشی', compareIntro: 'دوو حاڵەت هەڵبژێرە بۆ بینینی هۆکار، نیشانە، دۆزینەوەی دوای مردن، سەلامەتی گۆشت، چارەسەر و خۆپارێزی بە شێوەیەکی بەراورد.',
      firstDisease: 'نەخۆشی یەکەم', secondDisease: 'نەخۆشی دووەم', chooseDisease: 'نەخۆشییەک هەڵبژێرە…',
      swapSides: 'جێگۆڕینی لایەکان', comparePromptTitle: 'دوو نەخۆشی هەڵبژێرە بۆ دەستپێکردن',
      comparePromptBody: "دوو نەخۆشی هەڵبژێرە بۆ بەراوردکردن. دەتوانیت نەخۆشیی دوو جۆری جیاوازی ئاژەڵیش بەراورد بکەیت.",
      compareDisclaimer: 'ئەم بەراوردە تەنها بۆ فێربوونە. جێگەی پشکنینی کلینیکی، ڕێنمایی ڤێتەرینەری ناوچە یان یاساکانی ڕاپۆرتکردن ناگرێتەوە.',
      sharedSigns: 'نیشانەکانی هاوبەش', noSharedSigns: 'هیچ نیشانەیەکی هاوبەش نییە.',
      compareClear: 'سڕینەوەی بەراورد', sameDisease: 'تکایە دوو نەخۆشی جیاواز هەڵبژێرە.',
      overviewLabel: 'کورتە', diagnosisLabel: 'دەستنیشانکردن', treatmentLabel: 'چارەسەر', preventionLabel: 'خۆپارێزی',
      fullEntry: 'تۆمارە تەواوەکە بکەرەوە',
      checkerTitle: 'پشکنینی نیشانە', checkerIntro: 'تەنها بۆ فێربوون. ئەو نیشانانەی دەیبینیت هەڵبژێرە، ئێمە نەخۆشییەکانی پەیوەندیدار پیشان دەدەین. هەمیشە لەگەڵ ڤێتەرینەر دڵنیابەرەوە.',
      checkerWarning: 'ئەم ئامرازە بۆ بڕیاردان لە چارەسەر، دواکردنی پەیوەندیکردن بە ڤێتەرینەر یان دەستنیشانکردن بەکارمەهێنە. زۆر نەخۆشی نیشانەی هاوبەشيان هەیە.',
      animalScope: 'ئاژەڵ', allAnimals: 'هەموو', selectSignsTitle: 'نیشانەکانی بەرچاوت هەڵبژێرە',
      selectSignsHint: 'یەک یان زیاتر نیشانە هەڵبژێرە. لیستی نەخۆشییە گەرمەکان دەستبەجێ نوێ دەبێتەوە.',
      clearSymptoms: 'سڕینەوەی نیشانەکان', signsSelected: '{count} هەڵبژێردراو',
      possibleResults: 'نەخۆشییە گەرمەکان', possibleResultsHint: 'بەپێی ئەوەی چەند نیشانەی هاوبەش هەیە ڕیزکراون. ئەمە دەستنیشانکردن نییە.',
      checkerPlaceholderTitle: 'لە نیشانەکانەوە دەست پێبکە', checkerPlaceholderBody: 'لانیکەم یەک نیشانە هەڵبژێرە بۆ بینینی حاڵەتەکان. فلتەری ئاژەڵ بەکاربهێنە بۆ تەسککردنەوە.',
      matchLabel: 'لێکچوونی {percent}٪', signsMatched: '{matched} لە {selected} نیشانەی هەڵبژێردراو',
      showAllResults: 'هەموو {count} ئەنجام پیشان بدە', showFewerResults: 'کەمتر پیشان بدە',
      noMatchTitle: 'هیچ حاڵەتێکی گونجاو نییە', noMatchBody: 'هیچ تۆمارێک هەموو نیشانەکان پێکەوە ناگرێتەوە. نیشانەیەک لابەرە یان ئاژەڵێکی دیکە هەڵبژێرە.',
      clearAndStart: 'هەموو نیشانەکان بسڕەوە', groupGeneral: 'نیشانە گشتییەکان',
      checkerDisclaimer: 'تەنها بۆ فێربوون. پرسیار لە ڤێتەرینەرێکی مۆڵەتدار بکە. لە حاڵەتی فریاکەوتن — سەختێی هەناسەدان، مردنی لەناکاو، ئاوسانی توند یان گومانی ئەنتراکس — دەستبەجێ یارمەتی ڤێتەرینەری بەدەستبهێنە.',

      addEyebrow: 'بەشداریکردن لە ڕێنماییەکە',
      addTitle: 'زیادکردنی تۆمارێکی نەخۆشی',
      addIntro: "خانەکانی خوارەوە پڕ بکەرەوە بۆ دروستکردنی تۆمارێکی نوێ. تۆمارەکە لە ڕێگەی Supabase پاشەکەوت دەکرێت و گۆڕانکارییەکان بۆ سەردانکەران بەردەست دەبن.",
      addServerChecking: 'پشکنینی Supabase…',
      addServerOk: 'پەیوەندی بە Supabase هەیە. گۆڕانکارییەکان بۆ هەمووان دەردەکەون.',
      addServerDown: 'Supabase بەردەست نییە. دەستکاری ناچالاکە.',
      cloudFallbackNotice: 'لیستی پاشەکەوت نیشان دەدرێت. پەڕە و وێنە نوێکان دوای پەیوەندی بە لیستی ڕاستەوخۆ دەردەکەون.',
      cloudPhotoError: 'وێنەکە بار نەبوو.', cloudRetry: 'دووبارە هەوڵ بدە',
      addSectionBasics: 'زانیاری بنەڕەتی',
      addSectionClinical: 'وردەکاری کلینیکی',
      addSectionSafety: 'سەلامەتی و ڕاپۆرتکردن',
      addSectionPhoto: 'وێنە',
      addNameEn: 'ناو (ئینگلیزی)', addNameKu: 'ناو (کوردی)', addNameAr: 'ناو (عەرەبی)',
      addSummaryEn: 'پوختە (ئینگلیزی)', addSummaryKu: 'پوختە (کوردی)', addSummaryAr: 'پوختە (عەرەبی)',
      addAliases: 'ناوەکانی تر', addAliasesHint: 'ناوەکان بە کۆما جیاکەرەوە.',
      addAnimal: 'ئاژەڵ', addAnimalNew: 'زیادکردنی ئاژەڵ', addAnimalEn: 'ناوی ئاژەڵ (ئینگلیزی)', addAnimalKu: 'ناوی ئاژەڵ (کوردی)', addAnimalAr: 'ناوی ئاژەڵ (عەرەبی)', addAnimalSave: 'زیادکردنی ئاژەڵ', addAnimalSaved: 'ئاژەڵ زیادکرا.', addType: 'جۆری نەخۆشی', addSeverity: 'ئاستی مەترسی',
      addSystems: 'کۆئەندامەکانی لەش', addSystemsHint: 'هەموو ئەو کۆئەندامانە هەڵبژێرە کە نەخۆشیەکە کاریگەری لێدەکات.',
      addCausative: 'هۆکاری نەخۆشی', addAffected: 'ئاژەڵە تووشبووەکان و تەمەن',
      addSymptoms: 'نیشانەکان', addSymptomsHint: 'هەر نیشانەیەک لە دێرێکی نوێ.',
      addSymptomTags: 'تاگەکانی پشکنینی نیشانە', addSymptomTagsHint: 'ئەو نیشانانە هەڵبژێرە کە پشکنینی نیشانە بەکاریدەهێنێت.',
      addTagFilter: 'فلتەری نیشانەکان…', addTagsSelected: '{count} هەڵبژێردراو',
      addDiagnosis: 'دەستنیشانکردن', addPostMortem: 'پشکنینی دوای مردن', addTreatment: 'چارەسەر', addPrevention: 'خۆپارێزی و ڤاکسین',
      addZoonotic: "مەترسیی گواستنەوە بۆ مرۆڤ", addZoonoticNote: "تێبینی مەترسیی گواستنەوە بۆ مرۆڤ",
      addNotifiable: "پێویستە ڕابگەیەنرێت", addNotifiableNote: 'تێبینی ڕاپۆرتکردن',
      addMeatSafe: 'سەلامەتی گۆشت دوای پشکنین', addMeatNote: 'تێبینی سەلامەتی گۆشت',
      addImage: 'وێنە', addImageHint: 'JPG، PNG، WebP یان GIF، تا ٥ مێگابایت. ئارەزوومەندانە.',
      addImageChoose: 'وێنەیەک هەڵبژێرە', addImageRemove: 'وێنە لابەرە',
      addImageAlt: 'وەسفی وێنە (دەقی جێگرەوە)', addImageAltHint: 'وەسفی بکە چی لە وێنەکەدا دەبینرێت، بۆ خوێنەرەکانی شاشە.',
      addRequiredNote: 'خانەکانی نیشانەکراو بە * پێویستن.',
      addSubmit: 'پاشەکەوتکردنی تۆمار', addSaving: 'پاشەکەوت دەکرێت…',
      addCancel: 'پاشگەزبوونەوە', addSuccess: 'تۆماری نەخۆشی پاشەکەوت کرا.',
      addError: 'نەتوانرا تۆمارەکە پاشەکەوت بکرێت.',
      addErrorValidation: 'خانە نیشانکراوەکان بپشکنە و دووبارە هەوڵبدە.',
      addNeedSystems: 'لانیکەم یەک کۆئەندام هەڵبژێرە.',
      addNeedSymptoms: 'لانیکەم یەک نیشانە زیاد بکە.',
      addNeedTags: 'لانیکەم یەک تاگی پشکنینی نیشانە هەڵبژێرە.',
      addNeedMeat: 'هەڵبژێرە ئایا گۆشت دوای پشکنین سەلامەتە.',
      photoCreditHeading: 'سەرچاوە و مافی وێنەی پشتڕاستکراوە', photoCreditSource: 'بەستەری سەرچاوە یان DOI', photoCreditTitle: 'ناونیشانی وێنە یان وتار (ئارەزوومەندانە)', photoCreditAuthor: 'وێنەگر یان خاوەنی مافی پشتڕاستکراوە', photoCreditLicense: 'مۆڵەتی بەکارهێنانەوە یان ڕاگەیاندنی ماف', photoCreditLicenseURL: 'بەستەری مۆڵەت یان ماف (HTTPS)', photoCreditChanges: 'گۆڕانکارییەکانی وێنە (ئارەزوومەندانە)', photoCreditGraphic: 'وێنەی کلینیکی ناخۆش (کلیک بۆ بینین)', photoCreditHint: 'سەرچاوە، خاوەنی ماف، مۆڵەت و بەستەرەکەی بە پشتڕاستی پڕبکەرەوە؛ ئەگەر دڵنیا نیت بەتاڵی بهێڵەوە. وێنەی نوێ سەرچاوەکانی پێشوو پاک دەکاتەوە. ماف و ناو مەخەمڵێنە.', photoCreditInvalid: 'بۆ سەرچاوەی وێنە پێویستە وێنە، سەرچاوەی دروست، خاوەنی ماف، مۆڵەت و بەستەرەکەی هەبێت. خانەکان ڕاست بکەرەوە یان بەتاڵیان بهێڵەوە.',
      addImageTooLarge: 'وێنەکە لە ٥ مێگابایت گەورەترە.',
      addImageDimensions: 'قەبارەی وێنەکە کەم بکەرەوە بۆ ٤٠ مێگاپیکسڵ یان کەمتر.',
      addImageBadType: 'وێنەی JPG، PNG، WebP یان GIF بەکاربهێنە.',
      addServerRequired: 'بۆ دەستکاری، پەیوەندی بە Supabase بکە و وەک بەڕێوەبەر بچۆ ژوورەوە.',
      addChoose: 'هەڵبژێرە…',
      addNoTags: 'هیچ نیشانەیەک لەگەڵ ئەم فلتەرە ناگونجێت.',
      addFieldRequired: '{field} پێویستە.',

      navAccount: 'چوونەژوورەوە', navAccountAdmin: 'هەژمار',
      loginEyebrow: 'دەستگەیشتنی بەڕێوەبەر',
      loginTitle: 'بچۆ ژوورەوە بۆ بەڕێوەبردنی نەخۆشیەکان',
      adminEmail: 'ئیمەیڵ',
      loginIntro: 'تەنها بەڕێوەبەر دەتوانێت تۆماری نەخۆشی زیاد بکات یان دەستکاری بکات. باقی ڕێنماییەکە بۆ هەمووان کراوەیە.',
      loginUser: "ناونیشانی ئیمەیڵ", loginPassword: "وشەی نهێنی",
      loginSubmit: 'چوونەژوورەوە', loginSaving: 'دەچێتە ژوورەوە…',
      loginEmpty: 'ئیمەیڵ و وشەی نهێنیی بەڕێوەبەر بنووسە.',
      loginEmailFormat: 'ناونیشانی تەواوی ئیمەیڵی بەڕێوەبەر بنووسە، لەگەڵ @ و دۆمەینەکە.',
      loginError: 'چوونەژوورەوە سەرکەوتوو نەبوو. پەیوەندیی ئینتەرنێتەکەت بپشکنە و دووبارە هەوڵ بدەوە.',
      loginInvalid: 'بە هەژمارێک بچۆ ژوورەوە کە دەسەڵاتی بەڕێوەبەری هەیە.',
      catalogConflict: 'ئەم تۆمارە گۆڕاوە. پەڕەکە نوێ بکەرەوە و دووبارە هەوڵ بدە.',
      deleteAction: 'سڕینەوە',
      loginLocked: 'هەوڵی زۆر شکستخواردوو. خولەکێک چاوەڕوان بە و دووبارە هەوڵبدە.',
      loginNote: 'ناونیشانی ئیمەیڵی هەژماری بەڕێوەبەری VetAtlas لە Supabase بەکاربهێنە.',
      loginNeeded: 'بۆ زیادکردن یان دەستکاریکردنی نەخۆشی، وەک بەڕێوەبەر بچۆ ژوورەوە.',
      loginWelcome: 'وەک بەڕێوەبەر چوویتە ژوورەوە.',
      loginSignOut: 'چوونەدەرەوە', loginSignedOut: 'چوویتە دەرەوە.',
      accountTitle: 'هەژماری بەڕێوەبەر',
      accountSignedIn: 'چوویتە ژوورەوە وەک',
      accountBody: 'دەتوانیت تۆماری نوێی نەخۆشی زیاد بکەیت و هەر تۆمارێکی هەبوو دەستکاری بکەیت، لەگەڵ وێنەکەی.',
      authExpired: 'دانیشتنەکەت بەسەرچوو. بۆ بەردەوامبوون دووبارە بچۆ ژوورەوە.',
      editDisease: 'دەستکاریکردنی نەخۆشی',
      editTitle: 'دەستکاریکردنی تۆماری نەخۆشی',
      editEyebrow: 'دەستکاری بەڕێوەبەر',
      editIntro: 'هەر خانەیەک نوێ بکەرەوە، وێنەکە بگۆڕە یان لابەرە، پاشان پاشەکەوت بکە. تۆمارەکە ناسنامە و بەستەرەکانی خۆی دەپارێزێت.',
      editSubmit: 'پاشەکەوتکردنی گۆڕانکاریەکان',
      editSaving: 'پاشەکەوت دەکرێت…',
      editSuccess: 'تۆماری نەخۆشی نوێکرایەوە.',
      addCurrentPhoto: 'وێنەی ئێستا',
      comparison: 'بەراورد', compareNow: 'بەراورد بکە', clear: 'سڕینەوە',
      compareTrayPrompt: 'تا دوو نەخۆشی هەڵبژێرە بۆ بەراورد.',
      toastAdded: 'زیادکرا بۆ بەراورد', toastRemoved: 'لە بەراورد لابردرا',
      toastMax: 'تەنها دوو نەخۆشی دەتوانیت بەراورد بکەیت. یەکێک لابەرە.',
      toastNeedTwo: 'دوو نەخۆشی هەڵبژێرە بۆ بەراورد.', toastSame: 'دوو نەخۆشی جیاواز هەڵبژێرە.',
      toastCleared: 'بەراورد سڕایەوە.', toastNoFile: 'نەتوانرا ئەو فایلە بخوێنرێتەوە.',
      invalidData: 'ئەمە فایلێکی زانیاری دروستی VetAtlas نییە.',
      errorTitle: 'ڕێنماییەکە نەتوانرا بارکرێت',
      errorBody: 'نەتوانرا data.json بخوێنرێتەوە. ئەگەر index.html ڕاستەوخۆ لە دیسکەوە کردووەتەوە، ڕەنگە وێبگەڕەکەت فایلی JSONی ناوخۆیی بەهۆی پاراستنەوە بلۆک بکات.',
      errorServer: 'ئەم فۆڵدەرە لەسەر هەر سێرڤەرێکی ستاتیک بڵاو بکەرەوە، پاشان لاپەڕەکە نوێ بکەرەوە.',
      errorChoose: 'data.json لە خوارەوە هەڵبژێرە بۆ کردنەوەی ڕێنماییەکە بە ڕاستەوخۆ:',
      chooseDataFile: 'data.json هەڵبژێرە',
      notFoundTitle: 'ئەم لاپەڕە لە ڕێنماییەکەدا نییە',
      notFoundBody: "لەوانەیە بەستەرەکە کۆن یان هەڵە بێت. بگەڕێوە بۆ سەرەتا یان کتێبخانەی نەخۆشییەکان ببینە.",
      notFoundBack: 'گەڕانەوە بۆ سەرەتا'
    },
    ar: {
      catList: "مكتبة أمراض القطط",
      dogList: "مكتبة أمراض الكلاب",
      uiJournalDirectory: "استكشف موسوعة الأمراض",
      uiJournalTools: "أدوات الدراسة السريرية",
      uiJournalAll: "عرض جميع المقالات",
      uiJournalSpecies: "تصفّح حسب نوع الحيوان",
      uiJournalPromise: "معرفة بيطرية واضحة وعملية مبنية على الأدلة.",
      uiJournalIntro: "مجلة ميدانية لصحة الحيوانات الأليفة وحيوانات المزرعة والدواجن.",
      uiJournalTitle: "VetAtlas — موسوعة الأمراض البيطرية",
      uiBrandAboutTitle: "نبذة عن VetAtlas",
      uiBrandAboutScope: "VetAtlas مرجع بيطري تعليمي مجاني لطلاب الطب البيطري والأطباء البيطريين. تصفح أمراض الكلاب والقطط والأبقار والأغنام والدواجن، مع العلامات السريرية والتشخيص والتشخيص التفريقي والعلاج والوقاية والمآل والمراجع العلمية.",
      uiBrandAboutLanguage: "يدعم الدليل الإنجليزية والكردية السورانية والعربية، وتظهر الترجمات السريرية عند توفرها مع تمييز النص الإنجليزي الأصلي بوضوح عند عدم توفرها. استخدم مقارنة الأمراض وفاحص الأعراض وأوراق الدراسة القابلة للطباعة للتعلم، وليس بديلاً عن الفحص البيطري.",
      uiStaticServer: "افتح هذا الموقع عبر خادم ويب ثابت، مثل Vercel أو Netlify أو GitHub Pages.",
      uiDiseaseDeleteFailed: "تعذّر حذف المرض.",
      uiDiseaseDeleted: "تم حذف المرض.",
      uiAnimalDeleteFailed: "تعذّر حذف الحيوان.",
      uiAnimalDeleted: "تم حذف الحيوان.",
      uiDeleteAnimalConfirm: "هل تريد حذف {name} وجميع أمراضه؟",
      uiDeleteDiseaseConfirm: "هل تريد حذف {name}؟",
      uiDeleteDisease: "حذف المرض",
      uiBreadcrumb: "مسار التنقل",
      loading: "جارٍ تحميل الدليل…",
      siteTitle: "VetAtlas — دليل الأمراض البيطرية",
      navDirectory: 'دليل الأمراض',
      askAI: 'اسأل الذكاء الاصطناعي',
      feedbackInbox: 'بلاغات الأمراض', feedbackUnavailable: 'البلاغات غير متاحة مؤقتًا.',
      navAI: 'مساعد الذكاء الاصطناعي', aiSettings: 'إعدادات الذكاء الاصطناعي', aiUnavailable: 'المساعد غير متاح حاليًا.',
      skipLink: 'تخطَّ إلى المحتوى',
      eduStrip: 'للتعليم فقط. استشر طبيباً بيطرياً مرخّصاً.',
      brandTagline: "موسوعة الأمراض البيطرية",
      navHome: 'الرئيسية', navCattle: 'الأبقار', navSheep: 'الأغنام', navCompare: 'مقارنة', navChecker: 'فاحص الأعراض', navAdd: 'إضافة مرض',
      language: 'اللغة', themeToggle: 'تبديل المظهر', themeDark: 'استخدام الوضع الداكن', themeLight: 'استخدام الوضع الفاتح',
      menuOpen: 'فتح القائمة', menuClose: 'إغلاق القائمة',
      footerAlertTitle: 'رفيق ميداني، وليس تشخيصاً',
      footerAlertBody: 'تتشابه علامات الأمراض، وتعتمد المعالجة على القوانين المحلية وتوافر الأدوية وحالة الحيوان. استشر طبيباً بيطرياً مرخّصاً دائماً قبل العلاج أو النقل أو الإعدام. في حال الاشتباه بمرض يجب الإبلاغ عنه، اتصل بالجهة البيطرية المختصة فوراً.',
      footerTagline: 'معلومات مرضية واضحة وعملية لرعاية أفضل للحيوانات.',
      retry: 'إعادة المحاولة', backHome: 'العودة إلى الرئيسية',
      heroEyebrow: 'مرجع بيطري جاهز للميدان',
      heroTitle: 'دليل الأمراض البيطرية',
      heroLede: "دليل واضح وعملي لطلاب الطب البيطري والمزارعين والعاملين في الميدان، من العلامات الأولى إلى الوقاية.",
      heroSearchLabel: 'ابحث في الدليل',
      heroSearchPlaceholder: 'ابحث عن مرض أو علامة أو عرض…',
      heroQuickLabel: 'جرّب البحث:',
      heroQuickFever: 'حمى', heroQuickMastitis: 'التهاب الضرع', heroQuickBloat: 'انتفاخ الكرش',
      statDiseases: 'مدخلات مرضية', statSpecies: 'نوع حيوان', statLanguages: 'لغات',
      browseEyebrow: 'تصفح المرجع', browseTitle: 'اختر حيوانك',
      browseLead: 'يقدم كل مدخل العامل المسبب والعلامات والتشخيص ونتائج فحص ما بعد الوفاة والعلاج والوقاية وحالة سلامة اللحم ومعلومات الإبلاغ.',
      cattleDesc: 'من حمى الحليب والتهاب الضرع إلى أمراض القراد وإسهال العجول والحالات الطارئة الواجب الإبلاغ عنها.',
      sheepDesc: 'من تعفن القدم وإصابة الذباب إلى تسمم الحمل وطاعون المجترات الصغيرة وأمراض القطيع الخطيرة.',
      conditionsCount: '{count} حالة', exploreCattle: 'استكشف أمراض الأبقار', exploreSheep: 'استكشف أمراض الأغنام',
      featuresEyebrow: 'أدوات عملية', featuresTitle: 'أكثر من مجرد قائمة', featuresLead: 'ابحث حسب العلامة، وقارن مرضين جنباً إلى جنب، أو ابدأ من العلامات التي تراها.',
      compareFeatureTitle: 'مقارنة الأمراض', compareFeatureDesc: "قارن علامات مرضين وأسبابهما والرعاية اللازمة لهما، حتى بين أنواع مختلفة من الحيوانات.",
      checkerFeatureTitle: 'فاحص الأعراض', checkerFeatureDesc: 'حدد العلامات التي تراها لاستكشاف أمراض محتملة. للتعليم فقط — وليس تشخيصاً.',
      guideFeatureDesc: 'تصفّح قائمة الأمراض مرتبة أبجديًا ومقسّمة حسب الحيوان.',
      ctaEyebrow: 'ابدأ مما تراه', ctaTitle: 'لست متأكداً من أين تبدأ؟',
      ctaBody: 'استخدم فاحص الأعراض التعليمي لاستكشاف الحالات المحتملة، ثم افتح مدخلاً كاملاً وتأكد مع الطبيب البيطري.',
      ctaButton: 'افتح فاحص الأعراض',
      searchMatches: '{count} نتيجة', searchNoResults: 'لا توجد أمراض تطابق هذا البحث. جرّب اسماً أو علامة أخرى.',
      searchResultsLabel: 'نتائج البحث',
      cattleListTitle: 'أمراض الأبقار', sheepListTitle: 'أمراض الأغنام',
      cattleListIntro: 'تصفح حالات الأبقار حسب الاسم والنوع والجهاز والخطورة. ابحث بالأسماء أو العلامات بالإنجليزية أو الكردية أو العربية.',
      sheepListIntro: 'تصفح حالات الأغنام حسب الاسم والنوع والجهاز والخطورة. ابحث بالأسماء أو العلامات بالإنجليزية أو الكردية أو العربية.',
      searchDiseases: 'ابحث بالمرض أو العلامة', searchPlaceholder: 'مثال: التهاب الضرع، حمى، عرج…',
      typeFilter: 'نوع المرض', systemFilter: 'جهاز الجسم', severityFilter: 'الخطورة',
      allTypes: 'كل الأنواع', allSystems: 'كل الأجهزة', allSeverities: 'كل المستويات',
      sortBy: 'ترتيب', sortAz: 'الاسم أ–ي', sortZa: 'الاسم ي–أ',
      clearAllFilters: 'مسح كل عوامل التصفية', filterResults: 'تصفية النتائج',
      showingCount: '{visible} من {total} حالة', activeFilters: 'عوامل التصفية النشطة',
      typeShort: 'النوع', systemShort: 'الجهاز', severityShort: 'الخطورة', searchShort: 'بحث',
      noDiseasesTitle: 'لا توجد حالات مطابقة',
      noDiseasesBody: 'جرّب بحثاً أوسع أو احذف عامل تصفية أو تحقق من تهجئة المرض أو العلامة.',
      resetFilters: 'إعادة ضبط التصفية', compareShort: 'مقارنة', comparedShort: 'في المقارنة',
      viewDetails: 'عرض المدخل كاملاً', zoonoticShort: "قابل للانتقال إلى الإنسان", reportableShort: 'واجب الإبلاغ',
      animalCattle: 'الأبقار', animalSheep: 'الأغنام', removeFilter: 'إزالة عامل التصفية {name}',
      backToCattle: 'كل أمراض الأبقار', backToSheep: 'كل أمراض الأغنام',
      quickFacts: 'نظرة سريعة', causativeAgent: 'العامل المسبب', affectedAnimals: 'الحيوانات والفئة العمرية المصابة',
      bodySystems: 'أجهزة الجسم', diseaseType: 'نوع المرض', severityLabel: 'الخطورة',
      zoonoticRisk: "خطر الانتقال إلى الإنسان", meatSafety: 'سلامة اللحم للأكل بعد الفحص', meatSafetyShort: 'سلامة اللحم', meatInspection: 'يتوقف على نتيجة الفحص', reportingStatus: 'الإبلاغ / الإشعار', yes: 'نعم', no: 'لا',
      reportable: 'واجب الإبلاغ', notUsuallyReportable: 'لا يُبلَّغ عنه عادةً',
      symptomsHeading: "العلامات السريرية والأعراض", diagnosisHeading: 'التشخيص', treatmentHeading: 'العلاج',
      preventionHeading: 'الوقاية والتطعيم', aliasesLabel: 'يُعرف أيضاً بـ',
      postMortemHeading: 'فحص ما بعد الوفاة',
      postMortemNote: 'تدعم نتائج فحص ما بعد الوفاة التشخيص لكنها لا تغني عن الفحوص المخبرية. استخدم معدات الحماية واتبع القواعد المحلية؛ لا تفتح جثة يُشتبه في إصابتها بالجمرة الخبيثة.',
      addToCompare: 'أضف إلى المقارنة', inComparison: 'في المقارنة',
      reportAlert: 'مرض واجب الإبلاغ. لا تنقل الحيوانات أو العينات. اتصل بالجهة البيطرية المختصة فوراً.',
      fieldSafetyTitle: 'سلامة الميدان', fieldSafetyBody: 'ارتدِ قفازات نظيفة واغسل يديك بعد التعامل مع الحيوانات المريضة أو سوائل الولادة أو الجثث. أبعِد الأطفال والحوامل ومضعفي المناعة عن المواد عالية الخطورة.',
      languageContentNote: 'تُميّز الأقسام السريرية التي لا تتوفر لها ترجمة حديثة بأنها النص الإنجليزي الأصلي. وقد تبقى أسماء المصادر والمصطلحات العلمية بلغتها الأصلية.',
      updatedNote: "راجع المراجع المذكورة للاطلاع على تواريخ النشر.", animalLabel: 'الحيوان',
      compareTitle: 'قارن بين مرضين', compareIntro: 'اختر حالتين لعرض الأسباب والعلامات ونتائج فحص ما بعد الوفاة وسلامة اللحم والعلاج والوقاية جنباً إلى جنب.',
      firstDisease: 'المرض الأول', secondDisease: 'المرض الثاني', chooseDisease: 'اختر مرضاً…',
      swapSides: 'تبديل الجانبين', comparePromptTitle: 'اختر مرضين للبدء',
      comparePromptBody: "اختر مرضين للمقارنة. ويمكنك اختيار مرضين من نوعين مختلفين من الحيوانات.",
      compareDisclaimer: 'هذه المقارنة للتعليم فقط. لا تغني عن الفحص السريري أو المشورة البيطرية المحلية أو قواعد الإبلاغ الرسمية.',
      sharedSigns: 'علامات مشتركة بين المرضين', noSharedSigns: 'لا توجد علامات مشتركة في هذا المرجع.',
      compareClear: 'مسح المقارنة', sameDisease: 'يرجى اختيار مرضين مختلفين.',
      overviewLabel: 'نظرة عامة', diagnosisLabel: 'التشخيص', treatmentLabel: 'العلاج', preventionLabel: 'الوقاية',
      fullEntry: 'فتح المدخل الكامل',
      checkerTitle: 'فاحص الأعراض', checkerIntro: 'للاستكشاف التعليمي فقط. حدد العلامات التي تراها وسنعرض الأمراض التي تذكرها. تأكد دائماً مع الطبيب البيطري.',
      checkerWarning: 'لا تستخدم هذه الأداة لاتخاذ قرار علاج أو لتأخير الاتصال بالطبيب البيطري أو كتشخيص. تتشارك أمراض كثيرة العلامات، وبعضها حالات طارئة.',
      animalScope: 'الحيوان', allAnimals: 'الكل', selectSignsTitle: 'حدد العلامات التي تراها',
      selectSignsHint: 'اختر علامة أو أكثر. تتحدث قائمة الأمراض المحتملة فوراً.',
      clearSymptoms: 'مسح العلامات', signsSelected: '{count} محدد',
      possibleResults: 'أمراض محتملة', possibleResultsHint: 'مرتبة حسب عدد العلامات المختارة المشتركة. هذا ليس تشخيصاً.',
      checkerPlaceholderTitle: 'ابدأ من العلامات', checkerPlaceholderBody: 'حدد عرضاً واحداً على الأقل لرؤية الحالات المحتملة. استخدم مرشح الحيوان لتضييق المرجع.',
      matchLabel: 'تطابق العلامات {percent}٪', signsMatched: '{matched} من {selected} علامة مختارة',
      showAllResults: 'عرض كل النتائج ({count})', showFewerResults: 'عرض نتائج أقل',
      noMatchTitle: 'لا توجد حالات مطابقة', noMatchBody: 'لا يوجد مدخل يجمع كل هذه العلامات. جرّب إزالة علامة أو اختيار حيوان آخر.',
      clearAndStart: 'مسح كل العلامات', groupGeneral: 'علامات عامة',
      checkerDisclaimer: 'للتعليم فقط. استشر طبيباً بيطرياً مرخّصاً. في الحالات الطارئة — صعوبة تنفس شديدة أو موت مفاجئ أو انتفاخ شديد أو اشتباه بالجمرة الخبيثة — اطلب المساعدة البيطرية فوراً.',

      addEyebrow: 'ساهم في المرجع',
      addTitle: 'إضافة مدخل مرض جديد',
      addIntro: "املأ الحقول التالية لإنشاء سجل جديد. يُحفظ السجل في قاعدة البيانات عبر Supabase وتصبح التغييرات متاحة للزوار.",
      addServerChecking: 'جارٍ التحقق من Supabase…',
      addServerOk: 'تم الاتصال بـ Supabase. تظهر التغييرات لجميع الزوار.',
      addServerDown: 'Supabase غير متاح. التعديل معطّل.',
      cloudFallbackNotice: 'يُعرض الدليل غير المتصل. تظهر المقالات والصور الأحدث عند الاتصال بالدليل المباشر.',
      cloudPhotoError: 'تعذر تحميل الصورة.', cloudRetry: 'أعد المحاولة',
      addSectionBasics: 'الأساسيات',
      addSectionClinical: 'التفاصيل السريرية',
      addSectionSafety: 'السلامة والإبلاغ',
      addSectionPhoto: 'صورة',
      addNameEn: 'الاسم (الإنجليزية)', addNameKu: 'الاسم (الكردية)', addNameAr: 'الاسم (العربية)',
      addSummaryEn: 'الملخص (الإنجليزية)', addSummaryKu: 'الملخص (الكردية)', addSummaryAr: 'الملخص (العربية)',
      addAliases: 'أسماء أخرى', addAliasesHint: 'افصل الأسماء بفواصل.',
      addAnimal: 'الحيوان', addAnimalNew: 'إضافة حيوان', addAnimalEn: 'اسم الحيوان (الإنجليزية)', addAnimalKu: 'اسم الحيوان (الكردية)', addAnimalAr: 'اسم الحيوان (العربية)', addAnimalSave: 'إضافة الحيوان', addAnimalSaved: 'تمت إضافة الحيوان.', addType: 'نوع المرض', addSeverity: 'الخطورة',
      addSystems: 'أجهزة الجسم', addSystemsHint: 'اختر كل جهاز يتأثر بالمرض.',
      addCausative: 'العامل المسبب', addAffected: 'الحيوانات المصابة والفئة العمرية',
      addSymptoms: 'العلامات', addSymptomsHint: 'علامة واحدة في كل سطر.',
      addSymptomTags: 'وسوم فاحص الأعراض', addSymptomTagsHint: 'اختر العلامات التي يستخدمها فاحص الأعراض.',
      addTagFilter: 'تصفية العلامات…', addTagsSelected: '{count} محدد',
      addDiagnosis: 'التشخيص', addPostMortem: 'فحص ما بعد الوفاة', addTreatment: 'العلاج', addPrevention: 'الوقاية والتحصين',
      addZoonotic: "خطر الانتقال إلى الإنسان", addZoonoticNote: "ملاحظة حول خطر الانتقال إلى الإنسان",
      addNotifiable: 'واجب الإبلاغ', addNotifiableNote: 'ملاحظة الإبلاغ',
      addMeatSafe: 'سلامة اللحم بعد الفحص', addMeatNote: 'ملاحظة سلامة اللحم',
      addImage: 'صورة', addImageHint: 'JPG أو PNG أو WebP أو GIF، حتى 5 ميغابايت. اختياري.',
      addImageChoose: 'اختر صورة', addImageRemove: 'إزالة الصورة',
      addImageAlt: 'وصف الصورة (نص بديل)', addImageAltHint: 'صف ما تظهره الصورة لقارئات الشاشة.',
      addRequiredNote: 'الحقول المعلّمة بـ * مطلوبة.',
      addSubmit: 'حفظ مدخل المرض', addSaving: 'جارٍ الحفظ…',
      addCancel: 'إلغاء', addSuccess: 'تم حفظ مدخل المرض.',
      addError: 'تعذر حفظ المدخل.',
      addErrorValidation: 'تحقق من الحقول المعلّمة وحاول مرة أخرى.',
      addNeedSystems: 'اختر جهازاً واحداً على الأقل.',
      addNeedSymptoms: 'أضف علامة واحدة على الأقل.',
      addNeedTags: 'اختر وسماً واحداً على الأقل لفاحص الأعراض.',
      addNeedMeat: 'اختر ما إذا كان اللحم سليماً بعد الفحص.',
      photoCreditHeading: 'نسبة الصورة الموثّقة', photoCreditSource: 'رابط المصدر أو DOI', photoCreditTitle: 'عنوان الصورة أو المقال (اختياري)', photoCreditAuthor: 'المصوّر أو صاحب النسبة الموثّق', photoCreditLicense: 'ترخيص إعادة الاستخدام أو بيان الحقوق الموثّق', photoCreditLicenseURL: 'رابط الترخيص أو الحقوق (HTTPS)', photoCreditChanges: 'التعديلات على الصورة (اختياري)', photoCreditGraphic: 'صورة سريرية صادمة (انقر لإظهارها)', photoCreditHint: 'أدخل المصدر والمؤلف والترخيص ورابطه الموثّقة معًا؛ اتركها فارغة عند عدم التحقق. اختيار صورة جديدة يمحو النسبة السابقة. لا تخمّن الحقوق أو المؤلف.', photoCreditInvalid: 'تتطلب نسبة الصورة صورة موجودة ومصدرًا صحيحًا ومؤلفًا وترخيصًا ورابط الترخيص معًا. صحّح الحقول أو اتركها فارغة.',
      addImageTooLarge: 'الصورة أكبر من 5 ميغابايت.',
      addImageDimensions: 'قلّل حجم الصورة إلى 40 ميغابكسل أو أقل قبل رفعها.',
      addImageBadType: 'استخدم صورة JPG أو PNG أو WebP أو GIF.',
      addServerRequired: 'اتصل بـ Supabase وسجّل الدخول كمسؤول لتعديل الدليل.',
      addChoose: 'اختر…',
      addNoTags: 'لا توجد علامات تطابق هذا التصفية.',
      addFieldRequired: '{field} مطلوب.',

      navAccount: 'تسجيل الدخول', navAccountAdmin: 'الحساب',
      loginEyebrow: 'وصول المسؤول',
      loginTitle: 'سجّل الدخول لإدارة الأمراض',
      adminEmail: 'البريد الإلكتروني',
      loginIntro: 'يمكن للمسؤول فقط إضافة مداخل الأمراض أو تعديلها. يبقى بقية المرجع متاحاً للجميع.',
      loginUser: "البريد الإلكتروني", loginPassword: 'كلمة المرور',
      loginSubmit: 'تسجيل الدخول', loginSaving: 'جارٍ تسجيل الدخول…',
      loginEmpty: 'أدخل عنوان البريد الإلكتروني للمسؤول وكلمة المرور.',
      loginEmailFormat: 'أدخل عنوان البريد الإلكتروني الكامل للمسؤول، بما في ذلك علامة @ والنطاق.',
      loginError: 'تعذّر تسجيل الدخول. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.',
      loginInvalid: 'سجّل الدخول بحساب لديه صلاحيات المسؤول.',
      catalogConflict: 'تغير هذا السجل. أعد تحميل الصفحة قبل المحاولة مرة أخرى.',
      deleteAction: 'حذف',
      loginLocked: 'محاولات فاشلة كثيرة. انتظر دقيقة ثم حاول مرة أخرى.',
      loginNote: 'استخدم عنوان البريد الإلكتروني لحساب مسؤول VetAtlas في Supabase.',
      loginNeeded: 'سجّل الدخول كمسؤول لإضافة الأمراض أو تعديلها.',
      loginWelcome: 'تم تسجيل الدخول كمسؤول.',
      loginSignOut: 'تسجيل الخروج', loginSignedOut: 'تم تسجيل الخروج.',
      accountTitle: 'حساب المسؤول',
      accountSignedIn: 'مسجّل الدخول باسم',
      accountBody: 'يمكنك إضافة مداخل أمراض جديدة وتعديل أي مدخل موجود، بما في ذلك صورته.',
      authExpired: 'انتهت جلستك. سجّل الدخول مرة أخرى للمتابعة.',
      editDisease: 'تعديل المرض',
      editTitle: 'تعديل مدخل المرض',
      editEyebrow: 'تعديل المسؤول',
      editIntro: 'حدّث أي حقل، واستبدل الصورة أو أزلها، ثم احفظ. يحتفظ المدخل بمعرّفه وروابطه.',
      editSubmit: 'حفظ التغييرات',
      editSaving: 'جارٍ الحفظ…',
      editSuccess: 'تم تحديث مدخل المرض.',
      addCurrentPhoto: 'الصورة الحالية',
      comparison: 'مقارنة', compareNow: 'قارن الآن', clear: 'مسح',
      compareTrayPrompt: 'اختر حتى مرضين للمقارنة.',
      toastAdded: 'أضيف إلى المقارنة', toastRemoved: 'أزيل من المقارنة',
      toastMax: 'يمكنك مقارنة مرضين فقط. احذف واحداً أولاً.',
      toastNeedTwo: 'اختر مرضين للمقارنة.', toastSame: 'اختر مرضين مختلفين.',
      toastCleared: 'تم مسح المقارنة.', toastNoFile: 'تعذر تحميل الملف.',
      invalidData: 'هذا لا يبدو ملف بيانات VetAtlas صالحاً.',
      errorTitle: 'تعذر تحميل الدليل',
      errorBody: 'تعذرت قراءة data.json. إذا فتحت index.html مباشرة من القرص، فقد يحظر المتصفح ملفات JSON المحلية لأسباب أمنية.',
      errorServer: 'استضف هذا المجلد على أي خادم استاتيكي ثم أعد تحميل الصفحة.',
      errorChoose: 'اختر data.json أدناه لتحميل الدليل مباشرة:',
      chooseDataFile: 'اختر data.json',
      notFoundTitle: 'هذه الصفحة غير موجودة في الدليل',
      notFoundBody: "قد يكون الرابط قديماً أو غير صحيح. عد إلى الصفحة الرئيسية أو تصفّح مكتبة الأمراض.",
      notFoundBack: 'العودة إلى الرئيسية'
    }
  };

  /* ---------- App state ---------- */
  const state = {
    lang: ['en', 'ku', 'ar'].includes(PREF.get('vetatlas.lang', 'en')) ? PREF.get('vetatlas.lang', 'en') : 'en',
    theme: document.documentElement.dataset.theme,
    data: null,
    route: null,
    listFilters: Object.assign(Object.create(null), {
      cattle: { q: '', type: 'all', system: 'all', severity: 'all', sort: 'az' },
      sheep: { q: '', type: 'all', system: 'all', severity: 'all', sort: 'az' }
    }),
    compareKeys: [],
    compareLeft: '',
    compareRight: '',
    checker: { animal: 'all', selected: new Set(), showAll: false },
    homeQuery: '',
    loadingError: false
  };

  const SYSTEM_ICONS = {
    respiratory: 'lungs', digestive: 'stomach', skin: 'skin', musculoskeletal: 'bone',
    reproductive: 'reproductive', nervous: 'brain', mammary: 'udder', urinary: 'kidney',
    circulatory: 'heart', systemic: 'pulse', general: 'pulse'
  };
  const SYMPTOM_GROUP_ORDER = ['general', 'digestive', 'respiratory', 'skin', 'musculoskeletal', 'reproductive', 'mammary', 'nervous', 'urinary', 'circulatory', 'systemic'];
  const RTL_LANGS = ['ku', 'ar'];

  let toastTimer = null;

  /* ---------- Tiny helpers ---------- */
  const COMPANION_STRINGS = {
    en: {
      navDog: 'Dogs', navCat: 'Cats', navPoultry: 'Poultry', poultryListTitle: 'Poultry diseases', poultryListIntro: 'Browse the poultry disease library for chickens and other domestic birds.', noPublishedTitle: 'No published disease entries yet', noPublishedBody: 'Verified articles will appear here as the library grows.', brandTagline: 'Veterinary Disease Encyclopedia',
      mobileBrowse: 'Browse', mobileChecker: 'Checker', mobileCompare: 'Compare', mobileAI: 'AI', mobileNavigation: 'Mobile navigation',
      detailOverview: 'Overview', detailReport: 'Report an issue', detailReadMore: 'Read full clinical guidance',
      studyTitle: 'Disease study guide', studyPrint: 'Print disease / PDF', studyDescription: 'Print the complete published disease information for studying, including clinical signs, diagnosis, differential diagnoses where recorded, treatment, prevention, safety notes and references. Separate from the clinical case sheet.', studyPrintHint: 'Choose a printer or save as PDF in your browser. Closed clinical sections are included automatically.', studyPrintError: 'Printing is unavailable in this browser.', studyDifferentialMissing: 'No separate differential list is recorded. See the diagnosis section for available diagnostic guidance.',
      caseSheet: 'Case Sheet', caseSheetUnavailable: 'Case Sheet could not load. Try reloading.',
      heroTitle: 'Find reliable veterinary information', heroLede: 'Explore diseases by animal or symptom.', browseTitle: 'Explore by species', homeTools: 'Explore our tools', homeAIDesc: 'Ask about veterinary conditions and learn from the guide.', statDiseases: 'diseases', statSpecies: 'species', homeDiseaseCount: '{count} diseases',
      companionList: '{animal} disease library', dogList: 'Dog disease library', catList: 'Cat disease library', companionIntro: 'Browse by condition, body system or severity.',
      differentials: 'Differential Diagnosis', differentialHint: 'One alternative diagnosis per line. Include only evidence-supported conditions for this animal species; do not enter guesses. Add the supporting source in Veterinary references.', clinicalLinesHint: 'One evidence-supported emergency warning per line; add supporting veterinary references.', prognosis: 'Prognosis', emergencySigns: 'When to seek emergency veterinary care',
      references: 'Veterinary references', imageArticleReference: 'Image article', referencesEmpty: 'No verified veterinary references are listed yet.',
      addReferencesHint: 'One source per line: title | HTTPS URL or DOI. Put image credits in the photo attribution, not here.',
      addReferenceInvalid: 'Line {line}: use an HTTPS URL or a DOI, optionally preceded by a title and |.', imageSource: 'Image source', imageUnavailable: 'Verified image unavailable',
      clinicalImage: 'Show clinical image', graphicImage: 'Show graphic clinical image', imageResized: 'Resized and converted to WebP',
      previousPage: 'Previous', nextPage: 'Next', pageCount: 'Page {page} of {total}',
      compareFeatureDesc: 'Compare signs, causes and care for two conditions, including across species.',
      comparePromptBody: 'Choose two diseases to compare. You can select diseases from different species.'
    },
    ku: {
      navDog: 'سەگ', navCat: 'پشیلە', navPoultry: 'باڵندەی ماڵی', poultryListTitle: 'نەخۆشییەکانی باڵندەی ماڵی', poultryListIntro: 'کتێبخانەی نەخۆشییەکانی مریشک و باڵندە ماڵییەکانی دیکە ببینە.', noPublishedTitle: 'هێشتا هیچ نەخۆشییەک بڵاو نەکراوەتەوە', noPublishedBody: 'بابەتە پشتڕاستکراوەکان لێرە دەردەکەون بە فراوانبوونی کتێبخانەکە.', brandTagline: 'ئینسایکڵۆپیدیای نەخۆشییە ئاژەڵییەکان',
      mobileBrowse: 'نەخۆشیەکان', mobileChecker: 'پشکنین', mobileCompare: 'بەراورد', mobileAI: 'ژیری دەستکرد', mobileNavigation: 'گەشتکردنی مۆبایل',
      detailOverview: 'پوختە', detailReport: 'ڕەخنە بنێرە', detailReadMore: 'ڕێنمایی کلینیکیی تەواو بخوێنەوە',
      studyTitle: 'بەڵگەی نەخۆشی بۆ خوێندن', studyPrint: 'چاپی نەخۆشی / PDF', studyDescription: 'هەموو زانیارییە بڵاوکراوەکانی نەخۆشی بۆ خوێندن چاپ بکە؛ نیشانە کلینیکییەکان، دەستنیشانکردن، دەستنیشانە جیاکەرەوەکان ئەگەر تۆمار کرابن، چارەسەر، پێشگیری، سەلامەتی و سەرچاوەکان. جیا لە فۆڕمی کەیسە.', studyPrintHint: 'لە وێبگەڕەکەت چاپکەر هەڵبژێرە یان وەک PDF پاشەکەوتی بکە. بەشە داخراوە کلینیکییەکانیش چاپ دەکرێن.', studyPrintError: 'چاپکردن لەم وێبگەڕەدا بەردەست نییە.', studyDifferentialMissing: 'لیستی جیاوازیی دەستنیشانکردن بە جیا تۆمار نەکراوە؛ زانیاریی بەردەست لە بەشی دەستنیشانکردن ببینە.',
      caseSheet: 'Case Sheet / فۆڕمی کەیس', caseSheetUnavailable: 'فۆڕمی کەیس بار نەبوو. پەڕەکە نوێ بکەوە.',
      heroTitle: 'زانیاریی پزیشکیی ئاژەڵی متمانەپێکراو بدۆزەوە', heroLede: 'بەپێی جۆری ئاژەڵ یان نیشانە، نەخۆشییەکان بگەڕێ.', browseTitle: 'گەڕان بەپێی جۆری ئاژەڵ', homeTools: 'ئامرازەکان', homeAIDesc: 'دەربارەی نەخۆشییە ئاژەڵییەکان پرسیار بکە و فێر بە.', statDiseases: 'نەخۆشی', statSpecies: 'جۆری ئاژەڵ', homeDiseaseCount: '{count} نەخۆشی',
      companionList: 'کتێبخانەی نەخۆشییەکانی {animal}', companionIntro: 'بەپێی نەخۆشی، سیستەمی لەش یان توندی بگەڕێ.',
      differentials: 'دەستنیشانکردنی جیاکەرەوە (Differential Diagnosis)', differentialHint: 'لە هەر هێڵێکدا یەک دەستنیشانی جیاواز بنووسە. تەنها نەخۆشیی پشتڕاستکراوەی گونجاو بۆ ئەم جۆرە ئاژەڵە و سەرچاوەکەی لە بەشی سەرچاوەکان بنووسە.', clinicalLinesHint: 'لە هەر هێڵێکدا یەک نیشانەی پەلەی پشتڕاستکراوە بنووسە و سەرچاوەی پزیشکی زیاد بکە.', prognosis: 'پێشبینی ئەنجامی نەخۆشی',
      emergencySigns: 'کەی پێویستە بە پەلە پزیشکی ئاژەڵ ببینیت', references: 'سەرچاوە پزیشکییەکان', imageArticleReference: 'توێژینەوەی وێنە', referencesEmpty: 'هێشتا هیچ سەرچاوەیەکی پزیشکی پشتڕاستکراوە لێرە تۆمار نەکراوە.',
      addReferencesHint: 'هەر سەرچاوەیەک لە هێڵێک بنووسە: ناونیشان | بەستەری HTTPS یان DOI. زانیاریی خاوەندارێتی وێنە لە بەشی وێنە بنووسە.',
      addReferenceInvalid: 'هێڵی {line}: بەستەری HTTPS یان DOI بنووسە؛ دەتوانیت ناونیشان و | لە پێشیدا زیاد بکەیت.',
      imageSource: 'سەرچاوەی وێنە', imageUnavailable: 'وێنەی پشتڕاستکراوە بەردەست نییە',
      clinicalImage: 'وێنەی کلینیکی پیشان بدە', graphicImage: 'وێنەی کلینیکی توند پیشان بدە', imageResized: 'قەبارە گۆڕدراوە و کراوەتە WebP',
      previousPage: 'پێشوو', nextPage: 'دواتر', pageCount: 'پەڕەی {page} لە {total}'
    },
    ar: {
      navDog: 'الكلاب', navCat: 'القطط', navPoultry: 'الدواجن', poultryListTitle: 'أمراض الدواجن', poultryListIntro: 'تصفح مكتبة أمراض الدجاج والطيور المنزلية الأخرى.', noPublishedTitle: 'لا توجد مقالات أمراض منشورة بعد', noPublishedBody: 'ستظهر المقالات الموثقة هنا مع توسع المكتبة.', brandTagline: 'موسوعة الأمراض البيطرية',
      mobileBrowse: 'الأمراض', mobileChecker: 'الأعراض', mobileCompare: 'مقارنة', mobileAI: 'الذكاء الاصطناعي', mobileNavigation: 'التنقل على الهاتف',
      detailOverview: 'نظرة عامة', detailReport: 'الإبلاغ عن مشكلة', detailReadMore: 'اقرأ الإرشادات السريرية الكاملة',
      studyTitle: 'دليل المرض للدراسة', studyPrint: 'طباعة المرض / PDF', studyDescription: 'اطبع جميع معلومات المرض المنشورة للدراسة، بما فيها العلامات السريرية والتشخيص والتشخيصات التفريقية المسجلة والعلاج والوقاية والسلامة والمراجع. منفصل عن استمارة الحالة السريرية.', studyPrintHint: 'اختر طابعة أو احفظ بصيغة PDF في متصفحك. تُدرج الأقسام السريرية المطوية تلقائيًا.', studyPrintError: 'الطباعة غير متاحة في هذا المتصفح.', studyDifferentialMissing: 'لم تُسجَّل قائمة تفريقية منفصلة. راجع قسم التشخيص للإرشادات المتوفرة.',
      caseSheet: 'استمارة الحالة', caseSheetUnavailable: 'تعذر تحميل الاستمارة. أعد تحميل الصفحة.',
      heroTitle: 'اعثر على معلومات بيطرية موثوقة', heroLede: 'استكشف الأمراض حسب الحيوان أو الأعراض.', browseTitle: 'استكشف حسب نوع الحيوان', homeTools: 'استكشف أدواتنا', homeAIDesc: 'اطرح أسئلة عن الأمراض البيطرية وتعلم من الدليل.', statDiseases: 'مرض', statSpecies: 'أنواع', homeDiseaseCount: '{count} مرض',
      companionList: 'مكتبة أمراض {animal}', companionIntro: 'تصفّح حسب المرض أو الجهاز أو درجة الشدة.',
      differentials: 'التشخيص التفريقي', differentialHint: 'اكتب تشخيصًا بديلًا واحدًا في كل سطر. أدرج فقط الحالات المدعومة بالأدلة لهذا النوع الحيواني، وأضف المرجع الداعم في قسم المراجع البيطرية.', clinicalLinesHint: 'اكتب علامة إنذار طارئة واحدة مدعومة بالأدلة في كل سطر، وأضف المراجع البيطرية الداعمة.', prognosis: 'مآل المرض', emergencySigns: 'متى تحتاج إلى رعاية بيطرية طارئة',
      references: 'مراجع بيطرية', imageArticleReference: 'المقال المصاحب للصورة', referencesEmpty: 'لم تُدرج مراجع بيطرية موثّقة بعد.',
      addReferencesHint: 'كل مصدر في سطر: العنوان | رابط HTTPS أو DOI. ضع نسبة الصور إلى أصحابها في قسم الصورة.',
      addReferenceInvalid: 'السطر {line}: استخدم رابط HTTPS أو DOI، ويمكن إضافة عنوان متبوعًا بالرمز | قبله.', imageSource: 'مصدر الصورة', imageUnavailable: 'لا تتوفر صورة موثوقة',
      clinicalImage: 'عرض الصورة السريرية', graphicImage: 'عرض صورة سريرية قد تكون مزعجة', imageResized: 'أُعيد تحجيم الصورة وتحويلها إلى WebP',
      previousPage: 'السابق', nextPage: 'التالي', pageCount: 'الصفحة {page} من {total}'
    }
  };

  function t(key, vars = {}) {
    const dict = STRINGS[state.lang] || STRINGS.en;
    const value = COMPANION_STRINGS[state.lang]?.[key] ?? dict[key] ?? COMPANION_STRINGS.en[key] ?? STRINGS.en[key] ?? key;
    return value.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
  }

  function repairText(value) {
    let text = String(value ?? '');
    if (!/[\u00c2-\u00c3\u00d8-\u00da]/.test(text)) return text;
    for (let pass = 0; pass < 6; pass++) {
      if (/[^\u0000-\u00ff]/.test(text)) break;
      try {
        const bytes = Uint8Array.from(text, character => character.charCodeAt(0) & 0xff);
        const candidate = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        if (!candidate || candidate === text) break;
        text = candidate;
      } catch {
        break;
      }
      if (!/[\u00c2-\u00c3\u00d8-\u00da]/.test(text)) break;
    }
    return text;
  }

  function esc(value) {
    return repairText(value).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function icon(name, className = '') {
    return `<svg class="icon${className ? ' ' + className : ''}" aria-hidden="true" focusable="false"><use href="#i-${esc(name)}"></use></svg>`;
  }

  function langDir(lang) {
    return RTL_LANGS.includes(lang) ? 'rtl' : 'ltr';
  }

  function localeName() {
    return state.lang === 'ar' ? 'ar' : state.lang === 'ku' ? 'ckb' : 'en-GB';
  }

  function formatNumber(value) {
    return localeTools(Intl.NumberFormat, numberFormats).format(value);
  }

  function normalized(value) {
    return repairText(value)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u064b-\u065f\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tr(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return repairText(obj);
    if (typeof obj !== 'object') return repairText(obj);
    const firstValue = Object.values(obj).find(value => typeof value === 'string' && value.trim());
    return repairText(obj[state.lang] || obj.en || firstValue || '');
  }

  function byKey(key) {
    return diseaseIndex.get(key) || null;
  }

  function typeMeta(id) { return state.data?.types.find(x => x.id === id) || { en: id, ku: id, ar: id }; }
  function systemMeta(id) { return state.data?.systems.find(x => x.id === id) || { en: id, ku: id, ar: id }; }
  function severityMeta(id) { return state.data?.severities.find(x => x.id === id) || { en: id, ku: id, ar: id }; }
  function animalMeta(id) { return state.data?.animals.find(x => x.id === id) || { id, en: id, ku: id, ar: id }; }
  function symptomMeta(id) { return state.data?.symptomCatalog.find(x => x.id === id) || { id, en: id, ku: id, ar: id }; }

  function localizedName(d) { return tr(d?.name) || repairText(d?.id || 'Disease'); }
  function localizedSummary(d) { return tr(d?.summary) || ''; }
  function isCompanion(animal) { return animal === 'dog' || animal === 'cat'; }
  function animalIcon(animal) { return animal === 'cattle' ? 'cow' : animal === 'sheep' ? 'sheep' : animal === 'poultry' ? 'bird' : 'stethoscope'; }

  function referenceLink(url) {
    if (typeof url !== 'string') return '';
    try {
      const link = new URL(url);
      return link.protocol === 'https:' && !link.username && !link.password ? link.href : '';
    } catch { return ''; }
  }
  // Existing rows retain their original text until deliberately edited. Move only
  // clearly separated, citation-only clauses; never consume clinical prose or photo credits.
  const REFERENCE_FIELDS = [
    'causativeAgent', 'affected', 'diagnosis', 'postMortem', 'treatment', 'prevention',
    'zoonoticNote', 'notifiableNote', 'meatNote', 'prognosis',
    'diagnosisFooter', 'postMortemFooter', 'treatmentFooter', 'preventionFooter'
  ];
  const REFERENCE_FIELD_MAP = {
    'add-causative': 'causativeAgent', 'add-affected': 'affected', 'add-diagnosis': 'diagnosis',
    'add-postmortem': 'postMortem', 'add-treatment': 'treatment', 'add-prevention': 'prevention',
    'add-zoonotic-note': 'zoonoticNote', 'add-notifiable-note': 'notifiableNote', 'add-meat-note': 'meatNote'
  };
  const DOI_PATTERN = /^10\.\d{4,9}\/[-._;()/:a-z0-9+]+$/i;
  function normalizeReferenceURL(value) {
    if (typeof value !== 'string') return '';
    const input = value.trim();
    if (!input || input.length > 2048 || /[\u0000-\u001f\u007f\\]/.test(input)) return '';
    let doi = input.replace(/^doi:\s*/i, '');
    if (/^https?:\/\/(?:dx\.)?doi\.org\//i.test(input)) {
      try {
        const parsed = new URL(input);
        if (parsed.username || parsed.password || parsed.port) return '';
        doi = decodeURIComponent(parsed.pathname.slice(1));
      } catch { return ''; }
    }
    if (DOI_PATTERN.test(doi)) return new URL('https://doi.org/' + doi.toLowerCase()).href;
    if (!/^https:\/\//i.test(input) || /\s/.test(input)) return '';
    try {
      const url = new URL(input);
      if (!url.hostname.includes('.') || url.username || url.password) return '';
      return url.href;
    } catch { return ''; }
  }

  const PHOTO_CREDIT_TEXT_FIELDS = ['source', 'title', 'author', 'license', 'licenseUrl', 'changes'];
  function photoCreditValues(credit) {
    const fields = Object.fromEntries(PHOTO_CREDIT_TEXT_FIELDS.map(key => [key, typeof credit?.[key] === 'string' ? credit[key].replace(/[\r\n]/g, '') : '']));
    return { ...fields, graphic: credit?.graphic === true };
  }
  function collectPhotoCredit(values, previous, imageChanged, hasImage) {
    const current = photoCreditValues(values);
    const before = photoCreditValues(imageChanged ? null : previous);
    if (PHOTO_CREDIT_TEXT_FIELDS.every(key => current[key] === before[key]) && current.graphic === before.graphic) {
      return { valid: true, credit: imageChanged ? null : previous };
    }
    const fields = Object.fromEntries(PHOTO_CREDIT_TEXT_FIELDS.map(key => [key, current[key].trim()]));
    const entered = PHOTO_CREDIT_TEXT_FIELDS.some(key => fields[key]);
    if (!hasImage && (entered || current.graphic)) return { valid: false };
    if (!entered) return { valid: true, credit: current.graphic ? { graphic: true } : null };
    const source = normalizeReferenceURL(fields.source);
    const licenseUrl = /^https:\/\//i.test(fields.licenseUrl) ? normalizeReferenceURL(fields.licenseUrl) : '';
    if (!source || !licenseUrl || !fields.author || !fields.license ||
        fields.title.length > 320 || fields.author.length > 320 || fields.license.length > 160 || fields.changes.length > 300 ||
        ['title', 'author', 'license', 'changes'].some(key => /[\u0000-\u001f\u007f]/.test(fields[key]))) return { valid: false };
    const credit = { ...(imageChanged ? {} : (previous && typeof previous === 'object' && !Array.isArray(previous) ? previous : {})),
      source, title: fields.title, author: fields.author, license: fields.license, licenseUrl, changes: fields.changes, graphic: current.graphic };
    return { valid: true, credit };
  }

  function referenceTitle(value, url) {
    return typeof value === 'string' && value.trim()
      ? value.replace(/[\t\r\n]+/g, ' ').trim().slice(0, 320)
      : new URL(url).hostname;
  }

  function uniqueReferences(items) {
    const index = new Map();
    for (const entry of items) {
      const url = normalizeReferenceURL(entry?.url);
      if (!url || index.has(url)) continue;
      index.set(url, { title: referenceTitle(entry.title, url), url });
    }
    return [...index.values()];
  }

  function cleanLegacyLink(value) {
    let link = value.trim().replace(/[.,;:]+$/, '');
    // In a URL with balanced DOI parentheses, keep the closing parenthesis.
    while (link.endsWith(')') && (link.match(/\)/g) || []).length > (link.match(/\(/g) || []).length) link = link.slice(0, -1);
    return link.replace(/[.,;:]+$/, '');
  }

  function legacyTitle(text) {
    return text.replace(/^[\s.,;:·•([–—-]+/, '').replace(/^and\s+/i, '')
      .replace(/\]\($|[,;:\s([·•]+$/g, '').trim();
  }

  function plausibleReferenceLabel(value) {
    if (!value) return true;
    if (value.length > 320 || /[\r\n]/.test(value)) return false;
    // Conservative: a reference label can be a sentence, but this rule will not
    // delete anything that looks like clinical advice or several content sentences.
    if (/\b(?:should|must|do not|when in doubt|requires?|seek|avoid|consider|treat with|consult (?:your|a)|contact (?:your|a)|monitor for|assessment is advised)\b/i.test(value)) return false;
    return !/[.!?]\s+[A-Z]/.test(value.replace(/\b(?:et al|Fig|Figs|Dr|Prof|vol|no|pp|Jr|Sr)\./gi, word => word.slice(0, -1)).replace(/\b[A-Z]\./g, ''));
  }

  function readCitationBlock(text, explicit) {
    const links = [...text.matchAll(/https?:\/\/[^\s<>"“”‘’\]]+|\b(?:doi:\s*)?10\.\d{4,9}\/[-._;()/:a-z0-9+]+/gi)];
    const refs = [];
    let previous = 0;
    let clean = true;
    for (const hit of links) {
      const candidate = cleanLegacyLink(hit[0]);
      const url = normalizeReferenceURL(candidate.replace(/^doi:\s*/i, ''));
      const title = legacyTitle(text.slice(previous, hit.index));
      previous = hit.index + hit[0].length;
      if (!url) { clean = false; continue; }
      const host = new URL(url).hostname;
      if (/^(?:.+\.)?(?:creativecommons\.org|rightsstatements\.org)$/i.test(host)
          || /\.(?:jpe?g|png|gif|webp|svg|avif)(?:[?#]|$)/i.test(url) || /\/wiki\/File:/i.test(url)) {
        clean = false;
        continue;
      }
      // A source embedded in normal clinical prose may supply a link, but its
      // surrounding sentence is not a bibliographic title.
      if (!explicit && /\b(?:(?:image|photo(?:graph)?)\s+(?:credit|source)|CC\s+BY(?:\s|$))/i.test(title)) { clean = false; continue; }
      const labelIsCitation = plausibleReferenceLabel(title)
        && (explicit || !title || /(?:manual|journal|guideline|university|et al\.)[\s,):]+$/i.test(title));
      if (!labelIsCitation) clean = false;
      refs.push({ title: labelIsCitation ? referenceTitle(title, url) : new URL(url).hostname, url });
    }
    if (text.slice(previous).trim() && !/^[\s().,;:·•\]}]+$/.test(text.slice(previous))) clean = false;
    return { refs, standalone: clean && refs.length > 0 };
  }

  function isArticleReferenceURL(url) {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;
    return host === 'doi.org' || host === 'pubmed.ncbi.nlm.nih.gov' || host === 'pmc.ncbi.nlm.nih.gov'
      || (host === 'www.ncbi.nlm.nih.gov' && /^\/pmc\/articles\//i.test(path))
      || (/(?:^|\.)(?:frontiersin\.org|biomedcentral\.com|sciencedirect\.com|wiley\.com|plos\.org|mdpi\.com)$/i.test(host)
        && /\/(?:articles?|doi|science|journal)\/|\/\d{4}-\d{4}\/\d+\//i.test(path));
  }

  function collectLegacyReferences(input) {
    const markers = [...input.matchAll(/(^|[\r\n]|[.!?][ \t]+)[ \t]*(?:(References?(?:[ \t]*(?:and|\/)[ \t]*(?:image|photo)(?:[ \t]+credit)?)?|Additional[ \t]+reference|Current[ \t]+reference|Clinical[ \t]+(?:references?|reviews?)|Sources?|Primary[ \t]+(?:treatment[ \t]+)?study|Veterinary[ \t]+overview|Background)[ \t]*[:：]|((?:Clinical[ \t]+)?(?:images?|photos?|photographs?|image[ \t]+credits?|photo[ \t]+credits?|image[ \t]+sources?|MRI|CT)|Image[ \t]+license)[ \t]*[:：])/gim)];
    const refs = [];
    const imageArticles = [];
    const erase = [];
    const starts = markers.map(m => m.index + m[1].length);
    const preamble = input.slice(0, starts[0] ?? input.length);
    // Handle legacy standalone URL/DOI lines independently of prose.
    let offset = 0;
    for (const line of preamble.split(/(?<=\n)/)) {
      const block = readCitationBlock(line, false);
      refs.push(...block.refs);
      if (block.standalone && /^\s*(?:https?:\/\/|(?:doi:\s*)?10\.\d+\/)/i.test(line)) erase.push([offset, offset + line.length]);
      offset += line.length;
    }
    markers.forEach((marker, index) => {
      const end = starts[index + 1] ?? input.length;
      const isImageOnly = Boolean(marker[3]);
      const mixed = /\b(?:image|photo)\b/i.test(marker[2] || '');
      const section = input.slice(marker.index + marker[0].length, end);
      const block = readCitationBlock(section, true);
      if (isImageOnly) {
        imageArticles.push(...block.refs.filter(ref => isArticleReferenceURL(ref.url)));
        return;
      }
      refs.push(...block.refs);
      if (!mixed && block.standalone) erase.push([starts[index], end]);
    });
    let prose = input;
    for (const [start, end] of erase.reverse()) {
      const left = prose.slice(0, start).trimEnd();
      const right = prose.slice(end);
      const separator = right.trim() && left ? '\n\n' : '';
      prose = left + separator + right.trimStart();
    }
    return { prose: prose.trim(), refs, imageArticles };
  }

  function collectDiseaseReferences(record) {
    const row = { ...record };
    const supplement = state.data?.referenceBackfill?.[record?.animal + '/' + record?.id];
    const refs = Array.isArray(record?.references) ? [...record.references] : Array.isArray(supplement) ? [...supplement] : [];
    const imageArticles = [];
    for (const field of REFERENCE_FIELDS) {
      if (typeof row[field] !== 'string' || !row[field]) continue;
      const result = collectLegacyReferences(row[field]);
      row[field] = result.prose;
      refs.push(...result.refs);
      imageArticles.push(...result.imageArticles);
    }
    const creditedArticle = normalizeReferenceURL(record?.imageCredit?.source);
    if (creditedArticle && isArticleReferenceURL(creditedArticle)) {
      imageArticles.push({ title: referenceTitle(record.imageCredit.author, creditedArticle), url: creditedArticle });
    }
    row.references = uniqueReferences([...refs, ...imageArticles.map(ref => ({ title: 'Image article: ' + ref.title, url: ref.url }))]);
    return row;
  }

  function readReferenceLines(value) {
    const refs = [];
    const errors = [];
    const rows = value.split(/\r?\n/);
    rows.forEach((raw, index) => {
      const line = raw.trim();
      if (!line) return;
      const divider = line.lastIndexOf('|');
      const title = divider < 0 ? '' : line.slice(0, divider).trim();
      const url = normalizeReferenceURL(divider < 0 ? line : line.slice(divider + 1));
      if (!url || title.length > 320) { errors.push(index + 1); return; }
      refs.push({ title: referenceTitle(title, url), url });
    });
    return { refs: uniqueReferences(refs), errors };
  }


  // Keep existing field values byte-for-byte on unrelated edits; only changed
  // optional fields are written. Missing data stays missing until reviewed.
  function collectStructuredClinicalFields(prognosisText, emergencyText, previous = null) {
    const fields = {};
    const textAreaValue = value => String(value ?? '').replace(/\r\n?/g, '\n');
    const initialPrognosis = typeof previous?.prognosis === 'string' ? textAreaValue(previous.prognosis) : '';
    const initialEmergency = Array.isArray(previous?.emergencySigns) ? textAreaValue(previous.emergencySigns.join('\n')) : '';
    if (textAreaValue(prognosisText) !== initialPrognosis) fields.prognosis = String(prognosisText ?? '').trim();
    if (textAreaValue(emergencyText) !== initialEmergency) fields.emergencySigns = [...new Set(String(emergencyText ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean))];
    return fields;
  }

  function localizedClinicalFooter(d, section) {
    const value = d?.[section];
    if (typeof value === 'string') return value;
    return tr(value) || value?.en || '';
  }
  // Clinical overlays are presentation-only. Source validation runs lazily and
  // patches text nodes in place: no route rebuild, no photo or form reset.
  const clinicalFallbackText = {
    ku:'دەقی ڕەسەنی ئینگلیزی (وەرگێڕان هێشتا بەردەست نییە یان سەرچاوە گۆڕاوە)',
    ar:'النص الإنجليزي الأصلي (الترجمة غير متاحة بعد أو تغير المصدر)'
  };
  let clinicalLocaleModule;
  function clinicalNative(d, field) {
    const value = d?.[field];
    return value && !Array.isArray(value) && typeof value === 'object' &&
      typeof value[state.lang] === 'string' && Boolean(value[state.lang].trim());
  }
  function clinicalAttrs(d, field) {
    const native = field.endsWith('Footer') && clinicalNative(d, field);
    const lang = native ? state.lang : 'en';
    return ` data-clinical-field="${esc(field)}" data-clinical-key="${esc(compareKey(d))}"${native ? ' data-clinical-native="true"' : ''} lang="${lang}" dir="${langDir(lang)}"`;
  }
  function applyClinicalLocale(root) {
    const lang=state.lang;
    if (lang === 'en' || !root) return;
    const groups=new Map();
    for (const element of root.querySelectorAll('[data-clinical-field][data-clinical-key]:not([data-clinical-native])')) {
      const field=element.dataset.clinicalField, key=element.dataset.clinicalKey;
      const disease=byKey(key);
      if (!disease || !element.textContent.trim() || element.dataset.clinicalPending) continue;
      element.dataset.clinicalPending='true';
      const note=document.createElement('small');
      note.className='clinical-translation-note';
      note.lang=lang;note.dir=langDir(lang);note.textContent=clinicalFallbackText[lang];
      if (element.tagName === 'UL') element.before(note); else element.append(note);
      if (!groups.has(key)) groups.set(key,{disease,elements:[]});
      groups.get(key).elements.push({field,element,note});
    }
    if (!groups.size) return;
    clinicalLocaleModule ||= import('./clinical-localization.js?v=20261225-clinical-locales').catch(error => { clinicalLocaleModule=undefined; throw error; });
    void clinicalLocaleModule.then(module => Promise.all([...groups.values()].map(async ({disease,elements}) => {
      const translated=await module.loadClinicalLocale(disease,lang);
      // Navigation, language changes and metadata refresh replace old data/nodes.
      if (lang!==state.lang || byKey(compareKey(disease))!==disease) return;
      for (const {field,element,note} of elements) {
        if (!element.isConnected || !Object.hasOwn(translated,field)) continue;
        const value=translated[field];
        if (Array.isArray(value)) {
          const rows=[...element.children].filter(node=>node.tagName==='LI');
          if (element.tagName!=='UL' || rows.length!==value.length) continue;
          // Differential targets use original recorded names, not translated labels.
          rows.forEach((row,index)=>(row.querySelector('[data-clinical-label]') || row).textContent=value[index]);
        } else {
          if (typeof value!=='string' || element.tagName==='UL') continue;
          element.textContent=value;
        }
        element.lang=lang;element.dir=langDir(lang);note.remove();
        element.dataset.clinicalTranslated='true';
      }
    }))).catch(()=>{/* The visible English-source label remains truthful. */});
  }

  function altName(d) {
    if (!d?.name || typeof d.name !== 'object') return '';
    const current = tr(d.name);
    const candidates = ['en', 'ku', 'ar'].filter(lang => lang !== state.lang && typeof d.name[lang] === 'string');
    const lang = candidates.find(lang => {
      const value = repairText(d.name[lang]);
      return value && value !== current;
    });
    return lang ? { lang, value: repairText(d.name[lang]) } : null;
  }

  function systemChip(id) {
    return `<span class="system-chip">${icon(SYSTEM_ICONS[id] || 'pulse')}${esc(tr(systemMeta(id)))}</span>`;
  }

  function severityBadge(d) {
    return `<span class="severity severity--${esc(d.severity)}">${esc(tr(severityMeta(d.severity)))}</span>`;
  }

  function typePill(d, large = false) {
    return `<span class="pill pill--type${large ? ' pill--large' : ''}">${esc(tr(typeMeta(d.type)))}</span>`;
  }

  function meatStatus(d) {
    if (!isCompanion(d.animal) && d.meatSafetyStatus === 'inspection-dependent') return 'inspection';
    return typeof d.meatSafe === 'boolean' ? (d.meatSafe ? 'yes' : 'no') : '';
  }

  function meatBadge(d, large = false) {
    const status = meatStatus(d);
    if (!status) return '';
    const size = large ? ' pill--large' : '';
    if (status === 'inspection') return `<span class="pill${size}">${esc(t('meatSafetyShort'))}: ${esc(t('meatInspection'))}</span>`;
    return status === 'yes'
      ? `<span class="pill${size} pill--safe">${icon('shield')} ${esc(t('meatSafetyShort'))}: ${esc(t('yes'))}</span>`
      : `<span class="pill${size} pill--zoonotic">${icon('alert')} ${esc(t('meatSafetyShort'))}: ${esc(t('no'))}</span>`;
  }

  function imageSrc(d) {
    if (!d || typeof d.image !== 'string') return '';
    const value = d.image.trim();
    if (!value) return '';
    if (/^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
    if (/[\u0000-\u001f\u007f]/.test(value)) return '';
    try {
      const url = new URL(value, document.baseURI);
      if (url.username || url.password) return '';
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
      if (location.protocol === 'file:' && url.protocol === 'file:' &&
          url.pathname.startsWith(new URL('images/', document.baseURI).pathname)) return url.href;
    } catch { /* malformed image URL */ }
    return '';
  }


  function applyAuthUI() {
    const admin = Boolean(AUTH.user);
    document.querySelectorAll('[data-admin-only]').forEach(el => {
      if (el instanceof HTMLElement) el.hidden = !admin;
    });
    document.querySelectorAll('[data-nav="account"]').forEach(el => {
      el.textContent = t(admin ? 'navAccountAdmin' : 'navAccount');
    });
  }

  function setAdminUser(user) {
    AUTH.user = user?.app_metadata?.vetatlas_admin === true ? user.email : '';
    applyAuthUI();
  }

  function initAuth() {
    try { localStorage.removeItem('vetatlas.token'); } catch { /* storage unavailable */ }
    window.vetSupabase.auth.onAuthStateChange((_event, session) => {
      const previous = AUTH.user;
      setAdminUser(session?.user);
      if (previous !== AUTH.user && isAdminView(state.route?.view) && !document.querySelector('#login-submit:disabled')) {
        renderCurrentRoute({ focus: false, scroll: false });
      }
    });
  }

  async function signOut() {
    try {
      const { error } = await window.vetSupabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      showToast(t('loginSignedOut'), 'success');
      navigateTo('#/');
    } catch (error) {
      showToast(error?.message || t('loginError'), 'error');
    }
  }

  function compareKey(d) { return `${d.animal}:${d.id}`; }
  function isComparing(d) { return state.compareKeys.includes(compareKey(d)); }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** @param {Element | null | undefined} element */
  function cueUpdate(element) {
    if (!reducedMotion.matches) element?.classList.add('motion-update');
  }

  function showToast(message, tone = 'notice') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.dataset.tone = tone;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
  }

  const collators = new Map();
  const numberFormats = new Map();

  function localeTools(Formatter, cache, options) {
    const locale = localeName();
    if (!cache.has(locale)) cache.set(locale, new Formatter(locale, options));
    return cache.get(locale);
  }

  function sortCollator() { return localeTools(Intl.Collator, collators, { sensitivity: 'base' }); }

  /* ---------- Static chrome, theme, language ---------- */
  let printDisclosures = [];
  window.addEventListener?.('beforeprint', () => {
    printDisclosures = [...document.querySelectorAll('.detail-disclosure:not([open])')];
    for (const item of printDisclosures) item.open = true;
  });
  window.addEventListener?.('afterprint', () => {
    for (const item of printDisclosures) item.open = false;
    printDisclosures = [];
  });

  function applyStaticTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const value = t(key);
      if (value) el.textContent = value;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    const langSelect = document.getElementById('language-select');
    if (langSelect) {
      langSelect.value = state.lang;
      langSelect.setAttribute('aria-label', t('language'));
    }
    const skip = document.querySelector('.skip-link');
    if (skip) skip.textContent = t('skipLink');
    updateThemeButton();
    updateMenuButton();
    const nav = document.getElementById('primary-nav');
    if (nav) nav.setAttribute('aria-label', state.lang === 'ar' ? 'التنقل الرئيسي' : state.lang === 'ku' ? 'گەشتکردنی سەرەکی' : 'Primary navigation');
    document.querySelector('.desktop-nav')?.setAttribute('aria-label', state.lang === 'ar' ? 'التنقل السريع' : state.lang === 'ku' ? 'گەشتکردنی خێرا' : 'Quick navigation');
    document.querySelector('.mobile-dock')?.setAttribute('aria-label', t('mobileNavigation'));
    applyAuthUI();
  }

  function updateThemeButton() {
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', t(isDark ? 'themeLight' : 'themeDark'));
    button.title = t(isDark ? 'themeLight' : 'themeDark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#07130f' : '#0d3b2e');
  }

  function updateMenuButton() {
    const button = document.getElementById('menu-toggle');
    if (!button) return;
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-label', t(open ? 'menuClose' : 'menuOpen'));
  }

  function setTheme(theme, persist = true) {
    const next = theme === 'dark' ? 'dark' : 'light';
    state.theme = next;
    document.documentElement.dataset.theme = next;
    if (persist) PREF.set('vetatlas.theme', next);
    updateThemeButton();
  }

  function setLanguage(lang, persist = true) {
    if (!['en', 'ku', 'ar'].includes(lang)) lang = 'en';
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = langDir(lang);
    if (persist) PREF.set('vetatlas.lang', lang);
    applyStaticTranslations();
    if (state.data) renderCurrentRoute({ focus: false, scroll: false });
  }

  function setActiveNav(route) {
    const section = route?.view === 'list' ? route.animal
      : route?.view === 'detail' ? route.disease?.animal
      : route?.view === 'home' ? 'home'
      : route?.view === 'compare' ? 'compare'
      : route?.view === 'checker' ? 'checker'
      : route?.view === 'assistant' ? 'assistant'
      : route?.view === 'add' ? 'add'
      : route?.view === 'edit' ? 'add'
      : ['account', 'ai-settings'].includes(route?.view) ? 'account'
      : '';
    document.querySelectorAll('.primary-nav a[data-nav], .desktop-nav a[data-nav], .mobile-dock a[data-nav]').forEach(link => {
      const inBrowse = ['list','detail'].includes(route?.view) || (route?.view === 'home' && route.params?.get('browse') === '1');
      const active = link.dataset.nav === 'browse' ? inBrowse : link.dataset.nav === 'home' && link.closest('.mobile-dock') ? section === 'home' && !inBrowse : link.dataset.nav === section;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function setMenu(open) {
    const nav = document.getElementById('primary-nav');
    const button = document.getElementById('menu-toggle');
    if (!nav || !button) return;
    nav.inert = !open;
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    updateMenuButton();
  }

  /* ---------- Data loading ---------- */
  const SDK_URL = 'vendor/supabase-2.120.0.js';
  const SDK_INTEGRITY = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV';
  let catalogBase;
  let cloudReady = false;
  let cloudPending = true;
  let cloudConnection;
  let cloudRows = new Map();
  let previewRows = [];
  let previewTime = 0;
  const PREVIEW_KEY = 'vetatlas.public-catalog-preview-v1';
  const PREVIEW_MAX_AGE = 24 * 60 * 60 * 1000;
  const PREVIEW_MAX_CHARS = 1500000;
  function readPublicPreview() {
    try {
      const raw = PREF.sessionGet(PREVIEW_KEY, '');
      if (!raw || raw.length > PREVIEW_MAX_CHARS) return;
      const saved = JSON.parse(raw);
      if (!Number.isFinite(saved.savedAt) || saved.savedAt > Date.now() ||
          Date.now() - saved.savedAt > PREVIEW_MAX_AGE || !Array.isArray(saved.rows)) return;
      previewRows = saved.rows.filter(row => row && typeof row.id === 'string' &&
        typeof row.animal === 'string' && row.data && typeof row.data === 'object' &&
        !Array.isArray(row.data));
      previewTime = saved.savedAt;
    } catch { previewRows = []; }
  }
  function writePublicPreview(rows) {
    // conditions is publicly readable; the projection contains only public disease metadata.
    // Strip edit revisions and never store tokens, account details, full images or API responses.
    if (!Array.isArray(rows)) return;
    try {
      const value = JSON.stringify({ savedAt: Date.now(), rows: rows.map(row => {
        const data = { ...row.data };
        delete data._vetatlas_rev;
        delete data.image;
        return { id: row.id, animal: row.animal, data, partial: true };
      }) });
      if (value.length <= PREVIEW_MAX_CHARS) PREF.sessionSet(PREVIEW_KEY, value);
    } catch { /* storage disabled or exhausted; public browsing still works */ }
  }
  const cloudImages = new Map();
  const cloudPhotoBytes = new Map();
  const photoQueue = [];
  let activePhotoRequests = 0;
  const MAX_PHOTO_REQUESTS = 3;
  const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
  const MAX_CACHED_PHOTOS = 48;

  function dropCloudPhoto(key) {
    cloudImages.delete(key);
    cloudPhotoBytes.delete(key);
  }

  function trimCloudPhotos() {
    let bytes = [...cloudPhotoBytes.values()].reduce((sum, size) => sum + size, 0);
    for (const [key, size] of cloudPhotoBytes) {
      if (bytes <= MAX_PHOTO_BYTES && cloudPhotoBytes.size <= MAX_CACHED_PHOTOS) break;
      bytes -= size;
      dropCloudPhoto(key);
    }
  }

  // Keep background downloads bounded, and reserve a slot for an explicitly opened photo.
  // Promote an already queued thumbnail instead of making the detail page wait behind cards.
  function drainPhotoQueue() {
    for (;;) {
      const urgentIndex = photoQueue.findIndex(job => job.urgent);
      const index = urgentIndex !== -1 && activePhotoRequests < MAX_PHOTO_REQUESTS + 1
        ? urgentIndex : activePhotoRequests < MAX_PHOTO_REQUESTS ? 0 : -1;
      if (index < 0 || !photoQueue.length) return;
      photoQueue.splice(index, 1)[0].run();
    }
  }
  function queueCloudPhoto(task, urgent = false, key = '') {
    return new Promise((resolve, reject) => {
      const run = () => {
        activePhotoRequests++;
        Promise.resolve().then(task).then(resolve, reject).finally(() => {
          activePhotoRequests--;
          drainPhotoQueue();
        });
      };
      photoQueue.push({run, urgent, key});
      drainPhotoQueue();
    });
  }

  function requestCloudPhoto(key, disease, urgent = false) {
    if (cloudImages.has(key)) {
      if (urgent) {
        const queued = photoQueue.find(job => job.key === key);
        if (queued) { queued.urgent = true; drainPhotoQueue(); }
      }
      if (cloudPhotoBytes.has(key)) {
        const size = cloudPhotoBytes.get(key);
        cloudPhotoBytes.delete(key);
        cloudPhotoBytes.set(key, size);
      }
      return cloudImages.get(key);
    }
    const request = queueCloudPhoto(
      () => fetchCloudCondition(disease, 'image:data->>image').then(row => imageSrc({ image: row.image })), urgent, key
    );
    cloudImages.set(key, request);
    request.then(src => {
      // Invalidated by a catalog edit while the photo was still loading.
      if (cloudImages.get(key) !== request) return;
      cloudPhotoBytes.set(key, src.length * 2);
      trimCloudPhotos();
    }, () => { if (cloudImages.get(key) === request) dropCloudPhoto(key); });
    return request;
  }
  const cloudPhotoFields = [
    'name', 'summary', 'aliases', 'type', 'systems', 'severity', 'symptoms', 'symptomTags',
    'affected', 'causativeAgent', 'diagnosis', 'treatment', 'prevention', 'postMortem',
    'zoonotic', 'zoonoticNote', 'notifiable', 'notifiableNote', 'meatSafe', 'meatNote', 'prognosis',
    'meatSafetyStatus', 'imageAlt', 'imageCredit', 'conditionKey', 'differentials',
    'emergencySigns', 'references', 'deleted', 'kind', 'en', 'ku', 'ar', '_vetatlas_rev'
  ];
  const cloudProjection = ['id', 'animal', ...cloudPhotoFields.map((key, i) => 'f' + i + ':data->' + key)].join(',');
  let diseaseIndex = new Map();
  let searchIndex = new WeakMap();
  let cleanupView;

  function isPublicSupabaseKey(key) {
    if (typeof key !== 'string') return false;
    if (key.startsWith('sb_publishable_')) return true;
    try {
      const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload)).role === 'anon';
    } catch { return false; }
  }

  async function connectCloud() {
    const config = window.SUPABASE_CONFIG;
    if (!config || !isPublicSupabaseKey(config.anonKey)) return false;
    try {
      const url = new URL(config.url);
      if (url.protocol !== 'https:' || url.href !== url.origin + '/') return false;
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const finish = callback => {
          clearTimeout(timer);
          script.onload = null;
          script.onerror = null;
          callback();
        };
        const unavailable = () => finish(() => {
          script.remove();
          reject(new Error('Supabase SDK unavailable.'));
        });
        const timer = setTimeout(unavailable, 7000);
        script.onload = () => finish(resolve);
        script.onerror = unavailable;
        script.crossOrigin = 'anonymous';
        script.integrity = SDK_INTEGRITY;
        script.src = SDK_URL;
        document.head.append(script);
      });
      window.vetSupabase = window.supabase.createClient(url.origin, config.anonKey);
      initAuth();
      return true;
    } catch { return false; }
  }

  async function fetchCloudRows(projection, onlyImages = false) {
    const rows = [];
    // Metadata excludes full image payloads. Fewer sequential page requests; bounded pages
    // retain the ordered cursor and abort protection when the catalog grows.
    const pageSize = 300;
    let cursor;
    for (;;) {
      let result;
      // One bounded retry for transient network/timeouts or server failures. Do not
      // retry forbidden, unauthorized or other deterministic API errors.
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        let failure;
        try {
          let query = window.vetSupabase.from('conditions').select(projection).order('id').limit(pageSize);
          if (onlyImages) query = query.not('data->>image', 'is', null).neq('data->>image', '');
          if (cursor !== undefined) query = query.gt('id', cursor);
          result = await query.abortSignal(controller.signal);
          failure = result.error;
        } catch (error) { failure = error; }
        finally { clearTimeout(timer); }
        if (!failure) break;
        const status = Number(result?.status || failure?.status || 0);
        const transient = status >= 500 && status <= 599 || (!status &&
          (controller.signal.aborted || failure.name === 'AbortError' ||
           failure instanceof TypeError || /^(?:AbortError|TypeError):/.test(failure.message || '')));
        if (attempt || onlyImages || !transient) throw failure;
        result = undefined;
      }
      const page = result.data;
      rows.push(...page);
      if (page.length < pageSize) return rows;
      const next = page.at(-1).id;
      if (next === cursor) throw new Error('Catalog pagination stalled.');
      cursor = next;
    }
  }

  async function loadSupabaseConditions() {
    const base = await fetchCloudRows(cloudProjection);
    return base.map(row => {
      const data = Object.fromEntries(cloudPhotoFields.flatMap((key, i) =>
        row['f' + i] == null ? [] : [[key, row['f' + i]]]));
      return { id: row.id, animal: row.animal, data, partial: true };
    });
  }

  let cloudPhotoIds;
  async function fetchCloudCondition(disease, projection) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const { data, error } = await window.vetSupabase.from('conditions').select(projection)
        .eq('id', disease.id).eq('animal', disease.animal).abortSignal(controller.signal).maybeSingle();
      if (error || !data) throw error || new Error(t('catalogConflict'));
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function hasCloudPhotoToLoad(disease) {
    const row = cloudRows.get(disease.id);
    return row?.partial && row.animal === disease.animal && (!cloudPhotoIds || cloudPhotoIds.has(disease.id));
  }

  // Never leave a broken clinical photo (or an unmatched credit caption) visible.
  // The public article stays useful and explicitly indicates the unavailable photo.
  function showUnavailableClinicalPhoto(img) {
    if (!(img instanceof HTMLImageElement)) return;
    const card = img.closest('.disease-card__media');
    if (card) { if (!card.hasAttribute('data-vet-cloud-photo')) card.remove(); return; }
    const figure = img.closest('.detail-figure');
    if (!figure) return;
    const placeholder = document.createElement('p');
    placeholder.className = 'catalog-image-placeholder';
    placeholder.textContent = t('imageUnavailable');
    (figure.closest('.catalog-graphic') || figure).replaceWith(placeholder);
  }
  document.addEventListener('error', event => showUnavailableClinicalPhoto(event.target), true);

  function setPhotoStatus(node, message, retry = false) {
    node.hidden = false;
    node.replaceChildren();
    node.classList.add('photo-status');
    const label = document.createElement('span');
    label.textContent = message;
    node.append(label);
    if (retry) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn--secondary btn--small';
      button.textContent = t('cloudRetry');
      button.addEventListener('click', () => {
        delete node.dataset.loading;
        void revealCloudPhoto(node, true);
      });
      node.append(button);
    }
  }
  // Clinical images are private-to-the-view until explicitly disclosed. Neither
  // list viewport visibility nor detail routing fetches any clinical photo.
  function initCloudPhotos(root) {
    root.querySelectorAll('.catalog-graphic[data-vet-reveal]').forEach(details => {
      details.addEventListener('toggle', () => {
        if (!details.open) return;
        const marker = details.querySelector('[data-vet-cloud-photo]');
        if (marker) void revealCloudPhoto(marker, true);
      });
    });
  }

  async function revealCloudPhoto(node, clicked = false) {
    const disclosure = node.closest('.catalog-graphic[data-vet-reveal]');
    if (!node.isConnected || node.dataset.loading || !disclosure?.open) return;
    const key = node.getAttribute('data-vet-cloud-photo');
    const disease = byKey(key);
    const bundled = imageSrc(disease);
    if (!disease || (!bundled && !hasCloudPhotoToLoad(disease))) {
      if (node.dataset.photoView === 'detail' && disease) setPhotoStatus(node, t('imageUnavailable'));
      else node.remove();
      return;
    }
    node.dataset.loading = 'true';
    setPhotoStatus(node, t('loading'));
    try {
      const src = bundled || await requestCloudPhoto(key, disease, clicked || node.dataset.photoView === 'detail');
      if (!node.isConnected) return;
      if (!disclosure.open) { delete node.dataset.loading; return; }
      if (!src) { setPhotoStatus(node, t('imageUnavailable')); return; }
      if (node.dataset.photoView === 'detail') {
        node.outerHTML = renderClinicalImage({ ...disease, image: src }, true);
      } else {
        const img = document.createElement('img');
        img.alt = disease.imageAlt || localizedName(disease);
        img.decoding = 'async';
        img.addEventListener('load', () => { if (node.isConnected) node.classList.remove('photo-status'); }, { once: true });
        img.addEventListener('error', () => {
          if (!node.isConnected) return;
          dropCloudPhoto(key);
          setPhotoStatus(node, t('cloudPhotoError'), true);
        }, { once: true });
        img.src = src;
        node.replaceChildren(img);
        node.classList.remove('photo-status');
      }
    } catch {
      if (!node.isConnected) return;
      setPhotoStatus(node, t('cloudPhotoError'), true);
    }
  }

  function mergeCloudCatalog(json, rows) {
    const animals = new Map(json.animals.map(animal => [animal.id, animal]));
    const diseases = new Map(json.diseases.map(disease => [compareKey(disease), disease]));
    const bundledById = new Map();
    for (const disease of json.diseases) {
      const matches = bundledById.get(disease.id) || [];
      matches.push(disease);
      bundledById.set(disease.id, matches);
    }
    for (const { id, animal, data } of rows) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
      if (id === 'animal:' + animal && data.kind === 'animal') {
        if (data.deleted === true) animals.delete(animal);
        else if (typeof data.en === 'string' && data.en.trim()) animals.set(animal, { en: data.en, ku: data.ku, ar: data.ar, id: animal });
      } else if (id && animal) {
        const key = compareKey({ id, animal });
        const matches = bundledById.get(id);
        const moved = !diseases.has(key) && matches?.length === 1 ? compareKey(matches[0]) : key;
        if (data.deleted === true) diseases.delete(moved);
        else if (typeof data.name === 'string' || typeof data.name?.en === 'string') {
          if (moved !== key) diseases.delete(moved);
          diseases.set(key, { ...data, id, animal });
        }
      }
    }
    return {
      ...json,
      animals: [...animals.values()],
      diseases: [...diseases.values()].filter(disease => animals.has(disease.animal))
    };
  }

  async function writeCatalogRow(row, operation, sourceAnimal = row.animal) {
    if (!cloudReady || !AUTH.user) throw new Error(t('addServerRequired'));
    const table = window.vetSupabase.from('conditions');
    const previous = cloudRows.get(row.id);
    const revision = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    row.data = { ...row.data, _vetatlas_rev: revision };
    if (operation === 'edit' && previous) {
      if (previous.animal !== sourceAnimal) throw new Error(t('catalogConflict'));
      row.data = { ...previous.data, ...row.data };
      const query = table.update({ animal: row.animal, data: row.data }).eq('id', row.id).eq('animal', sourceAnimal);
      const previousRevision = previous.data?._vetatlas_rev;
      const conditional = previousRevision == null ? query.is('data->>_vetatlas_rev', null) : query.eq('data->>_vetatlas_rev', previousRevision);
      const { data, error } = await conditional.select('id').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error(t('catalogConflict'));
    } else {
      const { error } = await table.insert(row);
      if (error?.code === '23505') throw new Error(t('catalogConflict'));
      if (error) throw error;
    }
    cloudRows.set(row.id, row);
    dropCloudPhoto(compareKey({ id: row.id, animal: sourceAnimal }));
    dropCloudPhoto(compareKey(row));
    acceptData(mergeCloudCatalog(catalogBase, cloudRows.values()), { render: false });
  }

  async function loadData() {
    try {
      // Smaller byte-identical data model for production; source JSON remains the repair fallback.
      let loaded = false;
      try {
        const compact = await fetch('data.compact.json', { cache: 'no-cache' });
        if (compact.ok) { installCatalog(await compact.json()); loaded = true; }
      } catch { /* bundled source fallback below */ }
      if (!loaded) {
        const response = await fetch('data.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        installCatalog(await response.json());
      }
    } catch (error) {
      if (state.data) return;
      state.loadingError = true;
      renderLoadError(error);
    }
  }

  function installCatalog(json) {
    const groups = ['animals', 'types', 'systems', 'severities', 'symptomCatalog'];
    const hasId = value => typeof value?.id === 'string' && value.id.length > 0;
    if (!json || !groups.every(key => Array.isArray(json[key]) && json[key].every(hasId)) ||
        !Array.isArray(json.diseases) || !json.diseases.every(disease => hasId(disease) && typeof disease.animal === 'string')) {
      throw new Error(t('invalidData'));
    }
    catalogBase = json;
    const usable = cloudReady ? [...cloudRows.values()] : previewRows;
    acceptData(usable.length ? mergeCloudCatalog(json, usable) : json);
  }

  async function syncCloud() {
    const ready = await cloudConnection;
    try {
      if (ready) {
        const rows = await loadSupabaseConditions();
        cloudRows = new Map(rows.map(row => [row.id, row]));
        cloudReady = true;
        previewRows = [];
        const persistPreview = () => writePublicPreview(rows);
        if (typeof requestIdleCallback === 'function') requestIdleCallback(persistPreview, { timeout: 2000 });
        else setTimeout(persistPreview, 0);
        // This optional list avoids requesting photos for known unillustrated entries.
        void fetchCloudRows('id', true).then(photos => {
          cloudPhotoIds = new Set(photos.map(row => row.id));
        }).catch(() => { /* Individual photo requests still work. */ });
      }
    } catch {
      // Bundled browsing remains available while cloud writes are disabled.
    } finally {
      cloudPending = false;
      if (state.data) {
        const focusedId = document.activeElement?.id;
        if (cloudRows.size) acceptData(mergeCloudCatalog(catalogBase, cloudRows.values()), { render: false });
        if (!AUTH.user && document.getElementById('login-form')) return;
        renderCurrentRoute({ focus: false, scroll: false });
        if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
      } else {
        state.compareKeys = state.compareKeys.filter(key => byKey(key));
      }
    }
  }

  function acceptData(json, { render = true } = {}) {
    const first = !state.data;
    const arrayFields = ['systems', 'aliases', 'symptoms', 'symptomTags'];
    (json.diseases || []).forEach(disease => {
      arrayFields.forEach(field => {
        if (Array.isArray(disease[field])) return;
        if (typeof disease[field] === 'string' && disease[field].trim()) {
          disease[field] = field === 'systems' ? disease[field].split(',').map(value => value.trim()).filter(Boolean) : [disease[field]];
        } else {
          disease[field] = [];
        }
      });
    });
    state.data = json;
    diseaseIndex = new Map(json.diseases.map(disease => [compareKey(disease), disease]));
    searchIndex = new WeakMap();
    (state.data.animals || []).forEach(animal => {
      if (!state.listFilters[animal.id]) {
        state.listFilters[animal.id] = { q: '', type: 'all', system: 'all', severity: 'all', sort: 'az' };
      }
    });
    state.loadingError = false;
    if (first) {
      try {
        const saved = JSON.parse(PREF.sessionGet('vetatlas.compare', '[]'));
        if (Array.isArray(saved)) state.compareKeys = [...new Set(saved)].slice(0, 2);
      } catch { state.compareKeys = []; }
    }
    if (!cloudPending) state.compareKeys = state.compareKeys.filter(key => byKey(key));
    if (render) renderCurrentRoute({ focus: true, scroll: true });
  }

  function renderLoadError(error) {
    const isFile = location.protocol === 'file:';
    const main = document.getElementById('main');
    if (!main) return;
    document.title = `${t('errorTitle')} — VetAtlas`;
    main.innerHTML = `
      <div class="container error-panel">
        <p class="eyebrow">VetAtlas</p>
        <h1>${esc(t('errorTitle'))}</h1>
        <p>${esc(t('errorBody'))}</p>
        ${isFile ? `<p>${esc(t('uiStaticServer'))}</p><pre><code>python -m http.server 8000
# or, if Python is installed:
python -m http.server 8000</code></pre>` : `<p class="muted">${esc(error?.message || '')}</p>`}
        <button class="btn btn--secondary" id="choose-data-file" type="button">${icon('book')} ${esc(t('chooseDataFile'))}</button>
        <input id="data-file-input" type="file" accept=".json,application/json" hidden>
        <p class="muted" style="margin-top:.8rem;font-size:.8rem">${esc(t('errorChoose'))}</p>
        <button class="btn btn--primary" type="button" id="retry-data">${icon('pulse')} ${esc(t('retry'))}</button>
        <div class="info-callout info-callout--warning" style="margin-top:1.2rem">${icon('alert')} <span>${esc(t('eduStrip'))}</span></div>
      </div>`;
    const retry = document.getElementById('retry-data');
    if (retry) retry.addEventListener('click', () => {
      retry.disabled = true;
      loadData();
    });
    const picker = document.getElementById('data-file-input');
    document.getElementById('choose-data-file')?.addEventListener('click', () => picker?.click());
    if (picker) picker.addEventListener('change', async () => {
      const file = picker.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        installCatalog(JSON.parse(text));
      } catch {
        showToast(t('invalidData'), 'error');
      }
    });
  }

  /* ---------- Routing ---------- */
  function isAdminView(view) { return ['add', 'edit', 'account', 'ai-settings', 'feedback'].includes(view); }

  function diseasePath(disease, view = 'disease') {
    return `#/${view}/${encodeURIComponent(disease.animal)}/${encodeURIComponent(disease.id)}`;
  }

  function parseRoute() {
    let raw = location.hash.replace(/^#/, '');
    if (!raw) raw = '/';
    const [pathPart, queryPart = ''] = raw.split('?');
    const segments = pathPart.split('/').filter(Boolean).map(segment => {
      try { return decodeURIComponent(segment); } catch { return segment; }
    });
    const params = new URLSearchParams(queryPart);
    if (segments.length === 0) return { view: 'home', params };
    const animalIds = state.data?.animals.map(animal => animal.id) || [];
    if (segments[0] === 'disease' && segments.length >= 3) {
      const animal = segments[1];
      const disease = byKey(compareKey({ animal, id: segments[2] }));
      return { view: 'detail', animal, disease: disease || null, params };
    }
    if (segments[0] === 'compare') return { view: 'compare', params };
    if (segments[0] === 'checker') return { view: 'checker', params };
    if (segments[0] === 'assistant') return { view: 'assistant', params };
    if (segments[0] === 'ai-settings') return { view: 'ai-settings', params };
    if (segments[0] === 'feedback') return { view: 'feedback', params };
    if (segments[0] === 'add') return { view: 'add', params };
    if (segments[0] === 'account') return { view: 'account', params };
    if (segments[0] === 'edit' && segments.length >= 3) {
      const animal = segments[1];
      const disease = byKey(compareKey({ animal, id: segments[2] }));
      return { view: 'edit', animal, id: segments[2], disease: disease || null, params };
    }
    if (segments.length === 1 && animalIds.includes(segments[0])) return { view: 'list', animal: segments[0], params };
    return { view: 'notfound', params };
  }

  function navigateTo(hash) {
    if (location.hash === hash) renderCurrentRoute({ focus: true, scroll: true });
    else location.hash = hash;
  }

  let renderedPath;

  function renderCurrentRoute(options = {}) {
    try { return renderCurrentRouteInternal(options); }
    catch {
      const main = document.getElementById('main');
      if (!main) return;
      const panel = document.createElement('section');
      panel.className = 'container inner-page error-panel';
      const h = document.createElement('h1'); h.textContent = t('errorTitle');
      const message = document.createElement('p');
      message.textContent = ({
        en:'This page could not be displayed. Return to the guide or reload to try again.',
        ku:'نەتوانرا ئەم پەڕەیە نیشان بدرێت. بگەڕێوە بۆ ڕێنما یان پەڕەکە نوێ بکەوە.',
        ar:'تعذر عرض هذه الصفحة. عُد إلى الدليل أو أعد تحميل الصفحة للمحاولة مجدداً.'
      })[state.lang] || 'This page could not be displayed.';
      const home = document.createElement('a'); home.className = 'btn btn--secondary'; home.href = '#/'; home.textContent = t('navHome');
      const reload = document.createElement('button'); reload.className = 'btn btn--primary';
      reload.type = 'button'; reload.textContent = t('cloudRetry'); reload.addEventListener('click', () => location.reload());
      panel.append(h, message, home, reload);
      main.replaceChildren(panel);
    }
  }
  function renderCurrentRouteInternal({ focus = true, scroll = true } = {}) {
    if (!state.data) return;
    const route = parseRoute();
    const sameHome = state.route?.view === 'home' && route.view === 'home' && !focus && !scroll;
    state.route = route;
    setActiveNav(route);
    setMenu(false);
    if (!sameHome) closeHomeResults();
    const main = document.getElementById('main');
    if (!main) return;
    main.classList.remove('initial-route-loading');
    cleanupView?.();
    cleanupView = undefined;
    state.routeWaiting = cloudPending && (route.view === 'notfound' ||
      (['detail', 'edit'].includes(route.view) && !route.disease) || (AUTH.user && isAdminView(route.view)));
    if (state.routeWaiting) {
      main.innerHTML = `<div class="container page-loading" role="status">${esc(t('loading'))}</div>`;
      return;
    }

    switch (route.view) {
      case 'home': renderHome(main, { preserveSearch: sameHome }); break;
      case 'list': renderListPage(main, route.animal); break;
      case 'detail':
        if (route.disease) {
          renderDetailPage(main, route.disease);
          const disposeFeedback = mountFeedback(main.querySelector('[data-disease-feedback]'), 'mountReport', {
            lang: state.lang, diseaseId: route.disease.id, animal: route.disease.animal
          });
          const disposeCase = mountDiseaseCaseSheet(main, route.disease);
          cleanupView = () => { disposeCase?.(); disposeFeedback?.(); };
        } else renderNotFound(main);
        break;
      case 'compare': renderComparePage(main, route.params); break;
      case 'checker': renderCheckerPage(main, route.params); break;
      case 'assistant': cleanupView = renderAiRoute(main, false, route.params); break;
      case 'ai-settings':
        if (!AUTH.user) renderLoginPage(main, '#/ai-settings');
        else cleanupView = renderAiRoute(main, true);
        break;
      case 'add': renderAddPage(main); break;
      case 'edit':
        if (route.disease) renderEditPage(main, route.disease);
        else renderNotFound(main);
        break;
      case 'account':
        renderAccountPage(main);
        if (AUTH.user) {
          const disposeBadge = mountFeedback(main.querySelector('[data-feedback-unread]'), 'mountUnread', { lang: state.lang });
          const disposeQuality = mountAdminQuality(main.querySelector('[data-admin-quality]'));
          cleanupView = () => { disposeBadge?.(); disposeQuality?.(); };
        }
        break;
      case 'feedback': cleanupView = renderFeedbackPage(main); break;
      default: renderNotFound(main);
    }

    const path = location.hash.split('?')[0] || '#/';
    const heading = main.querySelector('h1');
    if (renderedPath !== undefined && renderedPath !== path) cueUpdate(heading);
    renderedPath = path;

    if (!cloudReady && ['home', 'list', 'detail'].includes(route.view)) {
      const notice = document.createElement('p');
      notice.className = 'container info-callout info-callout--warning';
      notice.setAttribute('role', 'status');
      const cachedMessages = {
        en:'Showing a recently saved public catalog while live information is checked.',
        ku:'لیستی گشتیی پاشەکەوتکراو نیشان دەدرێت تا زانیارییە ڕاستەوخۆکان پشکنین دەکرێن.',
        ar:'تُعرض نسخة حديثة محفوظة من الدليل العام أثناء التحقق من المعلومات المباشرة.'
      };
      const cachedOffline = {
        en:'Showing a saved public catalog. Live updates and newer images are unavailable until the connection recovers.',
        ku:'لیستی گشتیی پاشەکەوتکراو نیشان دەدرێت. نوێکاری و وێنە نوێیەکان بەردەست نین تا پەیوەندی بگەڕێتەوە.',
        ar:'تُعرض نسخة محفوظة من الدليل العام. التحديثات والصور الأحدث غير متاحة إلى أن يعود الاتصال.'
      };
      const pending = {
        en:'Checking the live catalog. More articles and photos may appear when it connects.',
        ku:'لیستی ڕاستەوخۆ پشکنین دەکرێت. دوای پەیوەندی بابەت و وێنەی زیاتر دەردەکەون.',
        ar:'يجري التحقق من الدليل المباشر. قد تظهر مقالات وصور إضافية بعد الاتصال.'
      };
      notice.textContent = previewRows.length ? (cloudPending ? cachedMessages : cachedOffline)[state.lang] || cachedOffline.en :
        cloudPending ? (pending[state.lang] || pending.en) : t('cloudFallbackNotice');
      // Checking is a temporary status, not an outage. Keep it after the study tools
      // so a slow catalog response does not move the first-view navigation.
      // Stale/offline notices after a failed refresh remain prominent.
      if (route.view === "home" && cloudPending && main.querySelector(".journal-tools-section")) {
        main.querySelector(".journal-tools-section").after(notice);
      } else if (route.view === "home" && main.querySelector(".journal-cover")) {
        main.querySelector(".journal-cover").after(notice);
      } else main.prepend(notice);
    }
    if (route.view === 'detail') initCloudPhotos(main);
    applyAuthUI();
    renderCompareTray();
    if (scroll) {
      if (route.view === 'home' && route.params?.get('browse') === '1') main.querySelector('.home-species')?.scrollIntoView({ block:'start', behavior:'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (focus) {
      requestAnimationFrame(() => {
        if (heading?.isConnected) {
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        }
      });
    }
  }

  function mountFeedback(host, method, options) {
    if (!host) return;
    let cancelled = false;
    let dispose;
    Promise.all([import('./feedback.js?v=20261222-guest-feedback'), cloudConnection]).then(([module]) => {
      if (!cancelled && host.isConnected) dispose = module[method](host, options);
    }).catch(() => {
      if (!cancelled && host.isConnected && method !== 'mountUnread') host.textContent = t('feedbackUnavailable');
    });
    return () => { cancelled = true; dispose?.(); };
  }

  function mountAdminQuality(host) {
    if (!host || !AUTH.user) return;
    let cancelled = false;
    let dispose;
    const currentAdmin = AUTH.user;
    host.textContent = t('loading');
    Promise.all([import('./admin-quality.js?v=20261224-quality'), window.vetSupabase.auth.getUser()]).then(([module, result]) => {
      if (cancelled || !host.isConnected || AUTH.user !== currentAdmin) return;
      const user = result?.data?.user;
      const verified = !result?.error && user?.email === currentAdmin &&
        user?.app_metadata?.vetatlas_admin === true && user?.is_anonymous !== true;
      dispose = module.mountQualityCenter(host, {
        lang: state.lang,
        verified,
        photoIndexReady: () => Boolean(cloudPhotoIds),
        readSnapshot: () => ({
          live: cloudReady,
          animals: state.data.animals.map(animal => ({ id: animal.id, label: tr(animal) })),
          diseases: state.data.diseases.map(disease => ({ ...collectDiseaseReferences(disease), displayName: localizedName(disease) })),
          photoStatus: disease => {
            const row = cloudRows.get(disease.id);
            if (row?.partial && row.animal === disease.animal) {
              if (!cloudPhotoIds) return 'unknown';
              return cloudPhotoIds.has(disease.id) ? 'present' : 'missing';
            }
            return imageSrc(disease) ? 'present' : 'missing';
          }
        })
      });
    }).catch(() => { if (!cancelled && host.isConnected) host.textContent = t('invalidData'); });
    return () => { cancelled = true; dispose?.(); };
  }

  function mountDiseaseCaseSheet(main, disease) {
    const host = main.querySelector('[data-case-sheet]');
    const opener = main.querySelector('[data-case-sheet-open]');
    if (!host || !opener || cloudPending) return;
    let cancelled = false;
    let dispose;
    const options = {
      lang: state.lang,
      disease: localizedName(disease),
      species: tr(animalMeta(disease.animal)),
      diseaseEn: disease.name?.en || localizedName(disease),
      speciesEn: animalMeta(disease.animal)?.en || disease.animal
    };
    const reveal = () => {
      const details = host.querySelector('details');
      if (details) details.open = true;
      host.scrollIntoView({ block: 'start', behavior: 'instant' });
      details?.querySelector('summary')?.focus({ preventScroll: true });
    };
    import('./case-sheet.js?v=20261224-case').then(({ mountCaseSheet }) => {
      if (cancelled || !host.isConnected) return;
      dispose = mountCaseSheet(host, options);
      opener.disabled = false;
      opener.addEventListener('click', reveal);
    }).catch(() => {
      if (!cancelled && host.isConnected) host.textContent = t('caseSheetUnavailable');
    });
    return () => { cancelled = true; opener.removeEventListener('click', reveal); dispose?.(); };
  }

  function renderFeedbackPage(main) {
    if (!AUTH.user) return renderLoginPage(main, '#/feedback');
    document.title = t('feedbackInbox') + ' — VetAtlas';
    const container = document.createElement('div');
    container.className = 'container inner-page';
    const heading = document.createElement('h1');
    heading.textContent = t('feedbackInbox');
    const content = document.createElement('div');
    content.className = 'detail-card';
    container.append(heading, content);
    main.replaceChildren(container);
    const records = state.data.diseases.map(item => [item.animal + '/' + item.id, localizedName(item)]);
    return mountFeedback(content, 'mountInbox', { lang: state.lang, names: Object.fromEntries(records) });
  }

  function renderAiRoute(main, admin, params = null) {
    const title = t(admin ? 'aiSettings' : 'navAI');
    document.title = title + ' — VetAtlas';
    const container = document.createElement('div');
    container.className = 'container inner-page ai-page';
    const heading = document.createElement('header');
    heading.className = 'page-head';
    const label = document.createElement('h1');
    label.textContent = title;
    const status = document.createElement('p');
    status.setAttribute('data-ai-loading', '');
    status.setAttribute('role', 'status');
    status.textContent = t('loading');
    heading.append(label);
    container.append(heading, status);
    main.replaceChildren(container);
    let cleanup;
    let disposed = false;
    const lang = state.lang;
    const disease = params && byKey(compareKey({ animal: params.get('animal'), id: params.get('disease') }));
    const topic = disease ? {
      id: disease.id, animal: disease.animal, name: localizedName(disease),
      species: tr(animalMeta(disease.animal)), href: diseasePath(disease)
    } : null;
    import('./ai.js?v=20261224-modern-ai').then(ai => {
      if (!disposed) cleanup = admin ? ai.admin(container, lang) : ai.assistant(container, lang, topic);
    }).catch(() => {
      if (!disposed) status.textContent = t('aiUnavailable');
    });
    return () => { disposed = true; cleanup?.(); };
  }

  function renderNotFound(main) {
    document.title = `${t('notFoundTitle')} — VetAtlas`;
    main.innerHTML = `
      <div class="container">
        <section class="not-found inner-page">
          ${icon('alert')}
          <h1>${esc(t('notFoundTitle'))}</h1>
          <p>${esc(t('notFoundBody'))}</p>
          <a class="btn btn--primary" href="#/">${icon('arrow-left')} ${esc(t('notFoundBack'))}</a>
        </section>
      </div>`;
  }

  function closeHomeResults() {
    const results = document.getElementById('home-search-results');
    if (results) results.hidden = true;
  }

/* =========================================================
   VetAtlas — search, comparison selection and floating tray
   ========================================================= */

const SEARCH_STRINGS = {
  en: { all:'All', relevance:'Relevance', zoonotic:'Zoonotic risk', recent:'Recently visited from search', clearRecent:'Clear recent', similar:'Possible spelling matches', refine:'Try a disease name, another spelling or a symptom; use the species list to narrow results.', yes:'Yes', no:'No', checkerOverlap:'Matched selected signs (not diagnostic probability)', urgent:'The selected signs can require urgent veterinary attention. Contact a veterinarian promptly; do not wait for search results.', compareDifferences:'Key recorded differences', compareSeverity:'Severity', compareType:'Disease category', compareSigns:'Recorded clinical signs', compareDifferent:'Differences are based on stored records; absence of a sign from a record does not rule out a disease.', filterSigns:'Filter available signs', noSignFilter:'No available signs match that filter.', urgencySource:'Veterinary emergency guidance', recordedOnly:'Only listed in this record', noneRecorded:'None recorded', matchedSigns:'Signs matched' },
  ku: { all:'هەموو', relevance:'پەیوەندیدارترین', zoonotic:'مەترسی گواستنەوە بۆ مرۆڤ', recent:'نەخۆشییەکانی گەڕانی دوایی', clearRecent:'سڕینەوەی مێژووی گەڕان', similar:'ئەنجامی نووسینەوەی نزیک', refine:'ناوی نەخۆشی، شێوازی نووسینێکی دیکە یان نیشانەیەک تاقی بکەوە؛ جۆری ئاژەڵ هەڵبژێرە بۆ کەمکردنەوەی ئەنجامەکان.', yes:'بەڵێ', no:'نەخێر', checkerOverlap:'نیشانە هەڵبژێردراوە هاوشێوەکان (نەک ئەگەری دەستنیشانکردن)', urgent:'نیشانە هەڵبژێردراوەکان دەتوانن پێویستیان بە چاودێری خێرای ڤێتەرنەری هەبێت. بە زوویی پەیوەندی بە پزیشکی ئاژەڵەوە بکە؛ چاوەڕێی ئەنجام مەکە.', compareDifferences:'جیاوازییە تۆمارکراوە گرنگەکان', compareSeverity:'توندی', compareType:'جۆری نەخۆشی', compareSigns:'نیشانە کلینیکییە تۆمارکراوەکان', compareDifferent:'جیاوازییەکان بەپێی تۆمارەکانن؛ نەبوونی نیشانەیەک لە تۆماردا نەخۆشییەکە ڕەت ناکاتەوە.', filterSigns:'گەڕان لە نیشانەکان', noSignFilter:'هیچ نیشانەیەک بەم گەڕانە نەدۆزرایەوە.', urgencySource:'ڕێنمایی فریاکەوتنی ڤێتەرنەری', recordedOnly:'تەنها لەم تۆمارەدا هاتووە', noneRecorded:'تۆمار نەکراوە', matchedSigns:'نیشانە هاوشێوەکان' },
  ar: { all:'الكل', relevance:'الأكثر صلة', zoonotic:'خطر الانتقال إلى الإنسان', recent:'الأمراض التي زرتها مؤخراً من البحث', clearRecent:'مسح السجل الحديث', similar:'نتائج لتهجئة محتملة', refine:'جرّب اسم المرض أو تهجئة أخرى أو علامة سريرية؛ ضيّق النتائج باختيار نوع الحيوان.', yes:'نعم', no:'لا', checkerOverlap:'تطابق العلامات المختارة (ليس احتمالاً تشخيصياً)', urgent:'قد تتطلب العلامات المختارة رعاية بيطرية عاجلة. اتصل بطبيب بيطري فوراً؛ لا تنتظر نتائج البحث.', compareDifferences:'أهم الفروق المسجلة', compareSeverity:'الشدة', compareType:'فئة المرض', compareSigns:'العلامات السريرية المسجلة', compareDifferent:'تستند الاختلافات إلى السجلات المتاحة؛ عدم تسجيل علامة لا يستبعد المرض.', filterSigns:'تصفية العلامات المتاحة', noSignFilter:'لا توجد علامات متاحة تطابق البحث.', urgencySource:'إرشادات الطوارئ البيطرية', recordedOnly:'مسجلة فقط في هذا السجل', noneRecorded:'لا شيء مسجل', matchedSigns:'العلامات المطابقة' }
};
const searchT = key => SEARCH_STRINGS[state.lang]?.[key] || SEARCH_STRINGS.en[key];

function searchMatches(query, animal = 'all') {
  if (!state.data?.diseases) return [];
  // The separately cached advanced search asset may be unavailable during a
  // partial/offline load. Keep basic catalog search functional in that case.
  if (!window.VetAtlasSearch) {
    const words = normalized(query).split(' ').filter(Boolean);
    if (!words.length) return [];
    return state.data.diseases.filter(d => animal === 'all' || animal === d.animal).filter(d => {
      let blob = searchIndex.get(d);
      if (typeof blob !== 'string') {
        blob = normalized([d.id, ...(typeof d.name === 'string' ? [d.name] : Object.values(d.name || {})), ...(typeof d.summary === 'string' ? [d.summary] : Object.values(d.summary || {})),
          ...(d.aliases || []), ...(d.symptoms || []), ...(d.symptomTags || []).flatMap(id => Object.values(symptomMeta(id))),
          ...Object.values(animalMeta(d.animal))].join(' '));
        searchIndex.set(d, blob);
      }
      return words.every(word => blob.includes(word));
    }).map(disease => ({ disease, score:0, fuzzy:false }));
  }
  let engine = searchIndex.get(state.data.diseases);
  if (!engine) {
    engine = window.VetAtlasSearch.createEngine(state.data.diseases, {
      symptom: symptomMeta, type: typeMeta, system: systemMeta, animal: animalMeta
    }, repairText);
    searchIndex.set(state.data.diseases, engine);
  }
  return engine.search(query, animal);
}

function searchDiseases(query, animal = 'all') {
  return searchMatches(query, animal).map(result => result.disease);
}

function searchHighlight(text, query) {
  const parts = window.VetAtlasSearch?.highlight(repairText(text), query) || [{ text, match: false }];
  return parts.map(part => part.match ? '<mark class="catalog-search-mark">' + esc(part.text) + '</mark>' : esc(part.text)).join('');
}

// Store only IDs of published disease pages actually opened from search, never
// arbitrary typed symptoms, patient details, raw queries or dates.
const recentSearchKey = 'vetatlas.recentSearchDiseaseKeys.v1';
function recentSearches() {
  try {
    const list = JSON.parse(PREF.get(recentSearchKey, '[]'));
    return Array.isArray(list) ? [...new Set(list)].filter(key => typeof key === 'string' && byKey(key)).slice(0, 5) : [];
  } catch { return []; }
}
function rememberSearch(key) {
  if (!byKey(key)) return;
  PREF.set(recentSearchKey, JSON.stringify([key, ...recentSearches().filter(item => item !== key)].slice(0, 5)));
}

function persistCompare() {
  PREF.sessionSet('vetatlas.compare', JSON.stringify(state.compareKeys));
}

function toggleCompare(key) {
  const existing = state.compareKeys.indexOf(key);
  if (existing !== -1) {
    state.compareKeys.splice(existing, 1);
    showToast(t('toastRemoved'));
  } else {
    if (state.compareKeys.length >= 2) {
      showToast(t('toastMax'));
      return;
    }
    state.compareKeys.push(key);
    showToast(t('toastAdded'));
  }
  persistCompare();
  renderCompareTray();
  refreshCompareButtons();
  syncDetailCompareButton();
}

function removeFromCompare(key) {
  state.compareKeys = state.compareKeys.filter(k => k !== key);
  persistCompare();
  renderCompareTray();
  refreshCompareButtons();
  syncDetailCompareButton();
  if (state.route?.view === 'compare') {
    if (state.compareLeft === key) state.compareLeft = '';
    if (state.compareRight === key) state.compareRight = '';
    updateCompareQuery();
    renderCurrentRoute({ focus: false, scroll: false });
  }
}

function refreshCompareButtons() {
  document.querySelectorAll('[data-compare-key]').forEach(button => {
    const key = button.getAttribute('data-compare-key');
    const selected = state.compareKeys.includes(key);
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    const label = selected ? t('comparedShort') : t('compareShort');
    button.innerHTML = `${icon(selected ? 'check' : 'compare')} <span>${esc(label)}</span>`;
  });
}

function renderCompareTray() {
  const tray = document.getElementById('compare-tray');
  if (!tray) return;
  const keys = state.compareKeys.filter(key => byKey(key));
  const show = keys.length > 0 && state.route?.view !== 'compare';
  tray.hidden = !show;
  document.body.classList.toggle('has-tray', show);
  if (!show) return;
  const count = document.getElementById('compare-count');
  if (count) count.textContent = `${keys.length}/2`;
  const items = document.getElementById('compare-tray-items');
  if (!items) return;
  items.innerHTML = keys.map(key => {
    const d = byKey(key);
    if (!d) return '';
    const label = `${localizedName(d)} · ${tr(animalMeta(d.animal))}`;
    return `<span class="tray-item"><span>${esc(label)}</span><button type="button" data-tray-remove="${esc(key)}" aria-label="${esc(t('clear'))}: ${esc(label)}">${icon('x')}</button></span>`;
  }).join('');
  const go = document.getElementById('compare-go');
  if (go) go.setAttribute('aria-disabled', String(keys.length < 2));
}


/* =========================================================
   VetAtlas — home page
   ========================================================= */

const homeSearchBindings = new WeakMap();
function renderHome(main, { preserveSearch = false } = {}) {
  document.title = t('siteTitle');
  const total = state.data.diseases.length;
  const order = ['dog', 'cat', 'cattle', 'sheep', 'poultry'];
  const animalCards = [...state.data.animals].sort((a, b) => (order.indexOf(a.id) + 1 || 9) - (order.indexOf(b.id) + 1 || 9)).map(animal => {
    const count = state.data.diseases.filter(disease => disease.animal === animal.id).length;
    const cardName = ({dog:'navDog',cat:'navCat',cattle:'navCattle',sheep:'navSheep',poultry:'navPoultry'})[animal.id];
    return `<a class="animal-card" data-species="${esc(animal.id)}" href="#/${encodeURIComponent(animal.id)}">
      <span class="animal-card__photo" aria-hidden="true"></span>
      <div class="animal-card__copy">
        <h3>${esc(cardName ? t(cardName) : tr(animal))}</h3>
        <p>${esc(t('homeDiseaseCount', { count: formatNumber(count) }))}</p>
      </div>
      <span class="animal-card__cta" aria-hidden="true">${icon('arrow-right')}</span>
    </a>`;
  }).join('');

  const copy = {
    en: { title:'The Veterinary Disease Encyclopedia', intro:'A field journal for the health of companion, farm and poultry animals.', promise:'Clear, practical, evidence-informed veterinary knowledge.', species:'Browse by species', search:'Search', tools:'Clinical study tools', featured:'Common diseases', featuredIntro:'Essential conditions for veterinary study and practice.', all:'View all articles', directory:'Explore the disease encyclopedia', photo:'AI-generated species illustrations, not clinical photographs' },
    ku: { title:'ئینسایکڵۆپیدیای نەخۆشییە ئاژەڵییەکان', intro:'گۆڤارێکی زانستی بۆ تەندروستی ئاژەڵە ماڵییەکان، کێڵگە و باڵندەکان.', promise:'زانیاریی ڤێتەرنەری ڕوون و کرداری، پشتبەستوو بە بەڵگە.', species:'گەڕان بەپێی جۆری ئاژەڵ', search:'گەڕان', tools:'ئامرازەکانی خوێندنی کلینیکی', featured:'نەخۆشییە باوەکان', featuredIntro:'نەخۆشییە گرنگەکان بۆ خوێندن و کاری ڤێتەرنەری.', all:'هەموو بابەتەکان', directory:'ئینسایکڵۆپیدیا ببینە', photo:'وێنەی جۆری ئاژەڵ دروستکراو بە AI، نەک وێنەی کلینیکی' },
    ar: { title:'موسوعة الأمراض البيطرية', intro:'مجلة ميدانية لصحة الحيوانات الأليفة وحيوانات المزرعة والدواجن.', promise:'معرفة بيطرية واضحة وعملية مبنية على الأدلة.', species:'تصفح حسب نوع الحيوان', search:'بحث', tools:'أدوات الدراسة السريرية', featured:'أمراض شائعة', featuredIntro:'حالات أساسية للدراسة والممارسة البيطرية.', all:'عرض كل المقالات', directory:'استكشف موسوعة الأمراض', photo:'صور توضيحية للأنواع مولدة بالذكاء الاصطناعي وليست صوراً سريرية' }
  };
  const j = { ...(copy[state.lang] || copy.en), title:t('uiJournalTitle'), intro:t('uiJournalIntro'),
    promise:t('uiJournalPromise'), species:t('uiJournalSpecies'), all:t('uiJournalAll'),
    tools:t('uiJournalTools'), directory:t('uiJournalDirectory') };
  // The editorial reading list points only to existing, published catalog records.
  // Order is intentional, not a numerical or geographic prevalence ranking.
  const featuredIds = [
    ['dog','dog-atopic-dermatitis'], ['cat','cat-periodontal-disease'],
    ['cattle','mastitis'], ['sheep','foot-rot'], ['poultry','newcastle-disease-in-chickens']
  ];
  const featured = featuredIds.map(([animal,id]) => state.data.diseases.find(d => d.animal === animal && d.id === id)).filter(Boolean);
  const featuredCards = featured.map(d => `<a class="journal-article" href="${diseasePath(d)}" data-species="${esc(d.animal)}">
    <span class="journal-article__image" aria-hidden="true"></span>
    <span class="journal-article__body"><span class="journal-article__species">${esc(tr(animalMeta(d.animal)))}</span>
    <h3>${esc(localizedName(d))}</h3><p>${esc(localizedSummary(d))}</p></span>
    <span class="journal-article__arrow" aria-hidden="true">${icon('arrow-right')}</span></a>`).join('');
  const markup = `
    <div class="journal-home">
      <section class="journal-cover container" aria-labelledby="journal-title">
        <div class="journal-intro">
          <p class="eyebrow">VETATLAS</p>
          <h1 id="journal-title">${esc(j.title)}</h1>
          <p class="journal-deck">${esc(j.intro)}</p>
          <p class="journal-promise">${esc(j.promise)}</p>
        </div>
        <section class="home-species journal-species" aria-label="${esc(j.species)}">
          <div class="journal-species-heading"><h2>${esc(j.species)}</h2><a href="diseases.html">${esc(j.all)} ${icon('arrow-right')}</a></div>
          <div class="animal-grid journal-species-grid">${animalCards}</div>
        </section>
        <div class="journal-search">
          <div class="hero-search">
            <form role="search" id="home-search-form" class="search-control" autocomplete="off">
              <label class="sr-only" for="home-search">${esc(t('heroSearchLabel'))}</label>
              ${icon('search')}
              <input class="input" id="home-search" type="search" placeholder="${esc(t('heroSearchPlaceholder'))}"
                aria-controls="home-search-results" autocomplete="off" spellcheck="false">
              <button class="clear-search" id="home-search-clear" type="button" hidden aria-label="${esc(t('clear'))}">${icon('x')}</button>
              <button class="btn btn--primary hero-search__submit" type="submit" aria-label="${esc(j.search)}">${esc(j.search)}</button>
            </form>
            <div class="home-search-results" id="home-search-results" aria-live="polite" hidden></div>
          </div>
          <div class="hero-quick journal-quick">
            <span>${esc(t('heroQuickLabel'))}</span>
            <button class="quick-tag" type="button" data-quick-search="${esc(t('heroQuickMastitis'))}">${esc(t('heroQuickMastitis'))}</button>
            <button class="quick-tag" type="button" data-quick-search="${esc(t('heroQuickFever'))}">${esc(t('heroQuickFever'))}</button>
            <button class="quick-tag" type="button" data-quick-search="${esc(t('heroQuickBloat'))}">${esc(t('heroQuickBloat'))}</button>
          </div>
        </div>
      </section>
      <section class="container journal-tools-section"  aria-labelledby="journal-tools-title">
        <h2 id="journal-tools-title">${esc(j.tools)}</h2>
        <div class="feature-strip journal-tools">
          <a class="feature-strip__item" href="diseases.html"><span class="feature-strip__icon">${icon('book')}</span><span><h3>${esc(t('navDirectory'))}</h3><p>${esc(j.directory)}</p></span><span class="feature-strip__arrow">${icon('arrow-right')}</span></a>
          <a class="feature-strip__item" href="#/compare">
            <span class="feature-strip__icon">${icon('compare')}</span>
            <span><h3>${esc(t('compareFeatureTitle'))}</h3><p>${esc(t('compareFeatureDesc'))}</p></span>
            <span class="feature-strip__arrow">${icon('arrow-right')}</span>
          </a>
          <a class="feature-strip__item" href="#/checker">
            <span class="feature-strip__icon">${icon('stethoscope')}</span>
            <span><h3>${esc(t('checkerFeatureTitle'))}</h3><p>${esc(t('checkerFeatureDesc'))}</p></span>
            <span class="feature-strip__arrow">${icon('arrow-right')}</span>
          </a>
          <a class="feature-strip__item" href="#/assistant">
            <span class="feature-strip__icon">${icon('spark')}</span>
            <span><h3>${esc(t('navAI'))}</h3><p>${esc(t('homeAIDesc'))}</p></span>
            <span class="feature-strip__arrow">${icon('arrow-right')}</span>
          </a>
        </div>

      </section>
      ${featured.length ? `<section class="container journal-reading" aria-labelledby="journal-reading-title">
        <div class="journal-reading-head"><div><h2 id="journal-reading-title">${esc(j.featured)}</h2><p>${esc(j.featuredIntro)}</p></div><a href="diseases.html">${esc(j.all)} ${icon('arrow-right')}</a></div>
        <div class="journal-article-grid">${featuredCards}</div>
        <p class="journal-photo-note">${esc(j.photo)}</p>
      </section>` : ''}
      <section class="container journal-tools-section" aria-labelledby="brand-about-title">
        <h2 id="brand-about-title">${esc(t('uiBrandAboutTitle'))}</h2>
        <p>${esc(t('uiBrandAboutScope'))}</p>
        <p>${esc(t('uiBrandAboutLanguage'))}</p>
      </section>
      <section class="container journal-index">
        <div class="hero-stats">
          <div class="hero-stat">${icon('book')}<strong>${formatNumber(total)}</strong><span>${esc(t('statDiseases'))}</span></div>
          <div class="hero-stat">${icon('stethoscope')}<strong>${formatNumber(state.data.animals.length)}</strong><span>${esc(t('statSpecies'))}</span></div>
          <div class="hero-stat">${icon('globe')}<strong>${formatNumber(3)}</strong><span>${esc(t('statLanguages'))} <small>(English / کوردی / العربية)</small></span></div>
        </div>

      </section>
    </div>`;

  const prior = main.querySelector(':scope > .journal-home');
  if (prior) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const next = template.content.querySelector('.journal-home');
    const intro = prior.querySelector('.journal-intro');
    const nextIntro = next.querySelector('.journal-intro');
    if (intro && nextIntro) {
      // Keep the original headline DOM node for a stable first paint, and preserve it
      // on cloud reconciliation; update only the translated copy when it changes.
      for (const selector of ['h1', '.journal-deck', '.journal-promise']) {
        const current = intro.querySelector(selector), value = nextIntro.querySelector(selector)?.textContent;
        if (current && value != null && current.textContent !== value) current.textContent = value;
      }
      prior.querySelector('.journal-species').replaceWith(next.querySelector('.journal-species'));
      const priorForm = prior.querySelector('#home-search-form');
      const binding = priorForm && homeSearchBindings.get(priorForm);
      if (!preserveSearch || !binding || binding.lang !== state.lang) {
        prior.querySelector('.journal-search').replaceWith(next.querySelector('.journal-search'));
      }
      for (const child of [...prior.children]) if (!child.matches('.journal-cover')) child.remove();
      for (const child of [...next.children]) if (!child.matches('.journal-cover')) prior.append(child);
      prior.classList.remove('journal-shell');
      // Remove the old offline notice, if present, before the route inserts a new one.
      for (const child of [...main.children]) if (child !== prior) child.remove();
    } else main.innerHTML = markup;
  } else main.innerHTML = markup;
  setupHomeSearch();
}

function setupHomeSearch() {
  const form = document.getElementById('home-search-form');
  const input = document.getElementById('home-search');
  const clear = document.getElementById('home-search-clear');
  const results = document.getElementById('home-search-results');
  if (!form || !input || !results) return;
  const existing = homeSearchBindings.get(form);
  if (existing) { existing.refresh(); return; }
  const queryParam = parseRoute().params.get('q');
  input.value = queryParam !== null ? queryParam.slice(0, 150) : state.homeQuery;
  input.maxLength = 150;

  const resultLink = (d, query = '') => {
    const meta = `${tr(animalMeta(d.animal))} · ${tr(typeMeta(d.type))}`;
    return `<a class="result-link" data-recent-key="${esc(compareKey(d))}" href="${diseasePath(d)}">
      <span class="result-link__icon">${icon(animalIcon(d.animal))}</span>
      <span class="result-link__main"><strong>${searchHighlight(localizedName(d), query)}</strong><small>${esc(meta)}</small></span>
      ${icon('arrow-right')}
    </a>`;
  };
  const persistQuery = () => {
    try {
      const params = parseRoute().params;
      const query = input.value.trim().slice(0, 150);
      if (query) params.set('q', query); else params.delete('q');
      history.replaceState(null, '', '#/' + (params.toString() ? '?' + params.toString() : ''));
    } catch { /* URL sharing remains optional */ }
  };
  const run = ({ showRecent = false } = {}) => {
    const query = input.value.trim();
    state.homeQuery = query;
    if (clear) clear.hidden = query.length === 0;
    if (query.length < 2) {
      const recent = showRecent && !query ? recentSearches().map(byKey).filter(Boolean) : [];
      results.hidden = recent.length === 0;
      results.innerHTML = recent.length ? `<div class="home-search-results__meta"><span>${esc(searchT('recent'))}</span><button class="link-button" type="button" data-clear-recent>${esc(searchT('clearRecent'))}</button></div>${recent.map(d => resultLink(d)).join('')}` : '';
      return;
    }
    const matches = searchMatches(query);
    results.hidden = false;
    if (!matches.length) {
      results.innerHTML = `<div class="home-search-results__empty"><strong>${esc(t('searchNoResults'))}</strong><p>${esc(searchT('refine'))}</p></div>`;
      return;
    }
    const shown = matches.slice(0, 7);
    results.innerHTML = `
      <div class="home-search-results__meta">
        <span>${esc(matches[0].fuzzy ? searchT('similar') : t('searchResultsLabel'))}</span>
        <span>${esc(t('searchMatches', { count: formatNumber(matches.length) }))}</span>
      </div>
      ${shown.map(result => resultLink(result.disease, query)).join('')}`;
  };

  let composing = false;
  homeSearchBindings.set(form, { lang: state.lang, refresh: () => {
    if (!composing) run({ showRecent: document.activeElement === input });
  } });
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; run(); });
  input.addEventListener('input', event => { if (!event.isComposing && !composing) run(); });
  input.addEventListener('focus', () => { if (!input.value.trim()) run({ showRecent: true }); });
  results.addEventListener('click', event => {
    const clearRecent = event.target.closest('[data-clear-recent]');
    if (clearRecent) { PREF.set(recentSearchKey, '[]'); run(); input.focus(); return; }
    const link = event.target.closest('[data-recent-key]');
    if (link) rememberSearch(link.dataset.recentKey);
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      const first = results.querySelector('.result-link');
      if (first) { event.preventDefault(); first.focus(); }
    }
    if (event.key === 'Escape') {
      results.hidden = true;
    }
  });
  results.addEventListener('keydown', event => {
    const links = [...results.querySelectorAll('.result-link')];
    const index = links.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' && index > -1) {
      event.preventDefault();
      (links[index + 1] || links[0]).focus();
    }
    if (event.key === 'ArrowUp' && index > -1) {
      event.preventDefault();
      if (index === 0) input.focus();
      else links[index - 1].focus();
    }
    if (event.key === 'Escape') {
      results.hidden = true;
      input.focus();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) { input.focus(); return; }
    persistQuery();
    run();
    const first = results.querySelector('.result-link');
    if (first) first.focus();
    else showToast(t('searchNoResults'));
  });
  clear?.addEventListener('click', () => {
    input.value = '';
    state.homeQuery = '';
    persistQuery();
    clear.hidden = true;
    results.hidden = true;
    results.innerHTML = '';
    input.focus();
  });
  document.querySelectorAll('[data-quick-search]').forEach(button => {
    button.addEventListener('click', () => {
      input.value = button.getAttribute('data-quick-search') || '';
      run();
      input.focus();
    });
  });
  run();
}


/* =========================================================
   VetAtlas — cattle / sheep list pages
   ========================================================= */

function renderListPage(main, animal) {
  const animalData = animalMeta(animal);
  const animalTitle = t('companionList', { animal: tr(animalData) });
  const title = animal === 'cattle' ? t('cattleListTitle') : animal === 'sheep' ? t('sheepListTitle') : animal === 'poultry' ? t('poultryListTitle') :
    isCompanion(animal) && state.lang === 'en' ? t(animal === 'dog' ? 'dogList' : 'catList') : animalTitle;
  const intro = animal === 'cattle' ? t('cattleListIntro') : animal === 'sheep' ? t('sheepListIntro') : animal === 'poultry' ? t('poultryListIntro') : t('companionIntro');
  const total = state.data.diseases.filter(d => d.animal === animal).length;
  const filters = state.listFilters[animal] || (state.listFilters[animal] = {});
  const params = parseRoute().params;
  const valid = (key, items) => items.some(item => item.id === params.get(key)) ? params.get(key) : 'all';
  const scoped = state.data.diseases.filter(d => d.animal === animal);
  const availableTypes = new Set(scoped.map(d => d.type)), availableSystems = new Set(scoped.flatMap(d => d.systems || []));
  Object.assign(filters, {
    q: (params.get('q') || '').slice(0, 150),
    type: valid('type', state.data.types.filter(item => availableTypes.has(item.id))),
    system: valid('system', state.data.systems.filter(item => availableSystems.has(item.id))),
    severity: valid('severity', state.data.severities),
    zoonotic: ['yes', 'no'].includes(params.get('zoonotic')) ? params.get('zoonotic') : 'all',
    sort: ['az','za'].includes(params.get('sort')) ? params.get('sort') : 'relevance',
    page: Math.max(1, Math.min(10000, Math.floor(Number(params.get('page')) || 1)))
  });
  document.title = `${title} — VetAtlas`;

  const typeOptions = state.data.types
    .filter(type => state.data.diseases.some(d => d.animal === animal && d.type === type.id))
    .map(type => `<option value="${esc(type.id)}"${filters.type === type.id ? ' selected' : ''}>${esc(tr(type))}</option>`).join('');
  const systemOptions = state.data.systems
    .filter(system => state.data.diseases.some(d => d.animal === animal && d.systems?.includes(system.id)))
    .map(system => `<option value="${esc(system.id)}"${filters.system === system.id ? ' selected' : ''}>${esc(tr(system))}</option>`).join('');
  const severityOptions = state.data.severities
    .map(severity => `<option value="${esc(severity.id)}"${filters.severity === severity.id ? ' selected' : ''}>${esc(tr(severity))}</option>`).join('');

  main.innerHTML = `
    <div class="container inner-page">
      <nav class="breadcrumbs" aria-label="${esc(t('uiBreadcrumb'))}">
        <a href="#/">${esc(t('navHome'))}</a>
        ${icon('chevron-down')}
        <span aria-current="page">${esc(tr(animalData))}</span>
      </nav>
      <header class="page-head atlas-list-hero" data-species="${esc(animal)}">
        <div class="atlas-list-hero__image" aria-hidden="true"></div>
        <p class="eyebrow">${icon(animalIcon(animal))} ${esc(tr(animalData))}</p>
        <h1>${esc(title)}</h1>
        <p>${esc(intro)}</p>
        <div class="page-head__meta">
          <span class="pill">${icon(animalIcon(animal))} ${esc(t('conditionsCount', { count: formatNumber(total) }))}</span>
        </div>
      </header>

      <nav class="atlas-species-switch" aria-label="${esc(t('mobileBrowse'))}">
        ${['dog','cat','cattle','sheep','poultry'].filter(id => state.data.animals.some(item => item.id === id)).map(id => {
          const label = t(({dog:'navDog',cat:'navCat',cattle:'navCattle',sheep:'navSheep',poultry:'navPoultry'})[id]);
          return `<a class="atlas-species-tab${id === animal ? ' is-active' : ''}" href="#/${encodeURIComponent(id)}"${id === animal ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
        }).join('')}
      </nav>
      <section class="filter-panel atlas-list-filters" aria-label="${esc(t('filterResults'))}">
        <div class="filter-grid">
          <div class="field filter-grid__search">
            <label for="list-search">${esc(t('searchDiseases'))}</label>
            <div class="search-control">
              ${icon('search')}
              <input class="input" id="list-search" type="search" maxlength="150" value="${esc(filters.q)}" placeholder="${esc(t('searchPlaceholder'))}" autocomplete="off">
              <button class="clear-search" id="list-search-clear" type="button" ${filters.q ? '' : 'hidden'} aria-label="${esc(t('clear'))}">${icon('x')}</button>
            </div>
          </div>
          <div class="field">
            <label for="filter-type">${esc(t('typeFilter'))}</label>
            <select class="select" id="filter-type">
              <option value="all">${esc(t('allTypes'))}</option>
              ${typeOptions}
            </select>
          </div>
          <div class="field">
            <label for="filter-system">${esc(t('systemFilter'))}</label>
            <select class="select" id="filter-system">
              <option value="all">${esc(t('allSystems'))}</option>
              ${systemOptions}
            </select>
          </div>
          <div class="field">
            <label for="filter-severity">${esc(t('severityFilter'))}</label>
            <select class="select" id="filter-severity">
              <option value="all">${esc(t('allSeverities'))}</option>
              ${severityOptions}
            </select>
          </div>
          <div class="field">
            <label for="filter-zoonotic">${esc(searchT('zoonotic'))}</label>
            <select class="select" id="filter-zoonotic">
              <option value="all">${esc(searchT('all'))}</option>
              <option value="yes"${filters.zoonotic === 'yes' ? ' selected' : ''}>${esc(searchT('yes'))}</option>
              <option value="no"${filters.zoonotic === 'no' ? ' selected' : ''}>${esc(searchT('no'))}</option>
            </select>
          </div>
        </div>
        <div class="filter-actions">
          <p class="filter-actions__summary" id="filter-summary"></p>
          <div class="filter-actions__right">
            <button class="link-button" id="clear-filters" type="button">${icon('x')} ${esc(t('clearAllFilters'))}</button>
          </div>
        </div>
      </section>
      <p class="sr-only" id="list-live" role="status" aria-live="polite"></p>
      <section id="disease-results" aria-labelledby="list-results-heading"></section>
    </div>`;

  setupListPage(animal);
}

function setupListPage(animal) {
  if (!state.listFilters[animal]) {
    state.listFilters[animal] = { q: '', type: 'all', system: 'all', severity: 'all', sort: 'az' };
  }
  const filters = state.listFilters[animal];
  const search = document.getElementById('list-search');
  const clearSearch = document.getElementById('list-search-clear');
  const type = document.getElementById('filter-type');
  const system = document.getElementById('filter-system');
  const severity = document.getElementById('filter-severity');
  const zoonotic = document.getElementById('filter-zoonotic');
  const clearAll = document.getElementById('clear-filters');

  const update = ({ sync = false, feedback = false, resetPage = true } = {}) => {
    if (resetPage) filters.page = 1;
    if (sync) {
      if (search) search.value = filters.q;
      if (type) type.value = filters.type;
      if (system) system.value = filters.system;
      if (severity) severity.value = filters.severity;
      if (zoonotic) zoonotic.value = filters.zoonotic;
    }
    if (clearSearch) clearSearch.hidden = !filters.q;
    if (clearAll) clearAll.disabled = !hasActiveFilters(filters);
    refreshListResults(animal);
    updateListQuery(animal, filters);
    if (feedback) cueUpdate(document.getElementById('list-results-heading'));
  };

  search?.addEventListener('input', () => {
    filters.q = search.value;
    update();
  });
  type?.addEventListener('change', () => { filters.type = type.value; update({ feedback: true }); });
  system?.addEventListener('change', () => { filters.system = system.value; update({ feedback: true }); });
  severity?.addEventListener('change', () => { filters.severity = severity.value; update({ feedback: true }); });
  zoonotic?.addEventListener('change', () => { filters.zoonotic = zoonotic.value; update({ feedback: true }); });
  clearSearch?.addEventListener('click', () => {
    filters.q = '';
    update({ sync: true, feedback: true });
    search?.focus();
  });
  clearAll?.addEventListener('click', () => {
    resetListFilters(animal);
    update({ sync: true, feedback: true });
    search?.focus();
  });

  const results = document.getElementById('disease-results');
  results?.addEventListener('click', event => {
    const pageButton = event.target.closest('button[data-list-page]');
    if (pageButton) {
      filters.page = Number(pageButton.dataset.listPage);
      refreshListResults(animal);
      updateListQuery(animal, filters);
      const heading = document.getElementById('list-results-heading');
      cueUpdate(heading);
      heading?.focus();
      return;
    }
    const compareButton = event.target.closest('[data-compare-key]');
    if (compareButton) {
      event.preventDefault();
      toggleCompare(compareButton.getAttribute('data-compare-key'));
      return;
    }
    const remove = event.target.closest('[data-remove-filter]');
    if (remove) {
      const key = remove.getAttribute('data-remove-filter');
      filters[key] = key === 'q' ? '' : 'all';
      update({ sync: true, feedback: true });
      return;
    }
    const reset = event.target.closest('[data-reset-list]');
    if (reset) {
      resetListFilters(animal);
      update({ sync: true, feedback: true });
      search?.focus();
    }
  });
  results?.addEventListener('change', event => {
    if (event.target.id === 'list-sort') {
      filters.sort = event.target.value;
      update({ feedback: true });
      document.getElementById('list-sort')?.focus();
    }
  });

  update({ resetPage: false });
}

function updateListQuery(animal, filters) {
  if (parseRoute().animal !== animal || parseRoute().view !== 'list') return;
  const params = new URLSearchParams();
  for (const key of ['q', 'type', 'system', 'severity', 'zoonotic', 'sort']) {
    const value = filters[key];
    if (value && value !== 'all' && value !== 'relevance') params.set(key, value);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  try { history.replaceState(null, '', '#/' + encodeURIComponent(animal) + (params.toString() ? '?' + params.toString() : '')); } catch {}
}

function hasActiveFilters(filters) {
  return Boolean(filters.q || filters.type !== 'all' || filters.system !== 'all' || filters.severity !== 'all' || filters.zoonotic === 'yes' || filters.zoonotic === 'no');
}

function resetListFilters(animal) {
  Object.assign(state.listFilters[animal], { q: '', type: 'all', system: 'all', severity: 'all', zoonotic: 'all', sort: 'relevance' });
}

function refreshListResults(animal) {
  const container = document.getElementById('disease-results');
  if (!container) return;
  if (!state.listFilters[animal]) {
    state.listFilters[animal] = { q: '', type: 'all', system: 'all', severity: 'all', sort: 'az' };
  }
  const filters = state.listFilters[animal];
  const all = state.data.diseases.filter(d => d.animal === animal);
  const queryMatches = filters.q.trim() ? searchMatches(filters.q, animal) : null;
  const searchRank = queryMatches ? new Map(queryMatches.map((match, i) => [match.disease.id, i])) : null;
  const filtered = all.filter(d =>
    (!searchRank || searchRank.has(d.id)) &&
    (filters.type === 'all' || d.type === filters.type) &&
    (filters.system === 'all' || d.systems?.includes(filters.system)) &&
    (filters.severity === 'all' || d.severity === filters.severity) &&
    (filters.zoonotic !== 'yes' && filters.zoonotic !== 'no' || d.zoonotic === (filters.zoonotic === 'yes'))
  ).sort((a, b) => {
    if (searchRank && filters.sort === 'relevance') return searchRank.get(a.id) - searchRank.get(b.id);
    const result = sortCollator().compare(localizedName(a), localizedName(b));
    return filters.sort === 'za' ? -result : result;
  });

  const summary = document.getElementById('filter-summary');
  if (summary) summary.textContent = t('showingCount', { visible: formatNumber(filtered.length), total: formatNumber(all.length) });
  const live = document.getElementById('list-live');
  if (live) live.textContent = t('showingCount', { visible: formatNumber(filtered.length), total: formatNumber(all.length) });
  const pageSize = 24;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(1, Math.min(filters.page || 1, pageCount));
  filters.page = page;
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  const active = [];
  if (filters.zoonotic === 'yes' || filters.zoonotic === 'no') active.push({ key:'zoonotic', label:`${searchT('zoonotic')}: ${searchT(filters.zoonotic)}` });
  if (filters.q) active.push({ key: 'q', label: `${t('searchShort')}: ${filters.q}` });
  if (filters.type !== 'all') active.push({ key: 'type', label: `${t('typeShort')}: ${tr(typeMeta(filters.type))}` });
  if (filters.system !== 'all') active.push({ key: 'system', label: `${t('systemShort')}: ${tr(systemMeta(filters.system))}` });
  if (filters.severity !== 'all') active.push({ key: 'severity', label: `${t('severityShort')}: ${tr(severityMeta(filters.severity))}` });

  container.innerHTML = `
    <div class="results-bar">
      <h2 id="list-results-heading" tabindex="-1">${esc(t('showingCount', { visible: formatNumber(filtered.length), total: formatNumber(all.length) }))}</h2>
      <label class="results-bar__sort">${icon('sort')} <span>${esc(t('sortBy'))}</span>
        <select id="list-sort" aria-label="${esc(t('sortBy'))}">
          <option value="relevance"${filters.sort === 'relevance' ? ' selected' : ''}>${esc(searchT('relevance'))}</option>
          <option value="az"${filters.sort === 'az' ? ' selected' : ''}>${esc(t('sortAz'))}</option>
          <option value="za"${filters.sort === 'za' ? ' selected' : ''}>${esc(t('sortZa'))}</option>
        </select>
      </label>
    </div>
    ${active.length ? `<div class="active-filters" aria-label="${esc(t('activeFilters'))}">${active.map(item => `
      <span class="filter-chip">${esc(item.label)} <button type="button" data-remove-filter="${esc(item.key)}" aria-label="${esc(t('removeFilter', { name: item.label }))}">${icon('x')}</button></span>
    `).join('')}</div>` : ''}
    ${queryMatches?.[0]?.fuzzy ? `<p class="catalog-search-note">${esc(searchT('similar'))}</p>` : ''}
    ${visible.length ? `<ul class="disease-grid">${visible.map(d => {
      try { return renderDiseaseCard(d, filters.q); }
      catch (error) { console.error('Disease card could not render:', d?.id, error); return ''; }
    }).join('')}</ul>` : `
      <div class="empty-state">
        <span class="empty-state__icon">${icon('search')}</span>
        <h3>${esc(t(all.length ? 'noDiseasesTitle' : 'noPublishedTitle'))}</h3>
        <p>${esc(t(all.length ? 'noDiseasesBody' : 'noPublishedBody'))}</p>
        ${filters.q ? `<p>${esc(searchT('refine'))}</p>` : ''}
        ${all.length ? `<button class="btn btn--secondary btn--small" type="button" data-reset-list>${esc(t('resetFilters'))}</button>` : ''}
      </div>`}
    ${pageCount > 1 ? `<div class="catalog-pagination">
      <button class="btn btn--secondary btn--small" type="button" data-list-page="${page - 1}"${page === 1 ? ' disabled' : ''}>${esc(t('previousPage'))}</button>
      <span role="status">${esc(t('pageCount', { page: formatNumber(page), total: formatNumber(pageCount) }))}</span>
      <button class="btn btn--secondary btn--small" type="button" data-list-page="${page + 1}"${page === pageCount ? ' disabled' : ''}>${esc(t('nextPage'))}</button>
    </div>` : ''}`;

  initCloudPhotos(container);
  refreshCompareButtons();
}

function renderDiseaseCard(d, query = '') {
  const other = altName(d);
  const href = diseasePath(d);
  const diseaseSystems = Array.isArray(d.systems) ? d.systems : (typeof d.systems === 'string' ? d.systems.split(',').map(value => value.trim()).filter(Boolean) : []);
  const primarySystem = diseaseSystems[0] || 'systemic';
  const systems = diseaseSystems.slice(0, 3).map(systemChip).join('');
  const photo = imageSrc(d) || hasCloudPhotoToLoad(d)
    ? photoDisclosure(d, `<div class="disease-card__media photo-status" data-vet-cloud-photo="${esc(compareKey(d))}" role="status"><span>${esc(t('loading'))}</span></div>`, true) : '';
  return `<li class="disease-card card-focus">
    ${photo}
    <div class="disease-card__top">
      <span class="disease-card__icon">${icon(SYSTEM_ICONS[primarySystem] || 'pulse')}</span>
      <div class="disease-card__badges">
        ${typePill(d)}
        ${meatBadge(d)}
        ${d.zoonotic ? `<span class="pill pill--zoonotic">${icon('alert')} ${esc(t('zoonoticShort'))}</span>` : ''}
        ${d.notifiable ? `<span class="pill pill--reportable">${icon('alert')} ${esc(t('reportableShort'))}</span>` : ''}
      </div>
    </div>
    <h3><a href="${href}">${searchHighlight(localizedName(d), query)}</a></h3>
    ${other ? `<p class="disease-card__alt-name" lang="${other.lang}" dir="${langDir(other.lang)}">${esc(other.value)}</p>` : '<span class="disease-card__alt-name"></span>'}
    <p class="disease-card__summary">${searchHighlight(localizedSummary(d), query)}</p>
    <div class="disease-card__systems">${systems}</div>
    <div class="disease-card__footer">
      <span class="severity severity--${esc(d.severity)}">${esc(tr(severityMeta(d.severity)))}</span>
      <div class="disease-card__footer-actions">
        <button class="disease-card__compare" type="button" data-compare-key="${esc(compareKey(d))}" aria-pressed="${isComparing(d)}">${icon(isComparing(d) ? 'check' : 'compare')} <span>${esc(isComparing(d) ? t('comparedShort') : t('compareShort'))}</span></button>
        <a class="disease-card__view" href="${href}">${esc(t('viewDetails'))} ${icon('arrow-right')}</a>
      </div>
    </div>
  </li>`;
}


/* =========================================================
   VetAtlas — disease detail page
   ========================================================= */

function photoDisclosure(d, content, card = false) {
  return `<details class="catalog-graphic${card ? ' catalog-graphic--card' : ''}" data-vet-reveal><summary>${esc(t(d.imageCredit?.graphic === true ? 'graphicImage' : 'clinicalImage'))} ${icon('chevron-down', 'disclosure-chevron')}</summary>${content}</details>`;
}

function renderClinicalImage(d, alreadyGated = false) {
  const src = imageSrc(d);
  if (!alreadyGated && (src || (hasCloudPhotoToLoad(d) && d.image == null))) {
    return photoDisclosure(d, `<p class="catalog-image-placeholder photo-status" data-vet-cloud-photo="${esc(compareKey(d))}" data-photo-view="detail" role="status">${esc(t('loading'))}</p>`);
  }
  if (!src || !alreadyGated) return `<p class="catalog-image-placeholder">${icon('info')} ${esc(t('imageUnavailable'))}</p>`;
  const credit = d.imageCredit;
  const source = referenceLink(credit?.source);
  const license = referenceLink(credit?.licenseUrl);
  const sized = Number.isInteger(credit?.width) && credit.width > 0 && Number.isInteger(credit?.height) && credit.height > 0;
  const figure = `<figure class="detail-figure">
    <img src="${esc(src)}" alt="${esc(d.imageAlt || localizedName(d))}"${sized ? ` width="${credit.width}" height="${credit.height}"` : ''} loading="eager" fetchpriority="high" decoding="async">
    ${source ? `<figcaption><a href="${esc(source)}" rel="noreferrer">${esc(t('imageSource'))}</a>${credit.title ? ' · <bdi>' + esc(credit.title) + '</bdi>' : ''} · <bdi>${esc(credit.author)}</bdi> · ${license ? `<a href="${esc(license)}" rel="noreferrer"><bdi>${esc(credit.license)}</bdi></a>` : `<bdi>${esc(credit.license)}</bdi>`}${credit.changes ? ` · ${esc(t('imageResized'))}` : ''}</figcaption>` : ''}
  </figure>`;
  return figure;
}

// Only link an unambiguous exact catalog title or recorded alias for the same
// species. Never guess a destination from a partial match or create a dead link.
function differentialDiseaseMatch(label, current) {
  if (typeof label !== 'string') return null;
  const key = normalized(label);
  if (!key) return null;
  const matches = (state.data?.diseases || []).filter(candidate => {
    if (candidate.animal !== current.animal || candidate.id === current.id) return false;
    const names = typeof candidate.name === 'string' ? [candidate.name] : Object.values(candidate.name || {});
    const labels = [...names, ...(Array.isArray(candidate.aliases) ? candidate.aliases : [])];
    return labels.some(name => typeof name === 'string' && (
      normalized(name) === key || (name.includes('(') && normalized(name.replace(/\s*\([^()]*\)\s*$/, '')) === key)
    ));
  });
  return matches.length === 1 ? matches[0] : null;
}

function renderDifferential(item, current) {
  const match = differentialDiseaseMatch(item, current);
  return match ? `<li><a class="differential-link" href="${esc(diseasePath(match))}"><span data-clinical-label>${esc(item)}</span> ${icon('arrow-right','icon-flow')}</a></li>` : `<li><span data-clinical-label>${esc(item)}</span></li>`;
}

function renderDetailPage(main, d) {
  d = collectDiseaseReferences(d);
  const animal = animalMeta(d.animal);
  const en = state.lang === 'en' ? '' : ' lang="en" dir="ltr"';
  const otherNames = ['en', 'ku', 'ar']
    .filter(lang => lang !== state.lang && d.name?.[lang] && d.name[lang] !== localizedName(d))
    .map(lang => `<span lang="${lang}" dir="${langDir(lang)}"><bdi>${esc(d.name[lang])}</bdi></span>`)
    .join('');
  const systems = (d.systems || []).map(systemChip).join('');
  const aliases = (d.aliases || []).join(', ');
  const key = compareKey(d);
  const alternate = d.conditionKey && state.data.diseases.find(item => item.conditionKey === d.conditionKey && item.animal !== d.animal);
  const differentials = Array.isArray(d.differentials) ? d.differentials : [];
  const emergency = Array.isArray(d.emergencySigns) ? d.emergencySigns : [];
  const references = d.references.map(({ url, title }) => {
    const imagePrefix = 'Image article: ';
    const label = title.startsWith(imagePrefix) ? t('imageArticleReference') + ': ' + title.slice(imagePrefix.length) : title;
    return `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(label)}</bdi></a></li>`;
  }).join('');
  const referencesSection = `<section class="detail-card detail-references" aria-labelledby="references-title">
    <h2 id="references-title">${esc(t('references'))}</h2>
    ${references ? `<ul class="symptom-list">${references}</ul>` : `<p class="muted">${esc(t('referencesEmpty'))}</p>`}
  </section>`;
  document.title = `${localizedName(d)} — VetAtlas`;

  main.innerHTML = `
    <div class="container inner-page study-printable">
      <header class="detail-hero detail-hero--atlas">
        <p class="study-print-label">VetAtlas · ${esc(t('studyTitle'))}</p>
        <nav class="breadcrumbs" aria-label="${esc(t('uiBreadcrumb'))}">
          <a href="#/">${esc(t('navHome'))}</a>
          ${icon('chevron-down')}
          <a href="#/${encodeURIComponent(d.animal)}">${esc(tr(animal))}</a>
          ${icon('chevron-down')}
          <span aria-current="page">${esc(localizedName(d))}</span>
        </nav>
        <h1>${esc(localizedName(d))}</h1>
        ${otherNames ? `<div class="detail-hero__alt">${otherNames}</div>` : ''}
        <div class="detail-hero__badges">
          <span class="pill pill--species">${icon(animalIcon(d.animal))} ${esc(tr(animal))}</span>
          ${typePill(d, true)}
          ${severityBadge(d)}
          ${d.zoonotic
            ? `<span class="pill pill--large pill--zoonotic">${icon('alert')} ${esc(t('zoonoticRisk'))}: ${esc(t('yes'))}</span>`
            : `<span class="pill pill--large pill--safe">${icon('shield')} ${esc(t('zoonoticRisk'))}: ${esc(t('no'))}</span>`}
          ${meatBadge(d, true)}
          ${d.notifiable ? `<span class="pill pill--large pill--reportable">${icon('alert')} ${esc(t('reportable'))}</span>` : ''}
        </div>
        ${alternate ? `<p><a class="btn btn--secondary btn--small" href="${diseasePath(alternate)}">${esc(t('companionList', { animal: tr(animalMeta(alternate.animal)) }))}: ${esc(localizedName(alternate))}</a></p>` : ''}
        <div class="detail-hero__foot">
          <div class="detail-hero__systems">${systems}</div>
          <div class="detail-hero__actions">
            <button class="btn btn--primary btn--small" type="button" data-detail-compare="${esc(key)}" aria-pressed="${isComparing(d)}">
              ${icon(isComparing(d) ? 'check' : 'compare')} <span>${esc(isComparing(d) ? t('inComparison') : t('addToCompare'))}</span>
            </button>
            <a class="btn btn--secondary btn--small" href="#/assistant?${esc(new URLSearchParams({ animal: d.animal, disease: d.id }).toString())}">${icon('spark')} ${esc(t('askAI'))}</a>
            <button class="btn btn--secondary btn--small" type="button" data-study-print>${icon('printer')} ${esc(t('studyPrint'))}</button>
            <button class="btn btn--secondary btn--small" type="button" data-case-sheet-open disabled>${icon('book')} ${esc(t('caseSheet'))}</button>
            <button class="btn btn--secondary btn--small" type="button" data-report-open>${icon('info')} ${esc(t('detailReport'))}</button>
            <a class="btn btn--ghost btn--small" data-admin-only hidden href="${diseasePath(d, 'edit')}">${icon('edit')} ${esc(t('editDisease'))}</a>

          </div>
        </div>
      </header>

      <div class="detail-layout">
        <div class="detail-main">
          ${emergency.length ? `<section class="info-callout info-callout--danger catalog-emergency" aria-labelledby="emergency-title">
            ${icon('alert')} <div><h2 id="emergency-title">${esc(t('emergencySigns'))}</h2>
            <ul class="symptom-list"${clinicalAttrs(d, 'emergencySigns')}>${emergency.map(sign => `<li>${esc(sign)}</li>`).join('')}</ul></div>
          </section>` : ''}
          <section class="detail-card detail-overview" aria-labelledby="overview-title">
            <div class="detail-card__head"><span class="detail-card__icon">${icon('book')}</span><h2 id="overview-title">${esc(t('detailOverview'))}</h2></div>
            <p class="detail-card__lead"${typeof d.summary === 'object' && !d.summary?.[state.lang] ? ' lang="en" dir="ltr"' : ''}>${esc(localizedSummary(d))}</p>
          </section>
          ${renderClinicalImage(d)}

          <section class="detail-card" aria-labelledby="symptoms-title">
            <div class="detail-card__head">
              <span class="detail-card__icon">${icon('stethoscope')}</span>
              <h2 id="symptoms-title">${esc(t('symptomsHeading'))}</h2>
            </div>
            <ul class="symptom-list"${clinicalAttrs(d, 'symptoms')}>
              ${(d.symptoms || []).map(symptom => `<li>${esc(symptom)}</li>`).join('')}
            </ul>
          </section>

          ${d.zoonotic ? `
          <div class="info-callout info-callout--danger">
            ${icon('alert')}
            <div><strong>${esc(t('zoonoticRisk'))}: ${esc(t('yes'))}.</strong> <span${clinicalAttrs(d, 'zoonoticNote')}>${esc(d.zoonoticNote || '')}</span></div>
          </div>` : ''}

          <section class="detail-card" aria-labelledby="diagnosis-title">
            <div class="detail-card__head">
              <span class="detail-card__icon">${icon('search')}</span>
              <h2 id="diagnosis-title">${esc(t('diagnosisHeading'))}</h2>
            </div>
            <p class="detail-card__lead"${clinicalAttrs(d, 'diagnosis')}>${esc(d.diagnosis)}</p>
            ${d.diagnosisFooter ? `<p class="detail-card__note muted"><em${clinicalAttrs(d, 'diagnosisFooter')}>${esc(localizedClinicalFooter(d, 'diagnosisFooter'))}</em></p>` : ''}
          </section>

          <section class="detail-card" aria-labelledby="differentials-title">
            <div class="detail-card__head">
              <span class="detail-card__icon">${icon('compare')}</span>
              <h2 id="differentials-title">${esc(t('differentials'))}</h2>
            </div>
            ${differentials.length ? `<ul class="symptom-list"${clinicalAttrs(d, 'differentials')}>${differentials.map(item => renderDifferential(item, d)).join('')}</ul>` : `<p class="muted detail-card__lead">${esc(t('studyDifferentialMissing'))}</p>`}
          </section>

          ${d.postMortem ? `
          <section class="detail-card" aria-labelledby="postmortem-title">
            <div class="detail-card__head">
              <span class="detail-card__icon">${icon('microscope')}</span>
              <h2 id="postmortem-title">${esc(t('postMortemHeading'))}</h2>
            </div>
            <p class="detail-card__lead"${clinicalAttrs(d, 'postMortem')}>${esc(d.postMortem)}</p>
            <p class="detail-card__note muted"><em${d.postMortemFooter ? clinicalAttrs(d, 'postMortemFooter') : ''}>${esc(d.postMortemFooter ? localizedClinicalFooter(d, 'postMortemFooter') : t('postMortemNote'))}</em></p>
          </section>` : ''}

          <section class="detail-card" aria-labelledby="treatment-title">
            <div class="detail-card__head">
              <span class="detail-card__icon">${icon('pill')}</span>
              <h2 id="treatment-title">${esc(t('treatmentHeading'))}</h2>
            </div>
            <p class="detail-card__lead"${clinicalAttrs(d, 'treatment')}>${esc(d.treatment)}</p>
            ${d.treatmentFooter ? `<p class="detail-card__note muted"><em${clinicalAttrs(d, 'treatmentFooter')}>${esc(localizedClinicalFooter(d, 'treatmentFooter'))}</em></p>` : ''}
            ${d.prognosis ? `<h3 class="catalog-subheading">${esc(t('prognosis'))}</h3><p${clinicalAttrs(d, 'prognosis')}>${esc(d.prognosis)}</p>` : ''}
          </section>

          <section class="detail-card" aria-labelledby="prevention-title">
            <div class="detail-card__head">
              <span class="detail-card__icon">${icon('syringe')}</span>
              <h2 id="prevention-title">${esc(t('preventionHeading'))}</h2>
            </div>
            <p class="detail-card__lead"${clinicalAttrs(d, 'prevention')}>${esc(d.prevention)}</p>
            ${d.preventionFooter ? `<p class="detail-card__note muted"><em${clinicalAttrs(d, 'preventionFooter')}>${esc(localizedClinicalFooter(d, 'preventionFooter'))}</em></p>` : ''}
          </section>

          ${d.notifiable ? `
          <div class="info-callout info-callout--warning">
            ${icon('alert')}
            <div><strong>${esc(t('reportable'))}.</strong> ${esc(t('reportAlert'))}</div>
          </div>` : ''}

          ${state.lang !== 'en' ? `
          <div class="info-callout info-callout--info language-content-note">
            ${icon('info')} <span>${esc(t('languageContentNote'))}</span>
          </div>` : ''}

          <details class="detail-report">
            <summary class="detail-report__summary">${icon('info')} <strong>${esc(t('detailReport'))}</strong> ${icon('chevron-down','disclosure-chevron')}</summary>
            <div data-disease-feedback></div>
          </details>
          <p class="print-disclaimer">${esc(t('eduStrip'))} — <bdi>VetAtlas</bdi></p>
        </div>

        <aside class="detail-aside" aria-label="${esc(t('quickFacts'))}">
          <section class="quick-facts">
            <div class="quick-facts__head">${icon('book')} ${esc(t('quickFacts'))}</div>
            <dl>
              <div class="quick-fact">
                <dt>${esc(t('animalLabel'))}</dt>
                <dd><span class="pill">${icon(animalIcon(d.animal))} ${esc(tr(animal))}</span></dd>
              </div>
              <div class="quick-fact">
                <dt>${esc(t('causativeAgent'))}</dt>
                <dd${clinicalAttrs(d, 'causativeAgent')}>${esc(d.causativeAgent)}</dd>
              </div>
              <div class="quick-fact">
                <dt>${esc(t('affectedAnimals'))}</dt>
                <dd${clinicalAttrs(d, 'affected')}>${esc(d.affected)}</dd>
              </div>
              <div class="quick-fact">
                <dt>${esc(t('bodySystems'))}</dt>
                <dd>${systems}</dd>
              </div>
              <div class="quick-fact">
                <dt>${esc(t('diseaseType'))}</dt>
                <dd>${esc(tr(typeMeta(d.type)))}</dd>
              </div>
              <div class="quick-fact">
                <dt>${esc(t('severityLabel'))}</dt>
                <dd>${severityBadge(d)}</dd>
              </div>
              <div class="quick-fact">
                <dt>${esc(t('zoonoticRisk'))}</dt>
                <dd>
                  ${d.zoonotic
                    ? `<span class="pill pill--zoonotic">${icon('alert')} ${esc(t('yes'))}</span>`
                    : `<span class="pill pill--safe">${icon('shield')} ${esc(t('no'))}</span>`}
                  ${d.zoonoticNote ? `<p class="muted"${clinicalAttrs(d, 'zoonoticNote')} style="margin:.45rem 0 0;font-size:.76rem">${esc(d.zoonoticNote)}</p>` : ''}
                </dd>
              </div>
              ${meatStatus(d) ? `
              <div class="quick-fact">
                <dt>${esc(t('meatSafety'))}</dt>
                <dd>
                  ${meatBadge(d)}
                  ${d.meatNote ? `<p class="muted"${clinicalAttrs(d, 'meatNote')} style="margin:.45rem 0 0;font-size:.76rem">${esc(d.meatNote)}</p>` : ''}
                </dd>
              </div>` : ''}
              <div class="quick-fact">
                <dt>${esc(t('reportingStatus'))}</dt>
                <dd>
                  <span class="pill ${d.notifiable ? 'pill--reportable' : 'pill--safe'}">${icon(d.notifiable ? 'alert' : 'shield')} ${esc(d.notifiable ? t('reportable') : t('notUsuallyReportable'))}</span>
                  ${d.notifiableNote ? `<p class="muted"${clinicalAttrs(d, 'notifiableNote')} style="margin:.45rem 0 0;font-size:.76rem">${esc(d.notifiableNote)}</p>` : ''}
                </dd>
              </div>
              ${aliases ? `<div class="quick-fact"><dt>${esc(t('aliasesLabel'))}</dt><dd${en}>${esc(aliases)}</dd></div>` : ''}
            </dl>
          </section>

          <section class="safety-note">
            <h2>${icon('shield')} ${esc(t('fieldSafetyTitle'))}</h2>
            <p>${esc(t('fieldSafetyBody'))}</p>
            <p class="disclaimer-english" lang="en" dir="ltr" style="font-size:.82rem;font-weight:750;color:var(--ink)">For education only. Consult a licensed veterinarian.</p>
            <p class="muted" style="font-size:.7rem">${esc(t('updatedNote'))}</p>
          </section>
        </aside>
      </div>
      <section class="detail-card study-guide" aria-labelledby="study-guide-title">
        <div class="detail-card__head"><span class="detail-card__icon">${icon('printer')}</span><h2 id="study-guide-title">${esc(t('studyTitle'))}</h2></div>
        <p>${esc(t('studyDescription'))}</p>
        <button class="btn btn--primary" type="button" data-study-print>${icon('printer')} ${esc(t('studyPrint'))}</button>
        <p class="muted study-guide__hint">${esc(t('studyPrintHint'))}</p>
      </section>
      <div data-case-sheet></div>
      ${referencesSection}
    </div>`;

  const compareButton = main.querySelector('[data-detail-compare]');
  compareButton?.addEventListener('click', () => {
    toggleCompare(compareButton.getAttribute('data-detail-compare'));
  });
  syncDetailCompareButton();
  setupAtlasDetailDisclosures(main);
  applyClinicalLocale(main);
  for (const button of main.querySelectorAll('[data-study-print]')) {
    button.addEventListener('click', () => {
      try { window.print(); } catch { showToast(t('studyPrintError'), 'warning'); }
    });
  }
}

function setupAtlasDetailDisclosures(main) {
  const small = window.matchMedia('(max-width: 760px)').matches;
  // Native details preserve headings and every original clinical text node.
  const ids = ['symptoms-title', 'diagnosis-title', 'differentials-title', 'postmortem-title', 'treatment-title', 'prevention-title'];
  for (const id of ids) {
    const section = main.querySelector(`[aria-labelledby="${id}"]`);
    const head = section?.querySelector('.detail-card__head');
    if (!head) continue;
    const details = document.createElement('details');
    details.className = 'detail-disclosure';
    // Keep clinical signs open; the other headings can be expanded on smaller screens.
    details.open = !small || id === 'symptoms-title';
    const summary = document.createElement('summary');
    summary.className = 'detail-disclosure__summary';
    summary.append(head);
    const chevron = document.createElement('span');
    chevron.className = 'detail-disclosure__chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.innerHTML = icon('chevron-down');
    head.append(chevron);
    const hint = document.createElement('span');
    hint.className = 'detail-disclosure__hint';
    // Preview only one complete, original sentence (never a truncated dose or rule).
    const lead = section.querySelector('.detail-card__lead')?.textContent?.trim() || '';
    const first = lead.split(/(?<=[.!?])\s+(?=[A-Z])/)[0] || '';
    const canPreview = state.lang === 'en' && first.length <= 180 && first.length > 12 && /[.!?]$/.test(first)
      && !/\b(?:mg|ml|mcg|µg)\s*(?:\/|per|kg|$)/i.test(first);
    hint.textContent = canPreview ? first : t('detailReadMore');
    if (canPreview) { hint.lang = 'en'; hint.dir = 'ltr'; }
    summary.append(hint);
    details.append(summary);
    const content = document.createElement('div');
    content.className = 'detail-disclosure__content';
    while (section.firstChild) content.append(section.firstChild);
    details.append(content);
    section.append(details);
  }
  const facts = main.querySelector('.quick-facts');
  const factsHead = facts?.querySelector('.quick-facts__head');
  if (facts && factsHead) {
    const details = document.createElement('details');
    details.className = 'detail-disclosure facts-disclosure';
    details.open = !small;
    const summary = document.createElement('summary');
    summary.className = 'detail-disclosure__summary';
    const chevron = document.createElement('span');
    chevron.className = 'detail-disclosure__chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.innerHTML = icon('chevron-down');
    factsHead.append(chevron);
    summary.append(factsHead);
    details.append(summary);
    while (facts.firstChild) details.append(facts.firstChild);
    facts.append(details);
  }
  const report = main.querySelector('.detail-report');
  if (report) {
    report.open = !small;
    main.querySelector('[data-report-open]')?.addEventListener('click', () => {
      report.open = true;
      report.scrollIntoView({ block: 'start', behavior: 'instant' });
      report.querySelector('summary')?.focus({ preventScroll: true });
    });
  }
}

function syncDetailCompareButton() {
  const button = document.querySelector('[data-detail-compare]');
  if (!button) return;
  const key = button.getAttribute('data-detail-compare');
  const selected = state.compareKeys.includes(key);
  button.classList.toggle('is-selected', selected);
  button.setAttribute('aria-pressed', String(selected));
  button.innerHTML = `${icon(selected ? 'check' : 'compare')} <span>${esc(selected ? t('inComparison') : t('addToCompare'))}</span>`;
}


/* =========================================================
   VetAtlas — side-by-side disease comparison
   ========================================================= */

function renderComparePage(main, params) {
  const queryLeft = params?.get('left');
  const queryRight = params?.get('right');
  if (queryLeft && byKey(queryLeft)) state.compareLeft = queryLeft;
  if (queryRight && byKey(queryRight)) state.compareRight = queryRight;
  if (!state.compareLeft && state.compareKeys[0]) state.compareLeft = state.compareKeys[0];
  if (!state.compareRight && state.compareKeys[1]) state.compareRight = state.compareKeys[1];

  const initialKeys = [state.compareLeft, state.compareRight].filter(Boolean);
  if (initialKeys.length) {
    state.compareKeys = [...new Set(initialKeys)].slice(0, 2);
    persistCompare();
  }

  document.title = `${t('compareTitle')} — VetAtlas`;
  const optionGroups = state.data.animals.map(animal => `
    <optgroup label="${esc(tr(animal))}">
      ${state.data.diseases
        .filter(d => d.animal === animal.id)
        .sort((a, b) => sortCollator().compare(localizedName(a), localizedName(b)))
        .map(d => `<option value="${esc(compareKey(d))}"${state.compareLeft === compareKey(d) ? ' selected' : ''}>${esc(localizedName(d))} — ${esc(tr(typeMeta(d.type)))}</option>`)
        .join('')}
    </optgroup>`).join('');
  const optionGroupsRight = state.data.animals.map(animal => `
    <optgroup label="${esc(tr(animal))}">
      ${state.data.diseases
        .filter(d => d.animal === animal.id)
        .sort((a, b) => sortCollator().compare(localizedName(a), localizedName(b)))
        .map(d => `<option value="${esc(compareKey(d))}"${state.compareRight === compareKey(d) ? ' selected' : ''}>${esc(localizedName(d))} — ${esc(tr(typeMeta(d.type)))}</option>`)
        .join('')}
    </optgroup>`).join('');

  main.innerHTML = `
    <div class="container inner-page">
      <nav class="breadcrumbs" aria-label="${esc(t('uiBreadcrumb'))}">
        <a href="#/">${esc(t('navHome'))}</a>
        ${icon('chevron-down')}
        <span aria-current="page">${esc(t('navCompare'))}</span>
      </nav>
      <header class="page-head">
        <p class="eyebrow">${icon('compare')} ${esc(t('navCompare'))}</p>
        <h1>${esc(t('compareTitle'))}</h1>
        <p>${esc(t('compareIntro'))}</p>
      </header>

      <section class="compare-controls" aria-label="${esc(t('compareTitle'))}">
        <div class="field">
          <label for="compare-left">${esc(t('firstDisease'))}</label>
          <select class="select" id="compare-left">
            <option value="">${esc(t('chooseDisease'))}</option>
            ${optionGroups}
          </select>
        </div>
        <button class="btn btn--secondary compare-swap" id="compare-swap" type="button" aria-label="${esc(t('swapSides'))}" title="${esc(t('swapSides'))}">${icon('compare')} <span class="sr-only">${esc(t('swapSides'))}</span></button>
        <div class="field">
          <label for="compare-right">${esc(t('secondDisease'))}</label>
          <select class="select" id="compare-right">
            <option value="">${esc(t('chooseDisease'))}</option>
            ${optionGroupsRight}
          </select>
        </div>
      </section>

      <div id="compare-output"></div>
    </div>`;

  const left = document.getElementById('compare-left');
  const right = document.getElementById('compare-right');
  const swap = document.getElementById('compare-swap');
  const output = document.getElementById('compare-output');

  const syncFromSelects = () => {
    state.compareLeft = left?.value || '';
    state.compareRight = right?.value || '';
    const keys = [state.compareLeft, state.compareRight].filter(Boolean);
    state.compareKeys = [...new Set(keys)].slice(0, 2);
    persistCompare();
    renderCompareTray();
    updateCompareQuery();
    refreshCompareOutput();
    cueUpdate(output?.querySelector('h2'));
  };

  const refreshCompareOutput = () => {
    if (!output) return;
    const a = byKey(state.compareLeft);
    const b = byKey(state.compareRight);
    const same = state.compareLeft && state.compareLeft === state.compareRight;
    if (!a || !b || same) {
      output.innerHTML = `
        <div class="compare-empty">
          <span class="empty-state__icon">${icon('compare')}</span>
          <h2>${esc(t('comparePromptTitle'))}</h2>
          <p>${esc(same ? t('sameDisease') : t('comparePromptBody'))}</p>
        </div>`;
      return;
    }
    const aTags = [...new Set(a.symptomTags || [])], bTags = [...new Set(b.symptomTags || [])];
    const sharedTags = aTags.filter(tag => bTags.includes(tag));
    const onlyA = aTags.filter(tag => !bTags.includes(tag)), onlyB = bTags.filter(tag => !aTags.includes(tag));
    const tags = list => list.length ? list.map(tag => esc(tr(symptomMeta(tag)))).join(' · ') : esc(searchT('noneRecorded'));
    const row = d => `<article class="compare-key-row"><h3>${esc(localizedName(d))}</h3><dl>
      <div><dt>${esc(searchT('compareSeverity'))}</dt><dd>${esc(tr(severityMeta(d.severity)))}</dd></div>
      <div><dt>${esc(searchT('compareType'))}</dt><dd>${esc(tr(typeMeta(d.type)))}</dd></div>
      <div><dt>${esc(searchT('zoonotic'))}</dt><dd>${d.zoonotic === true ? esc(searchT('yes')) : d.zoonotic === false ? esc(searchT('no')) : esc(searchT('noneRecorded'))}</dd></div>
      <div><dt>${esc(searchT('recordedOnly'))}</dt><dd>${tags(d === a ? onlyA : onlyB)}</dd></div>
    </dl></article>`;
    output.innerHTML = `
      <section class="compare-key-differences" aria-labelledby="key-differences-heading">
        <h2 id="key-differences-heading">${esc(searchT('compareDifferences'))}</h2>
        <div class="compare-key-grid">${row(a)}${row(b)}</div>
        <p class="muted">${esc(searchT('compareDifferent'))}</p>
      </section>
      <div class="compare-grid">
        ${renderCompareColumn(a)}
        ${renderCompareColumn(b)}
      </div>
      <section class="shared-signs">
        <h2>${icon('check')} ${esc(t('sharedSigns'))}</h2>
        ${sharedTags.length
          ? `<div class="shared-signs__chips">${sharedTags.map(tag => `<span class="pill">${esc(tr(symptomMeta(tag)))}</span>`).join('')}</div>`
          : `<p class="muted" style="font-size:.8rem">${esc(t('noSharedSigns'))}</p>`}
        <p class="compare-note">${esc(t('compareDisclaimer'))}</p>
      </section>
      <div class="compare-actions">
        <button class="btn btn--ghost btn--small" type="button" data-clear-compare>${icon('x')} ${esc(t('compareClear'))}</button>
      </div>`;
    applyClinicalLocale(output);
  };

  left?.addEventListener('change', syncFromSelects);
  right?.addEventListener('change', syncFromSelects);
  swap?.addEventListener('click', () => {
    const oldLeft = left.value;
    left.value = right.value;
    right.value = oldLeft;
    syncFromSelects();
    left.focus();
  });
  output?.addEventListener('click', event => {
    if (event.target.closest('[data-clear-compare]')) {
      state.compareLeft = '';
      state.compareRight = '';
      state.compareKeys = [];
      if (left) left.value = '';
      if (right) right.value = '';
      persistCompare();
      updateCompareQuery();
      refreshCompareOutput();
      cueUpdate(output?.querySelector('h2'));
      renderCompareTray();
      showToast(t('toastCleared'));
    }
  });

  renderCompareTray();
  refreshCompareOutput();
}

function updateCompareQuery() {
  if (state.route?.view !== 'compare') return;
  const params = new URLSearchParams();
  if (state.compareLeft) params.set('left', state.compareLeft);
  if (state.compareRight) params.set('right', state.compareRight);
  const suffix = params.toString() ? `?${params.toString()}` : '';
  try { history.replaceState(null, '', `#/compare${suffix}`); } catch { /* ignore */ }
}

function renderCompareColumn(d) {
  const animal = animalMeta(d.animal);
  const en = state.lang === 'en' ? '' : ' lang="en" dir="ltr"';
  const otherNames = ['en', 'ku', 'ar']
    .filter(lang => lang !== state.lang && d.name?.[lang])
    .map(lang => `<span lang="${lang}" dir="${langDir(lang)}">${esc(d.name[lang])}</span>`)
    .join(' · ');
  const systems = (d.systems || []).map(systemChip).join('');
  const href = diseasePath(d);
  return `
    <article class="compare-column">
      <header class="compare-column__head">
        <p class="eyebrow">${icon(animalIcon(d.animal))} ${esc(tr(animal))}</p>
        <h2>${esc(localizedName(d))}</h2>
        ${otherNames ? `<p>${otherNames}</p>` : ''}
        <div class="compare-column__badges">
          ${typePill(d)}
          ${severityBadge(d)}
          ${d.zoonotic ? `<span class="pill pill--zoonotic">${icon('alert')} ${esc(t('zoonoticShort'))}</span>` : ''}
          ${meatBadge(d)}
        </div>
      </header>
      <div class="compare-body">
        <dl>
          <div class="compare-row"><dt>${esc(t('causativeAgent'))}</dt><dd${clinicalAttrs(d, 'causativeAgent')}>${esc(d.causativeAgent)}</dd></div>
          <div class="compare-row"><dt>${esc(t('affectedAnimals'))}</dt><dd${clinicalAttrs(d, 'affected')}>${esc(d.affected)}</dd></div>
          <div class="compare-row"><dt>${esc(t('bodySystems'))}</dt><dd>${systems}</dd></div>
          <div class="compare-row"><dt>${esc(t('diseaseType'))}</dt><dd>${esc(tr(typeMeta(d.type)))}</dd></div>
          <div class="compare-row"><dt>${esc(t('severityLabel'))}</dt><dd>${severityBadge(d)}</dd></div>
          <div class="compare-row"><dt>${esc(t('zoonoticRisk'))}</dt><dd>${esc(d.zoonotic ? t('yes') : t('no'))}${d.zoonotic && d.zoonoticNote ? ` — <span${clinicalAttrs(d, 'zoonoticNote')}>${esc(d.zoonoticNote)}</span>` : ''}</dd></div>
          <div class="compare-row"><dt>${esc(t('meatSafety'))}</dt><dd>${meatStatus(d) ? `${esc(t(meatStatus(d) === 'inspection' ? 'meatInspection' : meatStatus(d)))}${d.meatNote ? ` — <span${clinicalAttrs(d, 'meatNote')}>${esc(d.meatNote)}</span>` : ''}` : '—'}</dd></div>
          <div class="compare-row"><dt>${esc(t('reportingStatus'))}</dt><dd>${esc(d.notifiable ? t('reportable') : t('notUsuallyReportable'))}</dd></div>
          <div class="compare-row"><dt>${esc(t('symptomsHeading'))}</dt><dd><ul class="symptom-list"${clinicalAttrs(d, 'symptoms')}>${(d.symptoms || []).map(symptom => `<li>${esc(symptom)}</li>`).join('')}</ul></dd></div>
          <div class="compare-row"><dt>${esc(t('diagnosisHeading'))}</dt><dd${clinicalAttrs(d, 'diagnosis')}>${esc(d.diagnosis)}</dd></div>
          <div class="compare-row"><dt>${esc(t('postMortemHeading'))}</dt><dd${d.postMortem ? clinicalAttrs(d, 'postMortem') : ''}>${d.postMortem ? esc(d.postMortem) : '—'}</dd></div>
          <div class="compare-row"><dt>${esc(t('treatmentHeading'))}</dt><dd${clinicalAttrs(d, 'treatment')}>${esc(d.treatment)}</dd></div>
          <div class="compare-row"><dt>${esc(t('preventionHeading'))}</dt><dd${clinicalAttrs(d, 'prevention')}>${esc(d.prevention)}</dd></div>
        </dl>
        <a class="btn btn--secondary btn--small btn--wide" href="${href}" style="margin-top:.9rem">${esc(t('fullEntry'))} ${icon('arrow-right')}</a>
      </div>
    </article>`;
}


/* =========================================================
   VetAtlas — educational symptom checker
   ========================================================= */

function checkerAnimalList() {
  return [{ id: 'all', label: () => t('allAnimals') }].concat(
    state.data.animals.map(animal => ({ id: animal.id, label: () => tr(animal) }))
  );
}

function checkerSymptomGroups(animal) {
  const inScope = state.data.diseases.filter(d => animal === 'all' || d.animal === animal);
  const used = new Set();
  inScope.forEach(d => (d.symptomTags || []).forEach(tag => used.add(tag)));
  const groups = new Map();
  state.data.symptomCatalog.forEach(symptom => {
    if (!used.has(symptom.id)) return;
    if (!groups.has(symptom.group)) groups.set(symptom.group, []);
    groups.get(symptom.group).push(symptom);
  });
  const order = SYMPTOM_GROUP_ORDER.concat(
    [...groups.keys()].filter(group => !SYMPTOM_GROUP_ORDER.includes(group))
  );
  return order.filter(group => groups.has(group)).map(group => ({
    id: group,
    label: group === 'general' ? t('groupGeneral') : tr(systemMeta(group)),
    symptoms: groups.get(group)
  }));
}

function pruneCheckerSelection() {
  const visible = new Set(
    checkerSymptomGroups(state.checker.animal).flatMap(group => group.symptoms.map(symptom => symptom.id))
  );
  state.checker.selected = new Set([...state.checker.selected].filter(id => visible.has(id)));
}

function checkerMatches() {
  const selected = [...state.checker.selected];
  if (!selected.length) return [];
  return state.data.diseases
    .filter(d => state.checker.animal === 'all' || d.animal === state.checker.animal)
    .map(d => {
      const matched = [...new Set(d.symptomTags || [])].filter(tag => state.checker.selected.has(tag));
      return { disease: d, matched };
    })
    .filter(item => item.matched.length > 0)
    .sort((a, b) => {
      if (b.matched.length !== a.matched.length) return b.matched.length - a.matched.length;
      const severityA = state.data.severities.findIndex(severity => severity.id === a.disease.severity);
      const severityB = state.data.severities.findIndex(severity => severity.id === b.disease.severity);
      if (severityA !== severityB) return (severityA < 0 ? Infinity : severityA) - (severityB < 0 ? Infinity : severityB);
      return sortCollator().compare(localizedName(a.disease), localizedName(b.disease));
    });
}

function renderCheckerPage(main, params) {
  const requested = params?.get('animal');
  if (checkerAnimalList().some(animal => animal.id === requested)) {
    state.checker.animal = requested;
  } else if (!checkerAnimalList().some(animal => animal.id === state.checker.animal)) {
    state.checker.animal = 'all';
  }
  pruneCheckerSelection();
  document.title = `${t('checkerTitle')} — VetAtlas`;

  main.innerHTML = `
    <div class="container inner-page">
      <nav class="breadcrumbs" aria-label="${esc(t('uiBreadcrumb'))}">
        <a href="#/">${esc(t('navHome'))}</a>
        ${icon('chevron-down')}
        <span aria-current="page">${esc(t('navChecker'))}</span>
      </nav>
      <header class="page-head">
        <p class="eyebrow">${icon('stethoscope')} ${esc(t('navChecker'))}</p>
        <h1>${esc(t('checkerTitle'))}</h1>
        <p>${esc(t('checkerIntro'))}</p>
      </header>

      <div class="info-callout info-callout--warning checker-warning">
        ${icon('alert')}
        <div><strong>${esc(t('eduStrip'))}</strong> ${esc(t('checkerWarning'))}</div>
      </div>

      <div class="checker-layout">
        <section class="checker-panel" aria-labelledby="checker-signs-heading">
          <div class="checker-toolbar">
            <div class="segmented" role="group" aria-label="${esc(t('animalScope'))}">
              ${checkerAnimalList().map(animal => `
                <button type="button" data-checker-animal="${esc(animal.id)}" aria-pressed="${state.checker.animal === animal.id}">${esc(animal.label())}</button>
              `).join('')}
            </div>
            <div class="checker-actions">
              <span id="checker-selected-count" role="status" aria-live="polite">${esc(t('signsSelected', { count: formatNumber(state.checker.selected.size) }))}</span>
              <button class="link-button" id="checker-clear" type="button" ${state.checker.selected.size ? '' : 'disabled'}>${icon('x')} ${esc(t('clearSymptoms'))}</button>
            </div>
          </div>

          <h2 class="checker-signs-heading" id="checker-signs-heading">${esc(t('selectSignsTitle'))}</h2>
          <p class="checker-signs-hint">${esc(t('selectSignsHint'))}</p>
          <div class="field checker-sign-filter">
            <label for="checker-filter">${esc(searchT('filterSigns'))}</label>
            <input type="search" class="input" id="checker-filter" maxlength="100" autocomplete="off" placeholder="${esc(searchT('filterSigns'))}">
          </div>
          <p class="muted" id="checker-no-signs" hidden role="status">${esc(searchT('noSignFilter'))}</p>

          <div class="symptom-groups" id="symptom-groups">
            ${checkerSymptomGroups(state.checker.animal).map(group => `
              <fieldset class="symptom-group">
                <legend>${icon(SYSTEM_ICONS[group.id] || 'pulse')} ${esc(group.label)}</legend>
                <div class="symptom-options">
                  ${group.symptoms.map(symptom => `
                    <label class="symptom-option">
                      <input type="checkbox" value="${esc(symptom.id)}" data-symptom="${esc(symptom.id)}" ${state.checker.selected.has(symptom.id) ? 'checked' : ''}>
                      <span>${esc(tr(symptom))}</span>
                    </label>
                  `).join('')}
                </div>
              </fieldset>
            `).join('')}
          </div>
        </section>

        <aside class="checker-results-wrap" aria-label="${esc(t('possibleResults'))}">
          <section class="checker-results">
            <div class="checker-results__head">
              <h2>${icon('pulse')} ${esc(t('possibleResults'))}</h2>
              <p>${esc(t('possibleResultsHint'))}</p>
            </div>
            <div class="checker-results__body" id="checker-results-body" aria-live="polite"></div>
          </section>
          <p class="checker-disclaimer">${esc(t('checkerDisclaimer'))}</p>
        </aside>
      </div>
    </div>`;

  setupCheckerPage();
}

function setupCheckerPage() {
  const panel = document.querySelector('.checker-panel');
  const resultBody = document.getElementById('checker-results-body');
  if (!panel || !resultBody) return;

  const filterInput = document.getElementById('checker-filter');
  const filterSigns = () => {
    const normal = window.VetAtlasSearch?.normalize || normalized;
    const words = normal(filterInput?.value || '').split(' ').filter(Boolean);
    let count = 0;
    panel.querySelectorAll('.symptom-group').forEach(group => {
      let inGroup = 0;
      group.querySelectorAll('.symptom-option').forEach(option => {
        const input = option.querySelector('[data-symptom]');
        const value = input?.dataset.symptom;
        const meta = symptomMeta(value);
        const text = normal([value, ...Object.values(meta || {})].join(' '));
        const show = input.checked || words.every(word => text.includes(word));
        option.hidden = !show;
        if (show) inGroup++;
      });
      group.hidden = inGroup === 0;
      count += inGroup;
    });
    const empty = document.getElementById('checker-no-signs');
    if (empty) empty.hidden = count > 0;
  };
  filterInput?.addEventListener('input', filterSigns);

  const updateCount = () => {
    const count = document.getElementById('checker-selected-count');
    if (count) count.textContent = t('signsSelected', { count: formatNumber(state.checker.selected.size) });
    const clear = document.getElementById('checker-clear');
    if (clear) clear.disabled = state.checker.selected.size === 0;
  };

  const redrawGroups = () => {
    const holder = document.getElementById('symptom-groups');
    if (!holder) return;
    holder.innerHTML = checkerSymptomGroups(state.checker.animal).map(group => `
      <fieldset class="symptom-group">
        <legend>${icon(SYSTEM_ICONS[group.id] || 'pulse')} ${esc(group.label)}</legend>
        <div class="symptom-options">
          ${group.symptoms.map(symptom => `
            <label class="symptom-option">
              <input type="checkbox" value="${esc(symptom.id)}" data-symptom="${esc(symptom.id)}" ${state.checker.selected.has(symptom.id) ? 'checked' : ''}>
              <span>${esc(tr(symptom))}</span>
            </label>
          `).join('')}
        </div>
      </fieldset>
    `).join('');
  };

  const updateResults = () => {
    refreshCheckerResults();
    cueUpdate(resultBody.querySelector('.match-summary, h3'));
  };

  panel.addEventListener('change', event => {
    const input = event.target.closest('[data-symptom]');
    if (!input) return;
    if (input.checked) state.checker.selected.add(input.getAttribute('data-symptom'));
    else state.checker.selected.delete(input.getAttribute('data-symptom'));
    state.checker.showAll = false;
    updateCount();
    filterSigns();
    updateResults();
  });

  panel.addEventListener('click', event => {
    const animalButton = event.target.closest('[data-checker-animal]');
    if (animalButton) {
      state.checker.animal = animalButton.getAttribute('data-checker-animal');
      const params = parseRoute().params;
      params.set('animal', state.checker.animal);
      history.replaceState(null, '', `#/checker?${params}`);
      panel.querySelectorAll('[data-checker-animal]').forEach(button => {
        button.setAttribute('aria-pressed', String(button === animalButton));
      });
      pruneCheckerSelection();
      updateCount();
      redrawGroups();
      filterSigns();
      cueUpdate(panel.querySelector('.symptom-group legend'));
      state.checker.showAll = false;
      updateResults();
      return;
    }
    if (event.target.closest('#checker-clear')) {
      state.checker.selected.clear();
      state.checker.showAll = false;
      panel.querySelectorAll('[data-symptom]').forEach(input => { input.checked = false; });
      if (filterInput) filterInput.value = '';
      filterSigns();
      updateCount();
      updateResults();
    }
  });

  resultBody.addEventListener('click', event => {
    if (event.target.closest('[data-checker-show-all]')) {
      state.checker.showAll = true;
      updateResults();
      return;
    }
    if (event.target.closest('[data-checker-show-less]')) {
      state.checker.showAll = false;
      updateResults();
      return;
    }
    if (event.target.closest('[data-checker-clear]')) {
      state.checker.selected.clear();
      state.checker.showAll = false;
      panel.querySelectorAll('[data-symptom]').forEach(input => { input.checked = false; });
      if (filterInput) filterInput.value = '';
      filterSigns();
      updateCount();
      updateResults();
    }
  });

  refreshCheckerResults();
}

function refreshCheckerResults() {
  const body = document.getElementById('checker-results-body');
  if (!body) return;
  const selected = state.checker.selected;
  if (!selected.size) {
    body.innerHTML = `
      <div class="checker-placeholder">
        ${icon('stethoscope')}
        <h3>${esc(t('checkerPlaceholderTitle'))}</h3>
        <p>${esc(t('checkerPlaceholderBody'))}</p>
      </div>`;
    return;
  }

  const urgentIds = ['breathing-difficulty', 'bleeding', 'bloody-diarrhea', 'weakness-recumbency', 'straining-to-urinate', 'nervous-signs', 'sudden-death'];
  const urgent = urgentIds.some(id => selected.has(id)) ? `<div class="checker-urgent-note" role="alert">
    <strong>${icon('alert')} ${esc(searchT('urgent'))}</strong>
    <a href="https://www.msdvetmanual.com/multimedia/table/when-to-see-a-veterinarian" target="_blank" rel="noopener noreferrer">MSD Veterinary Manual: ${esc(searchT('urgencySource'))}</a>
  </div>` : '';
  const matches = checkerMatches();
  if (!matches.length) {
    body.innerHTML = `${urgent}
      <div class="match-empty">
        ${icon('search')}
        <h3>${esc(t('noMatchTitle'))}</h3>
        <p>${esc(t('noMatchBody'))}</p>
        <button class="btn btn--secondary btn--small" type="button" data-checker-clear>${icon('x')} ${esc(t('clearAndStart'))}</button>
      </div>`;
    return;
  }

  const limit = 6;
  const visible = state.checker.showAll ? matches : matches.slice(0, limit);
  const selectedCount = selected.size;
  body.innerHTML = `${urgent}
    <p class="catalog-search-note">${esc(searchT('checkerOverlap'))}</p>
    <div class="match-summary">
      <span>${esc(t('possibleResults'))}</span>
      <strong>${esc(t('searchMatches', { count: formatNumber(matches.length) }))}</strong>
    </div>
    <ul class="matching-list">
      ${visible.map(item => {
        const d = item.disease;
        const matched = item.matched;
        return `<li>
          <a class="match-card" href="${diseasePath(d)}">
            <div class="match-card__top">
              <div>
                <span class="match-card__name">${esc(localizedName(d))}</span>
                <span class="match-card__animal">${icon(animalIcon(d.animal))} ${esc(tr(animalMeta(d.animal)))} · ${esc(tr(severityMeta(d.severity)))}</span>
              </div>
              <span class="match-score">
                <strong>${esc(formatNumber(matched.length))}/${esc(formatNumber(selectedCount))}</strong>
                <small>${esc(searchT('matchedSigns'))}</small>
              </span>
            </div>
            <span class="match-card__signs">${matched.map(tag => `<span class="pill">${esc(tr(symptomMeta(tag)))}</span>`).join('')}</span>
          </a>
        </li>`;
      }).join('')}
    </ul>
    ${matches.length > limit
      ? `<button class="btn btn--secondary btn--small show-more-results" type="button" ${state.checker.showAll ? 'data-checker-show-less' : 'data-checker-show-all'}>
          ${icon(state.checker.showAll ? 'chevron-down' : 'plus')}
          ${esc(state.checker.showAll ? t('showFewerResults') : t('showAllResults', { count: formatNumber(matches.length) }))}
        </button>`
      : ''}`;
}


  /* =========================================================
   VetAtlas — add disease page (saved by the local server)
   ========================================================= */

function renderLoginPage(main, next = '#/add', notice = '') {
  document.title = `${t('loginTitle')} — VetAtlas`;
  const target = typeof next === 'string' && next.startsWith('#/') ? next : '#/add';
  main.innerHTML = `
    <div class="container inner-page auth-page">
      <p class="eyebrow">${icon('lock')} ${esc(t('loginEyebrow'))}</p>
      <h1>${esc(t('loginTitle'))}</h1>
      <p class="add-page__intro">${esc(t('loginIntro'))}</p>
      ${notice ? `<div class="info-callout info-callout--warning">${icon('alert')} <span>${esc(notice)}</span></div>` : ''}

      <form class="auth-card" id="login-form" novalidate>
        <div class="form-errors" id="login-errors" role="alert" tabindex="-1" hidden></div>
        <div class="field">
          <label for="login-user">${esc(t('adminEmail'))}</label>
          <input class="input" id="login-user" type="email" autocomplete="username" maxlength="100" required dir="ltr" lang="en" spellcheck="false" aria-describedby="login-note">
        </div>
        <div class="field">
          <label for="login-password">${esc(t('loginPassword'))}</label>
          <input class="input" id="login-password" type="password" autocomplete="current-password" maxlength="200" required dir="ltr" lang="en">
        </div>
        <div class="add-actions">
          <button class="btn btn--primary" type="submit" id="login-submit">
            ${icon('lock')} <span>${esc(t('loginSubmit'))}</span>
          </button>
          <a class="btn btn--ghost" href="#/">${esc(t('addCancel'))}</a>
        </div>
        <p class="field-hint" id="login-note">${esc(t('loginNote'))}</p>
      </form>
    </div>`;

  const form = document.getElementById('login-form');
  if (!form) return;
  const box = document.getElementById('login-errors');
  const button = document.getElementById('login-submit');
  const label = button?.querySelector('span');
  const emailField = /** @type {HTMLInputElement} */ (form.querySelector('#login-user'));
  const passwordField = /** @type {HTMLInputElement} */ (form.querySelector('#login-password'));

  const showError = (message, field = null) => {
    if (!box) return;
    box.hidden = false;
    box.innerHTML = `<strong>${esc(message)}</strong>`;
    (field || box).focus({ preventScroll: true });
    box.scrollIntoView({ block: 'center' });
  };

  emailField.addEventListener('input', () => {
    if (!emailField.hasAttribute('aria-invalid')) return;
    emailField.removeAttribute('aria-invalid');
    emailField.setAttribute('aria-describedby', 'login-note');
    if (box) box.hidden = true;
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button?.disabled) return;
    const user = emailField.value.trim();
    const password = passwordField.value;
    if (!emailField.validity.valid) {
      emailField.setAttribute('aria-invalid', 'true');
      emailField.setAttribute('aria-describedby', 'login-note login-errors');
      showError(t(user ? 'loginEmailFormat' : 'loginEmpty'), emailField);
      return;
    }
    if (!password) {
      showError(t('loginEmpty'), passwordField);
      return;
    }
    if (box) box.hidden = true;
    if (button) button.disabled = true;
    button?.setAttribute('aria-busy', 'true');
    const originalLabel = label?.textContent || '';
    if (label) label.textContent = t('loginSaving');

    try {
      if (!await cloudConnection) throw new Error(t('addServerRequired'));
      if (!form.isConnected) return;
      const { data, error } = await window.vetSupabase.auth.signInWithPassword({ email: user, password });
      if (error) throw error;
      if (data.user?.app_metadata?.vetatlas_admin !== true) {
        await window.vetSupabase.auth.signOut({ scope: 'local' });
        throw new Error(t('loginInvalid'));
      }
      setAdminUser(data.user);
      showToast(t('loginWelcome'), 'success');
      if (form.isConnected) navigateTo(target);
    } catch (error) {
      showError(error?.message || t('loginError'));
      if (button) button.disabled = false;
      if (label) label.textContent = originalLabel;
      passwordField.value = '';
      if (form.isConnected) passwordField.focus();
    } finally {
      button?.removeAttribute('aria-busy');
    }
  });
}

function renderAccountPage(main) {
  if (!AUTH.user) {
    renderLoginPage(main, '#/add');
    return;
  }
  document.title = `${t('accountTitle')} — VetAtlas`;
  main.innerHTML = `
    <div class="container inner-page auth-page">
      <p class="eyebrow">${icon('user')} ${esc(t('navAccountAdmin'))}</p>
      <h1>${esc(t('accountTitle'))}</h1>
      <div class="detail-card auth-card">
        <p class="account-state">${icon('check')} ${esc(t('accountSignedIn'))} <strong>${esc(AUTH.user)}</strong></p>
        <p>${esc(t('accountBody'))}</p>
        <div class="animal-manager" style="margin-block:1rem">
          ${(state.data.animals || []).map(animal => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.65rem 0;border-bottom:1px solid var(--line)">
              <strong>${esc(tr(animal))}</strong>
              <button class="btn btn--danger btn--small" type="button" data-delete-animal="${esc(animal.id)}"${cloudReady ? '' : ' disabled'}>${esc(t('deleteAction'))}</button>
            </div>`).join('')}
        </div>
        <div class="add-actions">
          <a class="btn btn--primary" href="#/add">${icon('plus')} ${esc(t('navAdd'))}</a>
          <a class="btn btn--secondary" href="#/ai-settings">${icon('pulse')} ${esc(t('aiSettings'))}</a>
          <a class="btn btn--secondary" href="#/feedback">${icon('alert')} ${esc(t('feedbackInbox'))} <span data-feedback-unread class="pill" aria-live="polite" hidden></span></a>
          <button class="btn btn--ghost" type="button" id="logout">${icon('logout')} ${esc(t('loginSignOut'))}</button>
        </div>
      </div>
      <div data-admin-quality data-admin-only hidden></div>
    </div>`;
  document.querySelectorAll('[data-delete-animal]').forEach(button => {
    button.addEventListener('click', async () => {
      const animalId = button.getAttribute('data-delete-animal');
      const animal = animalMeta(animalId);
      if (!window.confirm(t('uiDeleteAnimalConfirm', { name: tr(animal) }))) return;
      try {
        button.disabled = true;
        await writeCatalogRow({ id: 'animal:' + animalId, animal: animalId, data: { ...animal, kind: 'animal', deleted: true } }, 'edit');
        if (button.isConnected) renderCurrentRoute({ focus: false, scroll: false });
        showToast(t('uiAnimalDeleted'), 'success');
      } catch (error) {
        button.disabled = false;
        showToast(error?.message || t('uiAnimalDeleteFailed'), 'error');
      }
    });
  });
  document.getElementById('logout')?.addEventListener('click', signOut);
}

function renderAddPage(main) {
  if (!AUTH.user) {
    renderLoginPage(main, '#/add', t('loginNeeded'));
    return;
  }
  renderDiseaseForm(main, { mode: 'add' });
}

function renderEditPage(main, disease) {
  if (!AUTH.user) {
    renderLoginPage(main, diseasePath(disease, 'edit'), t('loginNeeded'));
    return;
  }
  const snapshot = cloudRows.get(disease.id);
  if (!snapshot?.partial) {
    renderDiseaseForm(main, { mode: 'edit', disease: snapshot
      ? { ...disease, image: snapshot.data.image || '' }
      : disease });
    return;
  }
  const loading = document.createElement('div');
  loading.className = 'container page-loading';
  loading.setAttribute('role', 'status');
  loading.textContent = t('loading');
  main.replaceChildren(loading);
  void fetchCloudCondition(disease, 'id, animal, data').then(full => {
    if (!loading.isConnected || !AUTH.user) return;
    if (full.data?.deleted || !full.data?.name ||
        (full.data?._vetatlas_rev ?? null) !== (snapshot.data?._vetatlas_rev ?? null)) {
      throw new Error(t('catalogConflict'));
    }
    cloudRows.set(full.id, full);
    acceptData(mergeCloudCatalog(catalogBase, cloudRows.values()), { render: false });
    renderDiseaseForm(main, { mode: 'edit', disease: byKey(compareKey(disease)) || disease });
  }).catch(error => {
    if (!loading.isConnected) return;
    loading.textContent = error?.message === t('catalogConflict') ? t('catalogConflict') : t('addServerDown');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn--secondary btn--small';
    retry.textContent = t('cloudRetry');
    retry.addEventListener('click', () => renderEditPage(main, disease));
    loading.append(' ', retry);
  });
}

function renderDiseaseForm(main, { mode = 'add', disease = null } = {}) {
  const isEdit = mode === 'edit' && Boolean(disease);
  document.title = `${t(isEdit ? 'editTitle' : 'addTitle')} — VetAtlas`;
  const animalOptions = state.data.animals
    .map(a => `<option value="${esc(a.id)}">${esc(tr(a))}</option>`).join('');
  const typeOptions = state.data.types
    .map(x => `<option value="${esc(x.id)}">${esc(tr(x))}</option>`).join('');
  const severityOptions = state.data.severities
    .map(x => `<option value="${esc(x.id)}">${esc(tr(x))}</option>`).join('');
  const systemChoices = state.data.systems.map(s => `
    <label class="check-chip">
      <input type="checkbox" name="systems" value="${esc(s.id)}">
      <span>${icon(SYSTEM_ICONS[s.id] || 'pulse')} ${esc(tr(s))}</span>
    </label>`).join('');

  const groups = new Map();
  state.data.symptomCatalog.forEach(sym => {
    if (!groups.has(sym.group)) groups.set(sym.group, []);
    groups.get(sym.group).push(sym);
  });
  const groupOrder = [
    ...SYMPTOM_GROUP_ORDER.filter(group => groups.has(group)),
    ...[...groups.keys()].filter(group => !SYMPTOM_GROUP_ORDER.includes(group))
  ];
  const tagGroups = groupOrder.map(group => `
    <div class="tag-group" data-tag-group>
      <p class="tag-group__title">${esc(group === 'general' ? t('groupGeneral') : tr(systemMeta(group)))}</p>
      <div class="tag-group__items">
        ${groups.get(group).map(sym => `
          <label class="check-chip check-chip--tag" data-tag-label data-search="${esc(normalized(`${sym.en} ${sym.ku || ''} ${sym.ar || ''}`))}">
            <input type="checkbox" name="symptomTags" value="${esc(sym.id)}">
            <span>${esc(tr(sym))}</span>
          </label>`).join('')}
      </div>
    </div>`).join('');

  main.innerHTML = `
    <div class="container inner-page add-page">
      <p class="eyebrow">${icon(isEdit ? 'edit' : 'plus')} ${esc(t(isEdit ? 'editEyebrow' : 'addEyebrow'))}</p>
      <h1>${esc(t(isEdit ? 'editTitle' : 'addTitle'))}</h1>
      <p class="add-page__intro">${esc(t(isEdit ? 'editIntro' : 'addIntro'))}</p>
      <div class="info-callout info-callout--info" id="add-server-status" role="status">
        ${icon('pulse')} <span>${esc(t('addServerChecking'))}</span>
      </div>

      <form id="add-form" class="add-form" novalidate>
        <div class="form-errors" id="add-errors" role="alert" tabindex="-1" hidden></div>

        <section class="detail-card add-section" aria-labelledby="add-basics-title">
          <div class="detail-card__head">
            <span class="detail-card__icon">${icon('book')}</span>
            <h2 id="add-basics-title">${esc(t('addSectionBasics'))}</h2>
          </div>
          <p class="add-section__note">${esc(t('addRequiredNote'))}</p>

          <div class="form-grid form-grid--3">
            <div class="field">
              <label for="add-animal">${esc(t('addAnimal'))} <span class="req" aria-hidden="true">*</span></label>
              <div style="display:flex; gap:8px; align-items:center;">
                <select class="select" id="add-animal" required style="flex:1;">
                  <option value="">${esc(t('addChoose'))}</option>
                  ${animalOptions}
                </select>
                <button class="btn btn--secondary btn--small" type="button" id="add-animal-toggle" aria-expanded="false" aria-controls="new-animal-panel" title="${esc(t('addAnimalNew'))}">+</button>
              </div>
              <div id="new-animal-panel" hidden style="margin-top:10px; display:grid; gap:8px;">
                <input class="input" id="new-animal-en" maxlength="80" placeholder="${esc(t('addAnimalEn'))}">
                <input class="input" id="new-animal-ku" maxlength="80" placeholder="${esc(t('addAnimalKu'))}">
                <input class="input" id="new-animal-ar" maxlength="80" placeholder="${esc(t('addAnimalAr'))}">
                <button class="btn btn--primary btn--small" type="button" id="add-animal-save">${esc(t('addAnimalSave'))}</button>
              </div>
            </div>
            <div class="field">
              <label for="add-type">${esc(t('addType'))} <span class="req" aria-hidden="true">*</span></label>
              <select class="select" id="add-type" required>
                <option value="">${esc(t('addChoose'))}</option>
                ${typeOptions}
              </select>
            </div>
            <div class="field">
              <label for="add-severity">${esc(t('addSeverity'))} <span class="req" aria-hidden="true">*</span></label>
              <select class="select" id="add-severity" required>
                <option value="">${esc(t('addChoose'))}</option>
                ${severityOptions}
              </select>
            </div>
          </div>

          <fieldset class="form-fieldset" id="add-systems">
            <legend>${esc(t('addSystems'))} <span class="req" aria-hidden="true">*</span></legend>
            <p class="field-hint">${esc(t('addSystemsHint'))}</p>
            <div class="check-grid">${systemChoices}</div>
          </fieldset>

          <div class="form-grid form-grid--3">
            <div class="field">
              <label for="add-name-en">${esc(t('addNameEn'))} <span class="req" aria-hidden="true">*</span></label>
              <input class="input" id="add-name-en" type="text" maxlength="160" required dir="ltr" lang="en">
            </div>
            <div class="field">
              <label for="add-name-ku">${esc(t('addNameKu'))}</label>
              <input class="input" id="add-name-ku" type="text" maxlength="160" dir="rtl" lang="ku">
            </div>
            <div class="field">
              <label for="add-name-ar">${esc(t('addNameAr'))}</label>
              <input class="input" id="add-name-ar" type="text" maxlength="160" dir="rtl" lang="ar">
            </div>
          </div>

          <div class="form-grid form-grid--3">
            <div class="field">
              <label for="add-summary-en">${esc(t('addSummaryEn'))} <span class="req" aria-hidden="true">*</span></label>
              <textarea class="input" id="add-summary-en" rows="3" maxlength="1200" required dir="ltr" lang="en"></textarea>
            </div>
            <div class="field">
              <label for="add-summary-ku">${esc(t('addSummaryKu'))}</label>
              <textarea class="input" id="add-summary-ku" rows="3" maxlength="1200" dir="rtl" lang="ku"></textarea>
            </div>
            <div class="field">
              <label for="add-summary-ar">${esc(t('addSummaryAr'))}</label>
              <textarea class="input" id="add-summary-ar" rows="3" maxlength="1200" dir="rtl" lang="ar"></textarea>
            </div>
          </div>

          <div class="field">
            <label for="add-aliases">${esc(t('addAliases'))}</label>
            <input class="input" id="add-aliases" type="text" dir="ltr" lang="en">
            <p class="field-hint">${esc(t('addAliasesHint'))}</p>
          </div>
        </section>

        <section class="detail-card add-section" aria-labelledby="add-clinical-title">
          <div class="detail-card__head">
            <span class="detail-card__icon">${icon('stethoscope')}</span>
            <h2 id="add-clinical-title">${esc(t('addSectionClinical'))}</h2>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="add-causative">${esc(t('addCausative'))} <span class="req" aria-hidden="true">*</span></label>
              <textarea class="input" id="add-causative" rows="3" required dir="ltr" lang="en"></textarea>
            </div>
            <div class="field">
              <label for="add-affected">${esc(t('addAffected'))} <span class="req" aria-hidden="true">*</span></label>
              <textarea class="input" id="add-affected" rows="3" required dir="ltr" lang="en"></textarea>
            </div>
          </div>

          <div class="field">
            <label for="add-symptoms">${esc(t('addSymptoms'))} <span class="req" aria-hidden="true">*</span></label>
            <textarea class="input" id="add-symptoms" rows="6" required dir="ltr" lang="en"></textarea>
            <p class="field-hint">${esc(t('addSymptomsHint'))}</p>
          </div>

          <details class="tag-picker" id="add-symptom-tags">
            <summary>
              ${icon('stethoscope')}
              <span>${esc(t('addSymptomTags'))} <span class="req" aria-hidden="true">*</span></span>
              <span class="tag-picker__count" id="tag-count"></span>
              ${icon('chevron-down', 'disclosure-chevron')}
            </summary>
            <div class="tag-picker__content">
              <p class="field-hint">${esc(t('addSymptomTagsHint'))}</p>
              <label class="sr-only" for="add-tag-filter">${esc(t('addTagFilter'))}</label>
              <input class="input" id="add-tag-filter" type="search" placeholder="${esc(t('addTagFilter'))}">
              <div class="tag-groups" id="tag-groups">${tagGroups}</div>
              <p class="field-hint" id="tag-empty" hidden>${esc(t('addNoTags'))}</p>
            </div>
          </details>

          <div class="field">
            <label for="add-diagnosis">${esc(t('addDiagnosis'))} <span class="req" aria-hidden="true">*</span></label>
            <textarea class="input" id="add-diagnosis" rows="4" required dir="ltr" lang="en"></textarea>
          </div>
          <div class="field">
            <label for="add-differentials">${esc(t('differentials'))}</label>
            <textarea class="input" id="add-differentials" rows="5" maxlength="12000" dir="auto" aria-describedby="add-differentials-hint"></textarea>
            <p class="field-hint" id="add-differentials-hint">${esc(t('differentialHint'))}</p>
          </div>
          <div class="field">
            <label for="add-postmortem">${esc(t('addPostMortem'))} <span class="req" aria-hidden="true">*</span></label>
            <textarea class="input" id="add-postmortem" rows="4" required dir="ltr" lang="en"></textarea>
          </div>
          <div class="field">
            <label for="add-treatment">${esc(t('addTreatment'))} <span class="req" aria-hidden="true">*</span></label>
            <textarea class="input" id="add-treatment" rows="4" required dir="ltr" lang="en"></textarea>
          </div>
          <div class="field">
            <label for="add-prognosis">${esc(t('prognosis'))}</label>
            <textarea class="input" id="add-prognosis" rows="4" maxlength="6000" dir="ltr" lang="en"></textarea>
          </div>
          <div class="field">
            <label for="add-emergency">${esc(t('emergencySigns'))}</label>
            <textarea class="input" id="add-emergency" rows="5" maxlength="6000" dir="ltr" lang="en" aria-describedby="add-emergency-hint"></textarea>
            <p class="field-hint" id="add-emergency-hint">${esc(t('clinicalLinesHint'))}</p>
          </div>
          <div class="field">
            <label for="add-prevention">${esc(t('addPrevention'))} <span class="req" aria-hidden="true">*</span></label>
            <textarea class="input" id="add-prevention" rows="4" required dir="ltr" lang="en"></textarea>
          </div>
        </section>

        <section class="detail-card add-section" aria-labelledby="add-safety-title">
          <div class="detail-card__head">
            <span class="detail-card__icon">${icon('shield')}</span>
            <h2 id="add-safety-title">${esc(t('addSectionSafety'))}</h2>
          </div>

          <div class="form-grid form-grid--3">
            <div class="field">
              <label for="add-zoonotic">${esc(t('addZoonotic'))} <span class="req" aria-hidden="true">*</span></label>
              <select class="select" id="add-zoonotic" required>
                <option value="">${esc(t('addChoose'))}</option>
                <option value="no">${esc(t('no'))}</option>
                <option value="yes">${esc(t('yes'))}</option>
              </select>
            </div>
            <div class="field">
              <label for="add-notifiable">${esc(t('addNotifiable'))} <span class="req" aria-hidden="true">*</span></label>
              <select class="select" id="add-notifiable" required>
                <option value="">${esc(t('addChoose'))}</option>
                <option value="no">${esc(t('no'))}</option>
                <option value="yes">${esc(t('yes'))}</option>
              </select>
            </div>
            <div class="field">
              <label for="add-meat">${esc(t('addMeatSafe'))} <span class="req" aria-hidden="true">*</span></label>
              <select class="select" id="add-meat" required>
                <option value="">${esc(t('addChoose'))}</option>
                <option value="yes">${esc(t('yes'))}</option>
                <option value="inspection">${esc(t('meatInspection'))}</option>
                <option value="no">${esc(t('no'))}</option>
              </select>
            </div>
          </div>

          <div class="form-grid form-grid--3">
            <div class="field">
              <label for="add-zoonotic-note">${esc(t('addZoonoticNote'))}</label>
              <textarea class="input" id="add-zoonotic-note" rows="3" dir="ltr" lang="en"></textarea>
            </div>
            <div class="field">
              <label for="add-notifiable-note">${esc(t('addNotifiableNote'))}</label>
              <textarea class="input" id="add-notifiable-note" rows="3" dir="ltr" lang="en"></textarea>
            </div>
            <div class="field">
              <label for="add-meat-note">${esc(t('addMeatNote'))} <span class="req" aria-hidden="true">*</span></label>
              <textarea class="input" id="add-meat-note" rows="3" required dir="ltr" lang="en"></textarea>
            </div>
          </div>
        </section>

        <section class="detail-card add-section" aria-labelledby="add-photo-title">
          <div class="detail-card__head">
            <span class="detail-card__icon">${icon('search')}</span>
            <h2 id="add-photo-title">${esc(t('addSectionPhoto'))}</h2>
          </div>

          <div class="field">
            <label for="add-image">${esc(t('addImage'))}</label>
            <input class="input" id="add-image" type="file" accept="image/jpeg,image/png,image/webp,image/gif">
            <p class="field-hint">${esc(t('addImageHint'))}</p>
          </div>

          <div class="image-preview" id="image-preview" hidden>
            <img id="image-preview-img" alt="">
            <div class="image-preview__meta">
              <span id="image-preview-name"></span>
              <button class="btn btn--ghost btn--small" type="button" id="image-remove">${icon('x')} ${esc(t('addImageRemove'))}</button>
            </div>
          </div>

          <div class="field" style="margin-top:.9rem">
            <label for="add-image-alt">${esc(t('addImageAlt'))}</label>
            <input class="input" id="add-image-alt" type="text" maxlength="300" dir="ltr" lang="en">
            <p class="field-hint">${esc(t('addImageAltHint'))}</p>
          </div>
          <fieldset class="form-fieldset" id="add-photo-credit" aria-describedby="add-photo-credit-hint">
            <legend>${esc(t('photoCreditHeading'))}</legend>
            <p class="field-hint" id="add-photo-credit-hint">${esc(t('photoCreditHint'))}</p>
            <div class="form-grid">
              <div class="field">
                <label for="add-photo-credit-source">${esc(t('photoCreditSource'))}</label>
                <input class="input" id="add-photo-credit-source" type="text" maxlength="2048" dir="auto" inputmode="url">
              </div>
              <div class="field">
                <label for="add-photo-credit-title">${esc(t('photoCreditTitle'))}</label>
                <input class="input" id="add-photo-credit-title" type="text" maxlength="320" dir="auto" >
              </div>
              <div class="field">
                <label for="add-photo-credit-author">${esc(t('photoCreditAuthor'))}</label>
                <input class="input" id="add-photo-credit-author" type="text" maxlength="320" dir="auto" >
              </div>
              <div class="field">
                <label for="add-photo-credit-license">${esc(t('photoCreditLicense'))}</label>
                <input class="input" id="add-photo-credit-license" type="text" maxlength="160" dir="auto" >
              </div>
              <div class="field">
                <label for="add-photo-credit-license-url">${esc(t('photoCreditLicenseURL'))}</label>
                <input class="input" id="add-photo-credit-license-url" type="text" maxlength="2048" dir="auto" inputmode="url">
              </div>
              <div class="field">
                <label for="add-photo-credit-changes">${esc(t('photoCreditChanges'))}</label>
                <input class="input" id="add-photo-credit-changes" type="text" maxlength="300" dir="auto" >
              </div>
            </div>
            <label class="check-chip">
              <input id="add-photo-credit-graphic" type="checkbox">
              <span>${esc(t('photoCreditGraphic'))}</span>
            </label>
          </fieldset>
        </section>

        <section class="detail-card add-section" aria-labelledby="add-references-title">
          <div class="detail-card__head">
            <span class="detail-card__icon">${icon('book')}</span>
            <h2 id="add-references-title">${esc(t('references'))}</h2>
          </div>
          <div class="field">
            <label for="add-references">${esc(t('references'))}</label>
            <textarea class="input" id="add-references" rows="5" maxlength="12000" dir="auto" aria-describedby="add-references-hint" spellcheck="false"></textarea>
            <p class="field-hint" id="add-references-hint">${esc(t('addReferencesHint'))}</p>
          </div>
        </section>

        <div class="add-actions">
          ${isEdit ? `<button class="btn btn--danger" type="button" id="delete-disease-button">${esc(t('uiDeleteDisease'))}</button>` : ''}
          <button class="btn btn--primary" type="submit" id="add-submit" disabled>
            ${icon('check')} <span>${esc(t(isEdit ? 'editSubmit' : 'addSubmit'))}</span>
          </button>
          <a class="btn btn--ghost" href="${isEdit ? diseasePath(disease) : '#/'}">${esc(t('addCancel'))}</a>
        </div>
      </form>
    </div>`;

  setupDiseaseForm({ mode, disease });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsDataURL(file);
  });
}

function setupDiseaseForm({ mode = 'add', disease = null } = {}) {
  const isEdit = mode === 'edit' && Boolean(disease);
  const form = document.getElementById('add-form');
  document.getElementById('delete-disease-button')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    if (!window.confirm(t('uiDeleteDiseaseConfirm', { name: localizedName(disease) }))) return;
    try {
      button.disabled = true;
      await writeCatalogRow({ id: disease.id, animal: disease.animal, data: { ...disease, deleted: true } }, 'edit');
      showToast(t('uiDiseaseDeleted'), 'success');
      if (button.isConnected) navigateTo('#/');
    } catch (error) {
      button.disabled = false;
      showErrors([error?.message || t('uiDiseaseDeleteFailed')]);
    }
  });
  if (!form) return;
  const status = document.getElementById('add-server-status');
  const submit = /** @type {HTMLButtonElement | null} */ (document.getElementById('add-submit'));
  const errorsBox = document.getElementById('add-errors');
  const animalToggle = document.getElementById('add-animal-toggle');
  const animalPanel = document.getElementById('new-animal-panel');
  animalToggle?.addEventListener('click', () => {
    const opening = animalPanel.hidden;
    animalPanel.hidden = !opening;
    animalToggle.setAttribute('aria-expanded', String(opening));
    if (opening) document.getElementById('new-animal-en')?.focus();
  });
  document.getElementById('add-animal-save')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    const english = document.getElementById('new-animal-en').value.trim();
    if (!english) {
      document.getElementById('new-animal-en').focus();
      return;
    }
    const payload = {
      en: english,
      ku: document.getElementById('new-animal-ku').value.trim() || english,
      ar: document.getElementById('new-animal-ar').value.trim() || english
    };
    try {
      button.disabled = true;
      const id = payload.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id || ['all', 'disease', 'compare', 'checker', 'assistant', 'ai-settings', 'add', 'account', 'feedback', 'edit'].includes(id)) throw new Error('Enter a different animal name.');
      const animal = { id, en: payload.en, ku: payload.ku, ar: payload.ar };
      if (state.data.animals.some(item => item.id === id)) throw new Error('That animal already exists.');
      await writeCatalogRow({ id: 'animal:' + id, animal: id, data: { ...payload, kind: 'animal' } }, 'insert');
      if (!form.isConnected) return;
      const option = document.createElement('option');
      option.value = id;
      option.textContent = tr(animal);
      document.getElementById('add-animal').appendChild(option);
      document.getElementById('add-animal').value = id;
      animalPanel.hidden = true;
      animalToggle.setAttribute('aria-expanded', 'false');
      showToast(t('addAnimalSaved'), 'success');
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });
  const photoCreditInput = key => document.getElementById('add-photo-credit-' + (key === 'licenseUrl' ? 'license-url' : key));
  const readPhotoCredit = () => ({
    ...Object.fromEntries(PHOTO_CREDIT_TEXT_FIELDS.map(key => [key, photoCreditInput(key)?.value || ''])),
    graphic: Boolean(photoCreditInput('graphic')?.checked)
  });
  const setPhotoCredit = credit => {
    const fields = photoCreditValues(credit);
    for (const key of PHOTO_CREDIT_TEXT_FIELDS) {
      const control = photoCreditInput(key); if (control) control.value = fields[key];
    }
    const graphic = photoCreditInput('graphic'); if (graphic) graphic.checked = fields.graphic;
  };
  const fileInput = document.getElementById('add-image');
  const preview = document.getElementById('image-preview');
  const previewImg = document.getElementById('image-preview-img');
  const previewName = document.getElementById('image-preview-name');
  const removeButton = document.getElementById('image-remove');
  const tagPicker = document.getElementById('add-symptom-tags');
  const tagFilter = document.getElementById('add-tag-filter');
  const tagEmpty = document.getElementById('tag-empty');
  const tagCount = document.getElementById('tag-count');
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const maxBytes = 5 * 1024 * 1024;
  let imageFile = null;
  let currentImage = isEdit && typeof disease.image === 'string' ? disease.image : '';
  let previewUrl = '';
  let serverReady = false;

  const setServerState = ready => {
    serverReady = ready;
    if (status) {
      status.className = `info-callout ${ready ? 'info-callout--info' : 'info-callout--warning'}`;
      status.innerHTML = `${icon(ready ? 'pulse' : 'alert')} <span>${esc(ready ? t('addServerOk') : t('addServerDown'))}</span>`;
    }
    if (submit) submit.disabled = !ready;
    for (const id of ['delete-disease-button', 'add-animal-save']) {
      const button = document.getElementById(id);
      if (button) button.disabled = !ready;
    }
  };

  setServerState(cloudReady);
  cleanupView = () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };

  const updateTagCount = () => {
    if (!tagCount) return;
    const count = form.querySelectorAll('input[name="symptomTags"]:checked').length;
    tagCount.textContent = t('addTagsSelected', { count: formatNumber(count) });
  };
  updateTagCount();

  form.addEventListener('change', event => {
    if (event.target instanceof HTMLElement && event.target.name === 'symptomTags') updateTagCount();
  });

  const hidePreview = () => {
    if (preview) preview.hidden = true;
    if (previewImg) previewImg.removeAttribute('src');
    if (previewName) previewName.textContent = '';
  };

  const showPreview = (src, label, alt = '') => {
    if (previewImg) {
      previewImg.src = src;
      previewImg.alt = alt;
    }
    if (previewName) previewName.textContent = label;
    if (preview) preview.hidden = false;
  };

  const formatBytes = size => size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;

  const renderPreview = () => {
    if (imageFile && previewUrl) {
      showPreview(previewUrl, `${imageFile.name} · ${formatBytes(imageFile.size)}`);
    } else if (imageSrc({ image: currentImage })) {
      const name = currentImage.split('/').pop();
      const label = currentImage.startsWith('data:') ? t('addCurrentPhoto') : `${t('addCurrentPhoto')} · ${name}`;
      showPreview(imageSrc({ image: currentImage }), label, disease?.imageAlt || '');
    } else {
      hidePreview();
    }
  };

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    imageFile = null;
    currentImage = '';
    setPhotoCredit(null);
    const alt = document.getElementById('add-image-alt'); if (alt) alt.value = '';
    if (fileInput) fileInput.value = '';
    hidePreview();
  };

  const resetFileInput = () => {
    if (imageFile) {
      setPhotoCredit(currentImage ? disease?.imageCredit : null);
      const alt = document.getElementById('add-image-alt'); if (alt) alt.value = currentImage ? disease?.imageAlt || '' : '';
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    imageFile = null;
    if (fileInput) fileInput.value = '';
    renderPreview();
  };

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) { resetFileInput(); return; }
    if (!file.size || !allowedTypes.includes(file.type)) {
      showToast(t('addImageBadType'), 'error');
      resetFileInput();
      return;
    }
    if (file.size > maxBytes) {
      showToast(t('addImageTooLarge'), 'error');
      resetFileInput();
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    imageFile = file;
    setPhotoCredit(null);
    const alt = document.getElementById('add-image-alt'); if (alt) alt.value = '';
    previewUrl = URL.createObjectURL(file);
    renderPreview();
  });

  removeButton?.addEventListener('click', clearImage);

  if (isEdit && disease) {
    const setValue = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = value == null ? '' : String(value);
    };
    setValue('add-animal', disease.animal);
    setValue('add-type', disease.type);
    setValue('add-severity', disease.severity);
    setValue('add-name-en', typeof disease.name === 'string' ? disease.name : disease.name?.en);
    setValue('add-name-ku', disease.name?.ku || '');
    setValue('add-name-ar', disease.name?.ar || '');
    setValue('add-summary-en', typeof disease.summary === 'string' ? disease.summary : disease.summary?.en);
    setValue('add-summary-ku', disease.summary?.ku || '');
    setValue('add-summary-ar', disease.summary?.ar || '');
    setValue('add-aliases', (disease.aliases || []).join(', '));
    const normalizedReferences = collectDiseaseReferences(disease);
    for (const [id, field] of Object.entries(REFERENCE_FIELD_MAP)) setValue(id, normalizedReferences[field] || disease[field] || '');
    setValue('add-references', normalizedReferences.references.map(ref => ref.title + ' | ' + ref.url).join('\n'));
    setValue('add-symptoms', (disease.symptoms || []).join('\n'));
    setValue('add-prognosis', typeof disease.prognosis === 'string' ? disease.prognosis : '');
    setValue('add-emergency', Array.isArray(disease.emergencySigns) ? disease.emergencySigns.join('\n') : '');
    setValue('add-differentials', (Array.isArray(disease.differentials) ? disease.differentials : []).join('\n'));
    setValue('add-image-alt', disease.imageAlt || '');
    setPhotoCredit(disease.imageCredit);
    const systems = new Set(disease.systems || []);
    form.querySelectorAll('input[name="systems"]').forEach(input => { input.checked = systems.has(input.value); });
    const tags = new Set(disease.symptomTags || []);
    form.querySelectorAll('input[name="symptomTags"]').forEach(input => { input.checked = tags.has(input.value); });
    setValue('add-zoonotic', disease.zoonotic ? 'yes' : 'no');
    setValue('add-notifiable', disease.notifiable ? 'yes' : 'no');
    setValue('add-meat', meatStatus(disease));
    updateTagCount();
    renderPreview();
  }

  const animalField = /** @type {HTMLSelectElement | null} */ (document.getElementById('add-animal'));
  const updateLivestockFields = () => {
    const companion = isCompanion(animalField?.value);
    for (const id of ['add-postmortem', 'add-meat', 'add-meat-note']) {
      const field = document.getElementById(id);
      const wrapper = field?.closest('.field');
      if (wrapper instanceof HTMLElement) wrapper.hidden = companion;
      if (field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) field.required = !companion;
    }
  };
  animalField?.addEventListener('change', updateLivestockFields);
  updateLivestockFields();

  tagFilter?.addEventListener('input', () => {
    const query = normalized(tagFilter.value);
    let visible = 0;
    form.querySelectorAll('[data-tag-label]').forEach(label => {
      const show = !query || label.dataset.search.includes(query);
      label.hidden = !show;
      if (show) visible++;
    });
    form.querySelectorAll('[data-tag-group]').forEach(group => {
      const any = [...group.querySelectorAll('[data-tag-label]')].some(label => !label.hidden);
      group.hidden = !any;
    });
    if (tagEmpty) tagEmpty.hidden = visible > 0;
  });

  const value = id => (document.getElementById(id)?.value || '').trim();
  const checked = name => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(input => input.value);

  const collect = () => ({
    animal: value('add-animal'),
    type: value('add-type'),
    severity: value('add-severity'),
    systems: checked('systems'),
    name: { en: value('add-name-en'), ku: value('add-name-ku'), ar: value('add-name-ar') },
    summary: { en: value('add-summary-en'), ku: value('add-summary-ku'), ar: value('add-summary-ar') },
    aliases: value('add-aliases').split(',').map(item => item.trim()).filter(Boolean),
    causativeAgent: value('add-causative'),
    affected: value('add-affected'),
    symptoms: value('add-symptoms').split('\n').map(item => item.trim()).filter(Boolean),
    symptomTags: checked('symptomTags'),
    diagnosis: value('add-diagnosis'),
    differentials: [...new Set(value('add-differentials').split('\n').map(item => item.trim()).filter(Boolean))],
    ...collectStructuredClinicalFields(document.getElementById('add-prognosis')?.value, document.getElementById('add-emergency')?.value, isEdit ? disease : null),
    postMortem: value('add-postmortem'),
    treatment: value('add-treatment'),
    prevention: value('add-prevention'),
    zoonotic: value('add-zoonotic'),
    zoonoticNote: value('add-zoonotic-note'),
    notifiable: value('add-notifiable'),
    notifiableNote: value('add-notifiable-note'),
    meatSafe: value('add-meat'),
    meatNote: value('add-meat-note')
  });

  const markInvalid = id => {
    const field = document.getElementById(id);
    if (!field) return;
    field.setAttribute('aria-invalid', 'true');
    const clear = () => field.removeAttribute('aria-invalid');
    field.addEventListener('input', clear, { once: true });
    field.addEventListener('change', clear, { once: true });
  };

  const showErrors = messages => {
    if (!errorsBox) return;
    errorsBox.hidden = false;
    errorsBox.innerHTML = `<strong>${esc(t('addErrorValidation'))}</strong><ul>${messages.map(message => `<li>${esc(message)}</li>`).join('')}</ul>`;
    errorsBox.focus({ preventScroll: true });
    errorsBox.scrollIntoView({ block: 'center' });
  };

  const validate = payload => {
    const problems = [];
    form.querySelectorAll('[aria-invalid="true"]').forEach(field => field.removeAttribute('aria-invalid'));
    const required = (id, ok, labelKey) => {
      if (ok) return;
      markInvalid(id);
      problems.push(t('addFieldRequired', { field: t(labelKey) }));
    };
    required('add-animal', payload.animal, 'addAnimal');
    required('add-type', payload.type, 'addType');
    required('add-severity', payload.severity, 'addSeverity');
    required('add-name-en', payload.name.en, 'addNameEn');
    required('add-summary-en', payload.summary.en, 'addSummaryEn');
    required('add-causative', payload.causativeAgent, 'addCausative');
    required('add-affected', payload.affected, 'addAffected');
    required('add-diagnosis', payload.diagnosis, 'addDiagnosis');
    if (!isCompanion(payload.animal)) required('add-postmortem', payload.postMortem, 'addPostMortem');
    required('add-treatment', payload.treatment, 'addTreatment');
    required('add-prevention', payload.prevention, 'addPrevention');
    required('add-zoonotic', payload.zoonotic, 'addZoonotic');
    required('add-notifiable', payload.notifiable, 'addNotifiable');
    if (!isCompanion(payload.animal)) {
      required('add-meat', payload.meatSafe, 'addMeatSafe');
      required('add-meat-note', payload.meatNote, 'addMeatNote');
    }
    if (!payload.systems.length) {
      markInvalid('add-systems');
      problems.push(t('addNeedSystems'));
    }
    if (!payload.symptoms.length) {
      markInvalid('add-symptoms');
      problems.push(t('addNeedSymptoms'));
    }
    if (!payload.symptomTags.length) {
      markInvalid('add-symptom-tags');
      if (tagPicker) tagPicker.open = true;
      problems.push(t('addNeedTags'));
    }
    return problems;
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!serverReady) {
      showErrors([t('addServerRequired')]);
      return;
    }
    if (submit?.disabled) return;
    const entered = readReferenceLines(value('add-references'));
    const payload = collectDiseaseReferences({ ...collect(), references: entered.refs });
    const problems = validate(payload);
    const creditResult = collectPhotoCredit(readPhotoCredit(), disease?.imageCredit,
      Boolean(imageFile) || currentImage !== (disease?.image || ''), Boolean(imageFile || currentImage));
    if (!creditResult.valid) {
      markInvalid('add-photo-credit');
      problems.push(t('photoCreditInvalid'));
    }

    if (entered.errors.length) {
      markInvalid('add-references');
      problems.push(...entered.errors.slice(0, 10).map(line => t('addReferenceInvalid', { line: formatNumber(line) })));
    }
    if (problems.length) {
      showErrors(problems);
      return;
    }
    if (errorsBox) errorsBox.hidden = true;

    const label = submit?.querySelector('span');
    const originalLabel = label?.textContent || '';
    if (submit) submit.disabled = true;
    submit?.setAttribute('aria-busy', 'true');
    if (label) label.textContent = t(isEdit ? 'editSaving' : 'addSaving');

    try {
      let imagePath = currentImage;
      if (imageFile) {
        const selectedPhoto = imageFile;
        const { validateRasterUpload } = await import('./upload-guard.js?v=20261224-1');
        try { await validateRasterUpload(selectedPhoto); }
        catch (error) {
          throw new Error(t(error?.message === 'size' ? 'addImageTooLarge'
            : error?.message === 'dimensions' ? 'addImageDimensions' : 'addImageBadType'));
        }
        if (!form.isConnected || !AUTH.user || imageFile !== selectedPhoto) throw new Error(t('invalidData'));
        imagePath = await readFileAsDataURL(selectedPhoto);
      }

      const body = {
        ...payload,
        zoonotic: payload.zoonotic === 'yes',
        notifiable: payload.notifiable === 'yes',
        meatSafe: isCompanion(payload.animal) ? disease?.meatSafe ?? null : payload.meatSafe === 'inspection' ? null : payload.meatSafe === 'yes',
        meatSafetyStatus: isCompanion(payload.animal) ? disease?.meatSafetyStatus ?? null : payload.meatSafe === 'inspection' ? 'inspection-dependent' : null,
        image: imagePath,
        imageAlt: value('add-image-alt')
      };
      const { name, summary, ...diseaseData } = body;
      const slug = body.name.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!isEdit && !slug) throw new Error(t('addFieldRequired', { field: t('addNameEn') }));
      const diseaseId = isEdit ? disease.id : isCompanion(body.animal) ? `${body.animal}-${slug}` : slug;
      const condition = {
        ...disease, ...diseaseData,
        name: { ...(typeof disease?.name === 'object' ? disease.name : {}), ...name },
        summary: { ...(typeof disease?.summary === 'object' ? disease.summary : {}), ...summary },
        id: diseaseId, animal: body.animal
      };
      if (creditResult.credit !== undefined) condition.imageCredit = creditResult.credit;
      if (!isEdit && state.data.diseases.some(item => item.id === diseaseId || (item.animal === body.animal &&
        [typeof item.name === 'string' ? item.name : item.name?.en, ...item.aliases].some(label => normalized(label) === normalized(body.name.en))))) {
        throw new Error('A disease with this ID already exists.');
      }
      const { id, animal, ...data } = condition;
      await writeCatalogRow({ id, animal, data }, isEdit ? 'edit' : 'insert', disease?.animal);
      const saved = { animal: body.animal, id: diseaseId };

      showToast(t(isEdit ? 'editSuccess' : 'addSuccess'), 'success');
      if (form.isConnected) navigateTo(diseasePath(saved));
    } catch (error) {
      showErrors([t('addError'), error?.message || ''].filter(Boolean));
      if (submit) submit.disabled = false;
      if (label) label.textContent = originalLabel;
      if (!AUTH.user && form.isConnected) {
        renderLoginPage(document.getElementById('main'), location.hash, t('authExpired'));
      }
    } finally {
      submit?.removeAttribute('aria-busy');
    }
  });
}

/* ---------- Global events and boot ---------- */
  function bindGlobalEvents() {
    document.querySelector('.skip-link')?.addEventListener('click', event => {
      event.preventDefault();
      const main = document.getElementById('main');
      if (!main) return;
      main.focus();
      main.scrollIntoView({ block: 'start' });
    });

    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    document.getElementById('language-select')?.addEventListener('change', event => {
      setLanguage(event.target.value);
    });

    const menuButton = document.getElementById('menu-toggle');
    menuButton?.addEventListener('click', () => {
      setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
    });

    document.querySelectorAll('.primary-nav a').forEach(link => {
      link.addEventListener('click', () => setMenu(false));
    });

    /** @type {HTMLElement | undefined} */
    let pressedControl;
    let pressedKey;
    const releaseControl = () => {
      pressedControl?.removeAttribute('data-key-press');
      pressedControl = undefined;
      pressedKey = undefined;
    };
    document.addEventListener('keyup', event => {
      if (event.key === pressedKey) releaseControl();
    });
    document.addEventListener('focusout', releaseControl);
    window.addEventListener('blur', releaseControl);

    // Touch browsers can delay their native active style until a tap finishes.
    /** @type {Element | undefined} */
    let touchedControl;
    let touchPointerId;
    const releaseTouch = () => {
      touchedControl?.removeAttribute('data-touch-press');
      touchedControl = undefined;
      touchPointerId = undefined;
    };
    document.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch' || !event.isPrimary || !(event.target instanceof Element)) return;
      const control = event.target.closest('button, a[href], summary, .check-chip, .symptom-option');
      if (!control || control.matches(':disabled, [aria-disabled="true"], :has(input:disabled)')) return;
      releaseTouch();
      touchedControl = control;
      touchPointerId = event.pointerId;
      control.setAttribute('data-touch-press', '');
    }, { passive: true });
    const finishTouch = event => {
      if (event.pointerId === touchPointerId) releaseTouch();
    };
    window.addEventListener('pointerup', finishTouch, { passive: true, capture: true });
    window.addEventListener('pointercancel', finishTouch, { passive: true, capture: true });
    window.addEventListener('blur', releaseTouch);

    document.addEventListener('keydown', event => {
      const control = event.target;
      if (control instanceof HTMLElement && !event.repeat && !event.isComposing &&
          !event.ctrlKey && !event.altKey && !event.metaKey &&
          !control.matches(':disabled, [aria-disabled="true"]') &&
          ((event.key === 'Enter' && control.matches('button, a[href], summary')) ||
            (event.key === ' ' && control.matches('button, summary, input[type="checkbox"], input[type="radio"]')))) {
        releaseControl();
        pressedControl = control;
        pressedKey = event.key;
        control.setAttribute('data-key-press', '');
      }

      if (event.key === 'Escape') {
        releaseControl();
        const nav = document.getElementById('primary-nav');
        if (nav?.classList.contains('is-open') && nav.contains(document.activeElement)) menuButton?.focus();
        setMenu(false);
        closeHomeResults();
      }
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const target = event.target;
        const typing = target instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
        if (!typing && state.route?.view === 'home') {
          const search = document.getElementById('home-search');
          if (search) {
            event.preventDefault();
            search.focus();
          }
        }
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 880) setMenu(false);
    });

    window.addEventListener('hashchange', () => renderCurrentRoute({ focus: true, scroll: true }));
    window.addEventListener('online', () => {
      if (cloudReady || cloudPending || isAdminView(state.route?.view)) return;
      cloudPending = true;
      cloudConnection = window.vetSupabase ? Promise.resolve(true) : connectCloud();
      void syncCloud();
    });

    document.getElementById('compare-clear')?.addEventListener('click', () => {
      state.compareKeys = [];
      persistCompare();
      renderCompareTray();
      showToast(t('toastCleared'));
      if (state.route?.view === 'list') refreshCompareButtons();
      if (state.route?.view === 'detail') syncDetailCompareButton();
    });

    document.getElementById('compare-go')?.addEventListener('click', () => {
      if (state.compareKeys.length < 2) {
        showToast(t('toastNeedTwo'));
        return;
      }
      const [left, right] = state.compareKeys;
      navigateTo(`#/compare?left=${encodeURIComponent(left)}&right=${encodeURIComponent(right)}`);
    });

    document.getElementById('compare-tray')?.addEventListener('click', event => {
      const remove = event.target.closest('[data-tray-remove]');
      if (!remove) return;
      removeFromCompare(remove.getAttribute('data-tray-remove'));
    });
  }

  async function init() {
    setTheme(state.theme, false);
    setLanguage(state.lang, false);
    bindGlobalEvents();
    readPublicPreview();
    const initialMain = document.getElementById('main');
    if (initialMain && location.hash && !/^#\/(?:\?.*)?$/.test(location.hash)) {
      initialMain.innerHTML = `<div class="container inner-page initial-route-loading" role="status"><p>${esc(t('loading'))}</p><div class="loading-line"></div><div class="loading-line loading-line--short"></div><div class="loading-panel"></div></div>`;
    }
    cloudConnection = connectCloud();
    void syncCloud();
    await loadData();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

export type UiLanguage = 'en' | 'tanglish' | 'ta';
export type AiLanguageMode =
  | 'bilingual'
  | 'tanglish_only'
  | 'tamil_only'
  | 'english_only';

export interface Translations {
  appName: string;
  nav: {
    chat: string;
    maps: string;
    live: string;
    workspace: string;
    match: string;
  };
  breadcrumbs: {
    chat: string;
    maps: string;
    live: string;
    workspace: string;
    match: string;
  };
  sidebar: {
    conversations: string;
    newChat: string;
    settings: string;
    signOut: string;
    signIn: string;
    signingIn: string;
    workspaceConnected: string;
    newConversationTitle: string;
    toggleSidebar: string;
    themesBtn: string;
  };
  theme: {
    quickBlack: string;
    quickWhite: string;
    editThemes: string;
    sectionTitle: string;
    sectionDesc: string;
    presetsLabel: string;
    baseModeLabel: string;
    modeDark: string;
    modeLight: string;
    canvasColor: string;
    sidebarColor: string;
    surfaceColor: string;
    accentColor: string;
    cornerStyleLabel: string;
    cornerGemini: string;
    cornerBalanced: string;
    cornerSharp: string;
    resetPreset: string;
    customBadge: string;
  };
  settings: {
    title: string;
    subtitle: string;
    tabGeneral: string;
    tabThemes: string;
    tabMultiWindows: string;
    uiLanguageLabel: string;
    uiLanguageDesc: string;
    englishOption: string;
    tanglishOption: string;
    tamilOption: string;
    aiResponseLangLabel: string;
    aiResponseLangDesc: string;
    modeBilingual: string;
    modeTanglishOnly: string;
    modeTamilOnly: string;
    modeEnglishOnly: string;
    jarvisSectionTitle: string;
    jarvisDesc: string;
    jarvisEnableLabel: string;
    jarvisActionLabel: string;
    jarvisActionChat: string;
    jarvisActionLive: string;
    autoSpeakLabel: string;
    creatorNameLabel: string;
    creatorNameDesc: string;
    creatorNamePlaceholder: string;
    termuxSectionTitle: string;
    termuxSectionDesc: string;
    termuxEnableLabel: string;
    termuxCustomPromptLabel: string;
    termuxCustomPromptPlaceholder: string;
    multiWindowsTitle: string;
    multiWindowsDesc: string;
    scanTvs: string;
    scanningTvs: string;
    availableTvsLabel: string;
    previewListHint: string;
    nativeBridgeReady: string;
    webPresentationReady: string;
    mirroringOnlyTitle: string;
    mirroringOnlyStatus: string;
    connectedToLabel: string;
    disconnectMirroring: string;
    startMirroringHint: string;
    close: string;
  };
  dex: {
    launcherLabel: string;
    searchAppsPlaceholder: string;
    tileWindows: string;
    cascadeWindows: string;
    openWindow: string;
    settingsWindowTitle: string;
    tvMirroringShortcut: string;
    onlineLabel: string;
    offlineLabel: string;
  };
  chat: {
    modes: {
      auto: string;
      search: string;
      maps: string;
      fast: string;
      deep: string;
    };
    voiceSolo: string;
    voiceDialogue: string;
    enableLocation: string;
    workspaceItems: string;
    attachWorkspace: string;
    emptyTitle: string;
    emptySubtitle: string;
    you: string;
    assistant: string;
    thinking: string;
    placeholder: string;
    send: string;
    listenSolo: string;
    listenDialogue: string;
    generatingAudio: string;
    stopAudio: string;
    mapSourcesTitle: string;
    openInMap: string;
    webSourcesTitle: string;
    attachedPrefix: string;
    jarvisIdle: string;
    jarvisListeningWake: string;
    jarvisListeningCommand: string;
    jarvisLiveHint: string;
    micHoldOrClick: string;
    micRecording: string;
    transcribing: string;
    noResponseNotice: string;
    interruptAndSpeak: string;
    dismiss: string;
    tanglishKeyboard: string;
    termuxModeLabel: string;
    copyCode: string;
    copiedCode: string;
    modeLabels: {
      maps: string;
      fast: string;
      deep: string;
      search: string;
    };
  };
  maps: {
    headerTitle: string;
    englishLabels: string;
    tamilLabels: string;
    placesAndDirections: string;
    useMyGps: string;
    searchPlaceholder: string;
    routeCalculator: string;
    originPlaceholderGps: string;
    originPlaceholderDefault: string;
    destPlaceholder: string;
    driving: string;
    twoWheeler: string;
    transit: string;
    walking: string;
    getDirections: string;
    distance: string;
    eta: string;
    emptyResults: string;
    setDestination: string;
    askAssistant: string;
    openInGoogleMaps: string;
    noKeyTitle: string;
    noKeyDesc: string;
  };
  live: {
    tabVoice: string;
    tabTranslate: string;
    voiceLabel: string;
    reasoningLabel: string;
    fastDialogue: string;
    lightReasoning: string;
    deepReasoning: string;
    translateInto: string;
    mirrorVoice: string;
    voiceTitle: string;
    voiceDesc: string;
    translateTitle: string;
    translateDesc: string;
    startVoice: string;
    startTranslate: string;
    connecting: string;
    endSession: string;
    liveTranscript: string;
    emptyTranscript: string;
    textPromptPlaceholder: string;
    sendText: string;
    speakerYou: string;
    speakerAssistant: string;
    speakerTranslated: string;
    jarvisBannerTitle: string;
    jarvisBannerDesc: string;
    noResponseStopped: string;
  };
  workspace: {
    connectTitle: string;
    connectDesc: string;
    includeChat: string;
    signInBtn: string;
    connecting: string;
    tokenNote: string;
    tabs: {
      gmail: string;
      calendar: string;
      drive: string;
      tasks: string;
      contacts: string;
      meet: string;
      chat: string;
    };
    refresh: string;
    signOut: string;
    sendToChat: string;
    attached: string;
    recentEmails: string;
    loadEmails: string;
    sendEmail: string;
    upcomingEvents: string;
    loadEvents: string;
    createEvent: string;
    driveTitle: string;
    tasksTitle: string;
    loadTasks: string;
    addTask: string;
    contactsTitle: string;
    loadContacts: string;
    meetTitle: string;
    createMeet: string;
    chatTitle: string;
    keepTitle: string;
    cancel: string;
  };
  match: {
    title: string;
    subtitle: string;
    indexedItems: string;
    placeholder: string;
    computeMatch: string;
    ranking: string;
    rankedResults: string;
    knowledgeLibrary: string;
    resetRanking: string;
    cosineMatch: string;
    askAboutThis: string;
    addEntryTitle: string;
    entryTitleLabel: string;
    entryCategoryLabel: string;
    entryContentLabel: string;
    addToIndex: string;
  };
}

export const TRANSLATIONS: Record<UiLanguage, Translations> = {
  en: {
    appName: 'Jarvis',
    nav: {
      chat: 'Assistant',
      maps: 'Maps',
      live: 'Live Voice',
      workspace: 'Workspace',
      match: 'Smart Match',
    },
    breadcrumbs: {
      chat: 'Jarvis / Bilingual Chat',
      maps: 'Jarvis / Maps Explorer',
      live: 'Jarvis / Live Voice & Translation',
      workspace: 'Jarvis / Google Workspace',
      match: 'Jarvis / Semantic Search',
    },
    sidebar: {
      conversations: 'Conversations',
      newChat: 'New',
      settings: 'Settings',
      signOut: 'Sign out',
      signIn: 'Sign in with Google',
      signingIn: 'Signing in...',
      workspaceConnected: 'Workspace Connected',
      newConversationTitle: 'New Conversation',
      toggleSidebar: 'Toggle sidebar',
      themesBtn: 'Themes',
    },
    theme: {
      quickBlack: 'Black',
      quickWhite: 'White',
      editThemes: 'Themes',
      sectionTitle: 'Appearance & Live Theme Editor',
      sectionDesc: 'Switch between Black & White Gemini themes, explore rich presets, or customize colors live.',
      presetsLabel: 'Theme Presets',
      baseModeLabel: 'Base Mode',
      modeDark: 'Black / Dark',
      modeLight: 'White / Light',
      canvasColor: 'Canvas Background',
      sidebarColor: 'Sidebar Panel',
      surfaceColor: 'Cards & Input Box',
      accentColor: 'Primary Accent',
      cornerStyleLabel: 'Corner Style',
      cornerGemini: 'Gemini Pill',
      cornerBalanced: 'Balanced',
      cornerSharp: 'Compact',
      resetPreset: 'Reset Theme',
      customBadge: 'Custom',
    },
    settings: {
      title: 'Settings & Themes',
      subtitle: 'Customize language, Jarvis voice wake, and editable Black/White themes.',
      tabGeneral: 'Language & Voice',
      tabThemes: 'Themes & Editor',
      tabMultiWindows: 'Multi-Windows',
      uiLanguageLabel: 'App Interface Language',
      uiLanguageDesc:
        'Switch all menus, buttons, and labels between English, Tanglish, and Tamil.',
      englishOption: 'English',
      tanglishOption: 'Tanglish',
      tamilOption: 'தமிழ் (Tamil)',
      aiResponseLangLabel: 'AI Assistant Reply Language',
      aiResponseLangDesc:
        'Control whether the AI matches your language or replies only in Tanglish, Tamil, or English.',
      modeBilingual: 'Auto Match (Tamil / Tanglish / English)',
      modeTanglishOnly: 'Tanglish Only',
      modeTamilOnly: 'Tamil Only (தமிழ் மட்டும்)',
      modeEnglishOnly: 'English Only',
      jarvisSectionTitle: 'Jarvis Voice Wake ("Jarvis")',
      jarvisDesc: 'Say "Jarvis" anytime to wake the assistant and speak your request hands-free.',
      jarvisEnableLabel: 'Listen for "Jarvis" wake word',
      jarvisActionLabel: 'When "Jarvis" is heard',
      jarvisActionChat: 'Send voice command & speak reply',
      jarvisActionLive: 'Start Live Voice conversation',
      autoSpeakLabel: 'Automatically speak AI replies aloud for voice commands',
      creatorNameLabel: 'Creator / Your Name',
      creatorNameDesc:
        'When asked "Who created you?", Jarvis mentions your name first and then Google.',
      creatorNamePlaceholder: 'e.g., Harris kumar.k',
      termuxSectionTitle: 'Termux & Android CLI Architect',
      termuxSectionDesc:
        'Act as an Android Termux, Linux CLI, Bash/Python scripting, and termux-api automation partner with safe copy-paste commands.',
      termuxEnableLabel: 'Enable Termux & CLI Architect mode',
      termuxCustomPromptLabel: 'Custom Termux / Jarvis Instructions (Optional)',
      termuxCustomPromptPlaceholder:
        'Leave blank to use the built-in Termux & Android CLI Architect prompt, or add custom rules/paths here...',
      multiWindowsTitle: 'TV Screen Mirroring (UI-Only)',
      multiWindowsDesc:
        'Select a Smart TV to project the Jarvis DeX desktop in clean Screen Mirroring Only mode via Web Presentation API or Android MediaRouter.',
      scanTvs: 'Scan TVs',
      scanningTvs: 'Scanning...',
      availableTvsLabel: 'Available TV Devices',
      previewListHint: 'Preview Smart TV discovery list ready for Android MediaRouter & Cast SDK inside the APK.',
      nativeBridgeReady: 'Android MediaRouter native bridge detected',
      webPresentationReady: 'Web Presentation API supported in this browser',
      mirroringOnlyTitle: 'Screen Mirroring Only',
      mirroringOnlyStatus: 'Mirroring Active',
      connectedToLabel: 'Connected TV',
      disconnectMirroring: 'Disconnect',
      startMirroringHint: 'Tap a TV below to start Screen Mirroring Only mode.',
      close: 'Done',
    },
    dex: {
      launcherLabel: 'Apps',
      searchAppsPlaceholder: 'Search Jarvis DeX apps...',
      tileWindows: 'Tile',
      cascadeWindows: 'Cascade',
      openWindow: 'Open',
      settingsWindowTitle: 'Settings',
      tvMirroringShortcut: 'TV Mirroring',
      onlineLabel: 'Online',
      offlineLabel: 'Offline',
    },
    chat: {
      modes: {
        auto: 'Auto',
        search: 'Search',
        maps: 'Maps',
        fast: 'Fast',
        deep: 'Deep',
      },
      voiceSolo: 'Voice: Solo',
      voiceDialogue: 'Voice: Dialogue',
      enableLocation: 'Enable Location',
      workspaceItems: 'Workspace items',
      attachWorkspace: 'Attach Workspace',
      emptyTitle: 'Hello, ask Jarvis anything',
      emptySubtitle:
        'Tamil, Tanglish, or English — grounded with live Google Search, Maps, URL context, and your Workspace.',
      you: 'You',
      assistant: 'Jarvis',
      thinking: 'Jarvis is thinking...',
      placeholder: 'Ask Jarvis in Tamil, Tanglish, or English...',
      send: 'Send',
      listenSolo: 'Listen (Solo)',
      listenDialogue: 'Listen (Dialogue)',
      generatingAudio: 'Generating audio...',
      stopAudio: 'Stop Audio',
      mapSourcesTitle: 'Google Maps Places & Links',
      openInMap: 'Open in Interactive Map',
      webSourcesTitle: 'Verified Web Sources',
      attachedPrefix: 'Attached',
      jarvisIdle: 'Jarvis Off',
      jarvisListeningWake: 'Say "Jarvis"...',
      jarvisListeningCommand: 'Jarvis Listening...',
      jarvisLiveHint: 'Hands-free voice wake active',
      micHoldOrClick: 'Speak voice message (15s)',
      micRecording: 'Stop',
      transcribing: 'Transcribing voice...',
      noResponseNotice: 'No voice response within 15s — stopped listening.',
      interruptAndSpeak: 'Stop & Ask Jarvis',
      dismiss: 'Dismiss',
      tanglishKeyboard: 'Tanglish Keyboard',
      termuxModeLabel: 'Termux CLI Mode',
      copyCode: 'Copy',
      copiedCode: 'Copied',
      modeLabels: {
        maps: 'Google Maps',
        fast: 'Low-Latency',
        deep: 'Deep Reasoning',
        search: 'Google Search',
      },
    },
    maps: {
      headerTitle: 'Interactive Google Maps Platform · Places & Routes',
      englishLabels: 'English Labels',
      tamilLabels: 'தமிழ் Labels',
      placesAndDirections: 'Places & Directions',
      useMyGps: 'Use My GPS',
      searchPlaceholder: 'Search places, restaurants, temples...',
      routeCalculator: 'Route Calculator',
      originPlaceholderGps: 'Origin (defaults to your GPS)',
      originPlaceholderDefault: 'Origin (e.g., Chennai Central)',
      destPlaceholder: 'Destination (e.g., Marina Beach, Chennai)',
      driving: 'Driving',
      twoWheeler: 'Two-Wheeler',
      transit: 'Transit',
      walking: 'Walking',
      getDirections: 'Get Directions',
      distance: 'Distance',
      eta: 'ETA',
      emptyResults:
        'Search any landmark, restaurant, temple, or address in Tamil or English to drop pins and compute turn-by-turn routes.',
      setDestination: 'Set Destination',
      askAssistant: 'Ask Jarvis',
      openInGoogleMaps: 'Open in Google Maps',
      noKeyTitle: 'Google Maps Platform Key Unavailable',
      noKeyDesc:
        'Enable Google Maps Platform in AI Studio settings to load the interactive map view. You can still use Google Maps grounding in the Chat view.',
    },
    live: {
      tabVoice: 'Live Voice Assistant',
      tabTranslate: 'Live Speech Translator',
      voiceLabel: 'Voice',
      reasoningLabel: 'Reasoning',
      fastDialogue: 'Fast Dialogue',
      lightReasoning: 'Light Reasoning',
      deepReasoning: 'Deep Reasoning',
      translateInto: 'Translate Into',
      mirrorVoice: 'Mirror Speaker Voice',
      voiceTitle: 'Real-Time Bilingual Voice Assistant',
      voiceDesc:
        'Speak naturally in Tamil, Tanglish, or English. Interrupt anytime—audio streams both ways over 16kHz / 24kHz PCM.',
      translateTitle: 'Real-Time Speech-to-Speech Interpreter',
      translateDesc:
        'Speak in any language and hear immediate spoken translation with live bilingual transcription.',
      startVoice: 'Start Voice Session',
      startTranslate: 'Start Live Translation',
      connecting: 'Connecting...',
      endSession: 'End Session',
      liveTranscript: 'Live Transcript',
      emptyTranscript:
        'Start a session and speak into your microphone to see real-time transcriptions and spoken replies here.',
      textPromptPlaceholder: 'Optional: send a text prompt into the live voice session...',
      sendText: 'Send Text',
      speakerYou: 'You',
      speakerAssistant: 'Jarvis',
      speakerTranslated: 'Translated',
      jarvisBannerTitle: 'Jarvis Voice Activated',
      jarvisBannerDesc: 'Live session ready—speak now.',
      noResponseStopped: 'No voice activity for 15 seconds — Live session stopped.',
    },
    workspace: {
      connectTitle: 'Connect Google Workspace',
      connectDesc:
        'Sign in with Google to browse Gmail, Calendar, Drive, Docs, Sheets, Slides, Forms, Tasks, Meet, Contacts, and Chat.',
      includeChat:
        'Include Google Chat scopes (requires a Business/Enterprise Google Workspace account)',
      signInBtn: 'Sign in with Google',
      connecting: 'Connecting...',
      tokenNote:
        'Access tokens remain strictly in memory for this session and are cleared on sign out. All mutating actions ask for confirmation before running.',
      tabs: {
        gmail: 'Gmail',
        calendar: 'Calendar',
        drive: 'Drive & Docs',
        tasks: 'Tasks',
        contacts: 'Contacts',
        meet: 'Meet',
        chat: 'Chat & Keep',
      },
      refresh: 'Refresh',
      signOut: 'Sign Out',
      sendToChat: 'Send to Chat',
      attached: 'Attached',
      recentEmails: 'Recent Inbox Messages',
      loadEmails: 'Load Emails',
      sendEmail: 'Send Email',
      upcomingEvents: 'Upcoming Calendar Events',
      loadEvents: 'Load Events',
      createEvent: 'Create Calendar Event',
      driveTitle: 'Drive, Docs, Sheets, Slides & Forms',
      tasksTitle: 'Google Tasks',
      loadTasks: 'Load Tasks',
      addTask: 'Add New Task',
      contactsTitle: 'Google Contacts',
      loadContacts: 'Load Contacts',
      meetTitle: 'Google Meet Space Creator',
      createMeet: 'Create Meet Space',
      chatTitle: 'Google Chat (Business / Enterprise)',
      keepTitle: 'Google Keep (Enterprise API Notice)',
      cancel: 'Cancel',
    },
    match: {
      title: 'Multimodal Semantic Search & Match',
      subtitle:
        'Search across Tamil and English knowledge entries using text, images, or audio clips ranked server-side by cosine similarity.',
      indexedItems: 'indexed items',
      placeholder:
        "Query by meaning in Tamil or English (e.g., 'where can I drink filter coffee near Marina?')",
      computeMatch: 'Compute Match',
      ranking: 'Ranking...',
      rankedResults: 'Similarity Ranked Results',
      knowledgeLibrary: 'Knowledge Library',
      resetRanking: 'Reset Ranking',
      cosineMatch: 'cosine match',
      askAboutThis: 'Ask Jarvis about this',
      addEntryTitle: 'Add Entry to Library',
      entryTitleLabel: 'Title',
      entryCategoryLabel: 'Category',
      entryContentLabel: 'Content (Tamil or English)',
      addToIndex: 'Add to Search Index',
    },
  },
  tanglish: {
    appName: 'Jarvis',
    nav: {
      chat: 'Assistant',
      maps: 'Maps',
      live: 'Live Voice',
      workspace: 'Workspace',
      match: 'Smart Match',
    },
    breadcrumbs: {
      chat: 'Jarvis / Tanglish Chat',
      maps: 'Jarvis / Maps Explorer',
      live: 'Jarvis / Live Voice & Translation',
      workspace: 'Jarvis / Google Workspace',
      match: 'Jarvis / Smart Search',
    },
    sidebar: {
      conversations: 'Pesiyavai',
      newChat: 'Pudhu Chat',
      settings: 'Settings',
      signOut: 'Veliyeru',
      signIn: 'Google Sign in',
      signingIn: 'Sign in aagudhu...',
      workspaceConnected: 'Workspace Connected',
      newConversationTitle: 'Pudhu Conversation',
      toggleSidebar: 'Sidebar maathu',
      themesBtn: 'Themes',
    },
    theme: {
      quickBlack: 'Black',
      quickWhite: 'White',
      editThemes: 'Themes',
      sectionTitle: 'Appearance & Theme Editor',
      sectionDesc:
        'Black & White Gemini themes, presets, illana unga viruppapadi colors maathunga.',
      presetsLabel: 'Theme Presets',
      baseModeLabel: 'Base Mode',
      modeDark: 'Black / Dark',
      modeLight: 'White / Light',
      canvasColor: 'Background Color',
      sidebarColor: 'Sidebar Color',
      surfaceColor: 'Cards & Input Box',
      accentColor: 'Primary Accent',
      cornerStyleLabel: 'Corner Style',
      cornerGemini: 'Gemini Pill',
      cornerBalanced: 'Balanced',
      cornerSharp: 'Compact',
      resetPreset: 'Reset Theme',
      customBadge: 'Custom',
    },
    settings: {
      title: 'Settings & Themes',
      subtitle: 'Language, Jarvis voice wake, aprom Black/White themes-ah maathunga.',
      tabGeneral: 'Language & Voice',
      tabThemes: 'Themes & Editor',
      tabMultiWindows: 'Multi-Windows',
      uiLanguageLabel: 'App Interface Language',
      uiLanguageDesc: 'Ellaa menu, button, label-um English, Tanglish, illana Tamil-a maathunga.',
      englishOption: 'English',
      tanglishOption: 'Tanglish',
      tamilOption: 'தமிழ் (Tamil)',
      aiResponseLangLabel: 'AI Reply Language',
      aiResponseLangDesc:
        'Jarvis Tanglish-la mattum reply pannanuma illa auto match pannanuma nu choose pannunga.',
      modeBilingual: 'Auto Match (Tanglish / Tamil / English)',
      modeTanglishOnly: 'Tanglish Mattum (Tanglish Only)',
      modeTamilOnly: 'Tamil Mattum (தமிழ் மட்டும்)',
      modeEnglishOnly: 'English Mattum',
      jarvisSectionTitle: 'Jarvis Voice Wake ("Jarvis")',
      jarvisDesc: '"Jarvis" nu sonna podhum, assistant unga voice-ah kettu udane reply pannum.',
      jarvisEnableLabel: '"Jarvis" wake word listen pannu',
      jarvisActionLabel: '"Jarvis" kettadhum enna pannanum',
      jarvisActionChat: 'Voice command anuppi reply sollu',
      jarvisActionLive: 'Live Voice conversation start pannu',
      autoSpeakLabel: 'Voice command reply-ah automatic-a vaasichu kaattu',
      creatorNameLabel: 'Creator / Unga Peyar',
      creatorNameDesc:
        '"Unna yaaru create pannanga?" nu kettal, Jarvis unga peyaraiyum aprom Google-aiyum sollum.',
      creatorNamePlaceholder: 'e.g., Harris kumar.k',
      termuxSectionTitle: 'Termux & Android CLI Architect',
      termuxSectionDesc:
        'Android Termux, Linux CLI, Bash/Python scripts aprom termux-api automation commands safe-a copy-paste ready-a tharum.',
      termuxEnableLabel: 'Termux & CLI Architect mode on pannu',
      termuxCustomPromptLabel: 'Custom Termux / Jarvis Instructions (Optional)',
      termuxCustomPromptPlaceholder:
        'Built-in Termux CLI prompt use panna blank-a vidunga, illa unga custom instructions inga add pannunga...',
      multiWindowsTitle: 'TV Screen Mirroring (UI-Only)',
      multiWindowsDesc:
        'Smart TV select panni Jarvis DeX screen-ah clean Screen Mirroring Only mode-la project pannunga.',
      scanTvs: 'TV Thedu',
      scanningTvs: 'Thedudhu...',
      availableTvsLabel: 'Available TV Devices',
      previewListHint: 'APK-la Android MediaRouter & Cast SDK kooda work aagura Smart TV preview list.',
      nativeBridgeReady: 'Android MediaRouter native bridge ready',
      webPresentationReady: 'Web Presentation API browser-la support iruku',
      mirroringOnlyTitle: 'Screen Mirroring Only',
      mirroringOnlyStatus: 'Mirroring Active',
      connectedToLabel: 'Connected TV',
      disconnectMirroring: 'Disconnect',
      startMirroringHint: 'Screen Mirroring Only start panna keela oru TV-ya select pannunga.',
      close: 'Mudinjadhu',
    },
    dex: {
      launcherLabel: 'Apps',
      searchAppsPlaceholder: 'Jarvis DeX apps thedunga...',
      tileWindows: 'Tile',
      cascadeWindows: 'Cascade',
      openWindow: 'Open',
      settingsWindowTitle: 'Settings',
      tvMirroringShortcut: 'TV Mirroring',
      onlineLabel: 'Online',
      offlineLabel: 'Offline',
    },
    chat: {
      modes: {
        auto: 'Auto',
        search: 'Search',
        maps: 'Maps',
        fast: 'Fast',
        deep: 'Deep',
      },
      voiceSolo: 'Voice: Solo',
      voiceDialogue: 'Voice: Dialogue',
      enableLocation: 'GPS On Pannu',
      workspaceItems: 'Workspace items',
      attachWorkspace: 'Workspace Seru',
      emptyTitle: 'Vanakkam, Jarvis-kitta kelunga',
      emptySubtitle:
        'Tanglish-la easy-a pesunga illa type pannunga — Google Search, Maps & Workspace kooda udane reply kidaikum.',
      you: 'Neenga',
      assistant: 'Jarvis',
      thinking: 'Jarvis yosikudhu...',
      placeholder: 'Tanglish-la kelunga... (e.g. Pakkathula nalla hotel enga iruku?)',
      send: 'Anuppu',
      listenSolo: 'Kelu (Solo)',
      listenDialogue: 'Kelu (Dialogue)',
      generatingAudio: 'Audio ready aagudhu...',
      stopAudio: 'Audio Niruthu',
      mapSourcesTitle: 'Google Maps Places & Links',
      openInMap: 'Map-la Paaru',
      webSourcesTitle: 'Verified Web Sources',
      attachedPrefix: 'Serthadhu',
      jarvisIdle: 'Jarvis Off',
      jarvisListeningWake: '"Jarvis" nu sollunga...',
      jarvisListeningCommand: 'Jarvis kekudhu...',
      jarvisLiveHint: 'Hands-free voice wake ready',
      micHoldOrClick: 'Voice record pannu (15s)',
      micRecording: 'Niruthu',
      transcribing: 'Voice ezhuthu aagudhu...',
      noResponseNotice: '15 seconds-la voice illa — listen panradhu ninnuruchu.',
      interruptAndSpeak: 'Niruthittu Kelu',
      dismiss: 'Moodu',
      tanglishKeyboard: 'Tanglish Keyboard',
      termuxModeLabel: 'Termux CLI Mode',
      copyCode: 'Copy',
      copiedCode: 'Copied',
      modeLabels: {
        maps: 'Google Maps',
        fast: 'Fast Reply',
        deep: 'Deep Thinking',
        search: 'Google Search',
      },
    },
    maps: {
      headerTitle: 'Google Maps · Places & Vazhi',
      englishLabels: 'English Labels',
      tamilLabels: 'தமிழ் Labels',
      placesAndDirections: 'Idangal & Vazhi',
      useMyGps: 'En GPS Edu',
      searchPlaceholder: 'Hotel, kovil, idam thedunga...',
      routeCalculator: 'Vazhi & Dhooram',
      originPlaceholderGps: 'Purappadum idam (GPS)',
      originPlaceholderDefault: 'Purappadum idam (e.g. Chennai Central)',
      destPlaceholder: 'Pogum idam (e.g. Marina Beach)',
      driving: 'Car',
      twoWheeler: 'Bike',
      transit: 'Bus / Train',
      walking: 'Nadai',
      getDirections: 'Vazhi Kaattu',
      distance: 'Dhooram',
      eta: 'Neram',
      emptyResults:
        'Endha landmark, hotel, kovil illa address-um Tanglish-la search panni route paarunga.',
      setDestination: 'Destination Set Pannu',
      askAssistant: 'Jarvis-kitta Kelu',
      openInGoogleMaps: 'Google Maps-la Open Pannu',
      noKeyTitle: 'Google Maps Key Illa',
      noKeyDesc:
        'Interactive map open panna Google Maps key enable pannunga. Chat-la Maps grounding use pannalam.',
    },
    live: {
      tabVoice: 'Live Voice Assistant',
      tabTranslate: 'Live Speech Translator',
      voiceLabel: 'Voice',
      reasoningLabel: 'Reasoning',
      fastDialogue: 'Fast Pesu',
      lightReasoning: 'Light Reasoning',
      deepReasoning: 'Deep Reasoning',
      translateInto: 'Translate Language',
      mirrorVoice: 'Speaker Voice Pole',
      voiceTitle: 'Real-Time Voice Assistant',
      voiceDesc:
        'Tanglish, Tamil illa English-la natural-a pesunga. Eppadi venalum kurukkittu pesalam.',
      translateTitle: 'Real-Time Speech Translator',
      translateDesc:
        'Oru language-la pesuna udane adutha language-la voice & text-a translate pannum.',
      startVoice: 'Voice Session Start Pannu',
      startTranslate: 'Translation Start Pannu',
      connecting: 'Connect aagudhu...',
      endSession: 'Session Mudichu',
      liveTranscript: 'Live Transcript',
      emptyTranscript:
        'Session start panni mic-la pesunga — real-time text & audio reply inga varum.',
      textPromptPlaceholder: 'Optional: live session-ku text anuppunga...',
      sendText: 'Anuppu',
      speakerYou: 'Neenga',
      speakerAssistant: 'Jarvis',
      speakerTranslated: 'Translated',
      jarvisBannerTitle: 'Jarvis Voice Ready',
      jarvisBannerDesc: 'Live session ready — ippo pesalam.',
      noResponseStopped: '15 seconds voice illadha naala Live session stop aayiduchu.',
    },
    workspace: {
      connectTitle: 'Google Workspace Connect Pannu',
      connectDesc:
        'Gmail, Calendar, Drive, Docs, Sheets, Tasks, Meet, Contacts & Chat paaka sign in pannunga.',
      includeChat: 'Google Chat permissions seru (Business/Enterprise account thevai)',
      signInBtn: 'Google Sign in',
      connecting: 'Connect aagudhu...',
      tokenNote:
        'Access token memory-la mattum irukum; sign out panna udane clear aayidum.',
      tabs: {
        gmail: 'Gmail',
        calendar: 'Calendar',
        drive: 'Drive & Docs',
        tasks: 'Tasks',
        contacts: 'Contacts',
        meet: 'Meet',
        chat: 'Chat & Keep',
      },
      refresh: 'Refresh',
      signOut: 'Sign Out',
      sendToChat: 'Chat-ku Anuppu',
      attached: 'Serthachu',
      recentEmails: 'Recent Emails',
      loadEmails: 'Emails Load Pannu',
      sendEmail: 'Email Anuppu',
      upcomingEvents: 'Varugira Events',
      loadEvents: 'Events Load Pannu',
      createEvent: 'Pudhu Event Create Pannu',
      driveTitle: 'Drive, Docs, Sheets & Forms',
      tasksTitle: 'Google Tasks',
      loadTasks: 'Tasks Load Pannu',
      addTask: 'Pudhu Task Seru',
      contactsTitle: 'Google Contacts',
      loadContacts: 'Contacts Load Pannu',
      meetTitle: 'Google Meet Space',
      createMeet: 'Meet Link Create Pannu',
      chatTitle: 'Google Chat (Enterprise)',
      keepTitle: 'Google Keep (Enterprise Notice)',
      cancel: 'Cancel',
    },
    match: {
      title: 'Smart Semantic Search & Match',
      subtitle:
        'Tanglish, Tamil & English notes, images, audio ellam meaning-a vachu search pannunga.',
      indexedItems: 'saved items',
      placeholder:
        "Artham vachu thedunga (e.g. 'Marina pakkathula nalla filter coffee enga?')",
      computeMatch: 'Match Paaru',
      ranking: 'Thedudhu...',
      rankedResults: 'Best Match Results',
      knowledgeLibrary: 'Knowledge Library',
      resetRanking: 'Reset',
      cosineMatch: 'match',
      askAboutThis: 'Idha pathi Jarvis-kitta kelu',
      addEntryTitle: 'Library-la Pudhu Entry Seru',
      entryTitleLabel: 'Title',
      entryCategoryLabel: 'Category',
      entryContentLabel: 'Content (Tanglish / Tamil / English)',
      addToIndex: 'Search-la Seru',
    },
  },
  ta: {
    appName: 'ஜார்விஸ்',
    nav: {
      chat: 'உதவியாளர்',
      maps: 'வரைபடம்',
      live: 'நேரடி குரல்',
      workspace: 'பணியிடம்',
      match: 'ஸ்மார்ட் தேடல்',
    },
    breadcrumbs: {
      chat: 'ஜார்விஸ் / தமிழ் உரையாடல்',
      maps: 'ஜார்விஸ் / கூகுள் வரைபடம்',
      live: 'ஜார்விஸ் / நேரடி குரல் & மொழிபெயர்ப்பு',
      workspace: 'ஜார்விஸ் / கூகுள் பணியிடம்',
      match: 'ஜார்விஸ் / பொருள் சார்ந்த தேடல்',
    },
    sidebar: {
      conversations: 'உரையாடல்கள்',
      newChat: 'புதியது',
      settings: 'அமைப்புகள்',
      signOut: 'வெளியேறு',
      signIn: 'கூகுள் கணக்கில் உள்நுழைக',
      signingIn: 'உள்நுழைகிறது...',
      workspaceConnected: 'கூகுள் இணைக்கப்பட்டது',
      newConversationTitle: 'புதிய உரையாடல்',
      toggleSidebar: 'பக்கப் பட்டியை மாற்று',
      themesBtn: 'தீம்கள்',
    },
    theme: {
      quickBlack: 'கருப்பு',
      quickWhite: 'வெள்ளை',
      editThemes: 'தீம் எடிட்',
      sectionTitle: 'தோற்றம் & நேரடி தீம் எடிட்டர்',
      sectionDesc: 'கருப்பு மற்றும் வெள்ளை ஜெமினி தீம்கள், பல வண்ண தீம்கள் மற்றும் உங்கள் விருப்பப்படி நிறங்களை மாற்றவும்.',
      presetsLabel: 'தீம் வகைகள்',
      baseModeLabel: 'அடிப்படை வகை',
      modeDark: 'கருப்பு தீம் (Dark)',
      modeLight: 'வெள்ளை தீம் (Light)',
      canvasColor: 'பின்னணி நிறம்',
      sidebarColor: 'பக்கப் பட்டி நிறம்',
      surfaceColor: 'கார்டு & உள்ளீட்டுப் பெட்டி',
      accentColor: 'முதன்மை வண்ணம்',
      cornerStyleLabel: 'முனை வடிவம்',
      cornerGemini: 'ஜெமினி வளைவு',
      cornerBalanced: 'சமநிலை',
      cornerSharp: 'சிறிய வளைவு',
      resetPreset: 'தீமை மீட்டமை',
      customBadge: 'தனிப்பயன்',
    },
    settings: {
      title: 'அமைப்புகள் & தீம்கள்',
      subtitle: 'மொழி, ஜார்விஸ் குரல் கட்டுப்பாடு மற்றும் கருப்பு/வெள்ளை தீம்களை விருப்பப்படி மாற்றவும்.',
      tabGeneral: 'மொழி & குரல்',
      tabThemes: 'தீம் & வண்ண எடிட்டர்',
      tabMultiWindows: 'Multi-Windows',
      uiLanguageLabel: 'செயலி மொழி',
      uiLanguageDesc:
        'அனைத்து மெனுக்கள், பொத்தான்கள் மற்றும் திரை வரிகளை தமிழ், தங்க்லிஷ் அல்லது ஆங்கிலத்திற்கு மாற்றவும்.',
      englishOption: 'English',
      tanglishOption: 'Tanglish',
      tamilOption: 'தமிழ் மட்டும் (Tamil)',
      aiResponseLangLabel: 'AI பதிலளிக்கும் மொழி',
      aiResponseLangDesc:
        'AI உதவியாளர் தமிழ், தங்க்லிஷ் அல்லது ஆங்கிலத்தில் பதிலளிக்க வேண்டுமா என்பதைத் தேர்ந்தெடுக்கவும்.',
      modeBilingual: 'தானியங்கி (தமிழ் / தங்க்லிஷ் / ஆங்கிலம்)',
      modeTanglishOnly: 'தங்க்லிஷ் மட்டும் (Tanglish Only)',
      modeTamilOnly: 'தமிழ் மட்டும் (Tamil Only)',
      modeEnglishOnly: 'ஆங்கிலம் மட்டும்',
      jarvisSectionTitle: 'ஜார்விஸ் குரல் எழுப்பி ("Jarvis")',
      jarvisDesc: '"Jarvis" என்று அழைத்தால் உதவியாளர் உங்கள் குரலைக் கேட்டு உடனே செயல்படும்.',
      jarvisEnableLabel: '"Jarvis" என்ற அழைப்புச் சொல்லுக்குக் காத்திரு',
      jarvisActionLabel: '"Jarvis" என்று கேட்டவுடன்',
      jarvisActionChat: 'குரல் கட்டளையை அனுப்பி பதிலை ஒலிக்கவும்',
      jarvisActionLive: 'நேரடி குரல் உரையாடலைத் தொடங்கு',
      autoSpeakLabel: 'குரல் கட்டளைக்கான பதில்களைத் தானாக ஒலிக்கவும்',
      creatorNameLabel: 'உருவாக்கியவர் / உங்கள் பெயர்',
      creatorNameDesc:
        '"உன்னை யாரு கிரியேட் பண்ணாங்க?" எனக் கேட்டால், ஜார்விஸ் உங்கள் பெயரை முதலில் சொல்லி பின்னர் Google-ஐக் கூறும்.',
      creatorNamePlaceholder: 'எ.கா: Harris kumar.k',
      termuxSectionTitle: 'Termux & Android CLI உதவியாளர்',
      termuxSectionDesc:
        'Android Termux, Linux CLI, Bash/Python ஸ்கிரிப்ட்கள் மற்றும் termux-api தானியக்கக் கட்டளைகளைப் பாதுகாப்பாக வழங்கும்.',
      termuxEnableLabel: 'Termux & CLI Architect பயன்முறையை இயக்கு',
      termuxCustomPromptLabel: 'தனிப்பயன் Termux / Jarvis வழிமுறைகள் (விருப்பம்)',
      termuxCustomPromptPlaceholder:
        'இயல்பான Termux CLI உதவியாளரைப் பயன்படுத்த காலியாக விடவும், அல்லது உங்கள் குறிப்புகளை இங்கே சேர்க்கவும்...',
      multiWindowsTitle: 'TV Screen Mirroring (UI-Only)',
      multiWindowsDesc:
        'Smart TV-ஐத் தேர்ந்தெடுத்து Jarvis DeX திரையை Screen Mirroring Only முறையில் இணைக்கவும்.',
      scanTvs: 'TV தேடு',
      scanningTvs: 'தேடுகிறது...',
      availableTvsLabel: 'கிடைக்கும் Smart TV சாதனங்கள்',
      previewListHint: 'APK-இல் Android MediaRouter & Cast SDK உடன் இணைக்கத் தயாரான Smart TV பட்டியல்.',
      nativeBridgeReady: 'Android MediaRouter இணைப்பு தயாராக உள்ளது',
      webPresentationReady: 'Web Presentation API உலாவியில் ஆதரிக்கப்படுகிறது',
      mirroringOnlyTitle: 'Screen Mirroring Only',
      mirroringOnlyStatus: 'Mirroring Active',
      connectedToLabel: 'இணைக்கப்பட்ட TV',
      disconnectMirroring: 'Disconnect',
      startMirroringHint: 'Screen Mirroring Only தொடங்க கீழே உள்ள TV-ஐத் தேர்ந்தெடுக்கவும்.',
      close: 'முடிந்தது',
    },
    dex: {
      launcherLabel: 'செயலிகள்',
      searchAppsPlaceholder: 'Jarvis DeX செயலிகளைத் தேடு...',
      tileWindows: 'வரிசையாக்கு',
      cascadeWindows: 'அடுக்கு',
      openWindow: 'திற',
      settingsWindowTitle: 'அமைப்புகள்',
      tvMirroringShortcut: 'TV Mirroring',
      onlineLabel: 'இணைப்பு',
      offlineLabel: 'இணைப்பில்லை',
    },
    chat: {
      modes: {
        auto: 'தானியங்கி',
        search: 'தேடல்',
        maps: 'வரைபடம்',
        fast: 'விரைவு',
        deep: 'ஆழ்ந்த சிந்தனை',
      },
      voiceSolo: 'குரல்: தனி',
      voiceDialogue: 'குரல்: உரையாடல்',
      enableLocation: 'இருப்பிடம் இயக்கு',
      workspaceItems: 'பணியிடத் தகவல்கள்',
      attachWorkspace: 'பணியிடத்தை இணை',
      emptyTitle: 'வணக்கம், ஜார்விஸிடம் கேளுங்கள்',
      emptySubtitle:
        'தமிழ், தங்க்லிஷ் அல்லது ஆங்கிலம் — கூகுள் தேடல், வரைபடம், இணையதளத் தகவல்கள் மற்றும் பணியிடத்துடன் துல்லியமான பதில்கள்.',
      you: 'நீங்கள்',
      assistant: 'ஜார்விஸ் (Jarvis)',
      thinking: 'ஜார்விஸ் சிந்திக்கிறது...',
      placeholder: 'ஜார்விஸிடம் தமிழிலோ ஆங்கிலத்திலோ கேளுங்கள்...',
      send: 'அனுப்பு',
      listenSolo: 'கேள் (தனி குரல்)',
      listenDialogue: 'கேள் (இருவர்)',
      generatingAudio: 'ஒலி உருவாக்கப்படுகிறது...',
      stopAudio: 'ஒலியை நிறுத்து',
      mapSourcesTitle: 'கூகுள் வரைபட இடங்கள் & இணைப்புகள்',
      openInMap: 'வரைபடத்தில் திற',
      webSourcesTitle: 'உறுதிப்படுத்தப்பட்ட இணைய ஆதாரங்கள்',
      attachedPrefix: 'இணைக்கப்பட்டது',
      jarvisIdle: 'Jarvis நிறுத்தம்',
      jarvisListeningWake: '"Jarvis" என அழைக்கவும்...',
      jarvisListeningCommand: 'Jarvis கேட்கிறது...',
      jarvisLiveHint: 'கை-தொடாமல் குரல் இயக்கம் தயார்',
      micHoldOrClick: 'குரல் பதிவு செய் (15 வினாடி)',
      micRecording: 'நிறுத்து',
      transcribing: 'குரல் எழுத்தாகிறது...',
      noResponseNotice: '15 வினாடிகளில் பதில் இல்லாததால் கேட்பது நிறுத்தப்பட்டது.',
      interruptAndSpeak: 'நிறுத்தி ஜார்விஸிடம் கேள்',
      dismiss: 'மூடு',
      tanglishKeyboard: 'தங்க்லிஷ் விசைப்பலகை',
      termuxModeLabel: 'Termux CLI பயன்முறை',
      copyCode: 'நகலெடு',
      copiedCode: 'நகலெடுக்கப்பட்டது',
      modeLabels: {
        maps: 'கூகுள் வரைபடம்',
        fast: 'விரைவு பதில்',
        deep: 'ஆழ்ந்த சிந்தனை',
        search: 'கூகுள் தேடல்',
      },
    },
    maps: {
      headerTitle: 'கூகுள் வரைபடம் · இடங்கள் & வழிகாட்டுதல்',
      englishLabels: 'ஆங்கிலம்',
      tamilLabels: 'தமிழ் பெயர்கள்',
      placesAndDirections: 'இடங்கள் & வழிகள்',
      useMyGps: 'என் இருப்பிடம்',
      searchPlaceholder: 'உணவகம், கோவில், இடம் தேடவும்...',
      routeCalculator: 'வழி & தூரக் கணிப்பான்',
      originPlaceholderGps: 'புறப்படும் இடம் (தற்போதைய GPS)',
      originPlaceholderDefault: 'புறப்படும் இடம் (எ.கா: சென்னை சென்ட்ரல்)',
      destPlaceholder: 'செல்லும் இடம் (எ.கா: மெரினா கடற்கரை)',
      driving: 'கார் பயணம்',
      twoWheeler: 'இருசக்கர வாகனம்',
      transit: 'பொதுப் போக்குவரத்து',
      walking: 'நடைப்பயணம்',
      getDirections: 'வழி காட்டு',
      distance: 'தூரம்',
      eta: 'பயண நேரம்',
      emptyResults:
        'எந்தவொரு இடம், உணவகம், கோவில் அல்லது முகவரியைத் தமிழில் தேடி வரைபடத்தில் வழியைக் காணலாம்.',
      setDestination: 'இலக்காக அமை',
      askAssistant: 'ஜார்விஸிடம் கேள்',
      openInGoogleMaps: 'கூகுள் மேப்ஸில் திற',
      noKeyTitle: 'கூகுள் வரைபடத் திறவுகோல் இல்லை',
      noKeyDesc:
        'வரைபடத்தைப் பார்க்க அமைப்புகளில் கூகுள் மேப்ஸ் திறவுகோலை இயக்கவும். உரையாடலில் வரைபடத் தேடலைத் தொடர்ந்து பயன்படுத்தலாம்.',
    },
    live: {
      tabVoice: 'நேரடி குரல் உதவியாளர்',
      tabTranslate: 'நேரடி குரல் மொழிபெயர்ப்பு',
      voiceLabel: 'குரல்',
      reasoningLabel: 'சிந்தனை நிலை',
      fastDialogue: 'விரைவு உரையாடல்',
      lightReasoning: 'மிதமான சிந்தனை',
      deepReasoning: 'ஆழ்ந்த சிந்தனை',
      translateInto: 'மொழிபெயர்ப்பு மொழி',
      mirrorVoice: 'பேசுபவர் குரலைப் போல',
      voiceTitle: 'நேரடி தமிழ் & ஆங்கில குரல் உதவியாளர்',
      voiceDesc:
        'தமிழில் இயல்பாகப் பேசுங்கள். எப்போது வேண்டுமானாலும் குறுக்கிட்டுப் பேசலாம் — உடனடி குரல் பதில் கிடைக்கும்.',
      translateTitle: 'நேரடி பேச்சு-க்கு-பேச்சு மொழிபெயர்ப்பாளர்',
      translateDesc:
        'ஒரு மொழியில் பேசினால், உடனுக்குடன் மற்றொரு மொழியில் குரலாகவும் எழுத்தாகவும் மொழிபெயர்க்கும்.',
      startVoice: 'குரல் உரையாடலைத் தொடங்கு',
      startTranslate: 'மொழிபெயர்ப்பைத் தொடங்கு',
      connecting: 'இணைகிறது...',
      endSession: 'உரையாடலை முடி',
      liveTranscript: 'நேரடி எழுத்துப் பதிவு',
      emptyTranscript:
        'அமர்வைத் தொடங்கி மைக்ரோஃபோனில் பேசவும்; உங்கள் பேச்சும் AI பதிலும் இங்கே உடனே தோன்றும்.',
      textPromptPlaceholder: 'விருப்பம்: நேரடி குரல் அமர்விற்கு எழுத்துச் செய்தி அனுப்பவும்...',
      sendText: 'அனுப்பு',
      speakerYou: 'நீங்கள்',
      speakerAssistant: 'ஜார்விஸ்',
      speakerTranslated: 'மொழிபெயர்ப்பு',
      jarvisBannerTitle: 'ஜார்விஸ் குரல் இயக்கம் தயார்',
      jarvisBannerDesc: 'நேரடி குரல் இணைப்பு தயார் — இப்போது பேசலாம்.',
      noResponseStopped: '15 வினாடிகள் குரல் பதில் இல்லாததால் நேரடி அமர்வு நிறுத்தப்பட்டது.',
    },
    workspace: {
      connectTitle: 'கூகுள் பணியிடத்தை இணைக்கவும்',
      connectDesc:
        'Gmail, Calendar, Drive, Docs, Sheets, Slides, Forms, Tasks, Meet, Contacts மற்றும் Chat ஆகியவற்றை அணுக உள்நுழையவும்.',
      includeChat:
        'Google Chat அனுமதியைச் சேர்க்கவும் (நிறுவன Workspace கணக்கு தேவை)',
      signInBtn: 'கூகுள் மூலம் உள்நுழைக',
      connecting: 'இணைகிறது...',
      tokenNote:
        'அணுகல் டோக்கன் இந்த அமர்வின் நினைவகத்தில் மட்டுமே இருக்கும்; வெளியேறும்போது அழிக்கப்படும்.',
      tabs: {
        gmail: 'மின்னஞ்சல்',
        calendar: 'நாட்காட்டி',
        drive: 'டிரைவ் & ஆவணம்',
        tasks: 'பணிகள்',
        contacts: 'தொடர்புகள்',
        meet: 'மீட்',
        chat: 'சாட் & கீப்',
      },
      refresh: 'புதுப்பி',
      signOut: 'வெளியேறு',
      sendToChat: 'உரையாடலுக்கு அனுப்பு',
      attached: 'இணைக்கப்பட்டது',
      recentEmails: 'சமீபத்திய மின்னஞ்சல்கள்',
      loadEmails: 'மின்னஞ்சல்களை ஏற்று',
      sendEmail: 'மின்னஞ்சல் அனுப்பு',
      upcomingEvents: 'வரவிருக்கும் நிகழ்வுகள்',
      loadEvents: 'நிகழ்வுகளை ஏற்று',
      createEvent: 'புதிய நிகழ்வு உருவாக்கு',
      driveTitle: 'டிரைவ், ஆவணங்கள், விரிதாள்கள் & படிவங்கள்',
      tasksTitle: 'கூகுள் பணிகள்',
      loadTasks: 'பணிகளை ஏற்று',
      addTask: 'புதிய பணி சேர்',
      contactsTitle: 'கூகுள் தொடர்புகள்',
      loadContacts: 'தொடர்புகளை ஏற்று',
      meetTitle: 'கூகுள் மீட் அறை உருவாக்கி',
      createMeet: 'மீட் அறை உருவாக்கு',
      chatTitle: 'கூகுள் சாட் (நிறுவனக் கணக்கு)',
      keepTitle: 'கூகுள் கீப் (நிறுவன API அறிவிப்பு)',
      cancel: 'ரத்து செய்',
    },
    match: {
      title: 'பொருள் சார்ந்த பன்முகத் தேடல்',
      subtitle:
        'தமிழ் மற்றும் ஆங்கிலக் குறிப்புகள், படங்கள், ஒலிப்பதிவுகள் ஆகியவற்றை பொருள் ஒற்றுமை அடிப்படையில் வரிசைப்படுத்தித் தேடுங்கள்.',
      indexedItems: 'குறிப்புகள்',
      placeholder:
        'தமிழிலோ ஆங்கிலத்திலோ பொருள் அடிப்படையில் தேடவும் (எ.கா: மெரினா அருகில் காபி)',
      computeMatch: 'பொருத்தம் காண்க',
      ranking: 'கணக்கிடுகிறது...',
      rankedResults: 'ஒற்றுமை வரிசை முடிவுகள்',
      knowledgeLibrary: 'அறிவுத் தொகுப்பு',
      resetRanking: 'மீட்டமை',
      cosineMatch: 'பொருத்தம்',
      askAboutThis: 'இதைப் பற்றி ஜார்விஸிடம் கேள்',
      addEntryTitle: 'புதிய குறிப்பைச் சேர்',
      entryTitleLabel: 'தலைப்பு',
      entryCategoryLabel: 'பிரிவு',
      entryContentLabel: 'உள்ளடக்கம் (தமிழ் / ஆங்கிலம்)',
      addToIndex: 'தேடல் பட்டியலில் சேர்',
    },
  },
};

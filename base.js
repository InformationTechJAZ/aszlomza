/* ============================================================================
       0. USTAWIENIA OTWIERANIA APLIKACJI (_blank vs _self), SLEEP DELAY I AUDIO
       ============================================================================ */
    let OPEN_APPS_IN_NEW_TAB = true;

    // Na telefonach i tabletach domyślnie startujemy bez audio, aby przeglądarka mobilna
    // nie przejmowała systemowego Audio Focus i nie zatrzymywała muzyki w tle (Spotify / YouTube / Apple Music)
    const IS_INITIAL_MOBILE_AUDIO_GUARD = (() => {
      try {
        const ua = navigator.userAgent || "";
        const urlDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
        if (urlDev === "pc") return false;
        if (urlDev === "tv" || urlDev === "phone" || urlDev === "tablet") return true;
        if (urlDev === "phone" || urlDev === "tablet") return true;
        const hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
        const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
        const uaMob = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(ua);
        return Boolean(hasTouch && (uaMob || isIPadOS));
      } catch (_) {
        return false;
      }
    })();

    // iOS Safari 17+: tryb "ambient" pozwala miksować ewentualne dźwięki UI z muzyką w tle zamiast ją pauzować
    if (IS_INITIAL_MOBILE_AUDIO_GUARD && navigator.audioSession) {
      try { navigator.audioSession.type = "ambient"; } catch (_) {}
    }

    const runtimeSystemSettings = {
      wavesEnabled: true,
      sparklesEnabled: true,
      sfxEnabled: !IS_INITIAL_MOBILE_AUDIO_GUARD,
      sfxVolume: 0.75,
      musicEnabled: !IS_INITIAL_MOBILE_AUDIO_GUARD,
      musicVolume: 1.0,
      showBellInTopBar: true,
      internalBrowserEnabled: true,
      openInNewTab: true,
      reducedMotion: false,
      introEnabled: true
    };
    let activeCanvasTheme = null;
    const SLEEP_BEFORE_LAUNCH_DELAY_MS = 300; // Zmniejszony delay po wejściu w Sleep Mode przed otwarciem karty
    const NEWS_IMAGE_DWELL_MS = 380;          // Czas zatrzymania się na wpisie ZSA (w ms), po którym płynnie rozwija się zdjęcie

    // Nie uznawaj mocnego PC za "Low-End" tylko dlatego, że przeglądarka limituje deviceMemory do 4 GB
    const IS_LOW_END_PC =
      (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2) ||
      (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4 &&
       typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4);
    if (IS_LOW_END_PC) document.body.classList.add("zsa-low-end");

    const AUDIO_FADE_SETTINGS = {
      fadeDurationMs: 520,
      loopCrossfadeSec: 0.16,
      systemBaseVolume: 0.56,
      gameBaseVolume: 0.46
    };

    window.ZSA_ICONS = {
      bell: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
      bolt: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z"/></svg>`,
      ban: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>`,
      door: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4H7a2 2 0 0 0-2 2v14"/><path d="M2 20h20"/><path d="M13 4v16"/><path d="M13 4l6 2v14"/><circle cx="16" cy="12" r="0.6" fill="currentColor"/></svg>`,
      lock: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
      globe: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>`,
      home: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10.5 9-7.5 9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/></svg>`,
      alert: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m10.3 3.9-8.2 14A2 2 0 0 0 3.8 21h16.4a2 2 0 0 0 1.7-3.1l-8.2-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
      check: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.4 2.4 4.8-5.2"/></svg>`,
      qr: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM17 17h4v4M14 21h2M21 14v2"/></svg>`,
      paperclip: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>`,
      image: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-8 8"/></svg>`,
      file: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/></svg>`,
      archive: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg>`,
      keyboard: `<svg class="zsa-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8"/></svg>`
    };

    /* ============================================================================
       1. KONFIGURACJA WŁASNYCH DŹWIĘKÓW (.WAV / .MP3) I MUZYKI SYSTEMOWEJ
       ============================================================================ */
    const SOUND_CONFIG = {
      move: "move.mp3",
      select: "select.mp3",
      back: "back.mp3",
      systemMusic: "system_menu.mp3",
      introStartup: "intro_startup.mp3",        // Dźwięk przy pojawieniu się niebieskiej fali (Blue Wave)
      introWelcomeMusic: "intro_welcome.mp3",   // 2. muzyka systemowa na ekranie "Witamy z powrotem"
      loginSound: "login.mp3",                  // Dźwięk zalogowania się przy wejściu do Home Menu
      // Opcjonalne własne dźwięki klawiatury PS4 (zostaw "" aby użyć wbudowanych dźwięków PS4 WebAudio)
      oskOpen: "",
      oskClose: "",
      oskMove: "",
      oskMode: "",
      oskClick: "",
      oskBack: "",
      oskDone: ""
    };

    /* ============================================================================
       2. KONFIGURACJA GIER
       ============================================================================ */
    const CUSTOM_GAMES_DATA = [
      {
        id: "gtavi",
        title: "Grand Theft Auto VI",
        subtitle: "Vice City, USA",
        url: "https://www.rockstargames.com/VI",
        cover: "GTAVICover.png",
        background: "GTAVIBackground.png",
        music: "GTAVITheme.mp3",
        fallbackBg: "linear-gradient(135deg, #2b2d83, #8b3dff, #ff4f7a, #ff8a5b)",
        author: "Rockstar Games",
        platform: "PS5 / XBOX Series",
        description: "Jason i Lucia zawsze czuli, że los im nie sprzyja. Jednak gdy łatwy skok kończy się katastrofą, poznają najmroczniejsze oblicze najbardziej słonecznego miasta w Ameryce i trafiają w sam środek przestępczego spisku, który swoimi mackami oplata cały stan Leonida. Jeśli chcą wyjść z tego cało, muszą na sobie polegać tak, jak jeszcze nigdy wcześniej.",
        isDisc: true,
        buyUrl: "https://www.rockstargames.com/VI",
        discKeys: ["ZSA-GTA6-2026", "ZSA-0777-2026"],
      },
      {
        id: "przygoda-davea",
        title: "Przygoda Dave'a",
        subtitle: "PROJEKT #1 • ZSAGAMES",
        url: "https://zsalomza.github.io/platformer",
        cover: "PDCover.png",
        background: "PDBackground.png",
        music: "PDTheme.mp3",
        fallbackBg: "linear-gradient(135deg, #8b2cf5, #0c121e)",
        author: "ZSAGames — ZSA Łomża",
        platform: "Platformówka 2D (Klawiatura / Pad / Dotyk)",
        description: "Rozdział 1, 2 & 3: Pokonaj Fortecę Evada, zdobądź Ostrze Rdzeniowe w Dżungli, zinfiltruj Bazę Johna i przebij się z Raygunem przez Saharę oraz Góry Johna w 125 poziomach!"
      },
      {
        id: "aksamitna-otchlan",
        title: "AKSAMITNA OTCHŁAŃ",
        subtitle: "PROJEKT #2 • ZSAGAMES",
        url: "https://zsalomza.github.io/velvet",
        cover: "VPCover.png",
        background: "VPBackground.mp4",
        music: "VPTheme.mp3",
        fallbackBg: "linear-gradient(135deg, #21c438, #115c26, #1c0436)",
        author: "ZSAGames — ZSA Łomża",
        platform: "Top-Down Indie (Klawiatura / Pad / Dotyk)",
        description: "Obudź się w kryjówce. Sprawdź swoją dzienną Kwotę i Nocny Modyfikator. Idź ulicą Blackwater do kasyna, poznaj zasady z wbudowanym Trenerem i wróć do łóżka, zanim upłynie 6:00 na zegarze zmiany."
      },
      {
        id: "ravenfield-pl",
        title: "RavenField Polska Edition",
        subtitle: "PROJEKT #3 • ZSAGAMES",
        url: "https://zsalomza.github.io/ravenfield",
        cover: "RFCover.png",
        background: "RFBackground.png",
        music: "RFTheme.mp3",
        fallbackBg: "linear-gradient(135deg, #2b4c7e, #0c172b)",
        author: "ZSAGames — ZSA Łomża",
        platform: "Singleplayer FPS (PC / Przeglądarka)",
        description: "Ravenfield to jednoosobowa, stylizowana strzelanka pierwszoosobowa (FPS), w której gracz wraz z drużyną sterowanych przez sztuczną inteligencję botów (Niebieskimi) walczy na różnorodnych mapach przeciwko drużynie przeciwnej (Czerwonym)."
      }
    ];

    /* ============================================================================
       3. KONFIGURACJA GŁÓWNEJ WSTĘGI PS4
       ============================================================================ */
    const MAIN_RIBBON_ITEMS = [
      {
        id: "whats-new",
        type: "system",
        isWhatsNew: true,
        title: "Co nowego",
        subtitle: "AKTUALNOŚCI ZSA ŁOMŻA",
        url: "https://zsa.mans.edu.pl/2026/",
        cover: "ZSACover.png",
        background: "https://zsa.mans.edu.pl/wp-content/uploads/2025/04/720-ZSA-w-Lomzy-film-promocyjny-2025-STRONA.mov",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich w Łomży",
        platform: "Portal Informacyjny ZSA (zsa.mans.edu.pl/2026/)",
        description: "Najnowsze wiadomości i wydarzenia z życia Zespołu Szkół Akademickich w Łomży pobierane na bieżąco z archiwum 2026.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M32 10C18.7 10 8 18.7 8 29.5c0 4.9 2.2 9.4 5.9 12.8L11 53l11.2-4.6c3 1 6.3 1.6 9.8 1.6 13.3 0 24-8.7 24-19.5S45.3 10 32 10zm-2.4 9.2h4.8v4.6h-4.8v-4.6zm0 8.2h4.8V41h-4.8V27.4z"/>
              </svg>`
      },
      {
        id: "librus-app",
        type: "system",
        isLibrus: true,
        title: "E-Dziennik",
        subtitle: "FREKWENCJA, TEMATY LEKCJI I OCENY",
        url: "https://portal.librus.pl/",
        cover: "LibrusCover.png",
        background: "",
        music: "",
        fallbackBg: "",
        author: "ZSA Łomża • Librus Synergia API",
        platform: "Dziennik Elektroniczny Online (Cloudflare API)",
        description: "Szybki podgląd nieobecności (w tym usprawiedliwionych), tematów zrealizowanych na opuszczonych lekcjach oraz ocen pogrupowanych według kategorii.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M16 10h32a4 4 0 0 1 4 4v36a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4zm5 10v4h22v-4H21zm0 9v4h14v-4H21zm18.7 13.8l7.8-7.8-2.8-2.8-5 5-2.6-2.6-2.8 2.8 5.4 5.4z"/>
              </svg>`
      },
      {
        id: "buses-app",
        type: "system",
        isBuses: true,
        title: "Jakie Autobusy?",
        subtitle: "KIEDY PRZYJEDZIE • PRZYSTANEK SZKOLNY",
        url: "https://lomza.kiedyprzyjedzie.pl/#/stops/28806:52491/departures",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "MPK Łomża • Kiedy Przyjedzie",
        platform: "2 przystanki MPK Łomża (28806:52491 & 28803:52488) • Live + Rozkład",
        description: "Podgląd na żywo odjazdów autobusów z przystanku szkolnego w Łomży (Pn–Pt) oraz pełny rozkład jazdy.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M18 10h28a7 7 0 0 1 7 7v26a4 4 0 0 1-4 4h-2v4a3 3 0 0 1-6 0v-4H23v4a3 3 0 0 1-6 0v-4h-2a4 4 0 0 1-4-4V17a7 7 0 0 1 7-7zm-2 10v13h32V20H16zm4 19a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm24 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM23 14v3h18v-3H23z"/>
              </svg>`
      },
      {
        id: "calculator-app",
        type: "system",
        isCalculator: true,
        title: "Kalkulator Ocen",
        subtitle: "ŚREDNIA WAŻONA, WYCIĄGANIE OCENY I PROGI %",
        url: "",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "ZSA Łomża • Statut ZSA w Łomży",
        platform: "Kalkulator Średniej (Librus Sync) + Progi Punktowe",
        description: "Policz swoją średnią ważoną (ręcznie lub wczytując oceny prosto z Szybkiego Librusa), sprawdź jaką ocenę musisz dostać na pasek lub zdaną oraz przelicz punkty ze sprawdzianu na ocenę.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M16 8h32a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4zm3 8v10h26V16H19zm0 16v6h6v-6h-6zm10 0v6h6v-6h-6zm10 0v6h6v-6h-6zm-20 11v6h6v-6h-6zm10 0v6h6v-6h-6zm10 0v6h6v-6h-6z"/>
              </svg>`
      },
      {
        id: "timetable-app",
        type: "system",
        isTimetable: true,
        title: "Plan Lekcji",
        subtitle: "ROZKŁAD ZAJĘĆ ZSA (ALO / AT)",
        url: "https://zsa.mans.edu.pl/wp-content/uploads/2026/09/PL_UC_21092026_v2.pdf",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich w Łomży",
        platform: "Plan Lekcji 2026 (Liceum ALO / Technikum AT)",
        description: "Oficjalny wykaz lekcji Zespołu Szkół Akademickich w Łomży (ul. Studencka 19). Wybierz szkołę (Liceum lub Technikum) oraz klasę.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <rect x="10" y="12" width="44" height="9" rx="2"/>
                <rect x="10" y="25" width="12" height="11" rx="1.5"/>
                <rect x="26" y="25" width="12" height="11" rx="1.5"/>
                <rect x="42" y="25" width="12" height="11" rx="1.5"/>
                <rect x="10" y="40" width="12" height="11" rx="1.5"/>
                <rect x="26" y="40" width="12" height="11" rx="1.5"/>
                <rect x="42" y="40" width="12" height="11" rx="1.5"/>
              </svg>`
      },
      {
        id: "teachers-app",
        type: "system",
        isTeachers: true,
        title: "Plan Nauczycieli",
        subtitle: "GODZINY LEKCYJNE I SALE (PDF)",
        url: "https://zsa.mans.edu.pl/wp-content/uploads/2026/09/PL_UC_21092026_v2.pdf",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich w Łomży",
        platform: "Wykaz Nauczycieli, Godzin i Sal 2026",
        description: "Pełna lista 53 nauczycieli ZSA w Łomży z oficjalnego planu PDF. Sprawdź, na jakich godzinach lekcyjnych, z jaką klasą i w jakiej sali dany nauczyciel prowadzi zajęcia.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <circle cx="22" cy="21" r="8"/>
                <path d="M9 48c0-7.2 5.8-12 13-12s13 4.8 13 12v3H9v-3z"/>
                <path fill-rule="evenodd" clip-rule="evenodd" d="M36 14h18a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H36a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2zm4 7v3.5h10V21H40zm0 8v3.5h7V29h-7z"/>
              </svg>`
      },
      {
        id: "calendar-app",
        type: "system",
        isCalendar: true,
        title: "Terminarz",
        subtitle: "DNI WOLNE I NIEOBECNOŚCI NAUCZYCIELI",
        url: "https://zsa.mans.edu.pl/",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich w Łomży",
        platform: "Globalny Terminarz Online (Cloud Sync)",
        description: "Sprawdź nadchodzące dni wolne od zajęć dydaktycznych oraz aktualną niedostępność nauczycieli (cały dzień lub konkretne godziny).",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M19 8h5v6h16V8h5v6h5a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4h5V8zm-4 17v24h34V25H15zm5 5h6v6h-6v-6zm9 0h6v6h-6v-6zm9 0h6v6h-6v-6zm-18 9h6v6h-6v-6zm9 0h6v6h-6v-6z"/>
              </svg>`
      },
      {
        id: "folder-games",
        type: "folder",
        title: "Gry",
        subtitle: "KOLEKCJA GIER ZSAGAMES",
        items: CUSTOM_GAMES_DATA
      },
      {
        id: "directions-app",
        type: "system",
        isDirections: true,
        title: "Kierunki Kształcenia",
        subtitle: "TECHNIKUM & LICEUM ZSA",
        url: "https://zsa.mans.edu.pl/technikum/",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich w Łomży",
        platform: "Oferta Edukacyjna ZSA (Technikum / Liceum)",
        description: "Sprawdź kierunki kształcenia w Akademickim Technikum oraz profile w Akademickim Liceum Ogólnokształcącym.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <polygon points="32,12 6,25 32,38 58,25"/>
                <path d="M16 33.5V45c0 4.5 7.2 8 16 8s16-3.5 16-8V33.5L32 41.5l-16-8z"/>
                <rect x="53" y="25" width="3.5" height="19" rx="1.5"/>
              </svg>`
      },
      {
        id: "it-tools-app",
        type: "system",
        isItTools: true,
        title: "Niezbędnik IT",
        subtitle: "PROGRAMY NA LEKCJE I EGZAMINY (INF.02 / INF.03 / INF.04)",
        url: "https://zsa.mans.edu.pl/technikum/",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "linear-gradient(135deg, #1b4f9c 0%, #0d2a5c 55%, #07152e 100%)",
        author: "ZSA Łomża • Pracownie IT",
        platform: "Oprogramowanie INF.02 / INF.03 / INF.04",
        description: "Oficjalne linki do programów potrzebnych na lekcjach IT oraz egzaminach zawodowych (VS Code, XAMPP, GIMP, Paint.NET, WinSCP, Teams, Packet Tracer, VirtualBox, Visual Studio i arkusze CKE).",
        svg: `<svg viewBox="0 0 64 64" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="8" y="12" width="48" height="32" rx="4"/>
                <path d="M24 23l-6 5 6 5"/>
                <path d="M40 23l6 5-6 5"/>
                <path d="M34 21l-4 14"/>
                <path d="M22 52h20"/>
                <path d="M32 44v8"/>
              </svg>`
      },
      {
        id: "docs-app",
        type: "system",
        isDocs: true,
        title: "Dokumentacja",
        subtitle: "STATUTY, REGULAMINY I PROGRAMY (DOCX / PDF)",
        url: "REGULMIN-KLAS-MUNDUROWYCH-IX.2024-akt.pdf",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich MANS w Łomży",
        platform: "Czytnik Dokumentów ZSA (Wyszukiwarka + Scroll)",
        description: "Oficjalna dokumentacja ZSA w Łomży: Statuty Technikum (AT) i Liceum (ALO), Regulamin Klas Mundurowych, Regulamin Wycieczek, Wyjazdy na góry (Zima 2026) oraz Program Wychowawczo-Profilaktyczny.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M15 9h23l13 13v31a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3zm21 4v11h11L36 13zM20 31v4h24v-4H20zm0 8v4h24v-4H20zm0 8v4h15v-4H20z"/>
              </svg>`
      },
      {
        id: "leaderboards-tv",
        type: "system",
        title: "Leaderboards & Rankingi",
        subtitle: "SIECIOWA TABLICA WYNIKÓW",
        url: "https://zsalomza.github.io/leaderboards",
        cover: "LCoverNew.png",
        background: "LBackground.png",
        music: "",
        fallbackBg: "",
        author: "ZSAGames • API LootLocker",
        platform: "Globalny System Rankingowy Online",
        description: "Globalny ranking naszych gier zintegrowany z API LootLocker. Porównaj swoje wyniki Speedrun WR oraz OHKO z innymi graczami ZSA!",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path d="M20 11h24v15c0 6.6-5.4 12-12 12s-12-5.4-12-12V11z"/>
                <path d="M12 14h8v5h-4v3c0 3.2 2.2 5.8 5.2 6.5l-1.4 4.2C14.8 31.3 12 27 12 22v-8zm40 0h-8v5h4v3c0 3.2-2.2 5.8-5.2 6.5l1.4 4.2C49.2 31.3 52 27 52 22v-8z"/>
                <rect x="29" y="36" width="6" height="10"/>
                <rect x="20" y="46" width="24" height="6" rx="2"/>
              </svg>`
      },
      {
        id: "contact-app",
        type: "system",
        isContact: true,
        title: "Kontakt",
        subtitle: "SEKRETARIAT, ADRES I MEDIA SPOŁECZNOŚCIOWE",
        url: "https://zsa.mans.edu.pl/",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Zespół Szkół Akademickich w Łomży",
        platform: "Informacje kontaktowe i Social Media",
        description: "Dane kontaktowe ZSA w Łomży (ul. Studencka 19), godziny pracy sekretariatu, dyżury pedagogów i psychologa oraz media społecznościowe szkoły.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path d="M10 17a3 3 0 0 1 3-3h38a3 3 0 0 1 3 3v2.5L32 34 10 19.5V17z"/>
                <path d="M10 24.5V47a3 3 0 0 0 3 3h38a3 3 0 0 0 3-3V24.5L33.9 37.8a3.4 3.4 0 0 1-3.8 0L10 24.5z"/>
              </svg>`
      },
      {
        id: "settings-app",
        type: "system",
        isSettings: true,
        title: "Ustawienia",
        subtitle: "MOTYWY, FALE, 3D, DŹWIĘK I SYSTEM",
        url: "",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "ZSA Łomża",
        platform: "Konfiguracja Systemu i Motywów",
        description: "Zmień motyw kolorystyczny i fale w tle, dostosuj model 3D szkoły, włącz lub wyłącz dźwięki menu i muzykę oraz skonfiguruj interfejs.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M23 11a3 3 0 0 0-3 3v6h-8a4 4 0 0 0-4 4v26a4 4 0 0 0 4 4h40a4 4 0 0 0 4-4V24a4 4 0 0 0-4-4h-8v-6a3 3 0 0 0-3-3H23zm2 5h14v4H25v-4zm-13 18h40v4H36v4h-8v-4H12v-4z"/>
              </svg>`
      },
      {
        id: "authors-app",
        type: "system",
        isAuthors: true,
        title: "Autorzy",
        subtitle: "INFORMACJE O PROJEKCIE • KLASA 4D AT",
        url: "",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "Uczniowie klasy 4D AT — ZSA w Łomży",
        platform: "Projekt uczniowski (Non-Profit / Edukacyjny)",
        description: "Informacje o twórcach portalu ZSA MANS Łomża, jego celu wspierającym uczniów, źródłach danych oraz kontakcie dla Dyrekcji i Nauczycieli.",
        svg: `<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true">
                <circle cx="32" cy="21" r="8"/>
                <path d="M18 49c0-7.5 6.3-13 14-13s14 5.5 14 13v3H18v-3z"/>
                <circle cx="14.5" cy="26" r="5.2" opacity="0.82"/>
                <path d="M6 49c0-5.2 3.8-9 9-9 .8 0 1.6.1 2.4.3-2.1 2.4-3.4 5.4-3.4 8.7v3H6v-3z" opacity="0.82"/>
                <circle cx="49.5" cy="26" r="5.2" opacity="0.82"/>
                <path d="M58 49c0-5.2-3.8-9-9-9-.8 0-1.6.1-2.4.3 2.1 2.4 3.4 5.4 3.4 8.7v3h8v-3z" opacity="0.82"/>
              </svg>`
      },
      {
        id: "exit-app",
        type: "system",
        isExit: true,
        desktopOnly: true,
        title: "Wyjście",
        subtitle: "ZAKOŃCZ APLIKACJĘ ZSA ŁOMŻA",
        url: "",
        cover: "",
        background: "",
        music: "",
        fallbackBg: "",
        author: "ZSA Łomża",
        platform: "Zamykanie systemu",
        description: "Bezpiecznie zamknij aplikację ZSA Łomża i wróć do systemu.",
        svg: `<svg viewBox="0 0 64 64" fill="none" stroke="#ffffff" stroke-width="5.2" stroke-linecap="round" aria-hidden="true">
                <path d="M32 13v19"/>
                <path d="M21 19.5a16.5 16.5 0 1 0 22 0"/>
              </svg>`
      }
    ];

    /* Ukryta aplikacja GoldHEN (Admin) — otwierana wyłącznie z ikony ZSAGames Plus w lewym górnym rogu */
    const GOLDHEN_APP_ITEM = {
      id: "goldhen-app",
      type: "system",
      isGoldHen: true,
      isDisc: false,
      title: "PANEL ADMINA",
      subtitle: "ZARZĄDZANIE SZKOŁĄ I TV",
      url: "",
      cover: "ZSACover.png",
      background: "",
      music: "",
      fallbackBg: "",
      author: "ZSA Łomża System Admin",
      platform: "Panel Administracyjny ZSA Łomża",
      description: "Chroniony panel administratora. Wymaga zalogowania kontem."
    };

    /* ============================================================================
       3B. LEGENDA SKRÓTÓW PRZEDMIOTÓW + BAZA PLANÓW LEKCJI Z PLIKU PDF
       ============================================================================ */
    const SUBJECT_LEGEND = [
      { code: "Sbd", name: "Systemy baz danych" },
      { code: "Pai", name: "Programowanie aplikacji internetowych" },
      { code: "Wiai", name: "Witryny i aplikacje internetowe" },
      { code: "Eutk", name: "Eksploatacja urządzeń techniki komputerowej" },
      { code: "Utk", name: "Urządzenia techniki komputerowej" },
      { code: "Miklsk", name: "Montaż i eksploatacja lokalnej sieci komputerowej" },
      { code: "Lsk", name: "Lokalne sieci komputerowe" },
      { code: "Pbd", name: "Projektowanie baz danych" },
      { code: "Jn", name: "Język niemiecki" },
      { code: "Jh", name: "Język hiszpański" },
      { code: "JaZ", name: "Język angielski zawodowy" },
      { code: "Bw", name: "Bezpieczeństwo wewnętrzne" },
      { code: "Aso", name: "Administrowanie systemami operacyjnymi" },
      { code: "So", name: "Systemy operacyjne" },
      { code: "PPAI", name: "Podstawy programowania aplikacji internetowych" },
      { code: "PPIO", name: "Podstawy programowania obiektowego" },
      { code: "inf roz", name: "Informatyka rozszerzona" },
      { code: "Jp", name: "Język polski" },
      { code: "Ja", name: "Język angielski" },
      { code: "Mat", name: "Matematyka" },
      { code: "His", name: "Historia" },
      { code: "Geo", name: "Geografia" },
      { code: "Fiz", name: "Fizyka" },
      { code: "Chem", name: "Chemia" },
      { code: "Bio", name: "Biologia" },
      { code: "Wf", name: "Wychowanie fizyczne" },
      { code: "EO", name: "Edukacja obywatelska" },
      { code: "EZ", name: "Edukacja zdrowotna" },
      { code: "Edb", name: "Edukacja dla bezpieczeństwa" },
      { code: "Biz", name: "Biznes i zarządzanie" },
      { code: "Zzw", name: "Zajęcia z wychowawcą" },
      { code: "Rel", name: "Religia" }
    ];

    const LESSON_HOURS = [
      "8:00-8:45",
      "8:55-9:40",
      "9:50-10:35",
      "10:45-11:30",
      "11:50-12:35",
      "12:40-13:25",
      "13:30-14:15",
      "14:20-15:05",
      "15:10-15:55",
      "16:00-16:45"
    ];

    const BREAK_HOURS = [
      { nr: 1, time: "8:45 - 8:55", duration: "10 min" },
      { nr: 2, time: "9:40 - 9:50", duration: "10 min" },
      { nr: 3, time: "10:35 - 10:45", duration: "10 min" },
      { nr: 4, time: "11:30 - 11:50", duration: "20 min" },
      { nr: 5, time: "12:35 - 12:40", duration: "5 min" },
      { nr: 6, time: "13:25 - 13:30", duration: "5 min" },
      { nr: 7, time: "14:15 - 14:20", duration: "5 min" },
      { nr: 8, time: "15:05 - 15:10", duration: "5 min" },
      { nr: 9, time: "15:55 - 16:00", duration: "5 min" }
    ];

    function renderTimetableBreaks() {
      const breaksGridEl = document.getElementById("tt-breaks-grid");
      if (!breaksGridEl) return;
      breaksGridEl.innerHTML = BREAK_HOURS.map((b) => `
        <div class="tt-break-item">
          <span class="tt-break-nr">Przerwa ${b.nr}.</span>
          <span class="tt-break-time">${b.time} (${b.duration})</span>
        </div>
      `).join("");
    }
    renderTimetableBreaks();
   
    
    /* Nawigacja po kartach w zakładce Kierunki Kształcenia */
    /* ============================================================================
       3C. DANE I NAWIGACJA W ZAKŁADCE "KIERUNKI KSZTAŁCENIA" (CZYTELNY WIDOK W INDEX)
       ============================================================================ */
    const DIRECTIONS_CONTENT_DB = [
      {
        badge: "Oferta Kierunków • 5-letnie Technikum (AT)",
        title: "Kierunki Kształcenia — Akademickie Technikum",
        url: "https://zsa.mans.edu.pl/technikum/",
        lead: "5-letnie Akademickie Technikum w ZSA w Łomży (ul. Studencka 19) łączy pełne przygotowanie do egzaminu maturalnego z praktyczną nauką zawodu. Absolwenci otrzymują świadectwo dojrzałości oraz państwowy dyplom technika (z suplementem Europass w języku angielskim).",
        cards: [
          {
            title: "Technik Programista",
            code: "INF.03 + INF.04",
            desc: "Tworzenie nowoczesnych witryn i aplikacji internetowych (HTML5, CSS3, JS, PHP), programowanie obiektowe, desktopowe i mobilne oraz projektowanie i administracja systemami baz danych (SQL/MySQL)."
          },
          {
            title: "Technik Informatyk",
            code: "INF.02 + INF.03",
            desc: "Montaż i eksploatacja sprzętu komputerowego (UTK/EUTK), projektowanie i konfiguracja lokalnych sieci komputerowych (LSK/Miklsk), administracja serwerowymi systemami operacyjnymi (ASO) oraz tworzenie stron WWW."
          },
          {
            title: "Technik Logistyk",
            code: "SPL.01 + SPL.04",
            desc: "Planowanie i organizacja łańcuchów dostaw, obsługa procesów magazynowych, spedycja krajowa i międzynarodowa, gospodarka zapasami oraz praca z profesjonalnymi systemami logistycznymi."
          },
          {
            title: "Technik Mechanik",
            code: "MEC.05 + MEC.09",
            desc: "Projektowanie wspomagane komputerowo w systemach CAD/CAM, programowanie i obsługa obrabiarek sterowanych numerycznie (CNC) oraz organizacja i nadzorowanie procesów produkcji mechanicznej."
          }
        ],
        highlightsTitle: "Najważniejsze informacje dla kandydata (Technikum)",
        highlights: [
          "Państwowy tytuł zawodowy Technika + pełne przygotowanie do Matury",
          "Zajęcia zawodowe w specjalistycznych pracowniach IT, sieciowych, CNC i logistycznych",
          "Język angielski zawodowy (JaZ) oraz drugi język obcy: niemiecki lub hiszpański",
          "Praktyki zawodowe u lokalnych i regionalnych pracodawców oraz projekty zespołowe"
        ]
      },
      {
        badge: "Informacje o Szkole • Akademickie Technikum (ASP)",
        title: "Akademickie Technikum przy MANS w Łomży",
        url: "https://zsa.mans.edu.pl/akademicka-szkola-ponadpodstawowa/",
        lead: "Akademickie Technikum funkcjonuje w strukturach Zespołu Szkół Akademickich przy Międzynarodowej Akademii Nauk Stosowanych (MANS) w Łomży. Uczniowie uczą się bezpłatnie w nowoczesnym kampusie akademickim przy ul. Studenckiej 19.",
        cards: [
          {
            title: "Kampus i Pracownie MANS",
            code: "UL. STUDENCKA 19",
            desc: "Dostęp do profesjonalnych laboratoriów komputerowych, pracowni chemicznych (Lab5/Lab6), przestronnych auli wykładowych, stref relaksu oraz nowoczesnego kompleksu trzech hal sportowych (H1–H3)."
          },
          {
            title: "Patronat WAT i Współpraca",
            code: "WAT & MANS",
            desc: "Szkoła objęta jest patronatem Wojskowej Akademii Technicznej w Warszawie oraz MANS w Łomży. Uczniowie biorą udział w wykładach akademickich, warsztatach inżynieryjnych i spotkaniach z ekspertami."
          },
          {
            title: "Rozwój Pasji i Projekty IT",
            code: "KOŁA & PROJEKTY",
            desc: "Możliwość rozwijania własnych projektów programistycznych i aplikacji uczniowskich, udział w olimpiadach technicznych, konkursach informatycznych oraz sekcjach sportowych."
          },
          {
            title: "Organizacja i Atmosfera",
            code: "1 ZMIANA",
            desc: "Nauka odbywa się w przyjaznej, bezpiecznej atmosferze. Jasny podział godzin lekcyjnych (od 8:00), wsparcie wychowawców, pedagoga i doradcy zawodowego oraz bogate życie społeczności szkolnej."
          }
        ],
        highlightsTitle: "Dlaczego warto wybrać Akademickie Technikum ZSA?",
        highlights: [
          "Bezpłatna szkoła publiczna o unikalnym klimacie uczelni wyższej",
          "Świetna lokalizacja i nowoczesna infrastruktura sportowo-dydaktyczna",
          "Wycieczki integracyjne i edukacyjne w kraju oraz za granicą (np. Węgry, stolice UE)",
          "Bezpośrednie przygotowanie zarówno do podjęcia dobrze płatnej pracy, jak i studiów inżynierskich"
        ]
      },
      {
        badge: "Oferta Profili • 4-letnie Liceum (ALO)",
        title: "Kierunki i Profile Kształcenia — Liceum",
        url: "https://zsa.mans.edu.pl/liceum/",
        lead: "4-letnie Akademickie Liceum Ogólnokształcące w ZSA w Łomży oferuje profilowane klasy przygotowujące do matury rozszerzonej oraz rekrutacji na studia uniwersyteckie, politechniczne, medyczne i mundurowe.",
        cards: [
          {
            title: "Bezpieczeństwo Wewnętrzne / Mundurowy",
            code: "BW + WOS / HIST / GEO",
            desc: "Zajęcia z bezpieczeństwa wewnętrznego (Bw), edukacji dla bezpieczeństwa, samoobrony oraz sprawności fizycznej. Przygotowanie do służb mundurowych (Wojsko, Policja, Straż Graniczna) i studiów na WAT/AWL."
          },
          {
            title: "Profil Biologiczno-Chemiczny (Medyczny)",
            code: "BIO + CHEM",
            desc: "Rozszerzona biologia i chemia realizowana z wykorzystaniem profesjonalnych laboratoriów akademickich MANS. Kierunek dedykowany przyszłym studentom medycyny, pielęgniarstwa, fizjoterapii, kosmetologii i biotechnologii."
          },
          {
            title: "Profil Humanistyczno-Prawny i Językowy",
            code: "JP + HIST + JA",
            desc: "Rozszerzony język polski, historia oraz język angielski z elementami filozofii i edukacji obywatelskiej. Doskonałe przygotowanie na prawo, administrację, psychologię, dziennikarstwo i filologie."
          },
          {
            title: "Profil Matematyczno-Geograficzny / IT",
            code: "MAT + GEO / INF",
            desc: "Rozszerzona matematyka w połączeniu z geografią, fizyką lub informatyką. Przygotowanie do studiów ekonomicznych, finansowych, informatycznych, logistycznych i politechnicznych."
          }
        ],
        highlightsTitle: "Najważniejsze atuty profili w Liceum (ALO)",
        highlights: [
          "Zajęcia laboratoryjne z chemii i biologii w salach akademickich MANS",
          "Przedmiot dodatkowy: Bezpieczeństwo wewnętrzne (Bw) oraz Biznes i zarządzanie",
          "Nauka dwóch języków obcych: język angielski + język hiszpański lub niemiecki",
          "System fakultetów i konsultacji maturalnych z przedmiotów rozszerzonych"
        ]
      },
      {
        badge: "Informacje o Szkole • Akademickie Liceum (ALO)",
        title: "Akademickie Liceum Ogólnokształcące w Łomży",
        url: "https://zsa.mans.edu.pl/akademickie-liceum-ogolnoksztalcace/",
        lead: "Akademickie Liceum Ogólnokształcące (ALO) w Zespole Szkół Akademickich w Łomży to czteroletnia szkoła ponadpodstawowa zlokalizowana w budynku MANS przy ul. Studenckiej 19, stawiająca na nowoczesną dydaktykę i partnerskie relacje.",
        cards: [
          {
            title: "Skuteczna Droga do Matury",
            code: "4 LATA NAUKI",
            desc: "Kameralne grupy przedmiotowe i językowe pozwalają na indywidualne podejście do każdego ucznia, regularne powtórki maturalne oraz rozwijanie mocnych stron przed egzaminem dojrzałości."
          },
          {
            title: "Akademickie Środowisko",
            code: "KAMPUS MANS",
            desc: "Uczniowie ALO na co dzień funkcjonują w otoczeniu akademickim, korzystając z auli, bibliotek, laboratoriów, hal sportowych oraz uczestnicząc w wydarzeniach organizowanych przez MANS i WAT."
          },
          {
            title: "Języki i Wyjazdy Zagraniczne",
            code: "EUROPA & KULTURA",
            desc: "Intensywna nauka języka angielskiego oraz języka hiszpańskiego lub niemieckiego, połączona z wyjazdami edukacyjnymi, wycieczkami zagranicznymi i poznawaniem kultury europejskiej."
          },
          {
            title: "Społeczność i Samorząd",
            code: "AKTYWNE ŻYCIE ZSA",
            desc: "Szkoła wspiera inicjatywy uczniowskie, akcje charytatywne (np. zbiórki dla schroniska Arka), uroczystości patriotyczne, zawody sportowe i koła zainteresowań."
          }
        ],
        highlightsTitle: "Podsumowanie informacji o ALO w Łomży",
        highlights: [
          "Bezpłatna nauka w 4-letnim liceum ogólnokształcącym",
          "Lokalizacja: Zespół Szkół Akademickich, ul. Studencka 19 w Łomży",
          "Patronat naukowy Wojskowej Akademii Technicznej (WAT) w Warszawie",
          "Przyjazna atmosfera, brak anonimowości i pełne wsparcie kadry pedagogicznej"
        ]
      }
    ];

    let dirStep = "LIST";          // "LIST" (4 karty wyboru) | "DETAIL" (czytelny opis w menu)
    let dirFocusIdx = 0;           // 0,1 = Technikum | 2,3 = Liceum | -1 = lewy przycisk Start
    let dirSelectedIdx = 0;        // Indeks aktualnie otwartej sekcji (0..3)
    let dirDetailFocus = "OPEN_URL"; // "OPEN_URL" | "BACK_BTN" | "START_BTN"

    const dirListStepEl = document.getElementById("dir-list-step");
    const dirDetailStepEl = document.getElementById("dir-detail-step");
    const dirBreadcrumbEl = document.getElementById("dir-breadcrumb");
    const dirBackStepBtnEl = document.getElementById("dir-back-step-btn");
    const dirOpenOriginalBtnEl = document.getElementById("dir-open-original-btn");
    const dirCardsEls = () => Array.from(document.querySelectorAll(".dir-link-card"));

    function updateDirectionsFocusUI() {
      const startBtnEl = document.getElementById("sub-start-btn");

      if (dirStep === "LIST") {
        dirListStepEl.style.display = "grid";
        dirDetailStepEl.style.display = "none";
        dirBackStepBtnEl.style.display = "none";
        dirBreadcrumbEl.innerHTML = `Wybierz sekcję, aby przeczytać najważniejsze informacje: <strong>Technikum (AT)</strong> lub <strong>Liceum (ALO)</strong>`;

        startBtnEl.classList.toggle("focused", dirFocusIdx === -1);
        dirCardsEls().forEach((card, idx) => {
          card.classList.toggle("pad-focused", idx === dirFocusIdx);
        });
      } else {
        dirListStepEl.style.display = "none";
        dirDetailStepEl.style.display = "flex";
        dirBackStepBtnEl.style.display = "inline-flex";

        startBtnEl.classList.toggle("focused", dirDetailFocus === "START_BTN");
        dirBackStepBtnEl.classList.toggle("pad-focused", dirDetailFocus === "BACK_BTN");
        dirOpenOriginalBtnEl.classList.toggle("pad-focused", dirDetailFocus === "OPEN_URL");
      }
    }

    function openDirectionDetail(idx) {
      const data = DIRECTIONS_CONTENT_DB[idx];
      if (!data) return;

      dirSelectedIdx = idx;
      dirStep = "DETAIL";
      dirDetailFocus = "OPEN_URL";

      dirBreadcrumbEl.innerHTML = `Podgląd sekcji: <strong>${data.title}</strong> (▲ ▼ Przewijaj opis)`;
      document.getElementById("dir-detail-badge").textContent = data.badge;
      document.getElementById("dir-detail-title").textContent = data.title;
      document.getElementById("dir-detail-lead").textContent = data.lead;
      document.getElementById("dir-highlights-title").textContent = data.highlightsTitle;
      document.getElementById("dir-detail-url-text").textContent = data.url;

      const cardsContainer = document.getElementById("dir-detail-cards");
      cardsContainer.innerHTML = data.cards.map((c) => `
        <div class="dir-info-card">
          <div class="dir-info-card-head">
            <span class="dir-info-card-title">${c.title}</span>
            <span class="dir-info-card-code">${c.code}</span>
          </div>
          <p class="dir-info-card-desc">${c.desc}</p>
        </div>
      `).join("");

      const highlightsList = document.getElementById("dir-highlights-list");
      highlightsList.innerHTML = data.highlights.map((h) => `<li><span>${h}</span></li>`).join("");

      dirDetailStepEl.scrollTop = 0;
      playCustomWav("select");
      updateDirectionsFocusUI();
    }

    function closeDirectionDetail() {
      if (dirStep !== "DETAIL") return false;
      dirStep = "LIST";
      dirFocusIdx = dirSelectedIdx;
      playCustomWav("back");
      updateDirectionsFocusUI();
      return true;
    }

    dirCardsEls().forEach((card, idx) => {
      card.addEventListener("mouseenter", () => {
        if (dirStep === "LIST") {
          dirFocusIdx = idx;
          updateDirectionsFocusUI();
        }
      });
      card.addEventListener("click", () => {
        dirFocusIdx = idx;
        openDirectionDetail(idx);
      });
    });

    dirBackStepBtnEl.addEventListener("click", () => {
      closeDirectionDetail();
    });

    dirOpenOriginalBtnEl.addEventListener("mouseenter", () => {
      if (dirStep === "DETAIL") {
        dirDetailFocus = "OPEN_URL";
        updateDirectionsFocusUI();
      }
    });

    dirOpenOriginalBtnEl.addEventListener("click", () => {
      const data = DIRECTIONS_CONTENT_DB[dirSelectedIdx];
      if (data && data.url) {
        launchUrlWithSleepDelay(data.url, data.title);
      }
    });

    const DEFAULT_TIMETABLE_DB = {
      ALO: [
        {
          id: "1A ALO",
          tutor: "Angelika Trepanowska",
          days: {
            Pn: ["Jh (306)", "EZ", "Jp (505)", "Jp (505)", "Zzw", "Rel (AW)", "Ja (C10)", "Jp (505)", "Geo (207)", "His (100)"],
            Wt: ["Fiz (102)", "Ja (C10)", "Geo (207)", "His (C10)", "Wf (H3)", "Mat (B03)", "Wf (H1)", "Edb (B06)", "Jp (505)", ""],
            Sr: ["", "", "", "Wf (H1)", "Chem (Lab5)", "Geo (207)", "Biz (403)", "Fil (B04)", "Jp (505)", "Jp (505)"],
            Czw: ["Zzpd", "His (102)", "Jh (306)", "Ja (C10)", "Mat (102)", "Bw (AW)", "", "", "", ""],
            Pi: ["", "", "", "Mat (102)", "Inf (608)", "Bio (B04)", "", "", "", ""]
          }
        },
        {
          id: "1B ALO",
          tutor: "Ewa Powichrowska",
          days: {
            Pn: ["Biz (403)", "Wf (H3)", "Jp (108)", "Jp (108)", "Jh (306)", "Rel (AW)", "Bio (B04)", "", "", ""],
            Wt: ["", "", "", "", "Inf (509)", "Jp (108)", "Ja (C10)", "Fil (B04)", "Mat (200) / Ja (C10)", "Fiz (502)"],
            Sr: ["Wf (H1)", "Wf (H1)", "Geo (207)", "Bw (NA)", "Jh (306)", "His (C10)", "Chem (Lab5)", "", "", ""],
            Czw: ["His (102)", "Ja (C10)", "Jp (108)", "Jp (108)", "His (C10)", "EZ", "Mat (200)", "Zzw", "", ""],
            Pi: ["Edb (B06)", "Ja (C10)", "Ja (C10)", "Jp (108)", "Mat (200)", "", "", "", "", ""]
          }
        },
        {
          id: "2A ALO",
          tutor: "Piotr Filipkowski",
          days: {
            Pn: ["", "His (102)", "Bw (AW)", "Bw (AW)", "Geo (207)", "Inf (509)", "EO (104)", "EO (104)", "His (102)", ""],
            Wt: ["Geo (207)", "Biz (403)", "Mat (100)", "Zzpd", "Ja (504)", "Ja (504)", "Jp (505)", "Jh (306)", "Rel (AW)", ""],
            Sr: ["Zzw (102)", "Jp (505)", "Wf (H1)", "Mat (200)", "Mat (200)", "Mat (200)", "Jp (505)", "Ja (504)", "", ""],
            Czw: ["Geo (207)", "Jh (306)", "Fiz (B01)", "EZ", "Jp (505)", "Chem (Lab5)", "Bio (B04)", "", "", ""],
            Pi: ["Jp (505)", "Jp (505) / Ja (502)", "Jp (505) / Ja (502)", "His (100)", "Bio (B04)", "Chem (Lab5)", "Wf (H3)", "", "", ""]
          }
        },
        {
          id: "2B ALO",
          tutor: "Adrian Lutrzykowski",
          days: {
            Pn: ["Jp (505)", "Inf (608)", "EZ", "Bio (B04)", "Mat (100)", "EO (104)", "Mat (100)", "Fiz (108)", "Wf (H1)", "His (NA)"],
            Wt: ["", "Jp (505)", "Bio (B04)", "Jp (505)", "Jp (505)", "Zzw", "Geo (207)", "Rel (AW)", "Geo (207)", ""],
            Sr: ["Ja (C06)", "Ja (C10)", "Ja (C10)", "Jp (505)", "Biz (403)", "Mat (100)", "Jh (306)", "Mat (100)", "EO (507)", "His (NA)"],
            Czw: ["", "Jp (505)", "Bw (AW)", "Bw (H1)", "Chem (Lab5)", "Ja (500)", "Ja (C06)", "His (NA)", "Wf (H1)", ""],
            Pi: ["", "", "", "", "Chem (Lab5)", "Jh (306)", "Jp (505)", "", "", ""]
          }
        },
        {
          id: "3A ALO",
          tutor: "Ernest Żebrowski",
          days: {
            Pn: ["Geo (207)", "Jp (505)", "Zzw", "Bw (NA)", "", "", "", "", "", ""],
            Wt: ["Jp (505)", "Wf (H2)", "His (102)", "Rel (AW)", "Jh (306)", "Ja (507)", "Ja (507)", "Ja (507)", "Ja (C06)", "Ja (507)"],
            Sr: ["", "", "Jh (306)", "Fiz (B01)", "His (102)", "EO (108)", "Geo (500)", "Geo (500)", "", ""],
            Czw: ["Inf (509)", "Bio (B04)", "Jp (505)", "Chem (Lab6)", "Wf (H1)", "Jp (505)", "Ja (504)", "Bw (AW)", "Jp (505)", "Mat (200)"],
            Pi: ["", "", "", "", "", "Mat (200)", "Fiz (B01)", "Wf (H1)", "Jp (505)", "Mat (200)"]
          }
        },
        {
          id: "4A ALO",
          tutor: "Ernest Żebrowski",
          days: {
            Pn: ["His (305)", "Ja (502)", "Ja (502)", "Zzw (502)", "Ja (502)", "Ja (502)", "Jp (500)", "Jp (500)", "His (305)", ""],
            Wt: ["", "", "Jh (306)", "Wf (H2)", "Mat (200)", "Jp (500)", "Jp (500)", "Jp (500)", "", ""],
            Sr: ["", "", "Jh (306)", "Jp (500)", "", "Jp (500)", "", "", "", ""],
            Czw: ["", "", "Ja (502)", "Ja (502)", "Mat (200)", "Mat (200)", "Wf (H1)", "Wf (H1)", "", ""],
            Pi: ["", "", "", "", "", "", "His (305)", "His (305)", "Mat (200)", ""]
          }
        },
        {
          id: "4B ALO",
          tutor: "Ewelina Sobotka",
          days: {
            Pn: ["", "", "", "", "", "Jp (505)", "Geo (207)", "Jp (505)", "Wf (H2)", "Wf (H2)"],
            Wt: ["", "", "", "", "Ja (502)", "Zzw (502)", "Rel (AW)", "", "", ""],
            Sr: ["Jp (505)", "Mat (102)", "Mat (102)", "Ja (C06)", "Geo (207)", "", "", "", "", ""],
            Czw: ["Jh (306)", "Ja (502)", "His", "Jh (306)", "Ja (502)", "Mat (102)", "Ja (502)", "Jp (505)", "His", ""],
            Pi: ["", "", "Mat (102)", "Jp (505)", "Ja (502)", "Jp (505)", "Wf (H1)", "Jp (505)", "", ""]
          }
        },
        {
          id: "4C ALO",
          tutor: "Rafał Marcin Bućkowski",
          days: {
            Pn: ["", "", "Jh (306)", "Geo (207)", "Jp (505)", "", "", "", "", ""],
            Wt: ["Wf (H2)", "Ja (502)", "Ja (502)", "Ja (502)", "His (305)", "Jp (505)", "Rel (AW)", "", "", ""],
            Sr: ["Ja (502)", "Ja (502)", "His (305)", "Mat (102)", "Zzw (B01)", "Mat (102)", "Ja (502)", "Jp (505)", "Geo (207)", ""],
            Czw: ["", "His (305)", "Mat (102)", "His (305)", "Jh (306)", "Wf (H1)", "Jp (505)", "", "", ""],
            Pi: ["", "", "", "", "Mat (102)", "Wf (H1)", "", "", "", ""]
          }
        }
      ],
      AT: [
        {
          id: "1A AT",
          tutor: "Emilia Kownacka",
          days: {
            Pn: ["", "Wf (H3/H1)", "Jh (306)", "Bw (NA)", "His (C10)", "Cad/CAM / Eutk / Wiai", "Cad/CAM / Utk / Sbd", "Utk (600) / Bhp (B06)", "", ""],
            Wt: ["Ja (C10)", "Jp (400)", "Ja (C10)", "Rel (AW)", "Jh (306)", "Fiz (B01)", "Fil (B03)", "Mat (200)", "Edb (B06)", ""],
            Sr: ["Mech PEiE (C09)", "Mech PEiE (C09)", "Wf (H2/H3)", "Jp (400)", "Chem (Lab5)", "Geo (207)", "Fiz (B01)", "So (308) / PPAI (606)", "So (308) / PPIO (606)", ""],
            Czw: ["", "", "Wf (H2/H3)", "Jp (400)", "EiE (108) / Aso (600)", "EiE / Utk / Sbd", "His (100)", "Mat (200)", "Inf (509)", ""],
            Pi: ["JaZ (C10)", "Jp (400)", "Bio (B04)", "EZ / Fiz / Aso / PPAI", "PPIO (606) / Ja (C06)", "Mat (200)", "Zzw (C10)", "inf roz (509) / Wiai (308)", "", ""]
          }
        },
        {
          id: "1B AT",
          tutor: "Aleksandra Dzbeńska",
          days: {
            Pn: ["Wf (H1)", "Jp (400)", "Zzw (403)", "His (C10)", "EZ", "PZ (200)", "PZ (200)", "Inf (608)", "Ja (C10)", "Bhp (B06)"],
            Wt: ["Edb (B06)", "PL (104)", "Jp (400)", "Ja (507)", "Rel (AW)", "Mat (200)", "Mat (200)", "Fiz (108)", "PL (104)", "JaZ (C10)"],
            Sr: ["", "", "Bw (AW)", "OKiK (403)", "Geo (108)", "Zm (403)", "Fil (B04)", "Geo (500)", "OKiK (403)", "Geo (500)"],
            Czw: ["", "", "Bio (B04)", "Bw (AW)", "Wf (H3)", "Jh (306)", "Chem (Lab5)", "Jp (400)", "Jp (400)", ""],
            Pi: ["", "His (100)", "Jh (306)", "PiWZ (403)", "Ja (C06)", "PiWZ (403)", "Wf (H2)", "Fiz (B01)", "Mat (100)", "inf roz (608)"]
          }
        },
        {
          id: "2A AT",
          tutor: "Anna Szulc-Wójcicka",
          days: {
            Pn: ["Inf Lsk (608)", "Biz (403)", "Miklsk (608) / PPAI (606)", "Mat (102)", "Ksiop Z (308)", "Utk (600) / Sbd (308)", "His (102)", "Jh (306)", "Lsk (608) / Pio", "Geo (207)"],
            Wt: ["Jp (400)", "Bhp (B06)", "Zzw", "Bw (H2)", "Bio (B04)", "EO (B01)", "JaZ (C10)", "Ja (504)", "Prog PPIO (606)", "Prog Psbd (308)"],
            Sr: ["Inf Aso (600)", "Inf Eutk (600)", "Wf (H2)", "Rel (AW)", "Aso (600) / Wiai (308)", "Mat (102)", "Ja (104/504)", "Ja (502)", "", ""],
            Czw: ["Jp (400)", "Inf (509)", "Wf (H3)", "inf roz (308)", "Bw (AW)", "His (C10)", "Miklsk (608) / Pad (606)", "Lsk (608) / Wiai (308)", "So (308) / PPAI (606)", "So (308) / PPAI (606)"],
            Pi: ["Mat (102)", "EZ", "Aso (600) / Pio", "Lsk (608) / PPAI (509)", "Jh (306)", "Jp (400)", "Chem (Lab5)", "Fiz (B01)", "", ""]
          }
        },
        {
          id: "2BC AT",
          tutor: "Wojciech Żelechowski",
          days: {
            Pn: ["Jp (400)", "His (305)", "His (305)", "Zzw (305)", "Inf (509)", "Mat (102)", "Wf (H1/H3)", "Bhp (B06)", "Log PZ (200) / Aso (600)", "PZ (200) / Lsk (608) / Fiz"],
            Wt: ["Biz (403)", "Geo (207)", "Uism / Zm / Aso", "EZ", "Mat (102)", "Fiz (108)", "Ja (C06/104)", "PEiE / Geo / Eutk", "Ja (507) / Geo (102)", "Ja (502) / Uism (C08)"],
            Sr: ["EiE / PL / Lsk", "EiE / PL / Lsk", "PEiE / PL / Lsk", "Rel (AW)", "Bw (AW)", "Ksiop Z (308)", "Fiz / PZ / Aso", "EO (104)", "Zm (403) / Pih (C08)", "Log Opm (104)"],
            Czw: ["Uism (C08) / PiWZ", "Pih (C08) / PiWZ", "Pih (C08) / PL", "Jp (400)", "Bio (B04)", "Bw (H2)", "Mech Ptikm (C03)", "Mech Ptikm (C03)", "Cad/CAM (C09)", "Cad/CAM (C09)"],
            Pi: ["Jn (305) / Jh (306)", "Jn (305) / Jh (306)", "Jp (400)", "Chem (Lab5)", "Wf (H3/H2)", "Mat (102)", "JaZ (C10)", "EiE / Opm / Miklsk", "TiKM / Opm / inf roz", "TiKM / Ppt / Miklsk"]
          }
        },
        {
          id: "3A AT",
          tutor: "Karol Jaskółka",
          days: {
            Pn: ["", "", "His (C10)", "Pai (603)", "Wf (H3)", "Jh (306)", "Pai (603)", "JaZ (C10)", "Geo (207)", "Wiai (603)"],
            Wt: ["Ja (502)", "Chem (Lab6)", "Wf (H3)", "Dgwbi (B01)", "Bw (NA)", "Mat (100)", "His (102)", "Zzw (505)", "Pai (603)", "Pai (603)"],
            Sr: ["", "", "Jp (505)", "Mat (100)", "EO (104)", "Jp (505)", "Ja (502)", "Pai (603)", "Inf (509)", "Miklsk (608)"],
            Czw: ["Wf (H3)", "Fiz (B01)", "inf roz (308)", "Pai (603)", "Dgwbi (104)", "Mat (100)", "Rel (AW)", "Sbd (509)", "Bw (AW)", "Jp (505)"],
            Pi: ["", "", "", "Wiai (603)", "Sbd (606)", "Miklsk (608)", "Mat (100)", "Pbd (606)", "Pbd (606)", "Bio (B04)"]
          }
        },
        {
          id: "3B AT",
          tutor: "Justyna Bućkowska",
          days: {
            Pn: ["Opm (104) / Jh / PPAD", "Mech Uism (C08)", "Zzw (104) / Uism (C08)", "Wf (H3)", "His / PEiE (C09)", "Mat (100) / PEiE (C09)", "Jp (505) / Ptikm (C03)", "Mat (100) / Ptikm (C03)", "Prog Psbd (308)", "Cad/CAM / Ppt / PPAI"],
            Wt: ["Log Opm (104)", "Log Opt / Prog Pam", "EO (B01)", "Opm (104) / PPAI (606)", "Prog Pad (606)", "", "Mech Ppih (C08)", "Mech Ppih (C08)", "", ""],
            Sr: ["Log Geo (207)", "Log Geo (207)", "Ja (C06)", "Ja (507)", "Jp (505)", "Fiz (B01)", "Log Opt / Psbd (308)", "PiWZ (200) / Cad/CAM", "PiWZ (200) / Bw (C07)", "Log Drpt / Bw (AW)"],
            Czw: ["JaZ (C10)", "inf roz (308)", "Geo (207)", "Ppih / Opt / PPAI", "Mat (100)", "Inf (509)", "Rel (AW)", "Prog Pza1", "", ""],
            Pi: ["Fiz (B01) / Prog PPAW", "Wf (H1)", "His", "Wf (H2)", "Jp (505)", "Mat (100)", "Chem (Lab6)", "Bio (B04)", "Prog PPAM", ""]
          }
        },
        {
          id: "4A AT",
          tutor: "Beata Borawska",
          days: {
            Pn: ["Pai (603)", "Pai (603)", "Wf (H1)", "Pbd (600)", "Rel (AW)", "His (305)", "Ja (C06)", "Ja (C06)", "", ""],
            Wt: ["", "", "", "", "JaZ (507)", "Bw (AW)", "Pai (603)", "Pai (603)", "Miklsk (608)", "Miklsk (608)"],
            Sr: ["Mat (100)", "Mat (100)", "Mat (100)", "Bio (B04)", "Chem (Lab6)", "EO (104)", "Jp (108)", "Jp (108)", "Zzw", "Geo (207)"],
            Czw: ["", "", "", "Sbd (608)", "inf roz (308)", "Wiai (603)", "Mat (100)", "Ja (500)", "", ""],
            Pi: ["Pbd (600)", "Pai (603)", "Pai (603)", "Jn (305) / Jh (306)", "Wiai (603)", "Wf (H3)", "Sbd (509)", "Wf (H3)", "Jp", ""]
          }
        },
        {
          id: "4BC AT",
          tutor: "Paweł Duchnowski",
          days: {
            Pn: ["", "", "", "", "Miklsk (608)", "Rel (AW)", "Wf (H1/H3)", "Jn / Jh (306)", "Pai (603)", "Pai (603) / Zzw (308)"],
            Wt: ["Pai (603)", "Pai (603)", "Bw (AW)", "Pai (603)", "Mat (100)", "Wf (H1/H3)", "Mat (100)", "Ja (C06/104)", "Jp (403)", "Ja (C06/104)"],
            Sr: ["", "", "", "", "EO (104)", "Ja (C06/502)", "Wiai (603)", "Mat (100)", "Pbd (600)", "Bio (B04)"],
            Czw: ["His (305)", "Pai (603)", "JaZ (C10)", "Geo (207)", "Pbd (600)", "Jp (104)", "", "", "", ""],
            Pi: ["Wiai (603)", "Chem", "Wf (H3/H2)", "Sbd (606)", "Mat (100)", "Sbd (509)", "Miklsk (608)", "Jp (400)", "inf roz (308)", ""]
          }
        },
        {
          id: "4D AT",
          tutor: "Andrzej Piotrowski",
          days: {
            Pn: ["", "", "", "", "Rel (AW)", "Geo (207)", "Jp (403)", "Jp (403)", "Mat (100)", "Mat (102)"],
            Wt: ["Wf (H1)", "Jn (305) / Jh (306)", "Zzw (606)", "Mat (102)", "Pai (603)", "Wiai (603)", "Ja (504)", "JaZ (C10)", "inf roz (308)", ""],
            Sr: ["Ja (504)", "Ja (504)", "Pai (603)", "Pbd (600)", "Pai (603)", "Wf (H1)", "Pai (603)", "Mat (102)", "Miklsk (608)", ""],
            Czw: ["Pai (603)", "Wf (H2)", "Wiai (603)", "EO (104)", "Pai (603)", "His (305)", "Sbd (509)", "Pbd (600)", "Miklsk (600)", ""],
            Pi: ["", "", "", "", "", "", "Jp (400)", "Chem (Lab6)", "Bio (B04)", "Sbd (606)"]
          }
        },
        {
          id: "5A AT",
          tutor: "Anna Karwowska",
          days: {
            Pn: ["Mat (100)", "Pbd (600)", "Pbd (600)", "Jp (400)", "Wiai (603)", "Wiai (603)", "Jp (400)", "Wf (H1)", "Zzw (400)", "Jn (305) / Jh (306)"],
            Wt: ["Pbd (600)", "Ja (504)", "Pai (603)", "Ja (504)", "His (400)", "Jn (305) / Jh (306)", "Wf (H1)", "inf roz (100)", "Mat (100)", "Mat (100)"],
            Sr: ["Wiai (603)", "Wiai (603)", "His (400)", "Pai (603)", "Ja (504)", "", "", "", "", ""],
            Czw: ["Jp (400)", "Pbd (600)", "Sbd (606)", "Wf (H1)", "Rel (NA)", "Sbd (608)", "Pai (603)", "Pai (603)", "Mat (100)", "Mat (100)"],
            Pi: ["", "", "", "", "Jp (400)", "", "", "", "", ""]
          }
        },
        {
          id: "5B AT",
          tutor: "Agnieszka Tchórzewska",
          days: {
            Pn: ["", "Mat (100)", "Mat (100)", "Wf (H1)", "Wiai (603)", "Wiai (603)", "Ja (502)", "Jp (400)", "Jh (306)", "Jp (400)"],
            Wt: ["", "Pbd (600)", "Pai (603)", "His (305)", "Wf (H1)", "Jp (400)", "Jh (306)", "inf roz (308)", "Mat (100)", "Mat (100)"],
            Sr: ["Wiai (603)", "Wiai (603)", "Ja (502)", "Pai (603)", "Wf (H1)", "Pbd (600)", "His (305)", "Pbd (600)", "Zzw (207)", "Pbd (600)"],
            Czw: ["", "", "", "", "Rel (NA)", "Sbd (608)", "Pai (603)", "Pai (603)", "", ""],
            Pi: ["Ja (502)", "Mat (200)", "Sbd (606)", "Jp (400)", "", "", "", "", "", ""]
          }
        },
        {
          id: "5C AT",
          tutor: "Łukasz Polkowski",
          days: {
            Pn: ["Pbd (600)", "Wf (H1)", "Jp (400)", "Mat (100)", "Pai (600)", "", "", "", "", ""],
            Wt: ["Jn (305) / Jh (306)", "Wf (H1)", "Ja (504)", "Wiai (600)", "Wiai (600)", "Wiai (600)", "Wiai (600)", "His (305)", "Pai (600)", "Pai (600)"],
            Sr: ["Jp (400)", "Jp (400)", "Ja (504)", "Wf (H2)", "His (305)", "Ja (504)", "Jp (400)", "", "", ""],
            Czw: ["Pbd (600)", "Pbd (600)", "Pbd (600)", "Pai (600)", "Mat (108)", "inf roz (308)", "Jn (305) / Jh (306)", "Mat (108)", "Sbd (509)", ""],
            Pi: ["Mat (200)", "Sbd (606)", "Mat (200)", "Zzw (600)", "", "", "", "", "", ""]
          }
        }
      ]
    };

    /* Renderowanie legendy skrótów przedmiotów */
    function renderTimetableLegend() {
      const gridEl = document.getElementById("tt-legend-grid");
      if (!gridEl) return;
      gridEl.innerHTML = SUBJECT_LEGEND.map((item) => `
        <div class="tt-legend-item">
          <span class="tt-legend-code">${item.code}</span>
          <span>${item.name}</span>
        </div>
      `).join("");
    }
    renderTimetableLegend();

    /* Funkcja generująca podpowiedź (tooltip) z rozwinięciem skrótu dla danej komórki lekcji */
    function buildLessonTooltip(rawSlotText) {
      if (!rawSlotText) return "";
      const matches = [];
      SUBJECT_LEGEND.forEach((entry) => {
        const escaped = entry.code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rx = new RegExp(`(^|[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ])${escaped}(?=$|[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ])`, "i");
        if (rx.test(rawSlotText)) {
          matches.push(`${entry.code} = ${entry.name}`);
        }
      });
      return matches.join(" • ");
    }

    /* ============================================================================
       4. SYSTEM AUDIO: SMOOTH FADE-IN / FADE-OUT + DUAL-DECK SEAMLESS LOOPER
       ============================================================================ */
    let isSystemSleeping = false;
    let wakeUpCooldownUntil = 0;
    let audioUnlocked = false;
    let pendingLaunchTimeout = null;

    const sfxChannels = {};
    function getOrCreateSfxChannel(key) {
      if (sfxChannels[key]) return sfxChannels[key];
      const src = SOUND_CONFIG[key];
      if (!src) return null;
      sfxChannels[key] = {
        index: 0,
        players: Array.from({ length: 3 }, () => {
          const a = new Audio(src);
          a.preload = "auto";
          a.volume = 0.75;
          return a;
        })
      };
      return sfxChannels[key];
    }

    // Na PC/TV wstępnie ładuj kanały SFX dla zerowego opóźnienia; na mobile ładuj dopiero jeśli użytkownik włączy dźwięki
    if (!IS_INITIAL_MOBILE_AUDIO_GUARD) {
      ["move", "select", "back"].forEach((key) => getOrCreateSfxChannel(key));
    }

    const oneShotAudioCache = {};
    const oneShotFadeRafs = {};

    function fadeOutOneShotAudio(configKey, durationMs = 500) {
      const player = oneShotAudioCache[configKey];
      if (!player) return;

      if (oneShotFadeRafs[configKey]) {
        cancelAnimationFrame(oneShotFadeRafs[configKey]);
        delete oneShotFadeRafs[configKey];
      }

      player.onended = null;
      player.onerror = null;

      if (player.paused || player.volume <= 0.005) {
        player.pause();
        player.currentTime = 0;
        return;
      }

      const startVol = player.volume;
      const startTime = performance.now();

      function step(now) {
        const u = Math.min(1, (now - startTime) / Math.max(60, durationMs));
        player.volume = Math.max(0, startVol * (1 - u));
        if (u < 1 && !player.paused) {
          oneShotFadeRafs[configKey] = requestAnimationFrame(step);
        } else {
          player.pause();
          player.currentTime = 0;
          delete oneShotFadeRafs[configKey];
        }
      }

      oneShotFadeRafs[configKey] = requestAnimationFrame(step);
    }

    function playOneShotConfigAudio(configKey, volMult = 1.0, onEnded = null) {
      const src = SOUND_CONFIG[configKey];
      if (!src || !runtimeSystemSettings.sfxEnabled) {
        if (typeof onEnded === "function") setTimeout(onEnded, 0);
        return Promise.resolve(false);
      }

      try {
        if (oneShotFadeRafs[configKey]) {
          cancelAnimationFrame(oneShotFadeRafs[configKey]);
          delete oneShotFadeRafs[configKey];
        }

        if (!oneShotAudioCache[configKey]) {
          const a = new Audio(src);
          a.preload = "auto";
          oneShotAudioCache[configKey] = a;
        }

        const player = oneShotAudioCache[configKey];
        player.pause();
        player.currentTime = 0;
        player.volume = Math.max(0, Math.min(1, (runtimeSystemSettings.sfxVolume ?? 0.75) * volMult));

        let finished = false;
        const notifyEnd = () => {
          if (finished) return;
          finished = true;
          player.onended = null;
          player.onerror = null;
          if (typeof onEnded === "function") onEnded();
        };

        player.onended = notifyEnd;
        player.onerror = notifyEnd;

        const p = player.play();
        if (p && typeof p.then === "function") {
          return p
            .then(() => true)
            .catch(() => {
              // Autoplay zablokowany — nie wywołuj onEnded, niech intro.js wie że plik jeszcze nie zagrał
              player.onended = null;
              player.onerror = null;
              return false;
            });
        }
        return Promise.resolve(true);
      } catch (_) {
        if (typeof onEnded === "function") setTimeout(onEnded, 0);
        return Promise.resolve(false);
      }
    }

    function playCustomWav(type = "move", forcePlay = false) {
      if (!runtimeSystemSettings.sfxEnabled) return;
      if (isSystemSleeping && !forcePlay) return;
      try {
        const ch = getOrCreateSfxChannel(type);
        if (!ch) return;
        const player = ch.players[ch.index];
        ch.index = (ch.index + 1) % ch.players.length;
        player.volume = Math.max(0, Math.min(1, runtimeSystemSettings.sfxVolume ?? 0.75));
        player.currentTime = 0;
        player.play().catch(() => {});
      } catch (_) {}
    }

    class SmoothLoopTrack {
      constructor(src, maxVolume) {
        this.src = src;
        this.maxVolume = maxVolume;
        this.fadeFactor = 0;
        this.targetFactor = 0;

        this.deckA = new Audio(src);
        this.deckB = new Audio(src);
        [this.deckA, this.deckB].forEach((d) => {
          d.preload = "auto";
          d.loop = false;
          d.volume = 0;
        });

        this.primary = this.deckA;
        this.secondary = this.deckB;
        this.isCrossfadingLoop = false;
        this.loopMix = 0;
      }

      fadeIn() {
        this.targetFactor = 1;
        if (!audioUnlocked) return;
        if (this.primary.paused) {
          this.primary.volume = 0;
          this.primary.play().catch(() => {});
        }
      }

      fadeOut() {
        this.targetFactor = 0;
      }

      tick(dtSec) {
        if (!audioUnlocked) return;
        if (this.fadeFactor === 0 && this.targetFactor === 0 && this.primary.paused) return;

        const fadeSpeed = 1000 / Math.max(120, AUDIO_FADE_SETTINGS.fadeDurationMs);
        if (this.fadeFactor < this.targetFactor) {
          if (this.primary.paused) {
            this.primary.play().catch(() => {});
          }
          this.fadeFactor = Math.min(this.targetFactor, this.fadeFactor + fadeSpeed * dtSec);
        } else if (this.fadeFactor > this.targetFactor) {
          this.fadeFactor = Math.max(this.targetFactor, this.fadeFactor - fadeSpeed * dtSec);
          if (this.fadeFactor <= 0.001 && this.targetFactor === 0) {
            this.fadeFactor = 0;
            this.pauseAll();
            return;
          }
        }

        const dur = this.primary.duration;
        const cur = this.primary.currentTime;
        const cfWindow = AUDIO_FADE_SETTINGS.loopCrossfadeSec;

        if (Number.isFinite(dur) && dur > cfWindow * 2.2) {
          const timeLeft = dur - cur;
          if (timeLeft <= cfWindow) {
            if (!this.isCrossfadingLoop) {
              this.isCrossfadingLoop = true;
              this.secondary.currentTime = 0;
              this.secondary.volume = 0;
              this.secondary.play().catch(() => {});
            }
            const linearProgress = Math.min(1, Math.max(0, 1 - timeLeft / cfWindow));
            this.loopMix = 0.5 - 0.5 * Math.cos(linearProgress * Math.PI);

            if (timeLeft <= 0.03 || this.primary.ended) {
              this.completeLoopSwap();
            }
          } else if (this.primary.ended) {
            this.primary.currentTime = 0;
            this.primary.play().catch(() => {});
          }
        } else {
          this.primary.loop = true;
        }

        const effectiveMaster = this.fadeFactor * this.maxVolume * Math.max(0, Math.min(1, runtimeSystemSettings.musicVolume ?? 1));
        if (this.isCrossfadingLoop) {
          this.primary.volume = Math.max(0, Math.min(1, effectiveMaster * (1 - this.loopMix)));
          this.secondary.volume = Math.max(0, Math.min(1, effectiveMaster * this.loopMix));
        } else {
          this.primary.volume = Math.max(0, Math.min(1, effectiveMaster));
          if (!this.secondary.paused) {
            this.secondary.volume = 0;
          }
        }
      }

      completeLoopSwap() {
        this.primary.pause();
        this.primary.currentTime = 0;
        this.primary.volume = 0;
        const temp = this.primary;
        this.primary = this.secondary;
        this.secondary = temp;
        this.isCrossfadingLoop = false;
        this.loopMix = 0;
      }

      pauseAll() {
        this.isCrossfadingLoop = false;
        this.loopMix = 0;
        [this.deckA, this.deckB].forEach((d) => {
          if (!d.paused) d.pause();
          d.currentTime = 0;
          d.volume = 0;
        });
      }
    }

    const trackRegistry = new Map();

    function getOrCreateTrack(src, isSystem = false) {
      if (!src) return null;
      if (!trackRegistry.has(src)) {
        const vol = isSystem ? AUDIO_FADE_SETTINGS.systemBaseVolume : AUDIO_FADE_SETTINGS.gameBaseVolume;
        trackRegistry.set(src, new SmoothLoopTrack(src, vol));
      }
      return trackRegistry.get(src);
    }

    if (!IS_INITIAL_MOBILE_AUDIO_GUARD) {
      if (SOUND_CONFIG.systemMusic) {
        getOrCreateTrack(SOUND_CONFIG.systemMusic, true);
      }
      if (SOUND_CONFIG.introWelcomeMusic) {
        getOrCreateTrack(SOUND_CONFIG.introWelcomeMusic, true);
      }
    }

    let isShuttingDown = false;

    function isMobileOrTabletDeviceForExit() {
      if (
        document.body.classList.contains("is-mobile") ||
        document.body.classList.contains("is-phone") ||
        document.body.classList.contains("is-tablet")
      ) {
        return true;
      }
      try {
        const paramDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
        if (paramDev === "phone" || paramDev === "tablet") return true;
        if (paramDev === "pc" || paramDev === "tv") return false;
      } catch (_) {}
      const ua = navigator.userAgent || "";
      const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
      const uaMobileOrTablet = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(ua);
      const hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
      return Boolean(hasTouch && (uaMobileOrTablet || isIPadOS));
    }

    function isDesktopExitAllowed() {
      try {
        const preview = new URLSearchParams(window.location.search).get("exitPreview") === "1";
        if (preview) return true;
      } catch (_) {}
      if (window.ZSA_DESKTOP_APP?.isDesktopApp) {
        return window.ZSA_DESKTOP_APP?.config?.window?.allowClose !== false;
      }
      if (window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform()) {
        return true;
      }
      return isMobileOrTabletDeviceForExit();
    }
    window.isZsaDesktopExitAllowed = isDesktopExitAllowed;

    function isDesktopShutdownTileVisible() {
      if (!isDesktopExitAllowed()) return false;
      const cfg = window.ZSA_DESKTOP_APP?.config;
      if (cfg?.showShutdownItem === false || cfg?.allowShutdownItem === false) {
        return false;
      }
      return true;
    }
    window.isZsaDesktopShutdownTileVisible = isDesktopShutdownTileVisible;

    const SHUTDOWN_DEVICE_SVGS = {
      pc: `
        <svg class="shutdown-device-svg is-pc" viewBox="0 0 180 144" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Ekran monitora -->
          <rect x="14" y="12" width="152" height="94" rx="8" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.92)" stroke-width="3"/>
          <rect x="22" y="20" width="136" height="72" rx="3" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
          <!-- Pulsujący symbol zasilania na ekranie -->
          <g class="sd-power-pulse" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round">
            <path d="M90 42v13"/>
            <path d="M81.5 46.8a12 12 0 1 0 17 0"/>
          </g>
          <!-- Dioda zasilania monitora -->
          <circle class="sd-led-pulse" cx="90" cy="99" r="2.6" fill="#ffffff"/>
          <!-- Noga i podstawa monitora -->
          <path d="M78 106v18h24v-18" stroke="rgba(255,255,255,0.88)" stroke-width="3" stroke-linejoin="round"/>
          <path d="M56 126h68" stroke="rgba(255,255,255,0.94)" stroke-width="4" stroke-linecap="round"/>
        </svg>`,

      tv: `
        <svg class="shutdown-device-svg is-tv" viewBox="0 0 196 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Szeroki panel telewizora Smart TV -->
          <rect x="10" y="14" width="176" height="98" rx="6" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.94)" stroke-width="3"/>
          <rect x="16" y="20" width="164" height="86" rx="2.5" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.2)" stroke-width="1.2"/>
          <!-- Pulsujący symbol zasilania -->
          <g class="sd-power-pulse" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round">
            <path d="M98 48v13"/>
            <path d="M89.5 52.8a12 12 0 1 0 17 0"/>
          </g>
          <!-- Dolna listwa / moduł IR + pulsująca dioda standby TV -->
          <rect x="86" y="112" width="24" height="5" rx="2.5" fill="rgba(255,255,255,0.55)"/>
          <circle class="sd-led-pulse" cx="98" cy="114.5" r="2.6" fill="#ffffff"/>
          <!-- Smukłe nóżki telewizora -->
          <path d="M46 112l-10 16M150 112l10 16" stroke="rgba(255,255,255,0.9)" stroke-width="3.4" stroke-linecap="round"/>
          <path d="M30 128h18M148 128h18" stroke="rgba(255,255,255,0.85)" stroke-width="3" stroke-linecap="round"/>
        </svg>`,

      tablet: `
        <svg class="shutdown-device-svg is-tablet" viewBox="0 0 180 136" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Obudowa tabletu (poziomy ekran) -->
          <rect x="16" y="12" width="148" height="112" rx="14" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.92)" stroke-width="3"/>
          <rect x="28" y="22" width="124" height="92" rx="4" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
          <!-- Kamera przednia -->
          <circle cx="22" cy="68" r="2.1" fill="rgba(255,255,255,0.55)"/>
          <!-- Przycisk boczny / wskaźnik -->
          <rect class="sd-led-pulse" x="156" y="59" width="3" height="18" rx="1.5" fill="#ffffff"/>
          <!-- Pulsujący symbol zasilania -->
          <g class="sd-power-pulse" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round">
            <path d="M90 53v13"/>
            <path d="M81.5 57.8a12 12 0 1 0 17 0"/>
          </g>
          <!-- Pasek gestów u dołu ekranu -->
          <rect class="sd-led-pulse" x="72" y="106" width="36" height="3" rx="1.5" fill="rgba(255,255,255,0.75)"/>
        </svg>`,

      phone: `
        <svg class="shutdown-device-svg is-phone" viewBox="0 0 100 156" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Obudowa smartfona -->
          <rect x="14" y="8" width="72" height="140" rx="16" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.94)" stroke-width="3"/>
          <rect x="21" y="20" width="58" height="114" rx="7" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.2)" stroke-width="1.2"/>
          <!-- Górny głośnik / wyspa -->
          <rect x="40" y="13.5" width="20" height="3" rx="1.5" fill="rgba(255,255,255,0.55)"/>
          <!-- Przycisk zasilania z boku -->
          <path d="M87.5 46v18" stroke="rgba(255,255,255,0.85)" stroke-width="2.6" stroke-linecap="round"/>
          <!-- Pulsujący symbol zasilania -->
          <g class="sd-power-pulse" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round">
            <path d="M50 61v13"/>
            <path d="M41.5 65.8a12 12 0 1 0 17 0"/>
          </g>
          <!-- Dolny pasek systemowy -->
          <rect class="sd-led-pulse" x="37" y="139" width="26" height="3.2" rx="1.6" fill="#ffffff"/>
        </svg>`
    };

    function resolveShutdownDeviceType() {
      try {
        const paramDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
        if (["pc", "phone", "tablet", "tv"].includes(paramDev)) return paramDev;
      } catch (_) {}
      if (document.body.classList.contains("is-tv")) return "tv";
      if (document.body.classList.contains("is-phone")) return "phone";
      if (document.body.classList.contains("is-tablet")) return "tablet";
      const cfgDev = String(window.ZSA_DESKTOP_APP?.config?.device || "").toLowerCase();
      if (["pc", "phone", "tablet", "tv"].includes(cfgDev)) return cfgDev;
      return "pc";
    }

    function syncShutdownDeviceGraphic() {
      const box = document.getElementById("shutdown-fallback-box");
      if (!box) return;
      const dev = resolveShutdownDeviceType();
      if (box.getAttribute("data-device") === dev && box.innerHTML.trim()) return;
      box.setAttribute("data-device", dev);
      box.innerHTML = SHUTDOWN_DEVICE_SVGS[dev] || SHUTDOWN_DEVICE_SVGS.pc;
    }

    function initShutdownGifProbe() {
      const gifEl = document.getElementById("shutdown-custom-gif");
      const fallbackEl = document.getElementById("shutdown-fallback-box");
      syncShutdownDeviceGraphic();
      if (!gifEl) return;

      const showGif = () => {
        gifEl.dataset.loaded = "1";
        gifEl.style.display = "block";
        if (fallbackEl) fallbackEl.style.display = "none";
      };
      const showFallback = () => {
        gifEl.dataset.loaded = "0";
        gifEl.style.display = "none";
        syncShutdownDeviceGraphic();
        if (fallbackEl) fallbackEl.style.display = "flex";
      };

      gifEl.addEventListener("load", showGif);
      gifEl.addEventListener("error", showFallback);

      if (gifEl.complete) {
        if (gifEl.naturalWidth > 0) showGif();
        else showFallback();
      }
    }
    initShutdownGifProbe();

    function triggerZsaDesktopShutdown() {
      if (isShuttingDown) return;
      if (!isDesktopExitAllowed()) return;

      isShuttingDown = true;

      // Zamknij ewentualne nakładki, klawiaturę ekranową i wbudowaną przeglądarkę
      try {
        if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) window.ZSA_PS4_OSK.close(false);
        if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) window.ZSA_PS4_SELECT.close(true);
        if (window.ZSA_TV_KIOSK && typeof window.ZSA_TV_KIOSK.closeIdle === "function") window.ZSA_TV_KIOSK.closeIdle();
        if (window.ZSA_DESKTOP_APP?.closeWeb) window.ZSA_DESKTOP_APP.closeWeb().catch(() => {});
      } catch (_) {}

      // Wyjdź płynnie na tło fal (bez submenu / wideo gry)
      if (navLevel === "SUBMENU") {
        navLevel = "MAIN";
        document.body.classList.remove("state-submenu", "from-folder", "submenu-interactive-app", "settings-live-bg");
      }
      if (typeof pauseBackdropVideo === "function") pauseBackdropVideo();

      playCustomWav("select", true);
      trackRegistry.forEach((track) => track.fadeOut());

      syncShutdownDeviceGraphic();
      const overlay = document.getElementById("ps4-shutdown-overlay");
      const gifEl = document.getElementById("shutdown-custom-gif");
      if (gifEl && gifEl.dataset.loaded === "1") {
        // Uruchom GIF od pierwszej klatki przy starcie ekranu wyłączania
        const baseSrc = gifEl.getAttribute("src") || "shutdown.gif";
        gifEl.src = baseSrc.split("?")[0] + "?t=" + Date.now();
      }

      document.body.classList.add("state-shutdown");
      if (overlay) {
        overlay.setAttribute("aria-hidden", "false");
        overlay.classList.remove("phase-bg-black", "phase-text-out");
        requestAnimationFrame(() => {
          overlay.classList.add("is-visible");
        });
      }

      // Krok 1 -> 2 (po 2.2s): tło płynnie fadeuje do czystej czerni (#000000), tekst i GIF nadal widoczne
      setTimeout(() => {
        overlay?.classList.add("phase-bg-black");
      }, 2200);

      // Krok 2 -> 3 (po 3.45s): tekst, spinner i GIF płynnie fadeują w czerń
      setTimeout(() => {
        overlay?.classList.add("phase-text-out");
        trackRegistry.forEach((track) => track.pauseAll());
      }, 3450);

      // Krok 3 -> 4 (po 4.55s): zamknięcie aplikacji (Electron .exe / Capacitor .apk / przeglądarka)
      setTimeout(() => {
        if (window.ZSA_DESKTOP_APP && typeof window.ZSA_DESKTOP_APP.quitApp === "function") {
          window.ZSA_DESKTOP_APP.quitApp();
        } else if (
          window.Capacitor &&
          typeof window.Capacitor.isNativePlatform === "function" &&
          window.Capacitor.isNativePlatform() &&
          window.Capacitor.Plugins?.App?.exitApp
        ) {
          window.Capacitor.Plugins.App.exitApp();
        } else {
          // Przeglądarka / PWA (iOS / Android) lub podgląd (?exitPreview=1): próba zamknięcia okna + bezpieczny powrót
          try { window.close(); } catch (_) {}
          setTimeout(() => {
            isShuttingDown = false;
            document.body.classList.remove("state-shutdown");
            if (overlay) {
              overlay.classList.remove("is-visible", "phase-bg-black", "phase-text-out");
              overlay.setAttribute("aria-hidden", "true");
            }
            syncBackgroundMusic();
          }, 900);
        }
      }, 4550);
    }
    window.triggerZsaDesktopShutdown = triggerZsaDesktopShutdown;

    function syncBackgroundMusic() {
      if (isShuttingDown || isSystemSleeping || !runtimeSystemSettings.musicEnabled) {
        trackRegistry.forEach((track) => track.fadeOut());
        return;
      }

      let desiredSrc = null;
      if (window.ZSA_INTRO && typeof window.ZSA_INTRO.getDesiredMusicSrc === "function") {
        desiredSrc = window.ZSA_INTRO.getDesiredMusicSrc();
      } else if (document.body.classList.contains("state-intro")) {
        desiredSrc = "";
      }

      if (desiredSrc === null) {
        const inGameSubmenu = (navLevel === "SUBMENU");
        const currentItem = getActiveGameItem();
        const customGameTrackSrc = (inGameSubmenu && currentItem && currentItem.music) ? currentItem.music : "";
        desiredSrc = customGameTrackSrc || SOUND_CONFIG.systemMusic || "";
      }

      if (desiredSrc) {
        const isSysTrack = desiredSrc === SOUND_CONFIG.systemMusic || desiredSrc === SOUND_CONFIG.introWelcomeMusic;
        getOrCreateTrack(desiredSrc, isSysTrack);
      }

      trackRegistry.forEach((track, src) => {
        if (src === desiredSrc) {
          track.fadeIn();
        } else {
          track.fadeOut();
        }
      });
    }

    function unlockAudioOnInteraction() {
      if (!runtimeSystemSettings.musicEnabled && !runtimeSystemSettings.sfxEnabled) return;
      if (audioUnlocked) return;
      audioUnlocked = true;
      syncBackgroundMusic();
    }

    window.addEventListener("keydown", unlockAudioOnInteraction, { once: false, passive: true });
    window.addEventListener("pointerdown", unlockAudioOnInteraction, { once: false, passive: true });
    window.addEventListener("touchstart", unlockAudioOnInteraction, { once: false, passive: true });

    /* ============================================================================
       5. OBSŁUGA TŁA WIDEO (.MP4 / .WEBM / .OGG / .MOV) ORAZ .GIF / .PNG BEZ DŹWIĘKU
       ============================================================================ */
    const backdropEl = document.getElementById("game-theme-backdrop");
    const themeVideoEl = document.getElementById("game-theme-video");
    themeVideoEl.muted = true;
    themeVideoEl.defaultMuted = true;
    themeVideoEl.volume = 0;

    let currentVideoBgSrc = "";

    function isVideoFile(path) {
      if (!path) return false;
      return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(path);
    }

    const bgImageValidityCache = new Map();
    let backdropLoadToken = 0;

    function isGameSubmenuItem(item) {
      return Boolean(item && item.type !== "system" && item.type !== "folder");
    }

    function checkBgImageLoadable(src) {
      if (!src) return Promise.resolve(false);
      if (bgImageValidityCache.has(src)) return Promise.resolve(bgImageValidityCache.get(src));
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => { bgImageValidityCache.set(src, true); resolve(true); };
        img.onerror = () => { bgImageValidityCache.set(src, false); resolve(false); };
        img.src = src;
      });
    }

    function applyXmbThemeBackdropMode() {
      pauseBackdropVideo();
      themeVideoEl.classList.remove("visible");
      backdropEl.classList.add("no-backdrop-fade");
      backdropEl.style.backgroundImage = "none";
      document.body.classList.add("submenu-xmb-theme");
      if (window.ZSA_SCHOOL_3D && typeof window.ZSA_SCHOOL_3D.sync === "function") {
        window.ZSA_SCHOOL_3D.sync();
      }
    }

    function updateSubmenuBackdropMedia(item) {
      const token = ++backdropLoadToken;
      const isGame = isGameSubmenuItem(item);

      // GRA: własne tło (obraz/wideo) + własny kolor fallbackBg gry
      if (isGame) {
        document.body.classList.remove("submenu-xmb-theme");
        backdropEl.classList.remove("no-backdrop-fade");
        const bgMedia = (item && (item.backgroundVideo || item.background || item.cover)) || "";
        const fallbackGrad = (item && item.fallbackBg) || "linear-gradient(135deg, #081d4a, #020817)";

        if (isVideoFile(bgMedia)) {
          backdropEl.style.backgroundImage = fallbackGrad;
          themeVideoEl.classList.add("visible");
          if (currentVideoBgSrc !== bgMedia) {
            currentVideoBgSrc = bgMedia;
            themeVideoEl.src = bgMedia;
          }
          themeVideoEl.muted = true;
          themeVideoEl.volume = 0;
          if (!isSystemSleeping && navLevel === "SUBMENU") {
            themeVideoEl.play().catch(() => {});
          }
        } else {
          pauseBackdropVideo();
          themeVideoEl.classList.remove("visible");
          backdropEl.style.backgroundImage = bgMedia ? `url("${bgMedia}"), ${fallbackGrad}` : fallbackGrad;
        }
        return;
      }

      // APLIKACJA (nie gra): bierze tło bezpośrednio z aktywnego motywu XMB
      const explicitBg = (item && (item.backgroundVideo || item.background)) || "";
      if (!explicitBg) {
        applyXmbThemeBackdropMode();
        return;
      }

      if (isVideoFile(explicitBg)) {
        backdropEl.classList.remove("no-backdrop-fade");
        backdropEl.style.backgroundImage = "none";
        document.body.classList.remove("submenu-xmb-theme");
        if (currentVideoBgSrc !== explicitBg) {
          currentVideoBgSrc = explicitBg;
          themeVideoEl.src = explicitBg;
        }
        themeVideoEl.muted = true;
        themeVideoEl.volume = 0;
        themeVideoEl.onerror = () => {
          if (token === backdropLoadToken) applyXmbThemeBackdropMode();
        };
        themeVideoEl.classList.add("visible");
        if (!isSystemSleeping && navLevel === "SUBMENU") {
          themeVideoEl.play().catch(() => {
            if (token === backdropLoadToken) applyXmbThemeBackdropMode();
          });
        }
        return;
      }

      applyXmbThemeBackdropMode();
      checkBgImageLoadable(explicitBg).then((ok) => {
        if (token !== backdropLoadToken || navLevel !== "SUBMENU") return;
        if (ok) {
          backdropEl.classList.remove("no-backdrop-fade");
          document.body.classList.remove("submenu-xmb-theme");
          backdropEl.style.backgroundImage = `url("${explicitBg}")`;
        } else {
          applyXmbThemeBackdropMode();
        }
      });
    }

    function pauseBackdropVideo() {
      if (!themeVideoEl.paused) {
        themeVideoEl.pause();
      }
    }

    /* ============================================================================
       6. PS4 SLEEP MODE FIRST + SMALL DELAY BEFORE OPENING TAB
       ============================================================================ */
    const sleepOverlayEl = document.getElementById("ps4-sleep-overlay");
    const sleepAppTitleEl = document.getElementById("sleep-app-title");

    function enterSleepMode(appName = "") {
      if (isSystemSleeping) return;
      isSystemSleeping = true;
      sleepAppTitleEl.textContent = appName
        ? `Wstrzymano system — uruchamianie: ${appName}`
        : "Wstrzymano system na czas działania aplikacji";
      document.body.classList.add("state-sleep");
      pauseBackdropVideo();
      if (window.ZSA_SCHOOL_3D) window.ZSA_SCHOOL_3D.pause();
      syncBackgroundMusic();
    }

    function enterManualSleepMode() {
      if (isSystemSleeping || isShuttingDown) return;
      playCustomWav("select", true);
      isSystemSleeping = true;
      wakeUpCooldownUntil = performance.now() + 260;
      if (sleepAppTitleEl) {
        sleepAppTitleEl.textContent = "Tryb spoczynku — ZSA Łomża";
      }
      document.body.classList.add("state-sleep");
      pauseBackdropVideo();
      if (window.ZSA_SCHOOL_3D) window.ZSA_SCHOOL_3D.pause();
      syncBackgroundMusic();
    }
    window.enterZsaManualSleepMode = enterManualSleepMode;

    var isDesktopWebModeOpen = false;
    var isDesktopWebLaunching = false;
    var desktopWebPadMode = "cursor"; // "cursor" (Przeglądarka PS4) | "game" (Pass-through do gry HTML5)
    var webPadCircleHoldStart = 0;
    var webPadCircleHoldTriggered = false;
    var webPadLastZoomAt = 0;
    var webPadOskWasOpen = false;
    var desktopWebBarTimer = null;

    function getDesktopAppBridge() {
      return window.ZSA_DESKTOP_APP && window.ZSA_DESKTOP_APP.isDesktopApp ? window.ZSA_DESKTOP_APP : null;
    }

    function hideDesktopWebModeBarUI() {
      const barEl = document.getElementById("desktop-webmode-bar");
      const urlInput = document.getElementById("dwm-url-input");
      const prog = document.getElementById("dwm-progress");
      document.body.classList.remove("state-desktop-webmode", "dwm-bar-hidden");
      if (barEl) {
        // Zawsze usuwaj inline display, żeby CSS mógł poprawnie schować pasek!
        barEl.style.removeProperty("display");
      }
      if (urlInput && document.activeElement === urlInput) {
        urlInput.blur();
      }
      if (prog) prog.classList.remove("loading");
    }

    function updateDesktopWebModeBarHints() {
      const modeBtn = document.getElementById("dwm-mode-btn");
      const hintPill = document.getElementById("dwm-hint-pill");
      const isPad = document.body.classList.contains("has-gamepad");
      const isTv = document.body.classList.contains("is-tv");

      if (modeBtn) {
        modeBtn.style.display = isPad ? "inline-flex" : "none";
        if (desktopWebPadMode === "game") {
          modeBtn.textContent = "Tryb Gry";
          modeBtn.classList.add("is-game-mode");
        } else {
          modeBtn.textContent = "Kursor";
          modeBtn.classList.remove("is-game-mode");
        }
      }

      if (hintPill && !desktopWebBarTimer) {
        if (isPad) {
          hintPill.textContent = desktopWebPadMode === "game"
            ? "L1+R1+OPT / PS / F1 — Menu"
            : "L-Stick: Kursor • ✕ Klik • R-Stick: Scroll • △ Adres • OPT: Menu";
        } else if (isTv) {
          hintPill.textContent = "Strzałki/OK: Nawiguj • Wstecz • Czerwony/F1: Menu";
        } else {
          hintPill.textContent = "F1 — Menu";
        }
      }
    }

    function flashDesktopWebHint(text, durationMs = 2600) {
      const hintPill = document.getElementById("dwm-hint-pill");
      if (!hintPill) return;
      hintPill.textContent = text;
      clearTimeout(desktopWebBarTimer);
      desktopWebBarTimer = setTimeout(() => {
        desktopWebBarTimer = null;
        updateDesktopWebModeBarHints();
      }, durationMs);
    }

    function setDesktopWebPadMode(nextMode, announce = true) {
      desktopWebPadMode = nextMode === "game" ? "game" : "cursor";
      updateDesktopWebModeBarHints();
      if (announce) {
        playCustomWav("move", true);
        flashDesktopWebHint(
          desktopWebPadMode === "game"
            ? "Tryb Gry: pad steruje bezpośrednio grą (PS / L1+R1+OPT = Menu)"
            : "Tryb Kursora: L-Stick kursor, R-Stick scroll, ✕ klik"
        );
      }
    }

    function openDesktopUrlBarWithOsk() {
      const desktop = getDesktopAppBridge();
      const cfg = desktop?.config || {};
      if (cfg?.webMode?.allowUrlInput === false) {
        flashDesktopWebHint("Wpisywanie adresów wyłączone w config.json");
        return;
      }
      const urlInput = document.getElementById("dwm-url-input");
      if (!urlInput) return;

      if (window.ZSA_PS4_OSK && typeof window.ZSA_PS4_OSK.open === "function") {
        webPadOskWasOpen = true;
        desktop?.webSetOverlayOpen?.(true).catch(() => {});
        urlInput.focus();
        urlInput.select();
        window.ZSA_PS4_OSK.open(urlInput);
      } else {
        urlInput.focus();
        urlInput.select();
      }
    }

    function wakeUpFromSleepMode() {
      const desktop = getDesktopAppBridge();
      if (pendingLaunchTimeout) {
        clearTimeout(pendingLaunchTimeout);
        pendingLaunchTimeout = null;
      }
      isDesktopWebLaunching = false;
      webPadCircleHoldStart = 0;
      webPadCircleHoldTriggered = false;

      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) {
        window.ZSA_PS4_OSK.close(false);
      }

      const wasWebOpen = isDesktopWebModeOpen;
      const wasInternalWebOpen = Boolean(isWebInternalBrowserOpen);
      isDesktopWebModeOpen = false;
      hideDesktopWebModeBarUI();
      if (wasInternalWebOpen) closeWebInternalBrowser();

      if (wasWebOpen && desktop && typeof desktop.closeWeb === "function") {
        desktop.closeWeb().catch(() => {});
      }

      if (!isSystemSleeping && !wasWebOpen && !wasInternalWebOpen) return;
      isSystemSleeping = false;
      wakeUpCooldownUntil = performance.now() + 360;
      document.body.classList.remove("state-sleep", "state-desktop-webmode", "dwm-bar-hidden");
      unlockAudioOnInteraction();
      playCustomWav("back", true);
      if (navLevel === "SUBMENU" && themeVideoEl.classList.contains("visible")) {
        themeVideoEl.play().catch(() => {});
      }
      if (window.ZSA_SCHOOL_3D) window.ZSA_SCHOOL_3D.resume();
      syncBackgroundMusic();
    }

    function isGameUrl(url) {
      if (!url) return false;
      return CUSTOM_GAMES_DATA.some((g) => g.url && url.indexOf(g.url) === 0);
    }

    function openInBuiltInWebMode(url, title = "Przeglądarka") {
      const desktop = getDesktopAppBridge();
      if (!desktop || !desktop.isWebModeEnabled()) return false;

      const cfg = desktop.config || {};
      const barEl = document.getElementById("desktop-webmode-bar");
      const urlInput = document.getElementById("dwm-url-input");
      const titlePill = document.getElementById("dwm-title-pill");
      const fsBtn = document.getElementById("dwm-fs-btn");
      const zoomPill = document.getElementById("dwm-zoom-pill");

      const showBar = cfg?.webMode?.showTopBar !== false;
      document.body.classList.toggle("dwm-bar-hidden", !showBar);
      if (barEl) {
        barEl.style.removeProperty("display");
        const barH = Number(cfg?.webMode?.topBarHeight) || 48;
        barEl.style.height = `${barH}px`;
      }
      if (urlInput) {
        urlInput.value = url;
        urlInput.readOnly = cfg?.webMode?.allowUrlInput === false;
      }
      if (titlePill) titlePill.textContent = title || "";
      if (fsBtn) fsBtn.style.display = cfg?.window?.kiosk ? "none" : "inline-flex";
      if (zoomPill) zoomPill.style.display = "none";

      // Gry z kolekcji startują w Trybie Gry (natywny pad), a strony WWW/Librus/PDF w Trybie Kursora PS4
      desktopWebPadMode = isGameUrl(url) ? "game" : "cursor";
      isDesktopWebLaunching = false;
      isDesktopWebModeOpen = true;
      document.body.classList.add("state-desktop-webmode");
      updateDesktopWebModeBarHints();

      desktop.openWeb(url, title).then((res) => {
        if (res && res.blocked) {
          isDesktopWebModeOpen = false;
          hideDesktopWebModeBarUI();
          if (sleepAppTitleEl) sleepAppTitleEl.textContent = res.message || "Ta strona jest zablokowana w config.json.";
        } else if (res && res.external) {
          isDesktopWebModeOpen = false;
          hideDesktopWebModeBarUI();
        }
      }).catch(() => {});
      return true;
    }

    var isWebInternalBrowserOpen = false;
    var webInternalCurrentUrl = "";

    function shouldBypassIframeForUrl(url) {
      try {
        const parsed = new URL(url, window.location.href);
        const host = parsed.hostname.toLowerCase();
        // Zewnętrzne portale, które zawsze blokują osadzanie w iframe (X-Frame-Options / CSP)
        const blockedHosts = [
          "facebook.com",
          "instagram.com",
          "youtube.com",
          "youtu.be",
          "synergia.librus.pl",
          "portal.librus.pl",
          "github.com"
        ];
        if (blockedHosts.some((d) => host === d || host.endsWith("." + d))) return true;
        // PDF na urządzeniach mobilnych iOS/Android lepiej otwiera się w natywnej przeglądarce
        if (/\.pdf(?:$|[?#])/i.test(parsed.pathname) && document.body.classList.contains("is-mobile")) return true;
        return false;
      } catch (_) {
        return false;
      }
    }

    function openInWebInternalBrowser(url, title = "Aplikacja") {
      const wrap = document.getElementById("web-internal-browser");
      const frame = document.getElementById("wib-frame");
      if (!wrap || !frame) return false;

      webInternalCurrentUrl = url;
      isWebInternalBrowserOpen = true;
      const titleEl = document.getElementById("wib-title");
      const urlEl = document.getElementById("wib-url");
      if (titleEl) titleEl.textContent = title || "Aplikacja";
      if (urlEl) urlEl.textContent = url;

      frame.src = url;
      wrap.classList.add("is-open");
      wrap.setAttribute("aria-hidden", "false");
      document.body.classList.add("state-web-internal-browser");
      try { frame.focus(); } catch (_) {}
      return true;
    }

    function closeWebInternalBrowser() {
      if (!isWebInternalBrowserOpen) return;
      isWebInternalBrowserOpen = false;
      const wrap = document.getElementById("web-internal-browser");
      const frame = document.getElementById("wib-frame");
      try {
        if (document.fullscreenElement === wrap) {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch (_) {}
      if (frame) frame.src = "about:blank";
      if (wrap) {
        wrap.classList.remove("is-open");
        wrap.setAttribute("aria-hidden", "true");
      }
      document.body.classList.remove("state-web-internal-browser");
    }

    (function initWebInternalBrowserControls() {
      document.getElementById("wib-close-btn")?.addEventListener("click", () => {
        wakeUpFromSleepMode();
      });
      document.getElementById("wib-reload-btn")?.addEventListener("click", () => {
        const frame = document.getElementById("wib-frame");
        if (frame && webInternalCurrentUrl) {
          playCustomWav("select");
          frame.src = webInternalCurrentUrl;
        }
      });
      document.getElementById("wib-newtab-btn")?.addEventListener("click", () => {
        if (webInternalCurrentUrl) {
          playCustomWav("select");
          window.open(webInternalCurrentUrl, "_blank", "noopener");
        }
      });
      document.getElementById("wib-fs-btn")?.addEventListener("click", () => {
        const wrap = document.getElementById("web-internal-browser");
        if (!wrap) return;
        playCustomWav("select");
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        } else {
          wrap.requestFullscreen?.().catch(() => {});
        }
      });
    })();

    function launchUrlWithSleepDelay(url, title = "Aplikacja", opts = {}) {
      if (!url) return;
      const desktop = getDesktopAppBridge();

      // Jeśli już jesteśmy w Built-in Web Mode, po prostu załaduj nowy URL wewnątrz wbudowanej przeglądarki
      if (isDesktopWebModeOpen && desktop && desktop.isWebModeEnabled()) {
        openInBuiltInWebMode(url, title);
        return;
      }

      if (isSystemSleeping) return;
      playCustomWav("select");
      enterSleepMode(title);

      const willUseBuiltIn = Boolean(desktop && desktop.isWebModeEnabled());
      isDesktopWebLaunching = willUseBuiltIn;

      if (pendingLaunchTimeout) clearTimeout(pendingLaunchTimeout);
      pendingLaunchTimeout = setTimeout(() => {
        pendingLaunchTimeout = null;
        if (willUseBuiltIn) {
          openInBuiltInWebMode(url, title);
          return;
        }
        const useWebInternal =
          !opts?.bypassWebIframe &&
          runtimeSystemSettings.internalBrowserEnabled !== false &&
          !shouldBypassIframeForUrl(url);
        if (useWebInternal && openInWebInternalBrowser(url, title)) {
          return;
        }
        if (typeof window.ZSA_CAPACITOR_OPEN_EXTERNAL === "function") {
          window.ZSA_CAPACITOR_OPEN_EXTERNAL(url).then((opened) => {
            if (!opened) window.open(url, "_blank", "noopener");
          });
          return;
        }
        const targetWindow = OPEN_APPS_IN_NEW_TAB ? "_blank" : "_self";
        if (OPEN_APPS_IN_NEW_TAB) {
          window.open(url, targetWindow, "noopener");
        } else {
          window.location.href = url;
        }
      }, SLEEP_BEFORE_LAUNCH_DELAY_MS);
    }

    // Obsługa zdarzeń wbudowanej przeglądarki (.exe Built-in Web Mode)
    (function initDesktopWebModeControls() {
      const desktop = getDesktopAppBridge();
      if (!desktop) return;

      document.body.classList.add("is-desktop-exe");

      document.getElementById("dwm-return-btn")?.addEventListener("click", () => {
        wakeUpFromSleepMode();
      });
      document.getElementById("dwm-back-btn")?.addEventListener("click", () => desktop.webBack());
      document.getElementById("dwm-fwd-btn")?.addEventListener("click", () => desktop.webForward());
      document.getElementById("dwm-reload-btn")?.addEventListener("click", () => desktop.webReload());
      document.getElementById("dwm-fs-btn")?.addEventListener("click", () => desktop.toggleFullscreen());
      document.getElementById("dwm-mode-btn")?.addEventListener("click", () => {
        setDesktopWebPadMode(desktopWebPadMode === "game" ? "cursor" : "game", true);
      });
      document.getElementById("dwm-zoom-pill")?.addEventListener("click", () => {
        desktop.webZoom?.(0, true);
      });

      const urlInputEl = document.getElementById("dwm-url-input");
      if (urlInputEl) {
        urlInputEl.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            urlInputEl.blur();
            desktop.webFocus?.();
          }
          e.stopPropagation();
        });
        // Zatwierdzenie z PS4 OSK (zdarzenie change) od razu ładuje wpisany adres
        urlInputEl.addEventListener("change", () => {
          if (webPadOskWasOpen && isDesktopWebModeOpen) {
            const val = urlInputEl.value.trim();
            if (val) desktop.webNavigate(val);
          }
        });
      }

      document.getElementById("dwm-url-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!urlInputEl || urlInputEl.readOnly) return;
        const val = urlInputEl.value.trim();
        if (val) {
          desktop.webNavigate(val);
          urlInputEl.blur();
        }
      });

      // Gdy PS4 OSK zamknie się po edycji paska adresu -> natychmiast przywróć widok przeglądarki
      if (typeof MutationObserver !== "undefined") {
        const oskObs = new MutationObserver(() => {
          const isOskOpenNow = document.body.classList.contains("ps4-osk-open");
          if (webPadOskWasOpen && !isOskOpenNow) {
            webPadOskWasOpen = false;
            if (isDesktopWebModeOpen) {
              desktop.webSetOverlayOpen?.(false).catch(() => {});
            }
          }
        });
        oskObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      }

      desktop.onWebState((st) => {
        if (!st) return;
        const backBtn = document.getElementById("dwm-back-btn");
        const fwdBtn = document.getElementById("dwm-fwd-btn");
        const reloadBtn = document.getElementById("dwm-reload-btn");
        const urlInput = document.getElementById("dwm-url-input");
        const titlePill = document.getElementById("dwm-title-pill");
        const secIco = document.getElementById("dwm-secure-ico");
        const prog = document.getElementById("dwm-progress");
        const zoomPill = document.getElementById("dwm-zoom-pill");

        if (backBtn) backBtn.disabled = !st.canGoBack;
        if (fwdBtn) fwdBtn.disabled = !st.canGoForward;
        if (reloadBtn) reloadBtn.textContent = st.isLoading ? "✕" : "↻";
        if (urlInput && document.activeElement !== urlInput && st.url) {
          urlInput.value = st.url;
        }
        if (titlePill && st.title) {
          titlePill.textContent = st.title;
        }
        if (secIco && st.url) {
          secIco.innerHTML = st.url.startsWith("https://") ? window.ZSA_ICONS.lock : window.ZSA_ICONS.globe;
        }
        if (prog) {
          prog.classList.toggle("loading", Boolean(st.isLoading));
        }
        if (zoomPill && typeof st.zoomPercent === "number") {
          zoomPill.textContent = `${st.zoomPercent}%`;
          zoomPill.style.display = st.zoomPercent !== 100 ? "inline-flex" : "none";
        }
        if (st.statusNote) {
          flashDesktopWebHint(st.statusNote, 3600);
        }
      });

      desktop.onWebClosed(() => {
        isDesktopWebModeOpen = false;
        isDesktopWebLaunching = false;
        hideDesktopWebModeBarUI();
        wakeUpFromSleepMode();
      });

      desktop.onForceWebOpen((payload) => {
        if (payload && payload.url) {
          launchUrlWithSleepDelay(payload.url, payload.title || "Przeglądarka");
        }
      });
    })();

    sleepOverlayEl.addEventListener("click", (e) => {
      e.stopPropagation();
      if (performance.now() < wakeUpCooldownUntil) return;
      wakeUpFromSleepMode();
    });

    document.getElementById("top-zsa-profile-link").addEventListener("click", (e) => {
      e.preventDefault();
      launchUrlWithSleepDelay("https://zsa.mans.edu.pl", "Oficjalny Portal ZSA");
    });

    document.addEventListener("visibilitychange", () => {
      document.body.classList.toggle("tab-hidden", document.hidden);
      if (document.hidden) {
        pauseBackdropVideo();
      } else if (!isSystemSleeping && navLevel === "SUBMENU" && themeVideoEl.classList.contains("visible")) {
        themeVideoEl.play().catch(() => {});
      }
    });

    /* ============================================================================
       7. WIEŚCI Z https://zsa.mans.edu.pl/2026/ + PRAWDZIWE ZDJĘCIA ARTYKUŁÓW (JAK NA ZDJ. 2)
       ============================================================================ */
    const ZSA_2026_URL = "https://zsa.mans.edu.pl/2026/";
    const ZSA_WP_API_URL = "https://zsa.mans.edu.pl/wp-json/wp/v2/posts?_embed&per_page=8";
    const ZSA_FB_PAGE_URL = "https://www.facebook.com/ZSALOMZA";
    const ZSA_FB_API_URL = "https://zsagames-librusapi.zalewski7979.workers.dev/api/facebook/zsa";
    let zsaFbArticles = [];
    let newsActiveSourceFilter = "all"; // "all" | "zsa" | "facebook"

    /* Domyślny zestaw artykułów (bez wymuszania logo szkoły — prawdziwe miniatury są pobierane z API/HTML) */
    let zsaNewsArticles = [
      {
        title: "ZBIÓRKA KARMY DLA SCHRONISKA ARKA W ŁOMŻY",
        date: "12 listopada 2026",
        excerpt: "Włącz się w szkolną akcję pomocy dla podopiecznych Schroniska dla Bezdomnych Zwierząt „Arka” w Łomży.",
        url: "https://zsa.mans.edu.pl/2026/11/12/zbiorka-karmy-dlaschroniska-arka-w-lomzy/",
        image: ""
      },
      {
        title: "11 Listopada — Narodowe Święto Niepodległości",
        date: "10 listopada 2026",
        excerpt: "„Zapraszamy całą społeczność szkolną na uroczysty apel z okazji Narodowego Święta Niepodległości! Wspólnie uczcijmy rocznicę odzyskania przez Polskę niepodległości, oddając hołd tym, którzy walczyli o wolność naszej Ojczyzny”",
        url: "https://zsa.mans.edu.pl/2026/11/10/11-listopada/",
        image: ""
      },
      {
        title: "Niezapomniana przygoda na Węgrzech! Uczniowie naszej szkoły odkrywali uroki Budapesztu i Zakola Dunaju",
        date: "5 listopada 2026",
        excerpt: "W dniach 3-5 listopada 2026 roku uczniowie naszej szkoły uczestniczyli w wyjątkowej wycieczce na Węgry, podczas której mieli okazję odkrywać piękno Budapesztu, urokliwego Szentendre oraz historycznego Wyszehradu.",
        url: "https://zsa.mans.edu.pl/2026/11/05/niezapomniana-przygoda-na-wegrzech-uczniowie-naszej-szkoly-odkrywali-uroki-budapesztu-i-zakola-dunaju/",
        image: ""
      },
      {
        title: "WAT spotkanie on-line",
        date: "4 listopada 2026",
        excerpt: "Wojskowa Akademia Techniczna w Warszawie zaproponowała spotkanie w formule zdalnej dotyczące kierunków studiów, zasad rekrutacji oraz możliwości rozwoju naukowego. Nasze szkoły objęte są patronatem WAT.",
        url: "https://zsa.mans.edu.pl/2026/11/04/wat-spotkanie-on-line/",
        image: ""
      }
    ];

    const ZSA_NEWS_CACHE_KEY = "zsa_news_cache_v4";
    const ZSA_NEWS_CACHE_TTL_MS = 15 * 60 * 1000;

    let whatsNewFocusIndex = 0;
    let newsImageDwellTimer = null;
    let newsGridResizeObserver = null;
    let newsGridLayoutRaf = null;

    function loadCachedZsaNews() {
      try {
        const raw = localStorage.getItem(ZSA_NEWS_CACHE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
          zsaNewsArticles = parsed.items;
          zsaFbArticles = Array.isArray(parsed.fbItems) ? parsed.fbItems : [];
          return (Date.now() - (Number(parsed.savedAt) || 0)) < ZSA_NEWS_CACHE_TTL_MS;
        }
      } catch (_) {}
      return false;
    }

    function saveCachedZsaNews() {
      try {
        localStorage.setItem(ZSA_NEWS_CACHE_KEY, JSON.stringify({
          savedAt: Date.now(),
          items: zsaNewsArticles,
          fbItems: zsaFbArticles
        }));
      } catch (_) {}
    }

    function getVisibleNewsArticles() {
      const zsaItems = (zsaNewsArticles || []).map((a) => ({ ...a, source: a.source || "zsa" }));
      const fbItems = (zsaFbArticles || []).map((a) => ({ ...a, source: "facebook" }));
      if (newsActiveSourceFilter === "zsa") return zsaItems;
      if (newsActiveSourceFilter === "facebook") return fbItems;
      const combined = [...zsaItems, ...fbItems];
      const hasTs = combined.some((a) => Number(a.timestamp) > 0);
      if (hasTs && fbItems.length > 0) {
        combined.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
      }
      return combined;
    }

    function renderFacebookEmbedPanel(showFull) {
      const wrapEl = document.getElementById("zsa-fb-embed-wrap");
      if (!wrapEl) return;

      const shouldShow =
        newsActiveSourceFilter === "facebook" ||
        (newsActiveSourceFilter === "all" && zsaFbArticles.length === 0);

      if (!shouldShow) {
        wrapEl.style.display = "none";
        return;
      }

      wrapEl.style.display = "flex";
      wrapEl.classList.toggle("is-full-tab", Boolean(showFull));

      const frameW = Math.min(500, Math.max(280, Math.floor((wrapEl.clientWidth || window.innerWidth || 420) - 24)));
      const frameH = showFull ? 600 : 460;
      const pluginUrl =
        `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(ZSA_FB_PAGE_URL)}` +
        `&tabs=timeline&width=${frameW}&height=${frameH}&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`;

      if (wrapEl.dataset.fbMode === (showFull ? "full" : "compact") && wrapEl.querySelector("iframe")) {
        return;
      }
      wrapEl.dataset.fbMode = showFull ? "full" : "compact";

      wrapEl.innerHTML = `
        <div class="zsa-fb-embed-head">
          <div class="zsa-fb-embed-brand">
            <span class="zsa-fb-badge">FACEBOOK</span>
            <strong>Posty na żywo — ZSA Łomża (@ZSALOMZA)</strong>
          </div>
          <button type="button" class="dir-open-original-btn lib-compact-btn" id="zsa-fb-open-ext-btn">
            Otwórz Facebook ↗
          </button>
        </div>
        <div class="zsa-fb-iframe-holder">
          <iframe
            class="zsa-fb-iframe"
            src="${pluginUrl}"
            width="${frameW}"
            height="${frameH}"
            style="border:none;overflow:hidden;width:100%;max-width:500px;height:${frameH}px;"
            scrolling="no"
            frameborder="0"
            allowfullscreen="true"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            title="Posty Facebook ZSA Łomża"
            loading="lazy"
          ></iframe>
        </div>
        <div class="zsa-fb-embed-note">
          Jeśli przeglądarka blokuje wbudowany podgląd Facebooka (np. ochrona śledzenia / AdBlock), kliknij <strong>Otwórz Facebook ↗</strong>.
        </div>
      `;

      document.getElementById("zsa-fb-open-ext-btn")?.addEventListener("click", () => {
        playCustomWav("select");
        launchUrlWithSleepDelay(ZSA_FB_PAGE_URL, "Facebook — ZSA Łomża", { bypassWebIframe: true });
      });
    }

    function isSchoolLogoUrl(url) {
      if (!url) return true;
      return /cropped-logo_ZSA_MANS|logo-zsa/i.test(url);
    }

    function cleanExtractedUrl(rawUrl) {
      if (!rawUrl) return "";
      return rawUrl
        .replace(/^['"\s]+|['"\s)+]+$/g, "")
        .replace(/&quot;/gi, "")
        .replace(/&#039;/gi, "")
        .trim();
    }

    // Zamienia miniaturki WordPressa (np. -300x200.jpg / -768x1024.png) na pełny oryginał HD,
    // zachowując oryginalny adres jako bezpieczny fallback
    function upgradeWordPressImageUrl(url) {
      const clean = cleanExtractedUrl(url);
      if (!clean) return { primary: "", fallback: "" };
      const upgraded = clean.replace(/-\d{2,4}x\d{2,4}(?=\.(?:jpe?g|png|webp)(?:[?#].*)?$)/i, "");
      if (upgraded !== clean) {
        return { primary: upgraded, fallback: clean };
      }
      return { primary: clean, fallback: "" };
    }

    function pickBestSrcFromSrcset(srcsetStr) {
      if (!srcsetStr) return "";
      const entries = String(srcsetStr)
        .split(",")
        .map((part) => {
          const tokens = part.trim().split(/\s+/);
          const u = cleanExtractedUrl(tokens[0] || "");
          const desc = tokens[1] || "";
          const wMatch = desc.match(/^(\d+)w$/i);
          const xMatch = desc.match(/^([\d.]+)x$/i);
          const score = wMatch ? Number(wMatch[1]) : xMatch ? Number(xMatch[1]) * 1000 : 1;
          return { url: u, score };
        })
        .filter((e) => e.url && !isSchoolLogoUrl(e.url) && !/avatar|emoji|icon/i.test(e.url));

      if (entries.length === 0) return "";
      entries.sort((a, b) => b.score - a.score);
      return entries[0].url;
    }

    // Dobiera szerokość kafelka Windows Phone Metro wg proporcji ORAZ rozdzielczości zdjęcia
    // (małe zdjęcia nigdy nie są rozciągane na pół ekranu, więc zawsze pozostają ostre!)
    function getMetroTileClassForArticle(art, naturalW = 0, naturalH = 0) {
      const validImg = (art?.image && !isSchoolLogoUrl(art.image)) ? art.image : "";
      if (!validImg) {
        const len = String(art?.excerpt || "").trim().length;
        return len > 95 ? "tile-text tile-text-wide" : "tile-text";
      }

      const w = naturalW || Number(art?.imgW) || 0;
      const h = naturalH || Number(art?.imgH) || 0;
      if (w > 0 && h > 0) {
        const ratio = w / h;
        // Jeśli źródło ma niską szerokość (< 520px), trzymaj kompaktową szerokość (span 2), żeby uniknąć rozmycia
        if (w < 520) {
          return ratio < 0.92 ? "has-photo tile-portrait" : "has-photo tile-compact";
        }
        if (ratio < 0.92) return "has-photo tile-portrait";     // Pionowy plakat / portret -> 1/3 szerokości (span 2)
        if (ratio < 1.24) return "has-photo tile-square";       // Kwadrat -> 1/3 szerokości (span 2)
        if (ratio < 2.05) return "has-photo tile-wide";         // Poziome 4:3 / 16:9 -> 1/2 szerokości (span 3)
        return w >= 780 ? "has-photo tile-banner" : "has-photo tile-wide"; // Baner -> 2/3 szerokości (span 4)
      }
      return "has-photo tile-square";
    }

    // Precyzyjne pakowanie Masonry (micro-rows 4px): kafelek ma DOKŁADNĄ wysokość zdjęcia + podpisu, ZERO czarnych pasków!
    function layoutMetroNewsGrid() {
      const listEl = document.getElementById("zsa-news-list");
      if (!listEl || listEl.offsetParent === null) return;
      const cards = Array.from(listEl.querySelectorAll(".zsa-news-card"));
      if (cards.length === 0) return;

      const rowUnit = 4;
      const gapPx = 12;

      cards.forEach((card) => {
        card.style.gridRowEnd = "auto";
      });

      const spans = cards.map((card) => {
        const h = card.offsetHeight;
        return Math.max(12, Math.ceil((h + gapPx) / rowUnit));
      });

      cards.forEach((card, i) => {
        card.style.gridRowEnd = `span ${spans[i]}`;
      });
    }

    function scheduleMetroNewsGridLayout() {
      if (newsGridLayoutRaf) cancelAnimationFrame(newsGridLayoutRaf);
      newsGridLayoutRaf = requestAnimationFrame(() => {
        newsGridLayoutRaf = null;
        layoutMetroNewsGrid();
      });
    }

    function ensureNewsGridObserver() {
      const listEl = document.getElementById("zsa-news-list");
      if (!listEl || newsGridResizeObserver || typeof ResizeObserver === "undefined") return;
      newsGridResizeObserver = new ResizeObserver(() => {
        scheduleMetroNewsGridLayout();
      });
      newsGridResizeObserver.observe(listEl);
    }

    function applyMetroTileRatioToCard(cardEl, art, naturalW, naturalH) {
      if (!cardEl || !naturalW || !naturalH) return;
      if (art) {
        art.imgW = naturalW;
        art.imgH = naturalH;
      }
      cardEl.classList.remove(
        "tile-portrait",
        "tile-square",
        "tile-compact",
        "tile-wide",
        "tile-banner",
        "tile-text",
        "tile-text-wide",
        "has-photo"
      );
      const cls = getMetroTileClassForArticle(art, naturalW, naturalH).split(/\s+/).filter(Boolean);
      cardEl.classList.add(...cls);
      scheduleMetroNewsGridLayout();
    }

    function scheduleNewsImageReveal() {
      clearTimeout(newsImageDwellTimer);
    }

    function updateWhatsNewFocusUI() {
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      const startBtnEl = document.getElementById("sub-start-btn");
      const refreshBtnEl = document.getElementById("zsa-refresh-btn");
      const listEl = document.getElementById("zsa-news-list");
      if (!listEl) return;

      if (startBtnEl) startBtnEl.classList.toggle("focused", whatsNewFocusIndex === -2);
      if (refreshBtnEl) refreshBtnEl.classList.toggle("pad-focused", whatsNewFocusIndex === -1);

      const cards = Array.from(listEl.querySelectorAll(".zsa-news-card"));
      cards.forEach((card, idx) => {
        const isFocused = (idx === whatsNewFocusIndex);
        card.classList.toggle("pad-focused", isFocused);
        if (isFocused) {
          card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }

    // Geometryczna nawigacja 2D po kafelkach Metro (strzałki / WASD / Pad / Pilot TV)
    function findMetroTileInDirection(cards, currentIdx, dir) {
      const cur = cards[currentIdx];
      if (!cur) return -1;
      const cr = cur.getBoundingClientRect();
      const cx = cr.left + cr.width / 2;
      const cy = cr.top + cr.height / 2;

      let bestIdx = -1;
      let bestScore = Infinity;

      cards.forEach((card, idx) => {
        if (idx === currentIdx) return;
        const r = card.getBoundingClientRect();
        const tx = r.left + r.width / 2;
        const ty = r.top + r.height / 2;
        const dx = tx - cx;
        const dy = ty - cy;

        let primary = 0;
        let perp = 0;
        if (dir === "left") {
          if (dx >= -14) return;
          primary = -dx;
          perp = Math.abs(dy);
        } else if (dir === "right") {
          if (dx <= 14) return;
          primary = dx;
          perp = Math.abs(dy);
        } else if (dir === "up") {
          if (dy >= -14) return;
          primary = -dy;
          perp = Math.abs(dx);
        } else if (dir === "down") {
          if (dy <= 14) return;
          primary = dy;
          perp = Math.abs(dx);
        }

        const score = primary + perp * 1.9;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });

      return bestIdx;
    }

    function renderZsaNewsList() {
      const listEl = document.getElementById("zsa-news-list");
      if (!listEl) return;
      ensureNewsGridObserver();

      document.querySelectorAll("#zsa-news-source-switch [data-news-src]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-news-src") === newsActiveSourceFilter);
      });

      const visibleArticles = getVisibleNewsArticles();
      const showFbFull = newsActiveSourceFilter === "facebook" && visibleArticles.length === 0;
      listEl.style.display = showFbFull ? "none" : "";

      listEl.innerHTML = visibleArticles.map((art, idx) => {
        const validImg = (art.image && !isSchoolLogoUrl(art.image)) ? art.image : "";
        const tileCls = getMetroTileClassForArticle(art);
        const safeTitle = String(art.title || "").replace(/"/g, "&quot;");
        const isFb = art.source === "facebook";
        const srcBadge = isFb ? `<span class="zsa-news-src-pill is-fb">FACEBOOK</span>` : "";

        if (validImg) {
          const safeFallback = String(art.fallbackImage || "").replace(/"/g, "&quot;");
          return `
            <div class="zsa-news-card ${tileCls} ${isFb ? "is-fb-post" : ""}" data-idx="${idx}" data-has-image="1">
              <div class="zsa-tile-media">
                <img class="zsa-news-img" src="${validImg}" ${safeFallback ? `data-fallback-src="${safeFallback}"` : ""} alt="${safeTitle}" loading="lazy" decoding="async" />
              </div>
              <div class="zsa-tile-caption">
                <div class="zsa-news-date">
                  <span>${srcBadge}${art.date}</span>
                  <span class="zsa-news-dwell-hint">✕ Otwórz</span>
                </div>
                <div class="zsa-news-title">${art.title}</div>
              </div>
            </div>
          `;
        }

        return `
          <div class="zsa-news-card ${tileCls} ${isFb ? "is-fb-post" : ""}" data-idx="${idx}" data-has-image="0">
            <div class="zsa-tile-text-body">
              <div class="zsa-news-date">
                <span>${srcBadge}${art.date}</span>
                <span class="zsa-news-dwell-hint">✕ Otwórz</span>
              </div>
              <div class="zsa-news-title">${art.title}</div>
              ${art.excerpt ? `<div class="zsa-news-excerpt">${art.excerpt}</div>` : ""}
            </div>
          </div>
        `;
      }).join("");

      Array.from(listEl.querySelectorAll(".zsa-news-card")).forEach((card, idx) => {
        const art = visibleArticles[idx];
        const imgEl = card.querySelector(".zsa-news-img");

        if (imgEl) {
          const onImgReady = () => {
            if (imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) {
              applyMetroTileRatioToCard(card, art, imgEl.naturalWidth, imgEl.naturalHeight);
            } else {
              scheduleMetroNewsGridLayout();
            }
          };
          if (imgEl.complete && imgEl.naturalWidth > 0) {
            onImgReady();
          } else {
            imgEl.addEventListener("load", onImgReady);
          }
          imgEl.addEventListener("error", () => {
            const fb = imgEl.getAttribute("data-fallback-src") || "";
            if (fb && imgEl.dataset.fallbackTried !== "1") {
              imgEl.dataset.fallbackTried = "1";
              imgEl.src = fb;
              if (art) art.image = fb;
              return;
            }
            if (art) art.image = "";
            card.setAttribute("data-has-image", "0");
            card.className = `zsa-news-card ${getMetroTileClassForArticle({ ...art, image: "" })}`;
            card.innerHTML = `
              <div class="zsa-tile-text-body">
                <div class="zsa-news-date">
                  <span>${art?.date || ""}</span>
                  <span class="zsa-news-dwell-hint">✕ Otwórz</span>
                </div>
                <div class="zsa-news-title">${art?.title || ""}</div>
                ${art?.excerpt ? `<div class="zsa-news-excerpt">${art.excerpt}</div>` : ""}
              </div>
            `;
            scheduleMetroNewsGridLayout();
          });
        }

        card.addEventListener("mouseenter", () => {
          if (whatsNewFocusIndex !== idx) {
            whatsNewFocusIndex = idx;
            playCustomWav("move");
            updateWhatsNewFocusUI();
          }
        });
        card.addEventListener("click", (e) => {
          e.preventDefault();
          if (art && art.url) {
            launchUrlWithSleepDelay(art.url, art.title);
          }
        });
      });

      if (whatsNewFocusIndex >= visibleArticles.length) {
        whatsNewFocusIndex = 0;
      }
      updateWhatsNewFocusUI();
      scheduleMetroNewsGridLayout();
      renderFacebookEmbedPanel(showFbFull);
    }

    function extractBestArticleImageFromElement(rootEl) {
      if (!rootEl) return { primary: "", fallback: "" };

      // 1. Preferuj najwyższą rozdzielczość ze srcset / data-large-file / pełnego obrazka <img>
      const imgs = Array.from(rootEl.querySelectorAll("img"));
      for (const img of imgs) {
        const bestFromSrcset = pickBestSrcFromSrcset(
          img.getAttribute("data-lazy-srcset") || img.getAttribute("srcset") || ""
        );
        let candidate =
          bestFromSrcset ||
          cleanExtractedUrl(
            img.getAttribute("data-orig-file") ||
            img.getAttribute("data-large-file") ||
            img.getAttribute("data-lazy-src") ||
            img.getAttribute("data-src") ||
            img.getAttribute("src") ||
            ""
          );
        if (candidate && !isSchoolLogoUrl(candidate) && !/avatar|emoji|icon/i.test(candidate)) {
          return upgradeWordPressImageUrl(candidate);
        }
      }

      // 2. Style inline url(...) — motyw Bizberg na zsa.mans.edu.pl
      const styledNodes = Array.from(rootEl.querySelectorAll("[style*='url']"));
      if (rootEl.getAttribute && rootEl.getAttribute("style") && /url/i.test(rootEl.getAttribute("style"))) {
        styledNodes.unshift(rootEl);
      }
      for (const node of styledNodes) {
        const styleAttr = node.getAttribute("style") || "";
        const match = styleAttr.match(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/i);
        if (match && match[1]) {
          const candidate = cleanExtractedUrl(match[1]);
          if (candidate && !isSchoolLogoUrl(candidate)) {
            return upgradeWordPressImageUrl(candidate);
          }
        }
      }

      // 3. data-bg / data-background
      const bgDataNode = rootEl.querySelector("[data-bg], [data-background], [data-lazy-bg]");
      if (bgDataNode) {
        const candidate = cleanExtractedUrl(
          bgDataNode.getAttribute("data-bg") ||
          bgDataNode.getAttribute("data-background") ||
          bgDataNode.getAttribute("data-lazy-bg")
        );
        if (candidate && !isSchoolLogoUrl(candidate)) {
          return upgradeWordPressImageUrl(candidate);
        }
      }

      return { primary: "", fallback: "" };
    }

    function parseZsaArchiveHtml(htmlString) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlString, "text/html");
      const articles = Array.from(doc.querySelectorAll("article"));
      const parsed = [];

      articles.forEach((art) => {
        const titleLink = art.querySelector("h4 a, h2 a, h3 a, .entry-title a");
        if (!titleLink) return;
        const title = titleLink.textContent.trim();
        const url = titleLink.getAttribute("href") || ZSA_2026_URL;

        let dateText = "2026";
        const links = Array.from(art.querySelectorAll("a"));
        const dateCandidate = links.find((a) => a !== titleLink && /\d{4}/.test(a.textContent));
        if (dateCandidate) {
          dateText = dateCandidate.textContent.trim();
        }

        const pEl = art.querySelector("p");
        const excerpt = pEl ? pEl.textContent.trim() : "";
        const imgInfo = extractBestArticleImageFromElement(art);

        if (title) {
          parsed.push({
            title,
            date: dateText,
            excerpt,
            url,
            image: imgInfo.primary,
            fallbackImage: imgInfo.fallback,
            imgW: 0,
            imgH: 0
          });
        }
      });

      return parsed;
    }

    function parseWpJsonPosts(postsArray) {
      if (!Array.isArray(postsArray)) return [];
      const monthsPl = [
        "stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca",
        "lipca", "sierpnia", "września", "października", "listopada", "grudnia"
      ];
      const parser = new DOMParser();

      return postsArray.map((post) => {
        const titleDoc = parser.parseFromString(post.title?.rendered || "", "text/html");
        const title = (titleDoc.body.textContent || "").trim();

        const excerptDoc = parser.parseFromString(post.excerpt?.rendered || "", "text/html");
        const excerpt = (excerptDoc.body.textContent || "").trim();

        let dateStr = "2026";
        let ts = 0;
        if (post.date) {
          const d = new Date(post.date);
          if (!Number.isNaN(d.getTime())) {
            ts = d.getTime();
            dateStr = `${d.getDate()} ${monthsPl[d.getMonth()]} ${d.getFullYear()}`;
          }
        }

        let image = "";
        let fallbackImage = "";
        let imgW = 0;
        let imgH = 0;
        const mediaArr = post._embedded && post._embedded["wp:featuredmedia"];
        if (Array.isArray(mediaArr) && mediaArr[0]) {
          const m = mediaArr[0];
          const sizes = m.media_details && m.media_details.sizes;
          // Zawsze preferuj pełną rozdzielczość (source_url / full) — brak low-res!
          if (m.source_url) {
            image = m.source_url;
            imgW = Number(m.media_details?.width) || 0;
            imgH = Number(m.media_details?.height) || 0;
            fallbackImage = sizes?.large?.source_url || sizes?.medium_large?.source_url || "";
          } else if (sizes) {
            const sortedSizes = Object.values(sizes)
              .filter((s) => s && s.source_url)
              .sort((a, b) => (Number(b.width) || 0) - (Number(a.width) || 0));
            if (sortedSizes[0]) {
              image = sortedSizes[0].source_url;
              imgW = Number(sortedSizes[0].width) || 0;
              imgH = Number(sortedSizes[0].height) || 0;
              fallbackImage = sortedSizes[1]?.source_url || "";
            }
          }
        }

        if ((!image || isSchoolLogoUrl(image)) && post.content?.rendered) {
          const contentDoc = parser.parseFromString(post.content.rendered, "text/html");
          const imgInfo = extractBestArticleImageFromElement(contentDoc.body);
          image = imgInfo.primary;
          fallbackImage = imgInfo.fallback;
          imgW = 0;
          imgH = 0;
        }

        if (isSchoolLogoUrl(image)) {
          image = "";
          fallbackImage = "";
          imgW = 0;
          imgH = 0;
        }

        return {
          title,
          date: dateStr,
          timestamp: ts,
          source: "zsa",
          excerpt,
          url: post.link || ZSA_2026_URL,
          image: cleanExtractedUrl(image),
          fallbackImage: cleanExtractedUrl(fallbackImage),
          imgW,
          imgH
        };
      }).filter((item) => Boolean(item.title));
    }

    async function fetchTextWithFallback(targetUrl) {
      const urls = [
        targetUrl,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
        `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`
      ];
      for (const u of urls) {
        try {
          const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          const tid = ctrl ? setTimeout(() => ctrl.abort(), 7000) : null;
          const res = await fetch(u, { cache: "no-store", signal: ctrl?.signal });
          if (tid) clearTimeout(tid);
          if (res.ok) {
            return await res.text();
          }
        } catch (_) {}
      }
      return "";
    }

    // Równoległe doczytywanie brakujących zdjęć w pełnej rozdzielczości
    async function enrichMissingArticleImages() {
      const parser = new DOMParser();
      let changed = false;

      await Promise.allSettled(
        zsaNewsArticles.map(async (art, i) => {
          if ((art.image && !isSchoolLogoUrl(art.image)) || !art.url) return;
          const html = await fetchTextWithFallback(art.url);
          if (!html) return;

          const doc = parser.parseFromString(html, "text/html");
          let imgInfo = { primary: "", fallback: "" };

          const ogImg = doc.querySelector("meta[property='og:image'], meta[name='twitter:image']");
          if (ogImg && ogImg.getAttribute("content")) {
            const candidate = cleanExtractedUrl(ogImg.getAttribute("content"));
            if (!isSchoolLogoUrl(candidate)) imgInfo = upgradeWordPressImageUrl(candidate);
          }
          if (!imgInfo.primary) {
            const articleScope = doc.querySelector("article, .entry-content, main") || doc.body;
            imgInfo = extractBestArticleImageFromElement(articleScope);
          }
          if (imgInfo.primary && !isSchoolLogoUrl(imgInfo.primary)) {
            zsaNewsArticles[i].image = imgInfo.primary;
            zsaNewsArticles[i].fallbackImage = imgInfo.fallback;
            changed = true;
          }
        })
      );

      if (changed) {
        saveCachedZsaNews();
        renderZsaNewsList();
      }
    }

    async function fetchFacebookZsaPosts() {
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const tid = ctrl ? setTimeout(() => ctrl.abort(), 8500) : null;
        const res = await fetch(ZSA_FB_API_URL, { cache: "no-store", signal: ctrl?.signal });
        if (tid) clearTimeout(tid);
        if (!res.ok) return [];
        const data = await res.json();
        if (data && Array.isArray(data.posts)) {
          return data.posts.map((p) => ({
            title: String(p.title || "Post na Facebooku ZSA Łomża"),
            date: String(p.date || "Facebook • ZSALOMZA"),
            timestamp: Number(p.timestamp) || 0,
            excerpt: String(p.excerpt || ""),
            url: String(p.url || ZSA_FB_PAGE_URL),
            image: String(p.image || ""),
            source: "facebook",
          }));
        }
      } catch (_) {}
      return [];
    }

    async function fetchLatestZsaNews2026(forceRefresh = false) {
      const statusEl = document.getElementById("zsa-news-status-text");

      if (!forceRefresh && loadCachedZsaNews()) {
        renderZsaNewsList();
        if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
        return;
      }

      if (statusEl) {
        statusEl.textContent = "Sprawdzanie najnowszych wpisów z zsa.mans.edu.pl i Facebooka...";
      }

      const [apiText, fbPosts] = await Promise.all([
        fetchTextWithFallback(ZSA_WP_API_URL),
        fetchFacebookZsaPosts(),
      ]);
      if (Array.isArray(fbPosts) && fbPosts.length > 0) {
        zsaFbArticles = fbPosts;
      }
      if (apiText) {
        try {
          const json = JSON.parse(apiText);
          const apiItems = parseWpJsonPosts(json);
          if (apiItems.length > 0) {
            zsaNewsArticles = apiItems.slice(0, 10);
            saveCachedZsaNews();
            renderZsaNewsList();
            if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
            enrichMissingArticleImages();
            return;
          }
        } catch (_) {}
      }

      const archiveHtml = await fetchTextWithFallback(ZSA_2026_URL);
      if (archiveHtml) {
        const htmlItems = parseZsaArchiveHtml(archiveHtml);
        if (htmlItems.length > 0) {
          zsaNewsArticles = htmlItems.slice(0, 10);
          saveCachedZsaNews();
          renderZsaNewsList();
          if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
          enrichMissingArticleImages();
          return;
        }
      }

      renderZsaNewsList();
      if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
      enrichMissingArticleImages();
    }

    document.getElementById("zsa-refresh-btn").addEventListener("click", () => {
      playCustomWav("select");
      fetchLatestZsaNews2026(true);
    });

    document.getElementById("zsa-news-source-switch")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-news-src]");
      if (!btn) return;
      const src = btn.getAttribute("data-news-src") || "all";
      if (src === newsActiveSourceFilter) return;
      newsActiveSourceFilter = src;
      whatsNewFocusIndex = 0;
      playCustomWav("move");
      renderZsaNewsList();
      if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
    });

    /* ============================================================================
       7B. LOGIKA APLIKACJI "PLAN LEKCJI" Z DOKŁADNĄ NAWIGACJĄ GÓRA/DÓŁ
       ============================================================================ */
    let ttStep = "SCHOOL";     // "SCHOOL" | "CLASS" | "SCHEDULE"
    let ttFocusArea = "MAIN";  // "MAIN" (karty szkół/klas/plan) | "PDF_BTN" (lewy przycisk Pełny PDF) | "BACK_BTN" (górny przycisk Wstecz)
    let ttSchoolKey = "ALO";
    let ttSchoolFocusIdx = 0;  // 0 = Liceum (ALO), 1 = Technikum (AT)
    let ttClassFocusIdx = 0;

    const ttSchoolStepEl = document.getElementById("tt-school-step");
    const ttClassStepEl = document.getElementById("tt-class-step");
    const ttScheduleStepEl = document.getElementById("tt-schedule-step");
    const ttBreadcrumbEl = document.getElementById("tt-breadcrumb");
    const ttBackStepBtnEl = document.getElementById("tt-back-step-btn");
    const ttScheduleTbodyEl = document.getElementById("tt-schedule-tbody");

    /**
     * Geometryczne wyszukiwanie kafelka bezpośrednio POD (direction = 1) lub NAD (direction = -1)
     * aktualnie zaznaczonym kafelkiem w siatce klas.
     * Dzięki temu strzałka w dół/górę zawsze trafia w kafelek z tej samej kolumny!
     */
    function findVerticallyAlignedCardIndex(cards, currentIndex, direction) {
      const currentCard = cards[currentIndex];
      if (!currentCard) return -1;

      const curRect = currentCard.getBoundingClientRect();
      const curCenterX = curRect.left + curRect.width / 2;
      const curCenterY = curRect.top + curRect.height / 2;

      let bestRowDeltaY = Infinity;
      let rowCandidates = [];

      cards.forEach((card, idx) => {
        if (idx === currentIndex) return;
        const r = card.getBoundingClientRect();
        const cy = r.top + r.height / 2;
        const dy = (cy - curCenterY) * direction;

        if (dy > 18) {
          if (dy < bestRowDeltaY - 14) {
            bestRowDeltaY = dy;
            rowCandidates = [{ idx, r }];
          } else if (Math.abs(dy - bestRowDeltaY) <= 14) {
            rowCandidates.push({ idx, r });
          }
        }
      });

      if (rowCandidates.length === 0) return -1;

      let bestIdx = rowCandidates[0].idx;
      let minDeltaX = Infinity;
      rowCandidates.forEach((cand) => {
        const cx = cand.r.left + cand.r.width / 2;
        const dx = Math.abs(cx - curCenterX);
        if (dx < minDeltaX) {
          minDeltaX = dx;
          bestIdx = cand.idx;
        }
      });

      return bestIdx;
    }

    function syncTimetableFocusVisuals() {
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      const startBtnEl = document.getElementById("sub-start-btn");
      startBtnEl.classList.toggle("focused", ttFocusArea === "PDF_BTN");
      ttBackStepBtnEl.classList.toggle("pad-focused", ttFocusArea === "BACK_BTN");

      const schoolCards = Array.from(ttSchoolStepEl.querySelectorAll(".tt-school-card"));
      schoolCards.forEach((card, idx) => {
        card.classList.toggle("pad-focused", ttStep === "SCHOOL" && ttFocusArea === "MAIN" && idx === ttSchoolFocusIdx);
      });

      const classCards = Array.from(ttClassStepEl.querySelectorAll(".tt-class-card"));
      classCards.forEach((card, idx) => {
        const active = (ttStep === "CLASS" && ttFocusArea === "MAIN" && idx === ttClassFocusIdx);
        card.classList.toggle("pad-focused", active);
        if (active) {
          card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }

    function getActiveSchoolWeekIsoMap() {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const dow = now.getDay(); // 0=Nd, 1=Pn ... 6=Sb
      const diffToMon = dow === 0 ? 1 : dow === 6 ? 2 : 1 - dow;
      const mon = new Date(now);
      mon.setDate(now.getDate() + diffToMon);
      const keys = ["Pn", "Wt", "Sr", "Czw", "Pi"];
      const fullNames = { Pn: "Poniedziałek", Wt: "Wtorek", Sr: "Środa", Czw: "Czwartek", Pi: "Piątek" };
      const map = {};
      keys.forEach((k, i) => {
        const d = new Date(mon);
        d.setDate(mon.getDate() + i);
        const iso = formatIsoLocal(d);
        const dd = String(d.getDate()).padStart(2, "0");
        const mm = String(d.getMonth() + 1).padStart(2, "0");
        map[k] = { iso, label: `${dd}.${mm}`, fullName: fullNames[k] || k };
      });
      return map;
    }

    function normalizeHmShort(hm) {
      const m = String(hm || "").trim().match(/^(\d{1,2})[:.](\d{2})/);
      if (!m) return "";
      return `${parseInt(m[1], 10)}:${m[2]}`;
    }

    function doesTimeMatchLessonSlot(hourFrom, lessonNr) {
      const norm = normalizeHmShort(hourFrom);
      if (!norm) return false;
      const range = LESSON_HOURS[lessonNr - 1] || "";
      const slotStart = normalizeHmShort(range.split("-")[0] || "");
      return Boolean(slotStart && norm === slotStart);
    }

    function doesSlotMatchLibrusSubject(rawSlotText, librusSubject) {
      if (!rawSlotText || !librusSubject) return false;
      const normSubj = normalizePlText(librusSubject);
      const normSlot = normalizePlText(rawSlotText);
      if (normSubj.length >= 3 && normSlot.includes(normSubj)) return true;

      const byLegend = SUBJECT_LEGEND.some((entry) => {
        const escaped = entry.code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const rx = new RegExp(`(^|[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ])${escaped}(?=$|[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ])`, "i");
        if (!rx.test(rawSlotText)) return false;
        const normLegend = normalizePlText(entry.name);
        return normSubj.includes(normLegend) || normLegend.includes(normSubj);
      });
      if (byLegend) return true;

      // Dodatkowe popularne aliasy z dziennika Librus
      const aliasRules = [
        [/wychowawcz|godzina\s+wych/i, /\bzzw\b/i],
        [/informatyk/i, /\binf\s*roz\b|\bpai\b|\bwiai\b/i],
        [/angielsk.*zawod|zawod.*angielsk/i, /\bjaz\b/i],
        [/j[eę]zyk\s+angielsk/i, /\bja\b|\bjaz\b/i],
        [/j[eę]zyk\s+niemiecki/i, /\bjn\b/i],
        [/j[eę]zyk\s+hiszpa[nń]ski/i, /\bjh\b/i],
        [/j[eę]zyk\s+polski/i, /\bjp\b/i],
        [/matematyk/i, /\bmat\b/i],
        [/wychowanie\s+fizyczne|\bwf\b/i, /\bwf\b/i],
        [/baz[ay]\s+danych/i, /\bsbd\b|\bpbd\b/i],
        [/aplikacj[ie]\s+internetow|witryn/i, /\bpai\b|\bwiai\b|\bppai\b/i],
        [/sieci\s+komputerow/i, /\bmiklsk\b|\blsk\b/i],
        [/system[oó]?w?\s+operacyjn/i, /\baso\b|\bso\b/i],
        [/programowani.*obiekt/i, /\bppio\b/i],
        [/biznes/i, /\bbiz\b/i],
        [/bezpiecze[nń]stw.*wewn/i, /\bbw\b/i],
        [/edukacj.*bezpiecze/i, /\bedb\b/i],
        [/edukacj.*obywatel/i, /\beo\b/i],
        [/edukacj.*zdrowot/i, /\bez\b/i],
      ];
      return aliasRules.some(([libRx, slotRx]) => libRx.test(librusSubject) && slotRx.test(rawSlotText));
    }

    function doesTeacherMatchSlot(classId, dayKey, lessonNr, teacherStr) {
      if (!teacherStr || typeof getTeachersForClassLesson !== "function") return false;
      const normT = normalizePlText(teacherStr);
      if (normT.length < 3) return false;
      const slotTeachers = getTeachersForClassLesson(classId, dayKey, lessonNr);
      return slotTeachers.some((t) => {
        const parts = normalizePlText(t.name).split(/\s+/).filter((p) => p.length >= 3);
        return parts.some((p) => normT.includes(p));
      });
    }

    function isViewingOwnLibrusClass(classId) {
      if (!window.ZSA_LIBRUS_STORE || !window.ZSA_LIBRUS_STORE.isLoggedIn()) return false;
      const acc = typeof window.ZSA_LIBRUS_STORE.getAccountInfo === "function"
        ? window.ZSA_LIBRUS_STORE.getAccountInfo()
        : null;
      const stClass = String(acc?.student?.class || acc?.class || "").trim().toUpperCase().replace(/\s+/g, "");
      if (!stClass) return true;
      const normId = String(classId || "").trim().toUpperCase().replace(/\s+/g, "");
      const strippedId = normId.replace(/(AT|ALO)$/i, "");
      const strippedSt = stClass.replace(/(AT|ALO)$/i, "");
      return normId === stClass || normId.startsWith(stClass) || stClass.startsWith(strippedId) || (strippedId && strippedId === strippedSt);
    }

    function getSchoolAbsencesForClassSlot(classId, dayKey, lessonNr, isoDate) {
      if (!isoDate || !Array.isArray(cloudTeacherAbsences) || cloudTeacherAbsences.length === 0) return [];
      if (typeof getTeachersForClassLesson !== "function") return [];
      const lessonRange = LESSON_HOURS[lessonNr - 1] || "";
      const slotTeachers = getTeachersForClassLesson(classId, dayKey, lessonNr);
      if (slotTeachers.length === 0) return [];

      const matched = [];
      const seen = new Set();
      slotTeachers.forEach((t) => {
        const absList = t.code
          ? getTeacherAbsencesOnDate(t.code, isoDate)
          : getAbsencesForDate(isoDate).filter((a) => normalizePlText(a.teacher_name) === normalizePlText(t.name));
        absList.forEach((a) => {
          if (lessonRange && !doesLessonOverlapAbsence(lessonRange, a)) return;
          const k = `${a.id || a.teacher_code || a.teacher_name}|${a.note || ""}`;
          if (seen.has(k)) return;
          seen.add(k);
          matched.push(a);
        });
      });
      return matched;
    }

    function getLibrusSlotOverlay(classId, dayKey, lessonNr, rawSlotText, weekMap) {
      const dayInfo = weekMap?.[dayKey];
      if (!dayInfo) return null;

      const isOwn = isViewingOwnLibrusClass(classId);
      const changes = isOwn
        ? getTimetableChangesForDate(dayInfo.iso).filter((c) => {
            if (c.lessonNo && Number(c.lessonNo) === lessonNr) return true;
            if (c.hourFrom && doesTimeMatchLessonSlot(c.hourFrom, lessonNr)) return true;
            if (!c.lessonNo && doesSlotMatchLibrusSubject(rawSlotText, c.orgSubject || c.subject)) return true;
            if (!c.lessonNo && doesTeacherMatchSlot(classId, dayKey, lessonNr, c.orgTeacher || c.teacher)) return true;
            return false;
          })
        : [];

      const events = isOwn
        ? getLibrusEventsForDate(dayInfo.iso).filter((ev) => {
            if (ev.lessonNo && Number(ev.lessonNo) === lessonNr) return true;
            if (ev.timeFrom && doesTimeMatchLessonSlot(ev.timeFrom, lessonNr)) return true;
            if (!ev.lessonNo && doesSlotMatchLibrusSubject(rawSlotText, ev.subject)) return true;
            if (!ev.lessonNo && !ev.subject && doesTeacherMatchSlot(classId, dayKey, lessonNr, ev.teacher)) return true;
            return false;
          })
        : [];

      const schoolAbsences = getSchoolAbsencesForClassSlot(classId, dayKey, lessonNr, dayInfo.iso);

      if (changes.length === 0 && events.length === 0 && schoolAbsences.length === 0) return null;
      return {
        change: changes[0] || null,
        allChanges: changes,
        events,
        schoolAbsences,
        dateLabel: dayInfo.label,
        isoDate: dayInfo.iso,
      };
    }

    function getDaySummaryForTimetable(classObj, dayKey, weekMap) {
      const dayInfo = weekMap?.[dayKey];
      if (!dayInfo || !classObj) return { dots: [], unmatchedChanges: [], unmatchedEvents: [], holidays: [], totalItems: 0 };

      const isOwn = isViewingOwnLibrusClass(classObj.id);
      const holidays = getHolidaysForDate(dayInfo.iso);
      const allChanges = isOwn ? getTimetableChangesForDate(dayInfo.iso) : [];
      const allEvents = isOwn ? getLibrusEventsForDate(dayInfo.iso) : [];
      const slots = classObj.days[dayKey] || [];

      const matchedChangeIds = new Set();
      const matchedEventIds = new Set();
      let hasSchoolAbsence = false;

      LESSON_HOURS.forEach((_, idx) => {
        const text = (slots[idx] || "").trim();
        const ov = getLibrusSlotOverlay(classObj.id, dayKey, idx + 1, text, weekMap);
        if (!ov) return;
        (ov.allChanges || []).forEach((c) => matchedChangeIds.add(c.id || `${c.date}|${c.lessonNo}|${c.subject}`));
        (ov.events || []).forEach((ev) => matchedEventIds.add(ev.id || `${ev.date}|${ev.subject}|${ev.content}`));
        if ((ov.schoolAbsences || []).length > 0) hasSchoolAbsence = true;
      });

      const unmatchedChanges = allChanges.filter((c) => !matchedChangeIds.has(c.id || `${c.date}|${c.lessonNo}|${c.subject}`));
      const unmatchedEvents = allEvents.filter((ev) => !matchedEventIds.has(ev.id || `${ev.date}|${ev.subject}|${ev.content}`));

      const dots = [];
      if (holidays.length > 0) dots.push("holiday");
      if (allChanges.some((c) => c.isCanceled)) dots.push("canceled");
      if (allChanges.some((c) => !c.isCanceled)) dots.push("sub");
      if (hasSchoolAbsence) dots.push("absence");
      if (allEvents.some((ev) => !ev.isHomework && classifyLibrusCalendarEvent(ev) === "exam")) dots.push("exam");
      if (allEvents.some((ev) => !ev.isHomework && classifyLibrusCalendarEvent(ev) === "quiz")) dots.push("quiz");
      if (allEvents.some((ev) => !ev.isHomework && classifyLibrusCalendarEvent(ev) === "oral")) dots.push("oral");
      if (allEvents.some((ev) => ev.isHomework || classifyLibrusCalendarEvent(ev) === "librus-other")) dots.push("other");

      return {
        dots,
        holidays,
        unmatchedChanges,
        unmatchedEvents,
        totalItems: holidays.length + allChanges.length + allEvents.length + (hasSchoolAbsence ? 1 : 0),
      };
    }

    function getEventLabelForBadge(ev) {
      const kind = ev.isHomework ? "homework" : classifyLibrusCalendarEvent(ev);
      const lbl =
        kind === "exam" ? "Sprawdzian" :
        kind === "quiz" ? "Kartkówka" :
        kind === "oral" ? "Odpowiedź ustna" :
        kind === "homework" ? "Zadanie" : (ev.category || "Wydarzenie");
      return { kind, lbl };
    }

    function buildLibrusSlotBadgesHtml(ov, compactForTable = false) {
      if (!ov) return "";
      const out = [];
      const change = ov.change;
      if (change) {
        if (change.isCanceled) {
          out.push(`<span class="tt-lib-badge is-canceled">Odwołana</span>`);
        } else if (compactForTable) {
          const subParts = [
            change.subject,
            change.teacher ? change.teacher.split(" ").slice(-1)[0] : "",
            `s. ${change.room || "Brak wpisanej"}`
          ].filter(Boolean);
          out.push(`<span class="tt-lib-badge is-sub">Zastępstwo: ${escapeCalHtml(subParts.join(" • "))}</span>`);
        } else {
          const roomShort = change.room ? ` • Sala ${change.room}` : " • Sala: Brak wpisanej";
          out.push(`<span class="tt-lib-badge is-sub">Zastępstwo${escapeCalHtml(roomShort)}</span>`);
        }
      }
      (ov.schoolAbsences || []).forEach((a) => {
        const hasSub = /zast[eę]pst/i.test(a.note || "");
        const isCan = /odwo[łl]/i.test(a.note || "") && !hasSub;
        const cls = isCan ? "is-canceled" : hasSub ? "is-sub" : "is-absence";
        const lbl = isCan ? "Odwołana (Szkoła)" : hasSub ? "Zastępstwo (Szkoła)" : "Nieobecność naucz.";
        out.push(`<span class="tt-lib-badge ${cls}">${lbl}</span>`);
      });
      (ov.events || []).forEach((ev) => {
        const { kind, lbl } = getEventLabelForBadge(ev);
        const shortLbl = kind === "oral" && compactForTable ? "Odpowiedź" : lbl;
        const tipText = `${ev.category || lbl}${ev.content ? `: ${ev.content}` : ev.subject ? `: ${ev.subject}` : ""}`;
        out.push(`<span class="tt-lib-badge kind-${kind}" title="${escapeCalHtml(tipText)}">${escapeCalHtml(shortLbl)}</span>`);
      });
      return out.length ? `<div class="tt-lib-badges">${out.join("")}</div>` : "";
    }

    function buildLibrusSlotDetailsHtml(ov) {
      if (!ov) return "";
      const rows = [];
      const change = ov.change;

      if (change) {
        if (change.isCanceled) {
          const infoParts = [
            change.orgSubject || change.subject ? `Przedmiot: ${change.orgSubject || change.subject}` : "",
            change.orgTeacher || change.teacher ? `Nauczyciel: ${change.orgTeacher || change.teacher}` : "",
            change.note ? change.note : "",
          ].filter(Boolean);
          rows.push(`
            <div class="tt-detail-line is-canceled">
              <strong>Odwołana lekcja</strong>${infoParts.length ? ` — ${escapeCalHtml(infoParts.join(" • "))}` : ""}
            </div>
          `);
        } else {
          const mainParts = [
            change.subject ? `<strong>${escapeCalHtml(change.subject)}</strong>` : "",
            change.teacher ? `z: <strong>${escapeCalHtml(change.teacher)}</strong>` : "",
          ].filter(Boolean);
          const roomDisplay = change.room ? escapeCalHtml(change.room) : "Brak wpisanej";
          const origParts = [change.orgSubject, change.orgTeacher].filter(Boolean).join(" — ");
          rows.push(`
            <div class="tt-detail-line is-sub">
              <strong>Zastępstwo:</strong> ${mainParts.join(" • ") || "zmiana w planie"}
              <div class="tt-detail-room">Sala: <strong>${roomDisplay}</strong></div>
              ${origParts ? `<div class="tt-detail-sub">Zamiast: <s>${escapeCalHtml(origParts)}</s></div>` : ""}
              ${change.note ? `<div class="tt-detail-sub">${escapeCalHtml(change.note)}</div>` : ""}
            </div>
          `);
        }
      }

      (ov.schoolAbsences || []).forEach((a) => {
        const timeStr = a.all_day ? "Cały dzień" : `${a.time_from || ""}–${a.time_to || ""}`;
        const hasSub = /zast[eę]pst/i.test(a.note || "");
        const isCan = /odwo[łl]/i.test(a.note || "") && !hasSub;
        const absCls = isCan ? "is-canceled" : hasSub ? "is-sub" : "is-absence";
        rows.push(`
          <div class="tt-detail-line ${absCls}">
            <strong>Nieobecność: ${escapeCalHtml(a.teacher_name || "Nauczyciel")}</strong> (${escapeCalHtml(timeStr)})
            ${a.note ? `<div class="tt-detail-sub">${escapeCalHtml(a.note)}</div>` : ""}
          </div>
        `);
      });

      (ov.events || []).forEach((ev) => {
        const { kind, lbl } = getEventLabelForBadge(ev);
        const contentTxt = ev.content ? ev.content : (ev.subject || "");
        const metaParts = [
          ev.subject && ev.content ? ev.subject : "",
          ev.teacher ? `Nauczyciel: ${ev.teacher}` : "",
        ].filter(Boolean);
        rows.push(`
          <div class="tt-detail-line kind-${kind}">
            <strong>${escapeCalHtml(ev.category || lbl)}:</strong> ${escapeCalHtml(contentTxt || "Szczegóły w Terminarzu")}
            ${metaParts.length ? `<div class="tt-detail-sub">${escapeCalHtml(metaParts.join(" • "))}</div>` : ""}
          </div>
        `);
      });

      return rows.length ? `<div class="tt-slot-details">${rows.join("")}</div>` : "";
    }

    let ttTableSlotOverlaysMap = new Map();

    function showTimetableSlotInspector(slotKey) {
      const box = document.getElementById("tt-slot-inspector");
      if (!box) return;
      const entry = ttTableSlotOverlaysMap.get(slotKey);
      if (!entry || !entry.ov) {
        box.style.display = "none";
        box.innerHTML = "";
        return;
      }
      box.style.display = "flex";
      box.innerHTML = `
        <div class="tt-insp-head">
          <div>
            <strong>${escapeCalHtml(entry.dayName)} (${escapeCalHtml(entry.ov.dateLabel)}) • Lekcja ${entry.lessonNr} (${escapeCalHtml(entry.hourStr)})</strong>
            ${entry.slotText ? ` — <span>${escapeCalHtml(entry.slotText)}</span>` : ""}
          </div>
          <button type="button" class="tt-back-step-btn lib-compact-btn" id="tt-insp-close-btn">✕ Zamknij</button>
        </div>
        ${buildLibrusSlotDetailsHtml(entry.ov)}
      `;
      document.getElementById("tt-insp-close-btn")?.addEventListener("click", () => {
        box.style.display = "none";
      });
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function renderTimetableUI() {
      if (ttStep === "SCHOOL") {
        ttSchoolStepEl.style.display = "grid";
        ttClassStepEl.style.display = "none";
        ttScheduleStepEl.style.display = "none";
        ttBackStepBtnEl.style.display = "none";
        ttBreadcrumbEl.innerHTML = `Krok 1/3 — Wybierz typ szkoły: <strong>Liceum (ALO)</strong> lub <strong>Technikum (AT)</strong>`;
      } else if (ttStep === "CLASS") {
        ttSchoolStepEl.style.display = "none";
        ttClassStepEl.style.display = "grid";
        ttScheduleStepEl.style.display = "none";
        ttBackStepBtnEl.style.display = "inline-flex";

        const schoolName = ttSchoolKey === "ALO" ? "Akademickie Liceum Ogólnokształcące (ALO)" : "Akademickie Technikum (AT)";
        ttBreadcrumbEl.innerHTML = `Krok 2/3 — Szkoła: <strong>${schoolName}</strong> • Wybierz klasę`;

        const classes = DEFAULT_TIMETABLE_DB[ttSchoolKey] || [];
        ttClassStepEl.innerHTML = classes.map((c, idx) => `
          <div class="tt-class-card" data-cidx="${idx}">
            <div class="tt-class-code">${c.id}</div>
            <div class="tt-class-tutorLabel">Wychowawca</div>
            <div class="tt-class-tutor">${c.tutor}</div>
          </div>
        `).join("");

        Array.from(ttClassStepEl.querySelectorAll(".tt-class-card")).forEach((card, idx) => {
          card.addEventListener("mouseenter", () => {
            ttFocusArea = "MAIN";
            ttClassFocusIdx = idx;
            syncTimetableFocusVisuals();
          });
          card.addEventListener("click", () => {
            ttFocusArea = "MAIN";
            ttClassFocusIdx = idx;
            playCustomWav("select");
            ttStep = "SCHEDULE";
            renderTimetableUI();
          });
        });
      } else if (ttStep === "SCHEDULE") {
        ttSchoolStepEl.style.display = "none";
        ttClassStepEl.style.display = "none";
        ttScheduleStepEl.style.display = "block";
        ttBackStepBtnEl.style.display = "inline-flex";

        const classObj = (DEFAULT_TIMETABLE_DB[ttSchoolKey] || [])[ttClassFocusIdx];
        if (!classObj) return;

        const weekMap = getActiveSchoolWeekIsoMap();
        const librusActiveForClass = isViewingOwnLibrusClass(classObj.id);
        const librusNote = librusActiveForClass
          ? ` • <span style="color:#6adba8;font-weight:600;">Librus (${weekMap.Pn.label}–${weekMap.Pi.label})</span>`
          : "";
        ttBreadcrumbEl.innerHTML = `Klasa: <strong>${classObj.id}</strong> • Wychowawca: <strong>${classObj.tutor}</strong>${librusNote}`;

        ttTableSlotOverlaysMap.clear();
        const inspBox = document.getElementById("tt-slot-inspector");
        if (inspBox) { inspBox.style.display = "none"; inspBox.innerHTML = ""; }

        ttScheduleTbodyEl.innerHTML = LESSON_HOURS.map((hourStr, hIdx) => {
          const pn = classObj.days.Pn[hIdx] || "";
          const wt = classObj.days.Wt[hIdx] || "";
          const sr = classObj.days.Sr[hIdx] || "";
          const czw = classObj.days.Czw[hIdx] || "";
          const pi = classObj.days.Pi[hIdx] || "";

          const fmt = (val, dayKey) => {
            const ov = getLibrusSlotOverlay(classObj.id, dayKey, hIdx + 1, val, weekMap);
            if (!val && !ov?.change) return `<span class="tt-empty-slot">—</span>`;
            const change = ov?.change;
            const isCanceled = Boolean(change?.isCanceled);
            const isSub = Boolean(change && !isCanceled);
            const isAbsence = !isCanceled && !isSub && Boolean(ov?.schoolAbsences?.length);
            const baseTip = buildLessonTooltip(val);
            const fullTip = [
              baseTip,
              isCanceled ? `ODWOŁANA (${ov.dateLabel})${change.note ? ` — ${change.note}` : ""}` : "",
              change && !isCanceled ? `ZASTĘPSTWO (${ov.dateLabel}): ${[change.subject, change.teacher, `Sala: ${change.room || "Brak wpisanej"}`, change.note].filter(Boolean).join(" • ")}` : "",
              ...(ov?.schoolAbsences || []).map((a) => `NIEOBECNOŚĆ (${ov.dateLabel}): ${a.teacher_name}${a.note ? ` — ${a.note}` : ""}`),
              ...(ov?.events || []).map((ev) => `${ev.category || "Wydarzenie"} (${ov.dateLabel}): ${ev.content || ev.subject || ""}${ev.teacher ? ` (${ev.teacher})` : ""}`)
            ].filter(Boolean).join(" | ").replace(/"/g, "&quot;");
            const pillCls = isCanceled ? "tt-lesson-pill is-canceled" : isSub ? "tt-lesson-pill is-sub" : isAbsence ? "tt-lesson-pill is-absence" : "tt-lesson-pill";
            const badgesHtml = buildLibrusSlotBadgesHtml(ov, true);
            const slotLabel = val || escapeCalHtml(change?.subject || "Zastępstwo");
            const slotKey = `${dayKey}-${hIdx + 1}`;
            if (ov) {
              ttTableSlotOverlaysMap.set(slotKey, {
                ov,
                dayName: weekMap[dayKey]?.fullName || dayKey,
                lessonNr: hIdx + 1,
                hourStr,
                slotText: val || change?.subject || "",
              });
            }
            return `
              <div class="tt-slot-stack ${ov ? "has-tt-overlay" : ""}" ${ov ? `data-tt-slot-key="${slotKey}" role="button" tabindex="0"` : ""}>
                <span class="${pillCls}" ${fullTip ? `title="${fullTip}"` : ""}>${slotLabel}</span>
                ${badgesHtml}
              </div>
            `;
          };

          return `
            <tr>
              <td class="tt-col-nr">${hIdx + 1}.</td>
              <td class="tt-col-time">${hourStr}</td>
              <td>${fmt(pn, "Pn")}</td>
              <td>${fmt(wt, "Wt")}</td>
              <td>${fmt(sr, "Sr")}</td>
              <td>${fmt(czw, "Czw")}</td>
              <td>${fmt(pi, "Pi")}</td>
            </tr>
          `;
        }).join("");

        ttScheduleTbodyEl.querySelectorAll("[data-tt-slot-key]").forEach((el) => {
          el.addEventListener("click", () => {
            playCustomWav("select");
            showTimetableSlotInspector(el.getAttribute("data-tt-slot-key"));
          });
        });

        // Pokaż ewentualne wydarzenia/zmiany w tym tygodniu bez przypisanej konkretnej godziny lekcyjnej (widok tabeli)
        const unmatchedWrap = document.getElementById("tt-week-unmatched");
        if (unmatchedWrap) {
          const extras = [];
          ["Pn", "Wt", "Sr", "Czw", "Pi"].forEach((dk) => {
            const sum = getDaySummaryForTimetable(classObj, dk, weekMap);
            const dayLbl = `${weekMap[dk].fullName} (${weekMap[dk].label})`;
            sum.holidays.forEach((h) => {
              extras.push(`<div class="tt-detail-line is-holiday"><strong>${escapeCalHtml(dayLbl)} • Dzień wolny:</strong> ${escapeCalHtml(h.title || "Brak zajęć")}</div>`);
            });
            sum.unmatchedChanges.forEach((c) => {
              const txt = c.isCanceled
                ? `Odwołana lekcja: ${c.subject || ""}${c.note ? ` — ${c.note}` : ""}`
                : `Zastępstwo: ${[c.subject, c.teacher ? `z: ${c.teacher}` : "", `Sala: ${c.room || "Brak wpisanej"}`, c.note].filter(Boolean).join(" • ")}`;
              extras.push(`<div class="tt-detail-line ${c.isCanceled ? "is-canceled" : "is-sub"}"><strong>${escapeCalHtml(dayLbl)}</strong> — ${escapeCalHtml(txt)}</div>`);
            });
            sum.unmatchedEvents.forEach((ev) => {
              const { kind, lbl } = getEventLabelForBadge(ev);
              extras.push(`<div class="tt-detail-line kind-${kind}"><strong>${escapeCalHtml(dayLbl)} • ${escapeCalHtml(ev.category || lbl)}:</strong> ${escapeCalHtml(ev.subject ? `${ev.subject} — ` : "")}${escapeCalHtml(ev.content || "")}${ev.teacher ? ` (${escapeCalHtml(ev.teacher)})` : ""}</div>`);
            });
          });
          if (extras.length > 0) {
            unmatchedWrap.style.display = "flex";
            unmatchedWrap.innerHTML = `<div class="tt-unmatched-head">Dodatkowe wydarzenia w tym tygodniu (bez numeru lekcji):</div>${extras.join("")}`;
          } else {
            unmatchedWrap.style.display = "none";
            unmatchedWrap.innerHTML = "";
          }
        }

        if (typeof renderPhoneTimetableDayCards === "function") {
          renderPhoneTimetableDayCards(classObj);
        }
        ttScheduleStepEl.scrollTop = 0;
      }

      syncTimetableFocusVisuals();
    }

    Array.from(ttSchoolStepEl.querySelectorAll(".tt-school-card")).forEach((card, idx) => {
      card.addEventListener("mouseenter", () => {
        ttFocusArea = "MAIN";
        ttSchoolFocusIdx = idx;
        syncTimetableFocusVisuals();
      });
      card.addEventListener("click", () => {
        ttFocusArea = "MAIN";
        ttSchoolFocusIdx = idx;
        ttSchoolKey = idx === 0 ? "ALO" : "AT";
        ttClassFocusIdx = 0;
        playCustomWav("select");
        ttStep = "CLASS";
        renderTimetableUI();
      });
    });

    ttBackStepBtnEl.addEventListener("click", () => {
      if (ttStep === "SCHEDULE") {
        ttStep = "CLASS";
        ttFocusArea = "MAIN";
        playCustomWav("back");
        renderTimetableUI();
      } else if (ttStep === "CLASS") {
        ttStep = "SCHOOL";
        ttFocusArea = "MAIN";
        playCustomWav("back");
        renderTimetableUI();
      }
    });

    /* ============================================================================
       7C. BAZA WSZYSTKICH 53 NAUCZYCIELI Z PLIKU PDF + LOGIKA "PLAN NAUCZYCIELI"
       Format wpisu lekcji: [nrLekcji (1..10), "Przedmiot", "Klasa", "Sala"]
       ============================================================================ */
const TEACHERS_PDF_DB = [
  {
    code: "RBanach",
    name: "R. Banach",
    role: "Edukacja dla bezpieczeństwa (Edb), BHP",
    days: {
      Pn: [
        [8, "Bhp", "2BC AT", "B06"],
        [9, "Bhp", "1A AT", "B06"],
        [10, "Bhp", "1B AT", "B06"]
      ],
      Wt: [
        [1, "Edb", "1B AT", "B06"],
        [2, "Bhp", "2A AT", "B06"],
        [8, "Edb", "1A ALO", "B06"],
        [10, "Edb", "1A AT", "B06"]
      ],
      Sr: [],
      Czw: [],
      Pi: [
        [1, "Edb", "1B ALO", "B06"]
      ]
    }
  },
  {
    code: "BBorawska",
    name: "Beata Borawska",
    role: "Język polski • Wychowawca 4A AT",
    days: {
      Pn: [
        [7, "Jp", "4D AT", "403"],
        [8, "Jp", "4D AT", "403"]
      ],
      Wt: [
        [9, "Jp", "4BC AT", "403"]
      ],
      Sr: [
        [7, "Jp", "4A AT", "108"],
        [8, "Jp", "4A AT", "108"],
        [9, "Zzw", "4A AT", "400"]
      ],
      Czw: [
        [6, "Jp", "4BC AT", "104"]
      ],
      Pi: [
        [7, "Jp", "4D AT", "400"],
        [8, "Jp", "4BC AT", "400"],
        [9, "Jp", "4A AT", "400"]
      ]
    }
  },
  {
    code: "SBrzóska",
    name: "S. Brzóska",
    role: "Matematyka, Elektrotechnika i elektronika (EiE)",
    days: {
      Pn: [
        [1, "Mat", "5A AT", "100"],
        [2, "Mat", "5B AT", "100"],
        [3, "Mat", "5B AT", "100"],
        [4, "Mat", "5C AT", "100"]
      ],
      Wt: [
        [9, "Mat", "5B AT", "100"],
        [10, "Mat", "5B AT", "100"]
      ],
      Sr: [
        [9, "Mat", "5A AT", "100"],
        [10, "Mat", "5A AT", "100"]
      ],
      Czw: [
        [5, "Mat", "5C AT", "108"],
        [6, "Mech EiE", "1A AT", "108"],
        [7, "Mech EiE", "1A AT", "108"],
        [8, "Mat", "5C AT", "108"],
        [9, "Mat", "5A AT", "100"],
        [10, "Mat", "5A AT", "100"]
      ],
      Pi: [
        [1, "Mat", "5C AT", "200"],
        [2, "Mat", "5B AT", "200"],
        [3, "Mat", "5C AT", "200"]
      ]
    }
  },
  {
    code: "JBućkowska",
    name: "Justyna Bućkowska",
    role: "Przedmioty logistyczne (Opm, PL, Ppt) • Wychowawca 3B AT",
    days: {
      Pn: [
        [1, "Log Opm", "3B AT", "104"],
        [3, "Zzw", "3B AT", "104"],
        [10, "Log Ppt", "3B AT", "104"]
      ],
      Wt: [
        [1, "Log Opm", "3B AT", "104"],
        [2, "PL", "1B AT", "104"],
        [4, "Log Opm", "3B AT", "104"],
        [9, "PL", "1B AT", "104"]
      ],
      Sr: [
        [10, "Log Opm", "2BC AT", "104"]
      ],
      Czw: [],
      Pi: [
        [8, "Log Opm", "2BC AT", "104"],
        [9, "Log Opm", "2BC AT", "104"],
        [10, "Log Ppt", "2BC AT", "104"]
      ]
    }
  },
  {
    code: "RBućkowski",
    name: "Rafał Marcin Bućkowski",
    role: "Fizyka • Wychowawca 4C ALO",
    days: {
      Pn: [
        [8, "Fiz", "2B ALO", "108"]
      ],
      Wt: [
        [6, "Fiz", "2BC AT", "108"],
        [7, "Fiz", "1A AT", "B01"],
        [8, "Fiz", "1B AT", "108"],
        [10, "Mech Fiz", "2BC AT", "108"]
      ],
      Sr: [
        [4, "Fiz", "3A ALO", "B01"],
        [5, "Zzw", "4C ALO", "B01"],
        [6, "Fiz", "3B AT", "B01"],
        [7, "Mech Fiz", "2BC AT", "B01"],
        [8, "Fiz", "1A AT", "B01"]
      ],
      Czw: [
        [2, "Fiz", "3A AT", "B01"],
        [3, "Fiz", "2A ALO", "B01"]
      ],
      Pi: [
        [1, "Mech Fiz", "3B AT", "B01"],
        [5, "Mech Fiz", "1A AT", "B01"],
        [7, "Fiz", "3A ALO", "B01"],
        [8, "Fiz", "2A AT", "B01"],
        [9, "Fiz", "1B AT", "B01"]
      ]
    }
  },
  {
    code: "RChodorowski",
    name: "R. Chodorowski",
    role: "Przedmioty mechaniczne (CAD/CAM)",
    days: {
      Pn: [
        [7, "Mech Cad/CAM", "1A AT", "606"],
        [8, "Mech Cad/CAM", "1A AT", "606"],
        [9, "Mech Cad/CAM", "3B AT", "C09"]
      ],
      Wt: [],
      Sr: [],
      Czw: [
        [8, "Mech Cad/CAM", "3B AT", "C09"],
        [9, "Mech Cad/CAM", "2BC AT", "C09"],
        [10, "Mech Cad/CAM", "2BC AT", "C09"]
      ],
      Pi: []
    }
  },
  {
    code: "WCwalina",
    name: "W. Cwalina",
    role: "Biologia",
    days: {
      Pn: [],
      Wt: [],
      Sr: [
        [9, "Bio", "4BC AT", "B04"]
      ],
      Czw: [],
      Pi: [
        [8, "Bio", "3B AT", "B04"],
        [9, "Bio", "4D AT", "B04"],
        [10, "Bio", "3A AT", "B04"]
      ]
    }
  },
  {
    code: "PDuchnowski",
    name: "Paweł Duchnowski",
    role: "Przedmioty IT (Sbd, Wiai, So, Ksiop, inf roz) • Wychowawca 4BC AT",
    days: {
      Pn: [
        [5, "Ksiop z", "2A AT", "308"],
        [6, "Prog Sbd", "2A AT", "308"],
        [7, "Prog Wiai", "1A AT", "308"],
        [8, "Prog Sbd", "1A AT", "308"],
        [9, "Prog Psbd", "3B AT", "308"],
        [10, "Zzw", "4BC AT", "308"]
      ],
      Wt: [
        [8, "inf roz", "5B AT", "308"],
        [9, "inf roz", "4D AT", "308"],
        [10, "Prog Psbd", "2A AT", "308"]
      ],
      Sr: [
        [5, "Prog Wiai", "2A AT", "308"],
        [6, "Ksiop z", "2BC AT", "308"],
        [7, "Prog Psbd", "3B AT", "308"],
        [8, "inf roz", "5A AT", "308"],
        [9, "Inf So", "1A AT", "308"],
        [10, "Inf So", "1A AT", "308"]
      ],
      Czw: [
        [5, "inf roz", "4A AT", "308"],
        [6, "inf roz", "5C AT", "308"],
        [7, "Prog Sbd", "1A AT", "308"],
        [8, "Prog Wiai", "2A AT", "308"],
        [9, "Inf So", "2A AT", "308"],
        [10, "Inf So", "2A AT", "308"]
      ],
      Pi: [
        [9, "inf roz", "4BC AT", "308"],
        [10, "Prog Wiai", "1A AT", "308"]
      ]
    }
  },
  {
    code: "IDudzińska",
    name: "I. Dudzińska",
    role: "Język angielski",
    days: {
      Pn: [],
      Wt: [
        [2, "Ja", "5A AT", "504"],
        [3, "Ja", "5C AT", "504"],
        [4, "Ja", "5A AT", "504"],
        [5, "Ja", "2A ALO", "504"],
        [6, "Ja", "2A ALO", "504"],
        [7, "Ja", "4D AT", "504"],
        [8, "Ja (Niemundurowi)", "2A AT", "504"]
      ],
      Sr: [
        [1, "Ja", "4D AT", "504"],
        [2, "Ja", "4D AT", "504"],
        [3, "Ja", "5C AT", "504"],
        [5, "Ja", "5A AT", "504"],
        [6, "Ja", "5C AT", "504"],
        [7, "Ja (Niemundurowi)", "2A AT", "504"],
        [8, "Ja", "2A ALO", "504"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "ADzbeńska",
    name: "Aleksandra Dzbeńska",
    role: "Biznes i zarządzanie, Logistyka (Zm, OKiK) • Wychowawca 1B AT",
    days: {
      Pn: [
        [1, "Biz", "1B ALO", "403"],
        [2, "Biz", "2A AT", "403"],
        [3, "Zzw", "1B AT", "403"]
      ],
      Wt: [
        [1, "Biz", "2BC AT", "403"],
        [2, "Biz", "2A ALO", "403"],
        [3, "Log Zm", "2BC AT", "403"]
      ],
      Sr: [
        [4, "OKiK", "1B AT", "403"],
        [5, "Biz", "2B ALO", "403"],
        [6, "Zm", "1B AT", "403"],
        [7, "Biz", "1A ALO", "403"],
        [8, "OKiK", "1B AT", "403"],
        [9, "Log Zm", "2BC AT", "403"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "BDzięgielewska",
    name: "B. Dzięgielewska",
    role: "Geografia, Geografia logistyczna",
    days: {
      Pn: [
        [1, "Geo", "3A ALO", "207"]
      ],
      Wt: [
        [8, "Log Geo", "2BC AT", "102"],
        [10, "Log Geo", "2BC AT", "102"]
      ],
      Sr: [
        [5, "Geo", "1B AT", "108"],
        [7, "Geo", "3A ALO", "500"],
        [8, "Geo", "3A ALO", "500"],
        [9, "Geo", "1B AT", "500"],
        [10, "Geo", "1B AT", "500"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "MFiega",
    name: "M. Fiega",
    role: "Matematyka, Przedmioty logistyczne (PL, PiWZ, Opt)",
    days: {
      Pn: [],
      Wt: [
        [2, "Log Opt", "3B AT", "—"],
        [3, "Mat", "2A ALO", "100"]
      ],
      Sr: [
        [1, "Log PL", "2BC AT", "—"],
        [2, "Log PL", "2BC AT", "—"],
        [3, "Log PL", "2BC AT", "—"],
        [4, "Mat", "2A ALO", "200"],
        [5, "Mat", "2A ALO", "200"],
        [6, "Mat", "2A ALO", "200"],
        [7, "Log Opt", "3B AT", "—"]
      ],
      Czw: [
        [1, "Log PiWZ", "2BC AT", "—"],
        [2, "Log PiWZ", "2BC AT", "—"],
        [3, "Log PL", "2BC AT", "—"],
        [4, "Log Opt", "3B AT", "—"]
      ],
      Pi: [
        [4, "PiWZ", "1B AT", "403"],
        [7, "PiWZ", "1B AT", "403"]
      ]
    }
  },
  {
    code: "MFilipkowski",
    name: "M. Filipkowski",
    role: "Informatyka, Język polski",
    days: {
      Pn: [
        [5, "Inf", "2BC AT", "509"],
        [6, "Inf", "2A ALO", "509"],
        [7, "Jp", "4A ALO", "500"],
        [8, "Jp", "4A ALO", "500"]
      ],
      Wt: [
        [6, "Jp", "4A ALO", "500"],
        [7, "Jp", "4A ALO", "500"],
        [8, "Jp", "4A ALO", "500"]
      ],
      Sr: [
        [5, "Jp", "4A ALO", "500"],
        [6, "Jp", "4A ALO", "500"],
        [9, "Inf", "3A AT", "509"]
      ],
      Czw: [
        [1, "Inf", "3A ALO", "509"],
        [2, "Inf", "2A AT", "509"]
      ],
      Pi: []
    }
  },
  {
    code: "PFilipkowski",
    name: "Piotr Filipkowski",
    role: "Historia • Wychowawca 2A ALO",
    days: {
      Pn: [
        [2, "His", "2A ALO", "102"],
        [3, "His", "3A AT", "C10"],
        [4, "His", "1B AT", "C10"],
        [5, "His", "3B AT", "—"],
        [6, "His", "1A AT", "C10"],
        [7, "His", "2A AT", "102"],
        [9, "His", "2A ALO", "102"],
        [10, "His", "1A ALO", "100"]
      ],
      Wt: [
        [3, "His", "3A ALO", "102"],
        [4, "His", "1A ALO", "C10"],
        [7, "His", "3A AT", "102"]
      ],
      Sr: [
        [1, "Zzw", "2A ALO", "102"],
        [5, "His", "3A ALO", "102"],
        [6, "His", "1B ALO", "C10"]
      ],
      Czw: [
        [1, "His", "1B ALO", "102"],
        [2, "His", "1A ALO", "102"],
        [3, "His", "4B ALO", "—"],
        [5, "His", "1B ALO", "C10"],
        [6, "His", "2A AT", "C10"],
        [8, "His", "1A AT", "100"],
        [9, "His", "4B ALO", "—"]
      ],
      Pi: [
        [2, "His", "1B AT", "100"],
        [3, "His", "3B AT", "—"],
        [4, "His", "2A ALO", "100"]
      ]
    }
  },
  {
    code: "MJankowska",
    name: "M. Jankowska",
    role: "Edukacja obywatelska (EO), Dgwbi",
    days: {
      Pn: [],
      Wt: [
        [3, "EO", "3B AT", "B01"],
        [4, "Dgwbi", "3A AT", "B01"],
        [6, "EO", "2A AT", "B01"]
      ],
      Sr: [
        [4, "EO", "4BC AT", "104"],
        [5, "EO", "3A AT", "104"],
        [6, "EO", "4A AT", "104"]
      ],
      Czw: [
        [4, "EO", "4D AT", "104"],
        [5, "Dgwbi", "3A AT", "104"]
      ],
      Pi: []
    }
  },
  {
    code: "BJasińska",
    name: "B. Jasińska",
    role: "Edukacja obywatelska (EO)",
    days: {
      Pn: [
        [6, "EO", "2B ALO", "104"],
        [7, "EO", "2A ALO", "104"],
        [8, "EO", "2A ALO", "104"]
      ],
      Wt: [],
      Sr: [
        [6, "EO", "3A ALO", "108"],
        [9, "EO", "2B ALO", "507"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "KJaskółka",
    name: "Karol Jaskółka",
    role: "Język polski • Wychowawca 3A AT",
    days: {
      Pn: [
        [1, "Jp", "2B ALO", "505"],
        [2, "Jp", "3A ALO", "505"],
        [3, "Jp", "1A ALO", "505"],
        [4, "Jp", "1A ALO", "505"],
        [5, "Jp", "4C ALO", "505"],
        [6, "Jp", "4B ALO", "505"],
        [7, "Jp", "3B AT", "505"],
        [8, "Jp", "4B ALO", "505"],
        [9, "Jp", "1A ALO", "505"]
      ],
      Wt: [
        [1, "Jp", "3A ALO", "505"],
        [2, "Jp", "2B ALO", "505"],
        [4, "Jp", "2B ALO", "505"],
        [5, "Jp", "2B ALO", "505"],
        [6, "Jp", "4C ALO", "505"],
        [7, "Jp", "2A ALO", "505"],
        [8, "Zzw", "3A AT", "505"],
        [9, "Jp", "1A ALO", "505"]
      ],
      Sr: [
        [1, "Jp", "4B ALO", "505"],
        [2, "Jp", "2A ALO", "505"],
        [3, "Jp", "3A AT", "505"],
        [4, "Jp", "2B ALO", "505"],
        [5, "Jp", "3B AT", "505"],
        [6, "Jp", "3A AT", "505"],
        [7, "Jp", "2A ALO", "505"],
        [8, "Jp", "4C ALO", "505"],
        [9, "Jp", "1A ALO", "505"],
        [10, "Jp", "1A ALO", "505"]
      ],
      Czw: [
        [2, "Jp", "2B ALO", "505"],
        [3, "Jp", "3A ALO", "505"],
        [5, "Jp", "2A ALO", "505"],
        [6, "Jp", "3A ALO", "505"],
        [7, "Jp", "4C ALO", "505"],
        [8, "Jp", "4B ALO", "505"],
        [9, "Jp", "3A ALO", "505"],
        [10, "Jp", "3A AT", "505"]
      ],
      Pi: [
        [1, "Jp", "2A ALO", "505"],
        [2, "Jp (1. Grupa)", "2A ALO", "505"],
        [3, "Jp (1. Grupa)", "2A ALO", "505"],
        [4, "Jp", "4B ALO", "505"],
        [5, "Jp", "3B AT", "505"],
        [6, "Jp", "4B ALO", "505"],
        [7, "Jp", "2B ALO", "505"],
        [8, "Jp", "4B ALO", "505"],
        [9, "Jp", "3A ALO", "505"]
      ]
    }
  },
  {
    code: "KKarpik",
    name: "K. Karpik",
    role: "Wychowanie fizyczne (Wf)",
    days: {
      Pn: [
        [1, "Wf", "1B AT", "H1"],
        [2, "Wf", "1B ALO", "H3"],
        [3, "Wf (Niemundurowy)", "1A AT", "H3"],
        [4, "Wf", "3B AT", "H3"],
        [5, "Wf", "3A AT", "H3"],
        [6, "Wf (Niemundurowi)", "4BC AT", "H3"],
        [7, "Wf (Niemundurowi)", "2BC AT", "H3"]
      ],
      Wt: [
        [3, "Wf", "3A AT", "H3"],
        [4, "Wf (Niemundurowy)", "1A AT", "H3"],
        [5, "Wf", "1A ALO", "H3"],
        [6, "Wf (Niemundurowi)", "4BC AT", "H3"],
        [7, "Wf", "1A ALO", "H1"]
      ],
      Sr: [
        [1, "Wf", "1B ALO", "H1"],
        [2, "Wf", "1B ALO", "H1"],
        [3, "Wf", "2A AT", "H2"],
        [4, "Wf", "1A ALO", "H1"]
      ],
      Czw: [
        [1, "Wf", "3A AT", "H3"],
        [3, "Wf", "2A AT", "H3"],
        [4, "Wf (Niemundurowy)", "1A AT", "H3"],
        [5, "Wf", "1B AT", "H3"]
      ],
      Pi: [
        [2, "Wf", "3B AT", "H1"],
        [3, "Wf (Niemundurowi)", "4BC AT", "H2"],
        [4, "Wf", "3B AT", "H2"],
        [5, "Wf (Niemundurowi)", "2BC AT", "H2"],
        [6, "Wf", "1B AT", "H2"]
      ]
    }
  },
  {
    code: "AKarwowska",
    name: "Anna Karwowska",
    role: "Język polski, Historia • Wychowawca 5A AT",
    days: {
      Pn: [
        [1, "Jp", "2BC AT", "400"],
        [2, "Jp", "1B AT", "400"],
        [3, "Jp", "5C AT", "400"],
        [4, "Jp", "5A AT", "400"],
        [7, "Jp", "5A AT", "400"],
        [8, "Jp", "5B AT", "400"],
        [9, "Zzw", "5A AT", "400"],
        [10, "Jp", "5B AT", "400"]
      ],
      Wt: [
        [1, "Jp", "2A AT", "400"],
        [2, "Jp", "1A AT", "400"],
        [3, "Jp", "1B AT", "400"],
        [5, "His", "5A AT", "400"],
        [6, "Jp", "5B AT", "400"]
      ],
      Sr: [
        [1, "Jp", "5C AT", "400"],
        [2, "Jp", "5C AT", "400"],
        [3, "His", "5A AT", "400"],
        [5, "Jp", "1A AT", "400"],
        [7, "Jp", "5C AT", "400"]
      ],
      Czw: [
        [1, "Jp", "2A AT", "400"],
        [4, "Jp", "2BC AT", "400"],
        [5, "Jp", "1A AT", "400"],
        [8, "Jp", "1B AT", "400"],
        [9, "Jp", "1B AT", "400"]
      ],
      Pi: [
        [1, "Jp", "5A AT", "400"],
        [2, "Jp", "1A AT", "400"],
        [3, "Jp", "2BC AT", "400"],
        [4, "Jp", "5B AT", "400"],
        [5, "Jp", "5A AT", "400"],
        [6, "Jp", "2A AT", "400"]
      ]
    }
  },
  {
    code: "PKodzis",
    name: "P. Kodzis",
    role: "Przedmioty sieciowe i IT (Lsk, Miklsk, Inf, inf roz)",
    days: {
      Pn: [
        [1, "Inf Lsk", "2A AT", "608"],
        [2, "Inf", "2B ALO", "608"],
        [3, "Inf Miklsk", "2A AT", "608"],
        [4, "Miklsk", "4BC AT", "608"],
        [8, "Inf", "1B AT", "608"],
        [9, "Inf Lsk", "2A AT", "608"],
        [10, "Inf Lsk", "2BC AT", "608"]
      ],
      Wt: [
        [4, "Inf", "1B ALO", "509"],
        [9, "Miklsk", "4A AT", "608"],
        [10, "Miklsk", "4A AT", "608"]
      ],
      Sr: [
        [1, "Inf Lsk", "2BC AT", "608"],
        [2, "Inf Lsk", "2BC AT", "608"],
        [3, "Inf Lsk", "2BC AT", "608"],
        [9, "Miklsk", "4D AT", "608"],
        [10, "Miklsk", "3A AT", "608"]
      ],
      Czw: [
        [6, "Inf", "3B AT", "509"],
        [7, "Inf Miklsk", "2A AT", "608"],
        [8, "Inf Lsk", "2A AT", "608"],
        [9, "Miklsk", "4D AT", "600"],
        [10, "Inf", "1A AT", "509"]
      ],
      Pi: [
        [4, "Inf Lsk", "2A AT", "608"],
        [5, "Inf", "1A ALO", "608"],
        [6, "Miklsk", "3A AT", "608"],
        [7, "Miklsk", "4BC AT", "608"],
        [8, "Inf Miklsk", "2BC AT", "608"],
        [9, "Inf Miklsk", "2BC AT", "608"],
        [10, "inf roz", "1B AT", "608"]
      ]
    }
  },
  {
    code: "RKowalczyk",
    name: "R. Kowalczyk",
    role: "Wychowanie fizyczne (Wf)",
    days: {
      Pn: [
        [2, "Wf", "5C AT", "H1"],
        [3, "Wf", "4A AT", "H1"],
        [4, "Wf", "5B AT", "H1"],
        [6, "Wf (Mundorowi)", "4BC AT", "H1"],
        [7, "Wf (Mundorowi)", "2BC AT", "H1"],
        [8, "Wf", "5A AT", "H1"]
      ],
      Wt: [
        [1, "Wf", "4D AT", "H1"],
        [2, "Wf", "5C AT", "H1"],
        [4, "Wf (Mundurowy)", "1A AT", "H1"],
        [5, "Wf", "5B AT", "H1"],
        [6, "Wf (Mundorowi)", "4BC AT", "H1"]
      ],
      Sr: [
        [3, "Wf", "2A ALO", "H1"],
        [4, "Wf", "5C AT", "H2"],
        [5, "Wf", "5B AT", "H1"],
        [6, "Wf", "4D AT", "H1"],
        [7, "Wf", "5A AT", "H1"]
      ],
      Czw: [
        [2, "Wf", "4D AT", "H2"],
        [3, "Wf (Mundurowy)", "1A AT", "H2"],
        [4, "Wf (Mundurowy)", "1A AT", "H2"]
      ],
      Pi: [
        [3, "Wf (Mundorowi)", "4BC AT", "H3"],
        [4, "Wf", "5A AT", "H1"],
        [5, "Wf (Mundorowi)", "2BC AT", "H3"],
        [6, "Wf", "4A AT", "H3"],
        [7, "Wf", "2A ALO", "H3"],
        [8, "Wf", "4A AT", "H3"]
      ]
    }
  },
  {
    code: "EKownacka",
    name: "Emilia Kownacka",
    role: "Język angielski (Ja, JaZ) • Wychowawca 1A AT",
    days: {
      Pn: [
        [7, "Ja", "1A ALO", "C10"],
        [8, "JaZ", "3A AT", "C10"],
        [9, "Ja", "1B AT", "C10"]
      ],
      Wt: [
        [1, "Ja", "1A AT", "C10"],
        [2, "Ja", "1A ALO", "C10"],
        [3, "Ja", "1A AT", "C10"],
        [4, "Ja", "1B AT", "507"],
        [5, "JaZ", "4A AT", "507"],
        [6, "Ja", "1B ALO", "C10"],
        [7, "JaZ", "2A AT", "C10"],
        [8, "JaZ", "4D AT", "C10"],
        [9, "Ja", "1B ALO", "C10"],
        [10, "JaZ", "1B AT", "C10"]
      ],
      Sr: [],
      Czw: [
        [1, "JaZ", "3B AT", "C10"],
        [2, "Ja", "1B ALO", "C10"],
        [3, "JaZ", "4BC AT", "C10"],
        [4, "Ja", "1A ALO", "C10"]
      ],
      Pi: [
        [1, "JaZ", "1A AT", "C10"],
        [2, "Ja", "1B ALO", "C10"],
        [3, "Ja", "1B ALO", "C10"],
        [5, "Ja", "1B AT", "C06"],
        [6, "Ja", "1A AT", "C06"],
        [7, "JaZ", "2BC AT", "C10"],
        [8, "Zzw", "1A AT", "C10"]
      ]
    }
  },
  {
    code: "KKrzemiński",
    name: "K. Krzemiński",
    role: "Przedmioty mechaniczne (Ptikm)",
    days: {
      Pn: [],
      Wt: [
        [7, "Mech Ptikm", "3B AT", "C03"],
        [8, "Mech Ptikm", "3B AT", "C03"]
      ],
      Sr: [],
      Czw: [
        [7, "Mech Ptikm", "2BC AT", "C03"],
        [8, "Mech Ptikm", "2BC AT", "C03"]
      ],
      Pi: []
    }
  },
  {
    code: "KLisek",
    name: "K. Lisek",
    role: "Zajęcia z pomocy psychologiczno-pedagogicznej / Zzpd",
    days: {
      Pn: [],
      Wt: [
        [4, "Zzpd", "2A ALO", "—"]
      ],
      Sr: [],
      Czw: [
        [1, "Zzpd", "1A ALO", "—"]
      ],
      Pi: []
    }
  },
  {
    code: "ALutrzykowski",
    name: "Adrian Lutrzykowski",
    role: "Religia, Historia • Wychowawca 2B ALO",
    days: {
      Pn: [
        [5, "Rel", "4A AT", "AW"],
        [5, "Rel", "4BC AT", "AW"],
        [5, "Rel", "4D AT", "AW"],
        [6, "Rel", "1A ALO", "AW"],
        [6, "Rel", "1B ALO", "AW"],
        [10, "His", "2B ALO", "NA"]
      ],
      Wt: [
        [4, "Rel", "3A ALO", "AW"],
        [5, "Rel", "1A AT", "AW"],
        [5, "Rel", "1B AT", "AW"],
        [6, "Zzw", "2B ALO", "—"],
        [7, "Rel", "4B ALO", "AW"],
        [7, "Rel", "4C ALO", "AW"],
        [9, "Rel", "2A ALO", "AW"],
        [9, "Rel", "2B ALO", "AW"]
      ],
      Sr: [
        [4, "Rel", "2A AT", "AW"],
        [4, "Rel", "2BC AT", "AW"],
        [10, "His", "2B ALO", "NA"]
      ],
      Czw: [
        [5, "Rel", "5A AT", "NA"],
        [5, "Rel", "5B AT", "NA"],
        [7, "Rel", "3A AT", "AW"],
        [7, "Rel", "3B AT", "AW"],
        [8, "His", "2B ALO", "NA"]
      ],
      Pi: []
    }
  },
  {
    code: "AMakowski",
    name: "A. Makowski",
    role: "Przedmioty mechaniczne (Uism, Pih, Ppih)",
    days: {
      Pn: [],
      Wt: [
        [2, "Mech Uism", "3B AT", "C08"],
        [3, "Mech Uism", "2BC AT", "C08"],
        [4, "Mech Uism", "3B AT", "C08"]
      ],
      Sr: [
        [7, "Mech Ppih", "3B AT", "C08"],
        [8, "Mech Ppih", "3B AT", "C08"],
        [9, "Mech Uism", "2BC AT", "C08"],
        [10, "Mech Pih", "2BC AT", "C08"]
      ],
      Czw: [
        [1, "Mech Uism", "2BC AT", "C08"],
        [2, "Mech Pih", "2BC AT", "C08"],
        [3, "Mech Pih", "2BC AT", "C08"],
        [4, "Mech Ppih", "3B AT", "C08"]
      ],
      Pi: []
    }
  },
  {
    code: "ŻMucharska",
    name: "Ż. Mucharska",
    role: "Język angielski",
    days: {
      Pn: [
        [7, "Ja", "4A AT", "C06"],
        [8, "Ja", "4A AT", "C06"]
      ],
      Wt: [],
      Sr: [
        [1, "Ja", "2B ALO", "C06"],
        [2, "Ja", "2B ALO", "C10"],
        [3, "Ja", "2B ALO", "C10"]
      ],
      Czw: [
        [6, "Ja", "2B ALO", "500"],
        [7, "Ja", "2B ALO", "C06"],
        [8, "Ja", "4A AT", "500"]
      ],
      Pi: []
    }
  },
  {
    code: "MMuzyk",
    name: "M. Muzyk",
    role: "Bazy danych (Sbd, Pbd)",
    days: {
      Pn: [],
      Wt: [],
      Sr: [],
      Czw: [
        [4, "Sbd", "4A AT", "608"],
        [6, "Sbd", "5A AT", "608"],
        [6, "Sbd", "5B AT", "608"],
        [7, "Sbd", "4D AT", "509"],
        [8, "Sbd", "3A AT", "509"],
        [9, "Sbd", "5C AT", "509"]
      ],
      Pi: [
        [2, "Sbd", "5C AT", "606"],
        [3, "Sbd", "5A AT", "606"],
        [3, "Sbd", "5B AT", "606"],
        [4, "Sbd", "4BC AT", "606"],
        [5, "Sbd", "3A AT", "606"],
        [6, "Sbd", "4BC AT", "509"],
        [7, "Sbd", "4A AT", "509"],
        [8, "Pbd", "3A AT", "606"],
        [9, "Pbd", "3A AT", "606"],
        [10, "Sbd", "4D AT", "606"]
      ]
    }
  },
  {
    code: "BNarewska",
    name: "B. Narewska",
    role: "Chemia (Pracownia Lab5)",
    days: {
      Pn: [],
      Wt: [],
      Sr: [
        [5, "Chem", "1A ALO", "Lab5"],
        [6, "Chem", "1A AT", "Lab5"],
        [7, "Chem", "1B ALO", "Lab5"]
      ],
      Czw: [
        [5, "Chem", "2B ALO", "Lab5"],
        [6, "Chem", "2A ALO", "Lab5"],
        [7, "Chem", "1B AT", "Lab5"]
      ],
      Pi: [
        [4, "Chem", "2BC AT", "Lab5"],
        [5, "Chem", "2B ALO", "Lab5"],
        [6, "Chem", "2A ALO", "Lab5"],
        [7, "Chem", "2A AT", "Lab5"]
      ]
    }
  },
  {
    code: "JNarewski",
    name: "J. Narewski",
    role: "Wychowanie fizyczne (Wf)",
    days: {
      Pn: [
        [9, "Wf", "4B ALO", "H2"],
        [10, "Wf", "4B ALO", "H2"]
      ],
      Wt: [
        [1, "Wf", "4C ALO", "H2"],
        [2, "Wf", "3A ALO", "H2"],
        [3, "Wf", "4A ALO", "H2"]
      ],
      Sr: [],
      Czw: [
        [5, "Wf", "3A ALO", "H1"],
        [6, "Wf", "4C ALO", "H1"],
        [7, "Wf", "4A ALO", "H1"],
        [8, "Wf", "4A ALO", "H1"]
      ],
      Pi: [
        [6, "Wf", "4C ALO", "H1"],
        [7, "Wf", "4B ALO", "H1"],
        [8, "Wf", "3A ALO", "H1"]
      ]
    }
  },
  {
    code: "PNiecikowska",
    name: "P. Niecikowska",
    role: "Język angielski",
    days: {
      Pn: [],
      Wt: [
        [7, "Ja (1. Grupa)", "2BC AT", "C06"],
        [8, "Ja (1. Grupa)", "4BC AT", "C06"],
        [9, "Ja (1. Grupa)", "2BC AT", "507"],
        [10, "Ja (1. Grupa)", "4BC AT", "C06"]
      ],
      Sr: [
        [3, "Ja", "3B AT", "C06"],
        [4, "Ja", "3B AT", "507"],
        [5, "Ja (1. Grupa)", "4BC AT", "C06"],
        [7, "Ja (Mundorowi)", "2A AT", "104"],
        [8, "Ja (Mundorowi)", "2A AT", "502"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "MPawłowska",
    name: "M. Pawłowska",
    role: "Język angielski",
    days: {
      Pn: [],
      Wt: [
        [6, "Ja", "3A ALO", "507"],
        [7, "Ja", "3A ALO", "507"],
        [8, "Ja", "3A ALO", "507"],
        [9, "Ja", "3A ALO", "C06"],
        [10, "Ja", "3A ALO", "507"]
      ],
      Sr: [],
      Czw: [
        [7, "Ja", "3A ALO", "504"]
      ],
      Pi: []
    }
  },
  {
    code: "EPiotrowska",
    name: "E. Piotrowska",
    role: "Przedmioty mechaniczne (PEiE, EiE, TiKM)",
    days: {
      Pn: [],
      Wt: [
        [5, "Mech PEiE", "3B AT", "C09"],
        [6, "Mech PEiE", "3B AT", "C09"],
        [8, "Mech PEiE", "2BC AT", "C09"]
      ],
      Sr: [
        [1, "Mech EiE", "2BC AT", "C09"],
        [2, "Mech EiE", "2BC AT", "C09"],
        [3, "Mech PEiE", "2BC AT", "C09"]
      ],
      Czw: [
        [1, "Mech PEiE", "1A AT", "C09"],
        [2, "Mech PEiE", "1A AT", "C09"]
      ],
      Pi: [
        [8, "Mech EiE", "2BC AT", "C09"],
        [9, "Mech TiKM", "2BC AT", "C09"],
        [10, "Mech TiKM", "2BC AT", "C09"]
      ]
    }
  },
  {
    code: "APiotrowski",
    name: "Andrzej Piotrowski",
    role: "Przedmioty programistyczne (PPAI, PPIO, Pad, Pam) • Wychowawca 4D AT",
    days: {
      Pn: [
        [1, "Prog PPAD", "3B AT", "—"],
        [3, "Prog PPAI", "2A AT", "606"],
        [9, "Prog Pio", "2A AT", "—"],
        [10, "Prog PPAI", "3B AT", "606"]
      ],
      Wt: [
        [2, "Prog Pam", "3B AT", "—"],
        [3, "Zzw", "4D AT", "606"],
        [4, "Prog PPAI", "3B AT", "606"],
        [5, "Prog Pad", "3B AT", "606"],
        [9, "Prog PPIO", "2A AT", "606"]
      ],
      Sr: [
        [9, "Prog PPAI", "1A AT", "606"],
        [10, "Prog PPIO", "1A AT", "606"]
      ],
      Czw: [
        [4, "Prog PPAI", "3B AT", "606"],
        [6, "Prog PPIO", "1A AT", "606"],
        [7, "Prog Pad", "2A AT", "606"],
        [8, "Prog Pza1", "3B AT", "—"],
        [9, "Prog PPAI", "2A AT", "606"],
        [10, "Prog PPAI", "2A AT", "606"]
      ],
      Pi: [
        [1, "Prog PPAW", "3B AT", "—"],
        [3, "Prog Pio", "2A AT", "—"],
        [4, "Prog PPAI", "2A AT", "509"],
        [5, "Prog PPAI", "1A AT", "509"],
        [9, "Prog PPAM", "3B AT", "—"]
      ]
    }
  },
  {
    code: "ŁPolkowski",
    name: "Łukasz Polkowski",
    role: "Przedmioty IT (Pbd, Aso, Eutk, Utk, Wiai, Pai) • Wychowawca 5C AT",
    days: {
      Pn: [
        [1, "Pbd", "5C AT", "600"],
        [2, "Pbd", "5A AT", "600"],
        [3, "Pbd", "5A AT", "600"],
        [4, "Pbd", "4A AT", "600"],
        [5, "Pai", "5C AT", "600"],
        [6, "Inf Utk", "2A AT", "600"],
        [7, "Inf Eutk", "1A AT", "600"],
        [8, "Inf Utk", "1A AT", "600"],
        [9, "Inf Aso", "2BC AT", "600"],
        [10, "Inf Utk", "1A AT", "600"]
      ],
      Wt: [
        [1, "Pbd", "5A AT", "600"],
        [2, "Pbd", "5B AT", "600"],
        [3, "Inf Aso", "2BC AT", "600"],
        [4, "Wiai", "5C AT", "600"],
        [5, "Wiai", "5C AT", "600"],
        [6, "Wiai", "5C AT", "600"],
        [7, "Wiai", "5C AT", "600"],
        [8, "Inf Eutk", "2BC AT", "600"],
        [9, "Pai", "5C AT", "600"],
        [10, "Pai", "5C AT", "600"]
      ],
      Sr: [
        [1, "Inf Aso", "2A AT", "600"],
        [2, "Inf Eutk", "2A AT", "600"],
        [4, "Pbd", "4D AT", "600"],
        [5, "Inf Aso", "2A AT", "600"],
        [6, "Pbd", "5B AT", "600"],
        [7, "Inf Aso", "2BC AT", "600"],
        [8, "Pbd", "4BC AT", "600"],
        [9, "Pbd", "5B AT", "600"],
        [10, "Pbd", "5B AT", "600"]
      ],
      Czw: [
        [1, "Pbd", "5C AT", "600"],
        [2, "Pbd", "5C AT", "600"],
        [3, "Pbd", "5C AT", "600"],
        [4, "Pai", "5C AT", "600"],
        [5, "Pbd", "4BC AT", "600"],
        [6, "Inf Aso", "1A AT", "600"],
        [7, "Inf Utk", "1A AT", "600"],
        [8, "Pbd", "4D AT", "600"]
      ],
      Pi: [
        [1, "Pbd", "4A AT", "600"],
        [2, "Pbd", "5A AT", "600"],
        [3, "Inf Aso", "2A AT", "600"],
        [4, "Zzw", "5C AT", "600"],
        [5, "Inf Aso", "1A AT", "600"]
      ]
    }
  },
  {
    code: "EPowichrowska",
    name: "Ewa Powichrowska",
    role: "Matematyka, Fizyka • Wychowawca 1B ALO",
    days: {
      Pn: [],
      Wt: [
        [5, "Mat", "4A ALO", "200"],
        [6, "Mat", "1B AT", "200"],
        [7, "Mat", "1B AT", "200"],
        [8, "Mat", "1B ALO", "200"],
        [9, "Mat", "1A AT", "200"],
        [10, "Fiz", "1B ALO", "502"]
      ],
      Sr: [],
      Czw: [
        [5, "Mat", "4A ALO", "200"],
        [6, "Mat", "4A ALO", "200"],
        [7, "Mat", "1B ALO", "200"],
        [8, "Zzw", "1B ALO", "200"],
        [9, "Mat", "1A AT", "200"],
        [10, "Mat", "3A ALO", "200"]
      ],
      Pi: [
        [5, "Mat", "1B ALO", "200"],
        [6, "Mat", "3A ALO", "200"],
        [7, "Mat", "1A AT", "200"],
        [8, "Mat", "1B AT", "100"],
        [9, "Mat", "4A ALO", "200"],
        [10, "Mat", "3A ALO", "200"]
      ]
    }
  },
  {
    code: "MRadlińska",
    name: "M. Radlińska",
    role: "Matematyka",
    days: {
      Pn: [
        [5, "Mat", "2B ALO", "100"],
        [6, "Mat", "3B AT", "100"],
        [7, "Mat", "2B ALO", "100"],
        [8, "Mat", "3B AT", "100"]
      ],
      Wt: [
        [5, "Mat", "4BC AT", "100"],
        [6, "Mat", "3A AT", "100"],
        [7, "Mat", "4BC AT", "100"]
      ],
      Sr: [
        [1, "Mat", "4A AT", "100"],
        [2, "Mat", "4A AT", "100"],
        [3, "Mat", "4A AT", "100"],
        [4, "Mat", "3A AT", "100"],
        [6, "Mat", "2B ALO", "100"],
        [7, "Mat", "4BC AT", "100"],
        [8, "Mat", "2B ALO", "100"]
      ],
      Czw: [
        [5, "Mat", "3B AT", "100"],
        [6, "Mat", "3A AT", "100"],
        [7, "Mat", "4A AT", "100"]
      ],
      Pi: [
        [5, "Mat", "4BC AT", "100"],
        [6, "Mat", "3B AT", "100"],
        [7, "Mat", "3A AT", "100"]
      ]
    }
  },
  {
    code: "MRosińska",
    name: "M. Rosińska",
    role: "Język polski",
    days: {
      Pn: [
        [3, "Jp", "1B ALO", "108"],
        [4, "Jp", "1B ALO", "108"]
      ],
      Wt: [
        [5, "Jp", "1B ALO", "108"]
      ],
      Sr: [],
      Czw: [
        [3, "Jp", "1B ALO", "108"],
        [4, "Jp", "1B ALO", "108"]
      ],
      Pi: [
        [4, "Jp", "1B ALO", "108"]
      ]
    }
  },
  {
    code: "MiSakowski",
    name: "Mi. Sakowski",
    role: "Bezpieczeństwo wewnętrzne (Bw)",
    days: {
      Pn: [
        [3, "Bw", "2A ALO", "AW"],
        [4, "Bw", "3A ALO", "NA"],
        [5, "Bw", "1A AT", "NA"]
      ],
      Wt: [
        [3, "Bw", "4BC AT", "AW"],
        [4, "Bw", "2A AT", "H2"],
        [5, "Bw", "3A AT", "NA"],
        [6, "Bw", "4A AT", "AW"]
      ],
      Sr: [
        [3, "Bw", "1B AT", "AW"],
        [4, "Bw", "1B ALO", "NA"],
        [5, "Bw", "2BC AT", "AW"]
      ],
      Czw: [
        [9, "Bw (Mundorowi)", "3B AT", "C07"]
      ],
      Pi: []
    }
  },
  {
    code: "ESaldat",
    name: "E. Saldat",
    role: "Geografia",
    days: {
      Pn: [],
      Wt: [
        [7, "Geo", "2B ALO", "207"],
        [8, "Geo", "2B ALO", "207"]
      ],
      Sr: [
        [1, "Log Geo", "3B AT", "207"],
        [2, "Log Geo", "3B AT", "207"],
        [3, "Geo", "1B ALO", "207"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "MSalomońska",
    name: "M. Salomońska",
    role: "Przedmioty logistyczne (PZ, PiWZ, Drpt)",
    days: {
      Pn: [
        [6, "PZ", "1B AT", "200"],
        [7, "PZ", "1B AT", "200"],
        [9, "Log PZ", "2BC AT", "200"],
        [10, "Log PZ", "2BC AT", "200"]
      ],
      Wt: [],
      Sr: [
        [7, "Log PZ", "2BC AT", "200"],
        [8, "Log PiWZ", "3B AT", "200"],
        [9, "Log PiWZ", "3B AT", "200"],
        [10, "Log Drpt", "3B AT", "—"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "LSamluk",
    name: "L. Samluk",
    role: "Informatyka rozszerzona (inf roz)",
    days: {
      Pn: [],
      Wt: [],
      Sr: [],
      Czw: [
        [2, "inf roz", "3B AT", "308"],
        [3, "inf roz", "3A AT", "308"],
        [4, "inf roz", "2A AT", "308"]
      ],
      Pi: [
        [9, "Inf/Prog inf roz", "1A AT", "509"],
        [10, "Inf inf roz", "2BC AT", "509"]
      ]
    }
  },
  {
    code: "ASkołozdrzy",
    name: "A. Skołozdrzy",
    role: "Bezpieczeństwo wewnętrzne (Bw)",
    days: {
      Pn: [
        [4, "Bw", "2A ALO", "AW"]
      ],
      Wt: [],
      Sr: [],
      Czw: [
        [3, "Bw", "2B ALO", "AW"],
        [4, "Bw", "1B AT", "AW"],
        [6, "Bw", "1A ALO", "AW"]
      ],
      Pi: []
    }
  },
  {
    code: "ESobotka",
    name: "Ewelina Sobotka",
    role: "Język angielski • Wychowawca 4B ALO",
    days: {
      Pn: [
        [2, "Ja", "4A ALO", "502"],
        [4, "Ja", "4A ALO", "502"],
        [5, "Ja", "4A ALO", "502"],
        [6, "Ja", "4A ALO", "502"],
        [7, "Ja", "5B AT", "502"]
      ],
      Wt: [
        [1, "Ja", "3A AT", "502"],
        [2, "Ja", "4C ALO", "502"],
        [3, "Ja", "4C ALO", "502"],
        [4, "Ja", "4C ALO", "502"],
        [5, "Ja", "4B ALO", "502"],
        [6, "Zzw", "4B ALO", "502"],
        [7, "Ja (2. Grupa)", "2BC AT", "104"],
        [8, "Ja (2. Grupa)", "4BC AT", "104"],
        [9, "Ja (2. Grupa)", "2BC AT", "502"],
        [10, "Ja (2. Grupa)", "4BC AT", "104"]
      ],
      Sr: [
        [1, "Ja", "4C ALO", "502"],
        [2, "Ja", "4C ALO", "502"],
        [3, "Ja", "5B AT", "502"],
        [4, "Ja", "4B ALO", "C06"],
        [5, "Ja (2. Grupa)", "4BC AT", "502"],
        [6, "Ja", "4C ALO", "502"],
        [7, "Ja", "3A AT", "502"]
      ],
      Czw: [
        [2, "Ja", "4B ALO", "502"],
        [3, "Ja", "4A ALO", "502"],
        [4, "Ja", "4A ALO", "502"],
        [5, "Ja", "4B ALO", "502"],
        [7, "Ja", "4B ALO", "502"]
      ],
      Pi: [
        [1, "Ja", "5B AT", "502"],
        [2, "Ja (2. Grupa)", "2A ALO", "502"],
        [3, "Ja (2. Grupa)", "2A ALO", "502"],
        [5, "Ja", "4B ALO", "502"]
      ]
    }
  },
  {
    code: "ASzulcW",
    name: "Anna Szulc-Wójcicka",
    role: "Język hiszpański (Jh) • Wychowawca 2A AT",
    days: {
      Pn: [
        [1, "Jh", "1A ALO", "306"],
        [2, "Jh", "3B AT", "306"],
        [3, "Jh", "4C ALO", "306"],
        [4, "Jh", "1A AT", "306"],
        [5, "Jh", "1B ALO", "306"],
        [6, "Jh", "3A AT", "306"],
        [7, "Jh (2. Grupa)", "4BC AT", "306"],
        [8, "Jh", "2A AT", "306"],
        [9, "Jh", "5B AT", "306"],
        [10, "Jh (2. Grupa)", "5A AT", "306"]
      ],
      Wt: [
        [1, "Jh (2. Grupa)", "5C AT", "306"],
        [2, "Jh (2. Grupa)", "4D AT", "306"],
        [3, "Zzw", "2A AT", "306"],
        [4, "Jh", "4A ALO", "306"],
        [5, "Jh", "3A ALO", "306"],
        [6, "Jh", "1A AT", "306"],
        [7, "Jh", "5B AT", "306"],
        [8, "Jh", "2A ALO", "306"]
      ],
      Sr: [
        [3, "Jh", "3A ALO", "306"],
        [4, "Jh", "4A ALO", "306"],
        [5, "Jh", "1B ALO", "306"],
        [6, "Jh (2. Grupa)", "5A AT", "306"],
        [7, "Jh", "2B ALO", "306"]
      ],
      Czw: [
        [1, "Jh", "4B ALO", "306"],
        [2, "Jh", "2A ALO", "306"],
        [3, "Jh", "1A ALO", "306"],
        [4, "Jh", "4B ALO", "306"],
        [5, "Jh", "4C ALO", "306"],
        [6, "Jh", "1B AT", "306"],
        [7, "Jh (2. Grupa)", "5C AT", "306"]
      ],
      Pi: [
        [1, "Jh (2. Grupa)", "2BC AT", "306"],
        [2, "Jh (2. Grupa)", "2BC AT", "306"],
        [3, "Jh", "1B AT", "306"],
        [4, "Jh (2. Grupa)", "4A AT", "306"],
        [5, "Jh", "2A AT", "306"],
        [6, "Jh", "2B ALO", "306"]
      ]
    }
  },
  {
    code: "ATchórzewska",
    name: "Agnieszka Tchórzewska",
    role: "Geografia • Wychowawca 5B AT",
    days: {
      Pn: [
        [4, "Geo", "4C ALO", "207"],
        [5, "Geo", "2A ALO", "207"],
        [6, "Geo", "4D AT", "207"],
        [7, "Geo", "4B ALO", "207"],
        [8, "Geo", "1A ALO", "207"],
        [9, "Geo", "3A AT", "207"],
        [10, "Geo", "2A AT", "207"]
      ],
      Wt: [
        [1, "Geo", "2A ALO", "207"],
        [2, "Geo", "2BC AT", "207"],
        [3, "Geo", "1A ALO", "207"]
      ],
      Sr: [
        [5, "Geo", "4B ALO", "207"],
        [6, "Geo", "1A ALO", "207"],
        [7, "Geo", "1A AT", "207"],
        [8, "Zzw", "5B AT", "207"],
        [9, "Geo", "4C ALO", "207"],
        [10, "Geo", "4A AT", "207"]
      ],
      Czw: [
        [1, "Geo", "2A ALO", "207"],
        [3, "Geo", "3B AT", "207"],
        [4, "Geo", "4BC AT", "207"]
      ],
      Pi: []
    }
  },
  {
    code: "ATrepanowska",
    name: "Angelika Trepanowska",
    role: "Matematyka, Chemia, Fizyka • Wychowawca 1A ALO",
    days: {
      Pn: [
        [4, "Mat", "2A AT", "102"],
        [5, "Zzw", "1A ALO", "102"],
        [6, "Mat", "2BC AT", "102"],
        [9, "Mat", "4D AT", "100"],
        [10, "Mat", "4D AT", "102"]
      ],
      Wt: [
        [1, "Fiz", "1A ALO", "102"],
        [2, "Chem", "3A AT", "Lab6"],
        [4, "Mat", "4D AT", "102"],
        [5, "Mat", "2BC AT", "102"],
        [6, "Mat", "1A ALO", "B03"]
      ],
      Sr: [
        [2, "Mat", "4B ALO", "102"],
        [3, "Mat", "4B ALO", "102"],
        [4, "Mat", "4C ALO", "102"],
        [5, "Chem", "4A AT", "Lab6"],
        [6, "Mat", "2A AT", "102"],
        [7, "Mat", "4C ALO", "102"],
        [8, "Mat", "4D AT", "102"]
      ],
      Czw: [
        [3, "Mat", "4C ALO", "102"],
        [4, "Chem", "3A ALO", "Lab6"],
        [5, "Mat", "1A ALO", "102"],
        [6, "Mat", "4B ALO", "102"]
      ],
      Pi: [
        [1, "Mat", "2A AT", "102"],
        [2, "Chem", "4BC AT", "Lab6"],
        [3, "Mat", "4B ALO", "102"],
        [4, "Mat", "1A ALO", "102"],
        [5, "Mat", "4C ALO", "102"],
        [6, "Mat", "2BC AT", "102"],
        [7, "Chem", "3B AT", "Lab6"],
        [8, "Chem", "4D AT", "Lab6"]
      ]
    }
  },
  {
    code: "BWiśniewska",
    name: "B. Wiśniewska",
    role: "Biologia, Edukacja zdrowotna (EZ)",
    days: {
      Pn: [
        [2, "EZ", "1A ALO", "—"],
        [3, "EZ", "2B ALO", "—"],
        [4, "Bio", "2B ALO", "B04"],
        [5, "EZ", "1B AT", "—"],
        [7, "Bio", "1B ALO", "B04"]
      ],
      Wt: [
        [3, "Bio", "2B ALO", "B04"],
        [4, "EZ", "2BC AT", "—"],
        [5, "Bio", "2A AT", "B04"]
      ],
      Sr: [
        [4, "Bio", "4A AT", "B04"]
      ],
      Czw: [
        [2, "Bio", "3A ALO", "B04"],
        [3, "Bio", "1B AT", "B04"],
        [4, "EZ", "2A ALO", "—"],
        [5, "Bio", "2BC AT", "B04"],
        [6, "EZ", "1B ALO", "—"],
        [7, "Bio", "2A ALO", "B04"]
      ],
      Pi: [
        [2, "EZ", "2A AT", "—"],
        [3, "Bio", "1A AT", "B04"],
        [4, "EZ", "1A AT", "—"],
        [5, "Bio", "2A ALO", "B04"],
        [6, "Bio", "1A ALO", "B04"]
      ]
    }
  },
  {
    code: "AZambrzycka",
    name: "A. Zambrzycka",
    role: "Filozofia (Fil)",
    days: {
      Pn: [],
      Wt: [
        [7, "Fil", "1B ALO", "B04"],
        [8, "Fil", "1A AT", "B03"]
      ],
      Sr: [
        [7, "Fil", "1B AT", "B04"],
        [8, "Fil", "1A ALO", "B04"]
      ],
      Czw: [],
      Pi: []
    }
  },
  {
    code: "DZawojski",
    name: "D. Zawojski",
    role: "Bezpieczeństwo wewnętrzne (Bw)",
    days: {
      Pn: [],
      Wt: [],
      Sr: [],
      Czw: [
        [4, "Bw", "2B ALO", "H1"],
        [5, "Bw", "2A AT", "AW"],
        [6, "Bw", "2BC AT", "H2"],
        [8, "Bw", "3A ALO", "AW"],
        [9, "Bw", "3A AT", "AW"],
        [10, "Bw (Mundorowi)", "3B AT", "AW"]
      ],
      Pi: []
    }
  },
  {
    code: "AZwierciadłowski",
    name: "A. Zwierciadłowski",
    role: "Wychowanie fizyczne (Wf)",
    days: {
      Pn: [
        [9, "Wf", "2B ALO", "H1"]
      ],
      Wt: [],
      Sr: [],
      Czw: [
        [9, "Wf", "2B ALO", "H1"]
      ],
      Pi: []
    }
  },
  {
    code: "EŻebrowski",
    name: "Ernest Żebrowski",
    role: "Przedmioty programistyczne (Pai, Wiai) • Wychowawca 3A ALO i 4A ALO",
    days: {
      Pn: [
        [1, "Pai", "4A AT", "603"],
        [2, "Pai", "4A AT", "603"],
        [3, "Zzw", "3A ALO", "603"],
        [3, "Zzw", "4A ALO", "603"],
        [4, "Pai", "3A AT", "603"],
        [5, "Wiai", "5A AT", "603"],
        [5, "Wiai", "5B AT", "603"],
        [6, "Wiai", "5A AT", "603"],
        [6, "Wiai", "5B AT", "603"],
        [7, "Pai", "3A AT", "603"],
        [8, "Pai", "4BC AT", "603"],
        [9, "Pai", "4BC AT", "603"],
        [10, "Wiai", "3A AT", "603"]
      ],
      Wt: [
        [1, "Pai", "4BC AT", "603"],
        [2, "Pai", "4BC AT", "603"],
        [3, "Pai", "5A AT", "603"],
        [3, "Pai", "5B AT", "603"],
        [4, "Pai", "4BC AT", "603"],
        [5, "Pai", "4D AT", "603"],
        [6, "Wiai", "4D AT", "603"],
        [7, "Pai", "4A AT", "603"],
        [8, "Pai", "4A AT", "603"],
        [9, "Pai", "3A AT", "603"],
        [10, "Pai", "3A AT", "603"]
      ],
      Sr: [
        [1, "Wiai", "5A AT", "603"],
        [1, "Wiai", "5B AT", "603"],
        [2, "Wiai", "5A AT", "603"],
        [2, "Wiai", "5B AT", "603"],
        [3, "Pai", "4D AT", "603"],
        [4, "Pai", "5A AT", "603"],
        [4, "Pai", "5B AT", "603"],
        [5, "Pai", "4D AT", "603"],
        [6, "Wiai", "4BC AT", "603"],
        [7, "Pai", "4D AT", "603"],
        [8, "Pai", "3A AT", "603"]
      ],
      Czw: [
        [1, "Pai", "4D AT", "603"],
        [2, "Pai", "4BC AT", "603"],
        [3, "Wiai", "4D AT", "603"],
        [4, "Pai", "3A AT", "603"],
        [5, "Pai", "4D AT", "603"],
        [6, "Wiai", "4A AT", "603"],
        [7, "Pai", "5A AT", "603"],
        [7, "Pai", "5B AT", "603"],
        [8, "Pai", "5A AT", "603"],
        [8, "Pai", "5B AT", "603"]
      ],
      Pi: [
        [1, "Wiai", "4BC AT", "603"],
        [2, "Pai", "4A AT", "603"],
        [3, "Pai", "4A AT", "603"],
        [4, "Wiai", "3A AT", "603"],
        [5, "Wiai", "4A AT", "603"]
      ]
    }
  },
  {
    code: "WŻelechowski",
    name: "Wojciech Żelechowski",
    role: "Historia, Język niemiecki (Jn), EO • Wychowawca 2BC AT",
    days: {
      Pn: [
        [1, "His", "4A ALO", "305"],
        [2, "His", "2BC AT", "305"],
        [3, "His", "2BC AT", "305"],
        [4, "Zzw", "2BC AT", "305"],
        [6, "His", "4A AT", "305"],
        [7, "Jn (1. Grupa)", "4BC AT", "305"],
        [9, "His", "4A ALO", "305"],
        [10, "Jn (1. Grupa)", "5A AT", "305"]
      ],
      Wt: [
        [1, "Jn (1. Grupa)", "5C AT", "305"],
        [2, "Jn (1. Grupa)", "4D AT", "305"],
        [4, "His", "5B AT", "305"],
        [5, "His", "4C ALO", "305"],
        [8, "His", "5C AT", "305"]
      ],
      Sr: [
        [3, "His", "4C ALO", "305"],
        [5, "His", "5C AT", "305"],
        [6, "Jn (1. Grupa)", "5A AT", "305"],
        [7, "His", "5B AT", "305"],
        [8, "EO", "2BC AT", "104"]
      ],
      Czw: [
        [1, "His", "4BC AT", "305"],
        [2, "His", "4C ALO", "305"],
        [4, "His", "4C ALO", "305"],
        [6, "His", "4D AT", "305"],
        [7, "Jn (1. Grupa)", "5C AT", "305"]
      ],
      Pi: [
        [1, "Jn (1. Grupa)", "2BC AT", "305"],
        [2, "Jn (1. Grupa)", "2BC AT", "305"],
        [4, "Jn (1. Grupa)", "4A AT", "305"],
        [7, "His", "4A ALO", "305"],
        [8, "His", "4A ALO", "305"]
      ]
    }
  }
];

    let tchStep = "LIST";          // "LIST" | "SCHEDULE"
    let tchFocusArea = "MAIN";     // "MAIN" | "PDF_BTN" | "SEARCH_INPUT" | "BACK_BTN"
    let tchFocusIdx = 0;
    let tchSelectedCode = "";
    let tchSearchQuery = "";

    const tchListStepEl = document.getElementById("tch-list-step");
    const tchScheduleStepEl = document.getElementById("tch-schedule-step");
    const tchBreadcrumbEl = document.getElementById("tch-breadcrumb");
    const tchBackStepBtnEl = document.getElementById("tch-back-step-btn");
    const tchSearchInputEl = document.getElementById("tch-search-input");
    const tchScheduleTbodyEl = document.getElementById("tch-schedule-tbody");
    const tchSummaryBannerEl = document.getElementById("tch-summary-banner");
    const tchDailyGridEl = document.getElementById("tch-daily-grid");

    function getTeacherMetaStats(t) {
      let totalLessons = 0;
      const roomsSet = new Set();
      const classesSet = new Set();
      ["Pn", "Wt", "Sr", "Czw", "Pi"].forEach((d) => {
        (t.days[d] || []).forEach((slot) => {
          totalLessons++;
          if (slot[2]) classesSet.add(slot[2]);
          if (slot[3]) roomsSet.add(slot[3]);
        });
      });
      return {
        totalLessons,
        rooms: Array.from(roomsSet),
        classes: Array.from(classesSet)
      };
    }

    function normalizePlText(str) {
      return String(str || "")
        .toLowerCase()
        .replace(/ł/g, "l")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    }

    function getFilteredTeachers() {
      const q = normalizePlText(tchSearchQuery.trim());
      if (!q) return TEACHERS_PDF_DB;
      return TEACHERS_PDF_DB.filter((t) => {
        const meta = getTeacherMetaStats(t);
        const hay = normalizePlText(`${t.code} ${t.name} ${t.role} ${meta.rooms.join(" ")} ${meta.classes.join(" ")}`);
        return q.split(/\s+/).every((word) => hay.includes(word));
      });
    }

    function syncTeachersFocusVisuals() {
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      const startBtnEl = document.getElementById("sub-start-btn");
      if (startBtnEl) startBtnEl.classList.toggle("focused", tchFocusArea === "PDF_BTN");
      if (tchBackStepBtnEl) tchBackStepBtnEl.classList.toggle("pad-focused", tchFocusArea === "BACK_BTN");
      if (tchSearchInputEl) tchSearchInputEl.classList.toggle("pad-focused", tchFocusArea === "SEARCH_INPUT");

      if (tchListStepEl) {
        const cards = Array.from(tchListStepEl.querySelectorAll(".tch-card"));
        cards.forEach((card, idx) => {
          const active = (tchStep === "LIST" && tchFocusArea === "MAIN" && idx === tchFocusIdx);
          card.classList.toggle("pad-focused", active);
          if (active) {
            card.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        });
      }
    }

    function renderTeachersUI() {
      if (!tchListStepEl || !tchScheduleStepEl) return;
      const filtered = getFilteredTeachers();

      if (tchStep === "LIST") {
        tchListStepEl.style.display = "grid";
        tchScheduleStepEl.style.display = "none";
        tchBackStepBtnEl.style.display = "none";
        tchSearchInputEl.style.display = "inline-block";
        tchBreadcrumbEl.innerHTML = `Wybierz nauczyciela z listy (<strong>${filtered.length} z ${TEACHERS_PDF_DB.length} nauczycieli ZSA</strong>) — sprawdź godziny i sale`;

        if (tchFocusIdx >= filtered.length) {
          tchFocusIdx = Math.max(0, filtered.length - 1);
        }

        const nowForCards = new Date();
        tchListStepEl.innerHTML = filtered.map((t, idx) => {
          const stats = getTeacherMetaStats(t);
          const mainRooms = stats.rooms.slice(0, 5).join(", ");
          const todayAbs = getTeacherAbsencesOnDate(t.code);
          const liveInfo = getTeacherLiveStatus(t, nowForCards);
          const absBadgeHtml = todayAbs.length
            ? todayAbs.map((a) => `
                <div class="tch-absent-badge">
                  ${window.ZSA_ICONS.ban} ${a.all_day ? "Niedostępny dziś (cały dzień)" : `Niedostępny dziś: ${a.time_from}–${a.time_to}`}
                </div>
              `).join("")
            : "";

          const liveBoxHtml = buildTeacherLiveCardMarkup(liveInfo);

          return `
            <div class="tch-card ${todayAbs.length ? "is-absent-today" : ""} ${liveInfo?.state === "LIVE" ? "has-live-lesson" : ""}" data-tcode="${t.code}" data-tidx="${idx}">
              <div class="tch-card-main">
                <div class="tch-card-top">
                  <span class="tch-card-code">${t.code}</span>
                  <span class="tch-card-hours">${stats.totalLessons} lek./tyg.</span>
                </div>
                <div class="tch-card-name">${t.name}</div>
                <div class="tch-card-subjects">${t.role}</div>
                <div class="tch-card-rooms">${window.ZSA_ICONS.door} Sale: <strong>${mainRooms || "wg planu"}</strong></div>
                ${absBadgeHtml}
              </div>
              <div class="tch-card-live-side" data-live-tcode="${t.code}">
                ${liveBoxHtml}
              </div>
            </div>
          `;
        }).join("");

        Array.from(tchListStepEl.querySelectorAll(".tch-card")).forEach((card, idx) => {
          card.addEventListener("mouseenter", () => {
            tchFocusArea = "MAIN";
            tchFocusIdx = idx;
            syncTeachersFocusVisuals();
          });
          card.addEventListener("click", () => {
            tchFocusArea = "MAIN";
            tchFocusIdx = idx;
            tchSelectedCode = card.getAttribute("data-tcode");
            playCustomWav("select");
            tchStep = "SCHEDULE";
            renderTeachersUI();
          });
        });
      } else if (tchStep === "SCHEDULE") {
        tchListStepEl.style.display = "none";
        tchScheduleStepEl.style.display = "block";
        tchBackStepBtnEl.style.display = "inline-flex";
        tchSearchInputEl.style.display = "none";

        const teacher = TEACHERS_PDF_DB.find((t) => t.code === tchSelectedCode) || filtered[tchFocusIdx] || TEACHERS_PDF_DB[0];
        if (!teacher) return;

        const stats = getTeacherMetaStats(teacher);
        tchBreadcrumbEl.innerHTML = `Nauczyciel: <strong>${teacher.name} (${teacher.code})</strong> • Godziny lekcyjne i sale (▲ ▼ Przewijaj)`;

        const teacherLiveNow = getTeacherLiveStatus(teacher, new Date());
        const teacherTodayAbs = getTeacherAbsencesOnDate(teacher.code);
        const liveBannerHtml =
          teacherLiveNow && teacherLiveNow.state === "LIVE"
            ? `<div class="tch-live-banner-pill" data-live-banner-tcode="${teacher.code}">
                <span class="tch-live-dot"></span>
                <span>${teacherLiveNow.text}</span>
              </div>`
            : `<div class="tch-live-banner-pill" data-live-banner-tcode="${teacher.code}" style="display:none;">
                <span class="tch-live-dot"></span>
                <span></span>
              </div>`;
        const absBannerHtml =
          teacherTodayAbs.length > 0
            ? teacherTodayAbs.map((a) => `
                <div class="tch-absent-badge" style="width:100%;font-size:0.84rem;padding:6px 10px;">
                  ${window.ZSA_ICONS.ban} DZISIAJ NIEDOSTĘPNY: ${a.all_day ? "CAŁY DZIEŃ" : `od ${a.time_from} do ${a.time_to}`} ${a.note ? ` (${a.note})` : ""}
                </div>
              `).join("")
            : "";

        tchSummaryBannerEl.innerHTML = `
          <div class="tch-summary-main">
            <div class="tch-summary-name">${teacher.name} <span style="color:#7ec8ff;font-size:0.9rem;">(${teacher.code})</span></div>
            <div class="tch-summary-meta">${teacher.role}</div>
          </div>
          <div class="tch-summary-badges">
            <span class="tch-stat-pill">Godzin w tygodniu: <strong>${stats.totalLessons}</strong></span>
            <span class="tch-stat-pill">Sale lekcyjne: <strong>${stats.rooms.join(", ") || "—"}</strong></span>
            <span class="tch-stat-pill">Uczone klasy: <strong>${stats.classes.join(", ")}</strong></span>
          </div>
          ${liveBannerHtml}
          ${absBannerHtml}
        `;

        const todayWeekdayKey = ["Nd", "Pn", "Wt", "Sr", "Czw", "Pi", "Sb"][new Date().getDay()];

        tchScheduleTbodyEl.innerHTML = LESSON_HOURS.map((hourStr, hIdx) => {
          const lessonNr = hIdx + 1;
          const renderCell = (dayKey) => {
            const entries = (teacher.days[dayKey] || []).filter((e) => e[0] === lessonNr);
            if (entries.length === 0) return `<span class="tt-empty-slot">—</span>`;
            const isBlockedToday =
              dayKey === todayWeekdayKey &&
              teacherTodayAbs.some((a) => doesLessonOverlapAbsence(hourStr, a));

            return entries.map(([nr, subj, cls, room]) => {
              const tip = buildLessonTooltip(subj).replace(/"/g, "&quot;");
              return `
                <div class="tch-slot-item ${isBlockedToday ? "slot-absent" : ""}" ${tip ? `title="${tip}"` : ""}>
                  <div class="tch-slot-top">
                    <span class="tch-slot-subj">${subj}</span>
                    <span class="tch-slot-room">Sala ${room}</span>
                  </div>
                  <div class="tch-slot-class">
                    Klasa: <strong>${cls}</strong>
                    ${isBlockedToday ? `<span style="color:#ff8e99;font-size:0.7rem;font-weight:700;"> • NIEDOSTĘPNY</span>` : ""}
                  </div>
                </div>
              `;
            }).join("");
          };

          return `
            <tr>
              <td class="tt-col-nr">${lessonNr}.</td>
              <td class="tt-col-time">${hourStr}</td>
              <td>${renderCell("Pn")}</td>
              <td>${renderCell("Wt")}</td>
              <td>${renderCell("Sr")}</td>
              <td>${renderCell("Czw")}</td>
              <td>${renderCell("Pi")}</td>
            </tr>
          `;
        }).join("");

        const dayNamesPl = [
          { key: "Pn", label: "Poniedziałek" },
          { key: "Wt", label: "Wtorek" },
          { key: "Sr", label: "Środa" },
          { key: "Czw", label: "Czwartek" },
          { key: "Pi", label: "Piątek" }
        ];

        tchDailyGridEl.innerHTML = dayNamesPl.map((d) => {
          const list = (teacher.days[d.key] || []).slice().sort((a, b) => a[0] - b[0]);
          const rowsHtml = list.length === 0
            ? `<div class="tch-day-row"><span style="color:rgba(255,255,255,0.4);">Brak lekcji w tym dniu</span></div>`
            : list.map(([nr, subj, cls, room]) => `
                <div class="tch-day-row">
                  <span class="tch-day-hour">${nr}. (${LESSON_HOURS[nr - 1]})</span>
                  <span style="color:#ffffff;font-weight:600;">${subj} • <span style="color:#8fd0ff;">${cls}</span></span>
                  <span class="tch-slot-room">Sala ${room}</span>
                </div>
              `).join("");

          return `
            <div class="tch-day-card">
              <div class="tch-day-title">${d.label} (${list.length} lek.)</div>
              ${rowsHtml}
            </div>
          `;
        }).join("");

        tchScheduleStepEl.scrollTop = 0;
      }

      syncTeachersFocusVisuals();
    }

    if (tchSearchInputEl) {
      tchSearchInputEl.addEventListener("input", (e) => {
        tchSearchQuery = e.target.value || "";
        tchStep = "LIST";
        tchFocusIdx = 0;
        renderTeachersUI();
      });
      tchSearchInputEl.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          tchSearchInputEl.blur();
          tchFocusArea = "MAIN";
          playCustomWav("move");
          syncTeachersFocusVisuals();
        } else if (e.key === "Escape") {
          e.preventDefault();
          tchSearchInputEl.blur();
          tchFocusArea = "MAIN";
          syncTeachersFocusVisuals();
        }
        e.stopPropagation();
      });
    }

    if (tchBackStepBtnEl) {
      tchBackStepBtnEl.addEventListener("click", () => {
        if (tchStep === "SCHEDULE") {
          tchStep = "LIST";
          tchFocusArea = "MAIN";
          playCustomWav("back");
          renderTeachersUI();
        }
      });
    }

    /* ============================================================================
       7D. APLIKACJA "DOKUMENTACJA" (CZYTNIK DOCX / PDF + WYSZUKIWARKA SŁÓW)
       ============================================================================ */
    const DOCS_LIBRARY_DB = [
      {
        id: "statut-at",
        category: "STATUTY",
        format: "DOCX",
        file: "https://zsa.mans.edu.pl/wp-content/uploads/2025/11/STATUT_ATMANS_W_LOMZY_v22025.docx",
        badge: "DOCX • STATUT TECHNIKUM (AT)",
        title: "Statut Akademickiego Technikum MANS w Łomży",
        preview: "Przepisy ogólne, zawody technikum, organy szkoły, prawa i obowiązki ucznia, WZO, wagi ocen i punktacja zachowania.",
        lead: "Tekst jednolity zatwierdzony Uchwałą Rady Pedagogicznej ZSA MANS w Łomży z dnia 28.08.2024 r. (obowiązujący od 01.09.2024 r.). Siedziba: ul. Studencka 19, 18-400 Łomża.",
        sections: [
          {
            code: "Rozdział I–II (§1–§3)",
            title: "Przepisy ogólne, nazwa szkoły i zawody Technikum",
            text: "• Organem prowadzącym Akademickie Technikum MANS w Łomży (ul. Studencka 19) jest Międzynarodowa Akademia Nauk Stosowanych w Łomży.\n• Nadzór pedagogiczny sprawuje Podlaski Kurator Oświaty.\n• Zawody 5-letniego technikum na podbudowie szkoły podstawowej: Technik informatyk (351203), Technik logistyk (333107), Technik mechatronik (311410), Technik programista (351406)."
          },
          {
            code: "Rozdział III–IV (§4–§15)",
            title: "Cele i zadania szkoły oraz Organy Szkoły",
            text: "• Organy szkoły: Dyrektor szkoły, Rada Pedagogiczna, Rada Rodziców, Samorząd Uczniowski.\n• Stanowiska kierownicze (§14): Dyrektor szkoły, Wicedyrektor szkoły, Koordynator kształcenia mundurowego, Koordynator kształcenia praktycznego.\n• Zebrania rodziców organizowane są nie rzadziej niż 2 razy w roku szkolnym. Uchwały Rady Pedagogicznej zapadają większością głosów w obecności co najmniej połowy/2/3 członków."
          },
          {
            code: "Rozdział V–VI (§16–§32b)",
            title: "Organizacja pracy szkoły, e-dziennik Librus i nauka zdalna (MS Teams)",
            text: "• Godzina lekcyjna trwa 45 minut, zajęcia rozpoczynają się o godzinie 8:00. Optymalna liczebność oddziału: 20–35 uczniów.\n• Kształcenie praktyczne realizowane jest przez zajęcia praktyczne i praktyki zawodowe śródroczne.\n• Platformą komunikacji i wymiany danych jest dziennik elektroniczny Librus, Office 365 oraz aplikacja MS Teams (ćwiczenia online do 30 min, zakaz nagrywania lekcji i robienia zrzutów ekranu z wizerunkiem)."
          },
          {
            code: "Rozdział VII–VIII (§33–§39)",
            title: "Zasady rekrutacji, Prawa i Obowiązki Ucznia oraz Nagrody i Kary",
            text: "• Obowiązki ucznia (§37): systematyczny udział w zajęciach, wyłączanie telefonu podczas lekcji i w bibliotece, usprawiedliwianie nieobecności w terminie do 14 dni (przez Librus, pisemnie lub telefonicznie), strój galowy biało-granatowy lub mundur w dni mundurowe, całkowity zakaz palenia tytoniu, e-papierosów, alkoholu i środków odurzających.\n• Kary statutowe (§39): upomnienie wychowawcy (-15 pkt), nagana wychowawcy (-20 pkt), nagana wychowawcy z wpisem do akt (-25 pkt), upomnienie dyrektora (-30 pkt), nagana dyrektora (-35 pkt), nagana Rady Pedagogicznej (-40 pkt), nagana z ostrzeżeniem Rady Pedagogicznej (-45 pkt), przeniesienie lub skreślenie z listy uczniów."
          },
          {
            code: "Rozdział IX (§40–§48)",
            title: "Wewnątrzszkolne Zasady Oceniania (WZO) — Progi procentowe i Wagi ocen",
            text: "• Skala ocen i progi procentowe (§44): 100–99% Celujący (6), 98–89% Bardzo dobry (5), 88–71% Dobry (4), 70–51% Dostateczny (3), 50–29% Dopuszczający (2), 28–0% Niedostateczny (1). Znak '+' podnosi ocenę o 0,50, a '-' obniża o 0,20.\n• Wagi ocen: Sprawdzian dyrektorski (6), Sprawdzian (6), Kartkówka (3), Odpowiedź ustna (3), Test online (2), Aktywność (1), Praca domowa (1).\n• Zasady sprawdzianów (§43): zapowiadane min. 14 dni wcześniej (maks. 3 w tygodniu, 1 dziennie), sprawdzane w ciągu 14 dni (kartkówki 7 dni). Nieprzygotowanie ('np.'): 1 raz przy 1 godz./tyg. lub 2 razy przy 2+ godz./tyg. Do 15 września klasom pierwszym nie stawia się ocen niedostatecznych.\n• Poprawa sprawdzianu przysługuje raz w ciągu 2 tygodni. Warunek podwyższenia oceny rocznej (§46): min. 80% frekwencji i brak godzin nieusprawiedliwionych."
          },
          {
            code: "Rozdział IX–X (§49–§69)",
            title: "Punktowy System Oceniania Zachowania i Postanowienia Końcowe",
            text: "• Wyjściowa liczba punktów zachowania (§59): +35 pkt (ocena dobra).\n• Skala półroczna i roczna: Wzorowe (+100 pkt i więcej), Bardzo dobre (61–99 pkt), Dobre (15–60 pkt), Poprawne (-25 do +14 pkt), Nieodpowiednie (-249 do -26 pkt), Naganne (poniżej -250 pkt lub automatycznie powyżej 40 godz. nieusprawiedliwionych w półroczu).\n• Punkty dodatnie: praca na rzecz klasy (1–5 pkt), życie szkoły (5 pkt), samorząd uczniowski (10 pkt), organizacja imprez (10–15 pkt), konkursy/olimpiady/zawody/sztandar/wolontariat (10 pkt), 100% frekwencji (10 pkt za każdy miesiąc).\n• Punkty ujemne: godzina nieusprawiedliwiona (-5 pkt), spóźnienie (-2 pkt), jazda windą (-5 pkt), brak stroju galowego/munduru (-5 pkt), telefon/jedzenie na lekcji (-5 pkt), palenie papierosów (-10 pkt), poruszanie się pojazdami między lekcjami (-10 pkt), oszustwo/ściąganie (-10 pkt), wandalizm (-20 pkt)."
          }
        ]
      },
      {
        id: "statut-alo",
        category: "STATUTY",
        format: "DOCX",
        file: "https://zsa.mans.edu.pl/wp-content/uploads/2025/11/STATUT_ALOMANS_W_LOMZY_v22025-1.docx",
        badge: "DOCX • STATUT LICEUM (ALO)",
        title: "Statut Akademickiego Liceum Ogólnokształcącego MANS w Łomży",
        preview: "Organizacja 4-letniego Liceum (ALO), organy szkoły, rekrutacja, prawa i obowiązki ucznia, WZO i ocenianie zachowania.",
        lead: "Tekst jednolity zatwierdzony Uchwałą Rady Pedagogicznej Zespołu Szkół Akademickich MANS w Łomży z dnia 28.08.2024 r. obowiązujący od dnia 01.09.2024 r.",
        sections: [
          {
            code: "Rozdział I–IV (§1–§15)",
            title: "Postanowienia ogólne, Organy Szkoły i Współpraca z Rodzicami",
            text: "• Siedziba szkoły: ul. Studencka 19, 18-400 Łomża. Organ prowadzący: Międzynarodowa Akademia Nauk Stosowanych w Łomży. Nadzór pedagogiczny: Podlaski Kurator Oświaty.\n• Organy szkoły: Dyrektor, Rada Pedagogiczna, Rada Rodziców, Samorząd Uczniowski (w tym Rada Wolontariatu).\n• Stanowiska kierownicze: Dyrektor, Wicedyrektor, Koordynator kształcenia mundurowego, Koordynator kształcenia praktycznego."
          },
          {
            code: "Rozdział V–VIII (§16–§39)",
            title: "Organizacja zajęć, Pomoc Psychologiczno-Pedagogiczna oraz Prawa i Obowiązki Ucznia",
            text: "• Lekcje trwają 45 minut i zaczynają się o 8:00. Odbywają się w oddziałach liczących optymalnie 20–35 uczniów.\n• Pomoc psychologiczno-pedagogiczna (§32a) jest dobrowolna i nieodpłatna (konsultacje z pedagogiem, psychologiem, współpraca z Poradnią Psychologiczno-Pedagogiczną w Łomży).\n• Usprawiedliwianie nieobecności (§38): do 14 dni od ustania nieobecności przez e-dziennik Librus, pisemnie lub telefonicznie.\n• Obowiązuje zakaz używania telefonów na lekcji, zakaz używek oraz obowiązek noszenia stroju galowego na uroczystościach i munduru w dni mundurowe."
          },
          {
            code: "Rozdział IX–X (§40–§69)",
            title: "Wewnątrzszkolne Zasady Oceniania (WZO), Egzaminy i Zachowanie",
            text: "• Obowiązują jednolite progi procentowe ocen (Celujący 99–100%, Bardzo dobry 89–98%, Dobry 71–88%, Dostateczny 51–70%, Dopuszczający 29–50%, Niedostateczny 0–28%) oraz wagi: Sprawdzian (6), Kartkówka/Odpowiedź (3), Test online (2), Aktywność/Praca domowa (1).\n• Egzamin klasyfikacyjny (§47) zdaje uczeń nieklasyfikowany z powodu ponad 50% nieobecności (część pisemna 60 min + ustna).\n• Egzamin poprawkowy (§48) przysługuje przy 1 lub 2 ocenach niedostatecznych rocznych (w ostatnim tygodniu ferii letnich; pisemny 60 min + ustny 15 min przygotowania i 20 min odpowiedzi).\n• Punktacja zachowania (§59): kapitał startowy +35 pkt (dobre), wzorowe od +100 pkt, bardzo dobre 61–99 pkt, poprawne -25 do +14 pkt, nieodpowiednie -249 do -26 pkt, naganne poniżej -250 pkt lub powyżej 40 godz. nieusprawiedliwionych."
          }
        ]
      },
      {
        id: "program-wych-prof",
        category: "STATUTY",
        format: "PDF",
        file: "https://zsa.mans.edu.pl/wp-content/uploads/2025/09/Program-Wych-Prof-2025-2026.pdf",
        badge: "PDF • ROK SZKOLNY 2025/2026 (15 STRON)",
        title: "Szkolny Program Wychowawczo-Profilaktyczny ZSA MANS",
        preview: "Diagnoza środowiska, higiena cyfrowa, zdrowie psychiczne, sylwetka absolwenta i roczny harmonogram działań (IX–VI).",
        lead: "Uchwalony przez Radę Pedagogiczną w porozumieniu z Radą Rodziców ZSA w Łomży dnia 10 września 2025 r. na rok szkolny 2025/2026.",
        sections: [
          {
            code: "Rozdział 1–5 (str. 3–7)",
            title: "Podstawa prawna, Diagnoza środowiska, Misja Szkoły i Sylwetka Absolwenta",
            text: "• Główne obszary wynikające z diagnozy szkolnej:\n1) Wspieranie zdrowia psychicznego uczniów — odporność psychiczna, radzenie sobie ze stresem.\n2) Kształtowanie higieny cyfrowej — bezpieczne korzystanie z sieci, przeciwdziałanie fonoholizmowi i cyberprzemocy, analiza fake newsów.\n3) Rozwijanie kompetencji społecznych i obywatelskich — komunikacja, mediacje, wolontariat.\n4) Promocja zdrowego stylu życia — odżywianie, aktywność ruchowa, profilaktyka uzależnień (alkohol, tytoń, dopalacze).\n5) Kształtowanie postaw ekologicznych.\n• Sylwetka absolwenta ZSA MANS: świadomy tożsamości narodowej, odpowiedzialny, empatyczny, dbający o zdrowie, racjonalnie korzystający z technologii IT."
          },
          {
            code: "Rozdział 6–8 (str. 7–11)",
            title: "Obszary profilaktyczne i Zadania Organów Szkoły",
            text: "• Edukacja prozdrowotna: warsztaty nt. stresu, relaksacji, obchody Dnia Zdrowia Psychicznego.\n• Higiena cyfrowa: warsztaty z ekspertami IT, Dzień Bezpiecznego Internetu, walka z hejtem i manipulacją.\n• Kompetencje społeczne: Trening Umiejętności Społecznych (TUS), zajęcia integracyjne klas I, mediacje rówieśnicze.\n• Bezpieczeństwo fizyczne: próbne ewakuacje, szkolenia BHP, warsztaty pierwszej pomocy i bezpieczeństwa ruchu drogowego (m.in. z udziałem WORD Łomża)."
          },
          {
            code: "Rozdział 9–10 (str. 12–15)",
            title: "Roczny plan działań (Wrzesień – Czerwiec) i Ewaluacja",
            text: "• Wrzesień: diagnoza potrzeb (ankiety), zajęcia adaptacyjne klas I, Akcja Sprzątania Świata.\n• Październik–Listopad: rozpoznawanie kryzysów psychicznych, wolontariat, Święto Niepodległości, warsztaty antyprzemocowe.\n• Grudzień–Styczeń: tydzień zdrowego trybu życia, radzenie sobie ze stresem maturalnym, kiermasz charytatywny, Góra Grosza, ewaluacja półroczna.\n• Luty–Marzec: Dzień Bezpiecznego Internetu, tydzień profilaktyki uzależnień (papierosy, alkohol, fonoholizm), Dzień Osób z Autyzmem.\n• Kwiecień–Czerwiec: Światowy Dzień Zdrowia, Dzień Ziemi (22 IV), tydzień obywatelski, Dni Samorządności, Bezpieczne Wakacje i ankiety ewaluacyjne."
          }
        ]
      },
      {
        id: "regulamin-mundurowy",
        category: "REGULAMINY",
        format: "PDF",
        file: "https://zsa.mans.edu.pl/wp-content/uploads/2024/09/REGULMIN-KLAS-MUNDUROWYCH-IX.2024-akt.pdf",
        badge: "PDF • REGULAMIN MUNDUROWY (11 STRON)",
        title: "Regulamin Klas o Profilu Mundurowym ZSA MANS",
        preview: "Mundur polowy wz. 2010, beret, naszywki ZSA, zasady wyglądu, oddawanie honorów, hierarchia i kary dyscyplinarne.",
        lead: "Opracował Zespół Mundurowy ZSA MANS w Łomży wraz z Samorządem Uczniowskim (wprowadzony 01.09.2024 r. przez Dyrektor mgr Barbarę Aleksandrę Turek).",
        sections: [
          {
            code: "Postanowienia ogólne & Pkt 1–3 (str. 1–4)",
            title: "Status klasy mundurowej, stopień „Kadet” i skład umundurowania wzór 2010",
            text: "• Dla celów szkoleniowych nauczyciele i instruktorzy mogą używać słowa „Kadet” przed nazwiskiem ucznia oraz nazw „drużyna” lub „pluton” podczas musztry, obozów obronnych i uroczystości.\n• Mundur noszony przez uczniów ZSA MANS to mundur polowy wojskowy wzór 2010 z barwami narodowymi.\n• Skład umundurowania: zielony beret z godłem Orła Białego RP, bluza polowa, spodnie polowe, sznurowane trzewiki wojskowe (brązowe lub czarne), koszulka T-shirt czarna lub zielona (khaki) wkładana do spodni."
          },
          {
            code: "Pkt 4a–4e (str. 5–6)",
            title: "Zasady noszenia munduru, naszywki na rzep i okres letni / zimowy",
            text: "• W drodze do i ze szkoły obowiązuje pełne umundurowanie (nogawki wpuszczone w trzewiki, sznurowadła schowane, zielony beret). W dni chłodne dopuszcza się polar, czapkę oliwkową/czarną, komin i czarne rękawiczki.\n• Obowiązkowe oznaczenia na rzep: identyfikator z nazwiskiem po prawej stronie bluzy, flagi biało-czerwone na obu rękawach, na lewym rękawie emblemat „ZESPÓŁ SZKÓŁ AKADEMICKICH KLASA MUNDUROWA”, z przodu szary emblemat „ZSA ŁOMŻA” lub „ZSA MANS W ŁOMŻY”.\n• Plecak w kolorze czarnym lub ciemnozielonym bez znaków reklamowych. W okresie letnim na terenie szkoły można chodzić bez bluzy polowej (w koszulce szkolnej), lecz bluzę trzeba mieć przy sobie."
          },
          {
            code: "Pkt 4f–4i (str. 6–7)",
            title: "Uczesanie, paznokcie, biżuteria i zakazy w umundurowaniu",
            text: "• Długie włosy muszą być schludnie upięte (kucyk, warkocz, kok, gumka czarna lub w kolorze włosów) bez ozdobnych klamr.\n• Paznokcie przycięte (maks. 2 mm poza opuszki palców), w kolorach naturalnych/cielistych (jasny róż, beż). Makijaż delikatny.\n• Zakaz łączenia elementów cywilnych z mundurem. Dopuszcza się po jednym drobnym kolczyku w płatku ucha; kolczyki w obrębie twarzy (nos, warga, brew) należy zdjąć. Na zajęciach obronnych zdejmuje się wszelką biżuterię, zegarki i opróżnia kieszenie.\n• Zabrania się trzymania rąk w kieszeniach, wypychania kieszeni oraz chodzenia w mundurze i żucia gumy."
          },
          {
            code: "Pkt 5–9 (str. 8–11)",
            title: "Zwolnienia z munduru, Oddawanie honorów, Brak hierarchii i Kary",
            text: "• Zwolnienie z noszenia munduru (pkt 5): zalecenie lekarza, kontuzja narządów ruchu (zgłoszona dzień wcześniej przez Librus koordynatorowi klas mundurowych) lub decyzja Dyrektora.\n• Oddawanie honorów (pkt 6): podczas Hymnu Państwowego, wciągania Flagi na maszt i pocztom sztandarowym (bez nakrycia głowy — postawa zasadnicza i skłon głowy; w berecie — wg Regulaminu musztry).\n• Hierarchia (pkt 7): uczniowie nie posiadają stopni ani relacji podwładny–przełożony bez względu na rocznik; nie mogą wydawać sobie rozkazów ani wyznaczać kar.\n• Naruszenie godności munduru (pkt 8): czasowy zakaz noszenia munduru do 14 dni lekcyjnych (nie zwalnia z munduru na lekcjach Bezpieczeństwa Wewnętrznego). Obowiązuje zakaz odpowiedzialności zbiorowej — każdy przypadek rozpatrywany jest indywidualnie."
          }
        ]
      },
      {
        id: "regulamin-wycieczek",
        category: "REGULAMINY",
        format: "PDF",
        file: "https://zsa.mans.edu.pl/wp-content/uploads/2022/12/regulamin_wycieczek_2022_v2.pdf",
        badge: "PDF • REGULAMIN WYCIECZEK (14 STRON)",
        title: "Regulamin Wycieczek Szkolnych i Wyjść Grupowych ZSA",
        preview: "Rodzaje wycieczek, zadania kierownika i opiekunów, limity uczniów na 1 opiekuna, zasady w autokarze i pociągu, załączniki.",
        lead: "Regulamin organizowania krajoznawstwa, turystyki i wyjść grupowych w Zespole Szkół Akademickich w Łomży (ul. Studencka 19) wraz z wzorami oświadczeń rodziców i klauzulą RODO.",
        sections: [
          {
            code: "§1–§3 (str. 1–4)",
            title: "Zasady ogólne, Rodzaje wycieczek oraz Kierownik i Opiekunowie",
            text: "• Rodzaje wycieczek (§2): 1) przedmiotowe (w ramach lekcji), 2) krajoznawczo-turystyczne, 3) specjalistyczne wycieczki krajoznawczo-turystyczne.\n• Kierownika i opiekunów wyznacza Dyrektor szkoły. Na wycieczce zagranicznej przynajmniej jedna osoba musi znać język obcy kraju docelowego/tranzytowego.\n• Kierownik odpowiada za program, regulamin, apteczkę pierwszej pomocy, transport, wyżywienie, noclegi oraz rozliczenie finansowe wycieczki w terminie 14 dni od jej zakończenia."
          },
          {
            code: "§4 pkt 1–27 (str. 4–7)",
            title: "Bezpieczeństwo i Maksymalna liczba uczniów na 1 opiekuna",
            text: "• Limity uczniów na 1 opiekuna (§4 ust. 3):\n  a) na terenie Łomży i okolic (piesze / komunikacja miejska): 1 opiekun na 25 uczniów,\n  b) poza Łomżę środkami transportu (autokar, bus, kolej): 1 opiekun na 15 uczniów,\n  c) na szlakach turystycznych: 1 opiekun na 15 uczniów,\n  d) wycieczki rowerowe: 1 opiekun na 15 uczniów (obowiązkowe kaski rowerowe!),\n  e) wycieczki zagraniczne: 1 opiekun na 10 uczniów.\n• Dokumentację wycieczki składa się do zatwierdzenia Dyrektorowi minimum 7 dni przed wyjazdem (wyjście grupowe zgłasza się co najmniej dzień wcześniej).\n• Zakaz prowadzenia wycieczek podczas burzy, śnieżycy i gołoledzi. Zakaz podawania uczniom lekarstw bez zgody rodziców."
          },
          {
            code: "§4 pkt 28–31 & §5 (str. 7–8)",
            title: "Przejazdy autokarem, pociągiem, poruszanie się w mieście i Obowiązki Uczestnika",
            text: "• Autokar: przejście musi być wolne, opiekunowie siedzą przy drzwiach i w środku pojazdu, zakaz spacerowania i siedzenia tyłem, przerwy tylko na wyznaczonych parkingach, liczenie grupy po każdym postoju.\n• Pociąg: zakaz rozdzielania grupy na dwa wagony, zakaz wychylania się przez okna; bilety i legitymacje przechowuje kierownik.\n• Miasto: jeden opiekun prowadzi grupę na czele, drugi zamyka kolumnę w granicach kontaktu wzrokowego.\n• Obowiązki ucznia (§5): punktualność, zgłaszanie choroby lokomocyjnej, zakaz oddalania się bez zgody opiekuna, zakaz palenia, alkoholu i środków odurzających."
          },
          {
            code: "§6–§8 i Załączniki 1–2 (str. 8–14)",
            title: "Finansowanie, Konsekwencje naruszeń i Załączniki (Zgoda rodziców / RODO)",
            text: "• Finansowanie (§6): plan finansowy określa koszt ogólny i na jednego uczestnika; uczniowie w trudnej sytuacji mogą wnioskować o dofinansowanie z Rady Rodziców.\n• Uczniowie niebiorący udziału w wycieczce uczestniczą w lekcjach z inną klasą wskazaną przez dyrekcję (§7 ust. 5).\n• W przypadku rażącego naruszenia regulaminu (np. alkohol/używki) zawiadamia się rodziców i Dyrektora, a rodzice mają obowiązek natychmiastowego odebrania dziecka na własny koszt. Za szkody materialne odpowiadają rodzice.\n• Załącznik nr 1: 19-punktowy Regulamin Wycieczki. Załącznik nr 2: Wzór zgody rodziców na udział i leczenie oraz klauzula RODO ZSA w Łomży."
          }
        ]
      },
      {
        id: "wyjazdy-na-gory",
        category: "REGULAMINY",
        format: "PDF",
        file: "https://zsa.mans.edu.pl/wp-content/uploads/2026/09/Realizacja-Zajec-programowych-z-zakresu-narciarstwa-zjazdowego-zima-2026.pdf",
        secondaryFile: "https://zsa.mans.edu.pl/wp-content/uploads/2022/12/regulamin_wycieczek_2022_v2.pdf",
        secondaryLabel: "Regulamin Wycieczek (PDF) ↗",
        badge: "PDF • WYJAZDY NA GÓRY (ZIMA 2026)",
        title: "Wyjazdy na góry — Narciarstwo zjazdowe (Zima 2026)",
        preview: "Realizacja zajęć programowych z zakresu narciarstwa zjazdowego (Zima 2026) oraz obowiązujący Regulamin Wycieczek Szkolnych ZSA.",
        lead: "Dokumentacja wyjazdów szkolnych w góry i zajęć programowych z zakresu narciarstwa zjazdowego (Zima 2026) w Zespole Szkół Akademickich w Łomży wraz z bezpośrednim dostępem do Regulaminu Wycieczek Szkolnych.",
        sections: [
          {
            code: "PROGRAM • ZIMA 2026",
            title: "Realizacja zajęć programowych z zakresu narciarstwa zjazdowego",
            text: "• Oficjalny dokument ZSA MANS w Łomży dotyczący organizacji i realizacji zajęć programowych z zakresu narciarstwa zjazdowego (Zima 2026).\n• Kliknij przycisk „Otwórz / Pobierz oryginalny plik” poniżej, aby wyświetlić lub pobrać pełny dokument PDF ze strony szkoły."
          },
          {
            code: "POWIĄZANY REGULAMIN",
            title: "Regulamin Wycieczek Szkolnych ZSA (obowiązujący przy wyjazdach)",
            text: "• Wszystkie szkolne wyjazdy w góry i obozy narciarskie podlegają jednocześnie Regulaminowi Wycieczek Szkolnych i Wyjść Grupowych ZSA w Łomży (regulamin_wycieczek_2022_v2.pdf) — w tym limitom opieki, zasadom bezpieczeństwa w autokarze i na szlaku oraz oświadczeniom rodziców.\n• Kliknij przycisk „Regulamin Wycieczek (PDF)” obok, aby otworzyć również pełny regulamin."
          }
        ]
      }
    ];

    let docStep = "LIST";          // "LIST" | "READER"
    let docFocusArea = "MAIN";     // "MAIN" | "START_BTN" | "SEARCH_INPUT" | "BACK_BTN" | "OPEN_FILE_BTN"
    let docFocusIdx = 0;
    let docSelectedId = "statut-at";
    let docSearchQuery = "";

    const docListStepEl = document.getElementById("doc-list-step");
    const docReaderStepEl = document.getElementById("doc-reader-step");
    const docBreadcrumbEl = document.getElementById("doc-breadcrumb");
    const docBackStepBtnEl = document.getElementById("doc-back-step-btn");
    const docSearchInputEl = document.getElementById("doc-search-input");
    const docSectionsListEl = document.getElementById("doc-sections-list");
    const docOpenFileBtnEl = document.getElementById("doc-open-file-btn");
    const docMatchCounterEl = document.getElementById("doc-match-counter");

    function escapeHtmlDoc(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function highlightDocText(text, query) {
      const safe = escapeHtmlDoc(text);
      const q = (query || "").trim();
      if (!q) return safe;
      const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(`(${escapedQ})`, "gi");
      return safe.replace(rx, `<mark class="doc-hl">$1</mark>`);
    }

    function countDocMatches(doc, query) {
      const q = normalizePlText((query || "").trim());
      if (!q) return 0;
      let count = 0;
      doc.sections.forEach((s) => {
        const hay = normalizePlText(`${s.code} ${s.title} ${s.text}`);
        let pos = 0;
        while ((pos = hay.indexOf(q, pos)) !== -1) {
          count++;
          pos += q.length;
        }
      });
      return count;
    }

    function syncDocsFocusVisuals() {
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      const startBtnEl = document.getElementById("sub-start-btn");
      if (startBtnEl) startBtnEl.classList.toggle("focused", docFocusArea === "START_BTN");
      if (docBackStepBtnEl) docBackStepBtnEl.classList.toggle("pad-focused", docFocusArea === "BACK_BTN");
      if (docSearchInputEl) docSearchInputEl.classList.toggle("pad-focused", docFocusArea === "SEARCH_INPUT");
      if (docOpenFileBtnEl) docOpenFileBtnEl.classList.toggle("pad-focused", docFocusArea === "OPEN_FILE_BTN");

      if (docListStepEl) {
        const cards = Array.from(docListStepEl.querySelectorAll(".dir-link-card"));
        cards.forEach((card, idx) => {
          const active = (docStep === "LIST" && docFocusArea === "MAIN" && idx === docFocusIdx);
          card.classList.toggle("pad-focused", active);
          if (active) {
            card.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        });
      }
    }

    function openDocReader(docId) {
      const doc = DOCS_LIBRARY_DB.find((d) => d.id === docId) || DOCS_LIBRARY_DB[0];
      if (!doc) return;
      docSelectedId = doc.id;
      docStep = "READER";
      docFocusArea = "MAIN";
      playCustomWav("select");
      renderDocsUI();
      if (docReaderStepEl) docReaderStepEl.scrollTop = 0;
    }

    function closeDocReader() {
      if (docStep !== "READER") return false;
      docStep = "LIST";
      docFocusArea = "MAIN";
      playCustomWav("back");
      renderDocsUI();
      return true;
    }

    function renderDocsUI() {
      if (!docListStepEl || !docReaderStepEl) return;
      const q = docSearchQuery.trim();

      if (docStep === "LIST") {
        docListStepEl.style.display = "grid";
        docReaderStepEl.style.display = "none";
        docBackStepBtnEl.style.display = "none";
        docBreadcrumbEl.innerHTML = q
          ? `Wyniki wyszukiwania frazy „<strong>${escapeHtmlDoc(q)}</strong>” we wszystkich dokumentach:`
          : `Wybierz dokument do czytania w menu: <strong>Statuty i Programy</strong> lub <strong>Regulaminy Szkolne</strong>`;

        const colStatuty = DOCS_LIBRARY_DB.filter((d) => d.category === "STATUTY");
        const colRegulaminy = DOCS_LIBRARY_DB.filter((d) => d.category === "REGULAMINY");
        const orderedDocs = [...colStatuty, ...colRegulaminy];

        if (docFocusIdx >= orderedDocs.length) docFocusIdx = 0;

        const renderCard = (doc) => {
          const globalIdx = orderedDocs.indexOf(doc);
          const matches = countDocMatches(doc, q);
          const matchBadge = q
            ? (matches > 0
                ? `<span style="color:#f5c418;font-weight:700;">• Znaleziono trafień: ${matches}</span>`
                : `<span style="color:rgba(255,255,255,0.45);">• Brak trafień (0)</span>`)
            : "";

          return `
            <div class="dir-link-card" data-doc-id="${doc.id}" data-doc-idx="${globalIdx}">
              <span class="dir-link-tag">${doc.badge} ${matchBadge}</span>
              <span class="dir-link-name">${highlightDocText(doc.title, q)}</span>
              <span class="dir-link-desc-preview">${highlightDocText(doc.preview, q)}</span>
              <span class="dir-link-url">✕ Otwórz czytnik (${doc.sections.length} sekcji) • Plik: ${doc.file.split("/").pop()}</span>
            </div>
          `;
        };

        docListStepEl.innerHTML = `
          <div class="dir-section-box">
            <div class="dir-section-title">Statuty i Programy</div>
            ${colStatuty.map(renderCard).join("")}
          </div>
          <div class="dir-section-box">
            <div class="dir-section-title">Regulaminy Szkolne</div>
            ${colRegulaminy.map(renderCard).join("")}
          </div>
        `;

        Array.from(docListStepEl.querySelectorAll(".dir-link-card")).forEach((card) => {
          const idx = Number(card.getAttribute("data-doc-idx")) || 0;
          const id = card.getAttribute("data-doc-id");
          card.addEventListener("mouseenter", () => {
            docFocusArea = "MAIN";
            docFocusIdx = idx;
            syncDocsFocusVisuals();
          });
          card.addEventListener("click", () => {
            docFocusIdx = idx;
            openDocReader(id);
          });
        });
      } else {
        docListStepEl.style.display = "none";
        docReaderStepEl.style.display = "flex";
        docBackStepBtnEl.style.display = "inline-flex";

        const doc = DOCS_LIBRARY_DB.find((d) => d.id === docSelectedId) || DOCS_LIBRARY_DB[0];
        const totalMatches = countDocMatches(doc, q);

        docBreadcrumbEl.innerHTML = `Czytnik: <strong>${doc.title}</strong> (▲ ▼ Przewijaj tekst lub szukaj słowa powyżej)`;
        const shortFile = doc.file.split("/").pop() || doc.file;
        document.getElementById("doc-reader-badge").textContent = `${doc.badge} • ${shortFile}`;
        document.getElementById("doc-reader-title").innerHTML = highlightDocText(doc.title, q);
        document.getElementById("doc-reader-lead").innerHTML = highlightDocText(doc.lead, q);
        document.getElementById("doc-reader-file-text").textContent = shortFile;
        const secBtn = document.getElementById("doc-open-secondary-btn");
        if (secBtn) {
          if (doc.secondaryFile) {
            secBtn.style.display = "inline-flex";
            secBtn.textContent = doc.secondaryLabel || "Powiązany PDF ↗";
          } else {
            secBtn.style.display = "none";
          }
        }

        if (docMatchCounterEl) {
          docMatchCounterEl.textContent = q
            ? `Trafienia dla „${q}”: ${totalMatches}`
            : `Rozdziałów: ${doc.sections.length}`;
        }

        const normQ = normalizePlText(q);
        const filteredSections = normQ
          ? doc.sections.filter((s) => normalizePlText(`${s.code} ${s.title} ${s.text}`).includes(normQ))
          : doc.sections;

        if (filteredSections.length === 0) {
          docSectionsListEl.innerHTML = `
            <div class="doc-section-card">
              <div class="dir-info-card-title">Brak wyników dla frazy „${escapeHtmlDoc(q)}” w tym dokumencie</div>
              <p class="doc-section-body">Wyczyść pole wyszukiwania powyżej lub wróć do listy dokumentów, aby sprawdzić pozostałe pliki.</p>
            </div>
          `;
        } else {
          docSectionsListEl.innerHTML = filteredSections.map((s) => `
            <div class="doc-section-card ${q ? "has-match" : ""}">
              <div class="dir-info-card-head">
                <span class="dir-info-card-title">${highlightDocText(s.title, q)}</span>
                <span class="dir-info-card-code">${highlightDocText(s.code, q)}</span>
              </div>
              <div class="doc-section-body">${highlightDocText(s.text, q)}</div>
            </div>
          `).join("");
        }
      }

      if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
      syncDocsFocusVisuals();
    }

    if (docSearchInputEl) {
      docSearchInputEl.addEventListener("input", (e) => {
        docSearchQuery = e.target.value || "";
        renderDocsUI();
      });
      docSearchInputEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isDocs) {
          docFocusArea = "SEARCH_INPUT";
          syncDocsFocusVisuals();
        }
      });
      docSearchInputEl.addEventListener("focus", () => {
        docFocusArea = "SEARCH_INPUT";
        syncDocsFocusVisuals();
      });
    }

    if (docBackStepBtnEl) {
      docBackStepBtnEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isDocs) {
          docFocusArea = "BACK_BTN";
          syncDocsFocusVisuals();
        }
      });
      docBackStepBtnEl.addEventListener("click", () => {
        closeDocReader();
      });
    }

    if (docOpenFileBtnEl) {
      docOpenFileBtnEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isDocs) {
          docFocusArea = "OPEN_FILE_BTN";
          syncDocsFocusVisuals();
        }
      });
      docOpenFileBtnEl.addEventListener("click", () => {
        const doc = DOCS_LIBRARY_DB.find((d) => d.id === docSelectedId) || DOCS_LIBRARY_DB[0];
        if (doc && doc.file) {
          launchUrlWithSleepDelay(doc.file, doc.title);
        }
      });
    }

    document.getElementById("doc-open-secondary-btn")?.addEventListener("click", () => {
      const doc = DOCS_LIBRARY_DB.find((d) => d.id === docSelectedId) || DOCS_LIBRARY_DB[0];
      if (doc && doc.secondaryFile) {
        launchUrlWithSleepDelay(doc.secondaryFile, doc.secondaryLabel || "Regulamin Wycieczek ZSA");
      }
    });
    

    /* ============================================================================
       7E. CHMURA (SUPABASE) + GLOBALNY TERMINARZ + STATUS NIEOBECNOŚCI NAUCZYCIELI
       ============================================================================ */
    const CLOUD_SCHEDULE_CONFIG = {
      supabaseUrl: "https://feiedqoneahslanzibez.supabase.co",
      supabaseAnonKey: "sb_publishable_Lbm_cxTaXYYLIubz1_62MQ_YTHaF8H9"
    };

    let cloudDaysOff = [];
    let cloudTeacherAbsences = [];

    function formatIsoLocal(dateObj) {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }

    function isDateInRange(isoDate, fromIso, toIso) {
      return isoDate >= fromIso && isoDate <= (toIso || fromIso);
    }

    function getHolidaysForDate(isoDate) {
      return cloudDaysOff.filter((h) => isDateInRange(isoDate, h.date_from, h.date_to));
    }

    function getAbsencesForDate(isoDate) {
      return cloudTeacherAbsences.filter((a) => isDateInRange(isoDate, a.date_from, a.date_to));
    }

    function getTeacherAbsencesOnDate(teacherCode, isoDate = formatIsoLocal(new Date())) {
      return cloudTeacherAbsences.filter(
        (a) => a.teacher_code === teacherCode && isDateInRange(isoDate, a.date_from, a.date_to)
      );
    }

    function doesLessonOverlapAbsence(lessonRangeStr, absence) {
      if (!absence) return false;
      if (absence.all_day) return true;
      if (!absence.time_from || !absence.time_to) return true;
      const [lStart, lEnd] = lessonRangeStr.split("-").map(parseHmToMinutes);
      const aStart = parseHmToMinutes(absence.time_from);
      const aEnd = parseHmToMinutes(absence.time_to);
      return lStart < aEnd && lEnd > aStart;
    }

    async function fetchCloudScheduleData() {
      const configured =
        CLOUD_SCHEDULE_CONFIG.supabaseUrl &&
        !CLOUD_SCHEDULE_CONFIG.supabaseUrl.includes("TWOJ-PROJEKT");

      if (!configured) {
        try {
          cloudDaysOff = JSON.parse(localStorage.getItem("zsa_days_off") || "[]");
          cloudTeacherAbsences = JSON.parse(localStorage.getItem("zsa_teacher_absences") || "[]");
        } catch (_) {}
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isCalendar) renderCalendarUI();
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isTeachers) renderTeachersUI();
        if (typeof window.renderGoldHenUI === "function" && navLevel === "SUBMENU" && isGoldHenOpen) window.renderGoldHenUI();
        return;
      }

      const headers = {
        "apikey": CLOUD_SCHEDULE_CONFIG.supabaseAnonKey
      };
      if (CLOUD_SCHEDULE_CONFIG.supabaseAnonKey.startsWith("eyJ")) {
        headers["Authorization"] = `Bearer ${CLOUD_SCHEDULE_CONFIG.supabaseAnonKey}`;
      }

      try {
        const [resH, resA] = await Promise.all([
          fetch(`${CLOUD_SCHEDULE_CONFIG.supabaseUrl}/rest/v1/days_off?select=*&order=date_from.asc`, { headers }),
          fetch(`${CLOUD_SCHEDULE_CONFIG.supabaseUrl}/rest/v1/teacher_absences?select=*&order=date_from.asc`, { headers })
        ]);
        if (resH.ok) cloudDaysOff = await resH.json();
        if (resA.ok) cloudTeacherAbsences = await resA.json();
      } catch (_) {}

      if (navLevel === "SUBMENU" && getActiveGameItem()?.isCalendar) renderCalendarUI();
      if (navLevel === "SUBMENU" && getActiveGameItem()?.isTeachers) renderTeachersUI();
      if (navLevel === "SUBMENU" && getActiveGameItem()?.isTimetable && ttStep === "SCHEDULE") renderTimetableUI();
    }

    /* Stan kalendarza (tylko Poniedziałek – Piątek) */
    function snapDateToWeekday(dateObj, dir = 1) {
      const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
      while (d.getDay() === 0 || d.getDay() === 6) {
        d.setDate(d.getDate() + (dir >= 0 ? 1 : -1));
      }
      return d;
    }

    const nowDateInit = snapDateToWeekday(new Date(), 1);
    let calYear = nowDateInit.getFullYear();
    let calMonth = nowDateInit.getMonth();
    let calSelectedIso = formatIsoLocal(nowDateInit);
    let calFocusArea = "GRID"; // "GRID" | "START_BTN"

    const calGridEl = document.getElementById("cal-grid");
    const calMonthTitleEl = document.getElementById("cal-month-title");
    const calDetailsLabelEl = document.getElementById("cal-selected-date-label");
    const calDetailsListEl = document.getElementById("cal-details-list");

    const MONTHS_PL_NOM = [
      "Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec",
      "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"
    ];

    function getAllLibrusCalendarEvents() {
      if (!window.ZSA_LIBRUS_STORE || !window.ZSA_LIBRUS_STORE.isLoggedIn()) return [];
      const out = [];
      if (typeof window.ZSA_LIBRUS_STORE.getCalendarEvents === "function") {
        (window.ZSA_LIBRUS_STORE.getCalendarEvents() || []).forEach((ev) => {
          if (ev && ev.date) out.push(ev);
        });
      }
      if (typeof window.ZSA_LIBRUS_STORE.getHomework === "function") {
        (window.ZSA_LIBRUS_STORE.getHomework() || []).forEach((hw) => {
          const iso = String(hw?.to || "").slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
            out.push({
              id: `hw-${hw.id}`,
              date: iso,
              subject: hw.subject || "Zadanie domowe",
              teacher: hw.user || "",
              category: "Zadanie domowe",
              content: hw.title || "",
              isHomework: true,
            });
          }
        });
      }
      return out;
    }

    function getLibrusTimetableChanges() {
      if (!window.ZSA_LIBRUS_STORE || !window.ZSA_LIBRUS_STORE.isLoggedIn()) return [];
      if (typeof window.ZSA_LIBRUS_STORE.getTimetableChanges !== "function") return [];
      const list = window.ZSA_LIBRUS_STORE.getTimetableChanges();
      return Array.isArray(list) ? list : [];
    }

    function getTimetableChangesForDate(isoDate) {
      return getLibrusTimetableChanges().filter((c) => c && c.date === isoDate);
    }

    function getLibrusEventsForDate(isoDate) {
      return getAllLibrusCalendarEvents().filter((e) => e && e.date === isoDate);
    }

    function escapeCalHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function formatHumanDayLabelPl(isoDate) {
      const todayIso = formatIsoLocal(new Date());
      const tom = new Date();
      tom.setDate(tom.getDate() + 1);
      const tomorrowIso = formatIsoLocal(tom);
      const [y, m, d] = isoDate.split("-");
      const dateDisp = `${d}.${m}.${y}`;
      if (isoDate === todayIso) return `Dziś • ${dateDisp}`;
      if (isoDate === tomorrowIso) return `Jutro • ${dateDisp}`;
      const dowNames = ["Niedziela", "Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota"];
      const dt = new Date(Number(y), Number(m) - 1, Number(d));
      return `${dowNames[dt.getDay()] || ""} • ${dateDisp}`;
    }

    // Zbiorcza lista wszystkich nadchodzących zmian w planie (Librus zastępstwa/odwołania + Admin nieobecności/zastępstwa)
    function getUpcomingCombinedChanges() {
      const todayIso = formatIsoLocal(new Date());
      const items = [];

      // 1. Zastępstwa i odwołane lekcje z Librusa (tymczasowe — znikają po wylogowaniu)
      getLibrusTimetableChanges().forEach((c) => {
        if (!c || !c.date || c.date < todayIso) return;
        items.push({
          date: c.date,
          lessonNo: c.lessonNo || "",
          timeText: c.hourFrom ? `${c.hourFrom}${c.hourTo ? `–${c.hourTo}` : ""}` : c.lessonNo ? `Lekcja ${c.lessonNo}` : "",
          kind: c.isCanceled ? "canceled" : "substitution",
          kindLabel: c.isCanceled ? "Odwołana lekcja" : "Zastępstwo",
          title: c.subject || (c.isCanceled ? "Odwołana lekcja" : "Zastępstwo"),
          teacher: c.teacher || "",
          room: c.room || "",
          orgSubject: c.orgSubject || "",
          orgTeacher: c.orgTeacher || "",
          note: c.note || "",
          source: "librus",
        });
      });

      // 2. Nieobecności i zastępstwa zgłoszone przez Admina (Szkoła / Supabase)
      (cloudTeacherAbsences || []).forEach((a) => {
        if (!a || !a.date_from) return;
        const endIso = a.date_to || a.date_from;
        if (endIso < todayIso) return;
        const displayDate = a.date_from < todayIso ? todayIso : a.date_from;
        const hasSubNote = /zast[eę]pst|odwo[łl]/i.test(a.note || "");
        const isCancNote = /odwo[łl]/i.test(a.note || "") && !/zast[eę]pst/i.test(a.note || "");
        items.push({
          date: displayDate,
          dateRange: a.date_from === endIso ? a.date_from : `${a.date_from} – ${endIso}`,
          lessonNo: "",
          timeText: a.all_day ? "Cały dzień" : `${a.time_from || ""}–${a.time_to || ""}`,
          kind: isCancNote ? "canceled" : hasSubNote ? "substitution" : "absence",
          kindLabel: isCancNote ? "Odwołane (Szkoła)" : hasSubNote ? "Zastępstwo (Szkoła)" : "Nieobecność nauczyciela",
          title: a.teacher_name || "Nauczyciel",
          teacher: "",
          room: "",
          orgSubject: "",
          orgTeacher: "",
          note: a.note || "",
          source: "school",
        });
      });

      return items.sort(
        (a, b) => a.date.localeCompare(b.date) || (Number(a.lessonNo) || 99) - (Number(b.lessonNo) || 99)
      );
    }

    function renderTimetableChangeCardHtml(c) {
      const isCan = c.kind === "canceled" || c.isCanceled;
      const isSub = c.kind === "substitution" || (!isCan && c.isSubstitution);
      const cls = isCan ? "canceled" : isSub ? "substitution" : "absence";
      const srcTag = c.source === "librus" ? "Librus" : "Szkoła";
      const timePart = c.timeText || (c.hourFrom ? `${c.hourFrom}${c.hourTo ? `–${c.hourTo}` : ""}` : "");
      const lessonPart = c.lessonNo ? `Lekcja ${c.lessonNo}` : "";
      const metaLine = [lessonPart, timePart].filter(Boolean).join(" • ");
      const roomText = c.room ? c.room : "Brak wpisanej";
      const origLine = [c.orgSubject, c.orgTeacher].filter(Boolean).join(" — ");

      return `
        <div class="cal-event-card ${cls}">
          <div class="cal-event-tag">${escapeCalHtml(srcTag)} • ${escapeCalHtml(c.kindLabel || (isCan ? "Odwołana lekcja" : "Zastępstwo"))}</div>
          <div class="cal-event-title ${isCan ? "is-canceled-title" : ""}">${escapeCalHtml(c.title || c.subject || "Zmiana w planie")}</div>
          <div class="cal-event-meta">
            ${metaLine ? `<div><strong>${escapeCalHtml(metaLine)}</strong></div>` : ""}
            ${c.teacher ? `<div>Nauczyciel: <strong>${escapeCalHtml(c.teacher)}</strong></div>` : ""}
            ${isSub ? `<div>Sala: <strong>${escapeCalHtml(roomText)}</strong></div>` : (c.room ? `<div>Sala: <strong>${escapeCalHtml(c.room)}</strong></div>` : "")}
            ${origLine ? `<div class="cal-orig-lesson">Zamiast: <s>${escapeCalHtml(origLine)}</s></div>` : ""}
            ${c.note ? `<div style="margin-top:3px;color:#edf5ff;">${escapeCalHtml(c.note)}</div>` : ""}
          </div>
        </div>
      `;
    }

    // Aktualizacja licznika na zakładce "Zmiany" (bez powielania osobnego paska nad kalendarzem)
    function renderCalendarChangesStrip() {
      const badgeEl = document.getElementById("cal-changes-count");
      const allChanges = getUpcomingCombinedChanges();
      if (badgeEl) {
        if (allChanges.length > 0) {
          badgeEl.textContent = String(allChanges.length);
          badgeEl.style.display = "inline-flex";
        } else {
          badgeEl.style.display = "none";
        }
      }
    }

    // Zakładka 2 Terminarza: pełny wykaz wszystkich zastępstw, odwołanych lekcji i nieobecności pogrupowany dniami
    function renderCalendarChangesView() {
      const listEl = document.getElementById("cal-changes-list");
      const subEl = document.getElementById("cal-changes-subtitle");
      if (!listEl) return;

      const filter = document.getElementById("cal-changes-filter")?.value || "all";
      const all = getUpcomingCombinedChanges();
      const filtered = all.filter((c) => filter === "all" || c.kind === filter);
      const isLoggedIn = Boolean(window.ZSA_LIBRUS_STORE && window.ZSA_LIBRUS_STORE.isLoggedIn());

      if (subEl) {
        subEl.textContent = filtered.length === 1
          ? "1 zmiana w planie"
          : `${filtered.length} zmian w planie`;
      }

      if (filtered.length === 0) {
        listEl.innerHTML = `
          <div class="lib-empty-box" style="margin:auto;">
            <strong>Brak nadchodzących zmian</strong>
            <span>Zajęcia odbywają się zgodnie z planem.</span>
          </div>
        `;
        return;
      }

      const byDate = new Map();
      filtered.forEach((c) => {
        if (!byDate.has(c.date)) byDate.set(c.date, []);
        byDate.get(c.date).push(c);
      });

      let html = "";
      byDate.forEach((items, dateIso) => {
        html += `
          <div class="cal-changes-day-group">
            <div class="cal-changes-day-head">
              <span>${escapeCalHtml(formatHumanDayLabelPl(dateIso))}</span>
              <button type="button" class="tt-back-step-btn lib-compact-btn" data-open-day-iso="${escapeCalHtml(dateIso)}">Pokaż w kalendarzu →</button>
            </div>
            <div class="cal-changes-day-grid">
              ${items.map(renderTimetableChangeCardHtml).join("")}
            </div>
          </div>
        `;
      });

      listEl.innerHTML = html;

      listEl.querySelectorAll("[data-open-day-iso]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetIso = btn.getAttribute("data-open-day-iso");
          if (!targetIso) return;
          const [ty, tm] = targetIso.split("-").map(Number);
          calYear = ty;
          calMonth = tm - 1;
          calSelectedIso = targetIso;
          playCustomWav("select");
          if (typeof setCalendarSubMode === "function") setCalendarSubMode("cal");
          renderCalendarUI();
        });
      });
    }

    function classifyLibrusCalendarEvent(ev) {
      const cat = String(ev?.category || "").toLowerCase();
      const txt = `${cat} ${String(ev?.content || "").toLowerCase()}`;
      if (/kartk[oó]wk/i.test(cat) || /kartk[oó]wk/i.test(txt)) return "quiz";
      if (/odpowied[zź]|ustn|pytani|recytacj/i.test(cat) || /odpowied[zź]\s+ustn/i.test(txt)) return "oral";
      if (/sprawdz|klas[oó]wk|praca\s*klas|egzamin|test|dyrektor|matur/i.test(cat) || /sprawdzian|praca\s*klasowa/i.test(txt)) return "exam";
      return "librus-other";
    }

    function renderCalendarDetails(isoDate) {
      if (!calDetailsLabelEl || !calDetailsListEl) return;
      const [y, m, d] = isoDate.split("-");
      calDetailsLabelEl.textContent = `${d}.${m}.${y}`;

      const holidays = getHolidaysForDate(isoDate);
      const absences = getAbsencesForDate(isoDate);
      const librusEvents = getLibrusEventsForDate(isoDate);
      const ttChanges = getTimetableChangesForDate(isoDate);

      let dayHtml = "";
      if (holidays.length === 0 && absences.length === 0 && librusEvents.length === 0 && ttChanges.length === 0) {
        dayHtml = `
          <div class="cal-empty-clean">
            <strong>Normalny dzień zajęć</strong>
            <span>Brak zaplanowanych zmian i wydarzeń.</span>
          </div>
        `;
      } else {
        const holHtml = holidays.map((h) => {
          const isMulti = h.date_to && h.date_to !== h.date_from;
          return `
            <div class="cal-event-card holiday">
              <div class="cal-event-tag">Dzień wolny</div>
              <div class="cal-event-title">${escapeCalHtml(h.title)}</div>
              ${isMulti ? `<div class="cal-event-meta">${escapeCalHtml(h.date_from)} – ${escapeCalHtml(h.date_to)}</div>` : ""}
            </div>
          `;
        }).join("");

        const changesHtml = ttChanges.map((c) => renderTimetableChangeCardHtml({
          ...c,
          title: c.subject,
          timeText: c.hourFrom ? `${c.hourFrom}${c.hourTo ? `–${c.hourTo}` : ""}` : "",
        })).join("");

        const absHtml = absences.map((a) => {
          const isMulti = a.date_to && a.date_to !== a.date_from;
          const timePart = a.all_day ? "Cały dzień" : `${a.time_from} – ${a.time_to}`;
          return `
            <div class="cal-event-card absence">
              <div class="cal-event-tag">Nieobecność nauczyciela</div>
              <div class="cal-event-title">${escapeCalHtml(a.teacher_name)}</div>
              <div class="cal-event-meta">
                <strong>${escapeCalHtml(timePart)}</strong>${isMulti ? ` • ${escapeCalHtml(a.date_from)} – ${escapeCalHtml(a.date_to)}` : ""}
                ${a.note ? `<br/>${escapeCalHtml(a.note)}` : ""}
              </div>
            </div>
          `;
        }).join("");

        const libHtml = librusEvents.map((ev) => {
          const timeInfo = ev.timeFrom
            ? `${ev.timeFrom}${ev.timeTo ? ` – ${ev.timeTo}` : ""}`
            : ev.lessonNo
            ? `Lekcja ${ev.lessonNo}`
            : "";
          const avgInfo =
            ev.subject && window.ZSA_CALCULATOR_BRIDGE
              ? window.ZSA_CALCULATOR_BRIDGE.getSubjectAverage(ev.subject)
              : null;
          const evKind = classifyLibrusCalendarEvent(ev);
          const weightGuess = evKind === "exam" ? 6 : ev.isHomework ? 1 : 3;
          return `
            <div class="cal-event-card librus-event kind-${evKind}">
              <div class="cal-event-tag">${escapeCalHtml(ev.category || "Wydarzenie")}</div>
              <div class="cal-event-title">${escapeCalHtml(ev.subject || ev.category || "Wydarzenie szkolne")}</div>
              <div class="cal-event-meta">
                ${ev.content ? `<div style="margin-bottom:4px;color:#edf5ff;">${escapeCalHtml(ev.content)}</div>` : ""}
                ${ev.teacher ? `<strong>${escapeCalHtml(ev.teacher)}</strong>` : ""}
                ${timeInfo ? `${ev.teacher ? " • " : ""}<strong>${escapeCalHtml(timeInfo)}</strong>` : ""}
                ${avgInfo ? `<div style="margin-top:4px;">Średnia: <strong style="color:var(--ps4-plus-gold);">${avgInfo.avg}</strong> (${avgInfo.count} oc.)</div>` : ""}
              </div>
              ${
                ev.subject
                  ? `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
                      <button type="button" class="zsa-refresh-btn lib-compact-btn" data-cal-sim-subj="${escapeCalHtml(ev.subject)}" data-cal-sim-w="${weightGuess}">
                        Symuluj ocenę (waga ${weightGuess}) →
                      </button>
                    </div>`
                  : ""
              }
            </div>
          `;
        }).join("");

        dayHtml = holHtml + changesHtml + libHtml + absHtml;
      }

      calDetailsListEl.innerHTML = dayHtml;

      calDetailsListEl.querySelectorAll("[data-cal-sim-subj]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const subj = btn.getAttribute("data-cal-sim-subj");
          const w = Number(btn.getAttribute("data-cal-sim-w")) || 6;
          playCustomWav("select");
          if (window.ZSA_CALCULATOR_BRIDGE && subj) {
            window.ZSA_CALCULATOR_BRIDGE.openSubjectForExam(subj, w);
          }
        });
      });
    }

    function renderCalendarUI() {
      if (!calGridEl || !calMonthTitleEl) return;
      calMonthTitleEl.textContent = `${MONTHS_PL_NOM[calMonth]} ${calYear}`;

      const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
      const todayIso = formatIsoLocal(new Date());

      let firstWeekdayOffset = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const dow = new Date(calYear, calMonth, d).getDay();
        if (dow >= 1 && dow <= 5) {
          firstWeekdayOffset = dow - 1;
          break;
        }
      }

      let html = "";
      for (let i = 0; i < firstWeekdayOffset; i++) {
        html += `<div class="cal-day-cell empty"></div>`;
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const dow = new Date(calYear, calMonth, day).getDay();
        if (dow === 0 || dow === 6) continue;

        const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const holidays = getHolidaysForDate(iso);
        const absences = getAbsencesForDate(iso);
        const librusEvents = getLibrusEventsForDate(iso);
        const examCount = librusEvents.filter((ev) => classifyLibrusCalendarEvent(ev) === "exam").length;
        const quizCount = librusEvents.filter((ev) => classifyLibrusCalendarEvent(ev) === "quiz").length;
        const oralCount = librusEvents.filter((ev) => classifyLibrusCalendarEvent(ev) === "oral").length;
        const otherLibCount = librusEvents.filter((ev) => classifyLibrusCalendarEvent(ev) === "librus-other").length;

        const dayChanges = getTimetableChangesForDate(iso);
        const canceledCount = dayChanges.filter((c) => c.isCanceled).length;
        const subCount = dayChanges.filter((c) => !c.isCanceled).length;
        const isToday = iso === todayIso;
        const isSelected = iso === calSelectedIso;

        const classes = ["cal-day-cell"];
        if (isToday) classes.push("is-today");
        if (holidays.length) classes.push("has-holiday");
        if (absences.length) classes.push("has-absence");
        if (examCount > 0) classes.push("has-exam");
        if (quizCount > 0) classes.push("has-quiz");
        if (oralCount > 0) classes.push("has-oral");
        if (otherLibCount > 0) classes.push("has-librus-other");
        if (librusEvents.length) classes.push("has-librus-event");
        if (subCount > 0) classes.push("has-substitution");
        if (canceledCount > 0) classes.push("has-canceled");
        if (isSelected) classes.push("selected");

        html += `
          <div class="${classes.join(" ")}" data-iso="${iso}">
            <span class="cal-day-num">${day}</span>
            <div class="cal-day-dots">
              ${holidays.length ? `<i class="cal-dot holiday" title="Dzień wolny"></i>` : ""}
              ${canceledCount ? `<i class="cal-dot canceled" title="Odwołane lekcje (${canceledCount})"></i><span class="cal-can-count">${canceledCount}</span>` : ""}
              ${subCount ? `<i class="cal-dot substitution" title="Zastępstwa (${subCount})"></i><span class="cal-sub-count">${subCount}</span>` : ""}
              ${absences.length ? `<i class="cal-dot absence" title="Nieobecności nauczycieli (${absences.length})"></i><span class="cal-abs-count">${absences.length}</span>` : ""}
              ${examCount ? `<i class="cal-dot exam" title="Sprawdzian (${examCount})"></i><span class="cal-exam-count">${examCount}</span>` : ""}
              ${quizCount ? `<i class="cal-dot quiz" title="Kartkówka (${quizCount})"></i><span class="cal-quiz-count">${quizCount}</span>` : ""}
              ${oralCount ? `<i class="cal-dot oral" title="Odpowiedź ustna (${oralCount})"></i><span class="cal-oral-count">${oralCount}</span>` : ""}
              ${otherLibCount ? `<i class="cal-dot librus-other" title="Inne wydarzenie Librus (${otherLibCount})"></i><span class="cal-lib-count">${otherLibCount}</span>` : ""}
            </div>
          </div>
        `;
      }

      calGridEl.innerHTML = html;

      Array.from(calGridEl.querySelectorAll(".cal-day-cell[data-iso]")).forEach((cell) => {
        cell.addEventListener("click", () => {
          calFocusArea = "GRID";
          calSelectedIso = cell.getAttribute("data-iso");
          playCustomWav("move");
          renderCalendarUI();
          if (document.body.classList.contains("is-phone")) {
            document.getElementById("cal-details-panel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        });
      });

      const isLibLogged = Boolean(window.ZSA_LIBRUS_STORE && window.ZSA_LIBRUS_STORE.isLoggedIn());
      document.querySelectorAll("#cal-legend-bar .cal-leg-librus").forEach((el) => {
        el.classList.toggle("is-hidden", !isLibLogged);
      });

      renderCalendarDetails(calSelectedIso);
      renderCalendarChangesStrip();
    }

    window.openZsaCalendarOnDate = function (isoDate) {
      if (typeof isoDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
        const [y, m] = isoDate.split("-").map(Number);
        calYear = y;
        calMonth = m - 1;
        calSelectedIso = isoDate;
      }
      if (typeof window.openZsaAppById === "function") {
        window.openZsaAppById("calendar-app");
      }
      if (typeof setCalendarSubMode === "function") setCalendarSubMode("cal");
      renderCalendarUI();
    };

    window.openZsaCalendarChanges = function () {
      if (typeof window.openZsaAppById === "function") {
        window.openZsaAppById("calendar-app");
      }
      if (typeof setCalendarSubMode === "function") setCalendarSubMode("changes");
    };

    window.addEventListener("zsa-librus-updated", () => {
      renderCalendarUI();
      if (typeof renderCalendarChangesView === "function") renderCalendarChangesView();
      if (typeof renderExamsCountdown === "function") renderExamsCountdown();
      if (typeof renderTimetableUI === "function" && ttStep === "SCHEDULE") renderTimetableUI();
    });

    function shiftCalendarSelectedDay(deltaDays) {
      const [y, m, d] = calSelectedIso.split("-").map(Number);
      const next = new Date(y, m - 1, d + deltaDays);
      const snapped = snapDateToWeekday(next, deltaDays >= 0 ? 1 : -1);
      calYear = snapped.getFullYear();
      calMonth = snapped.getMonth();
      calSelectedIso = formatIsoLocal(snapped);
      playCustomWav("move");
      renderCalendarUI();
    }

    // Zwraca true, jeśli udało się przesunąć o tydzień w górę W TYM SAMYM MIESIĄCU; false -> jesteśmy na samej górze
    function moveCalendarUpOneRow() {
      const [y, m, d] = calSelectedIso.split("-").map(Number);
      const prevWeek = new Date(y, m - 1, d - 7);
      if (prevWeek.getMonth() !== calMonth || prevWeek.getFullYear() !== calYear) {
        return false; // Jesteśmy w górnym wierszu miesiąca -> pozwól wyjść z Terminarza
      }
      calSelectedIso = formatIsoLocal(prevWeek);
      playCustomWav("move");
      renderCalendarUI();
      return true;
    }

    document.getElementById("cal-prev-month")?.addEventListener("click", () => {
      calMonth--;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      calSelectedIso = formatIsoLocal(snapDateToWeekday(new Date(calYear, calMonth, 1), 1));
      playCustomWav("move");
      renderCalendarUI();
    });

    document.getElementById("cal-next-month")?.addEventListener("click", () => {
      calMonth++;
      if (calMonth > 11) { calMonth = 0; calYear++; }
      calSelectedIso = formatIsoLocal(snapDateToWeekday(new Date(calYear, calMonth, 1), 1));
      playCustomWav("move");
      renderCalendarUI();
    });

    document.getElementById("cal-today-btn")?.addEventListener("click", () => {
      const now = snapDateToWeekday(new Date(), 1);
      calYear = now.getFullYear();
      calMonth = now.getMonth();
      calSelectedIso = formatIsoLocal(now);
      playCustomWav("select");
      renderCalendarUI();
    });

    document.getElementById("cal-refresh-btn")?.addEventListener("click", () => {
      playCustomWav("select");
      fetchCloudScheduleData();
    });
    

    /* ============================================================================
       7F. APLIKACJA "KONTAKT" (NAWIGACJA PO MEDIACH SPOŁECZNOŚCIOWYCH I SCROLL)
       ============================================================================ */
    let contactFocusIdx = 0; // -1 = lewy przycisk Start | 0 = Facebook | 1 = Instagram | 2 = YouTube

    const contactScrollWrapEl = document.getElementById("contact-scroll-wrap");
    const contactCardsEls = () => Array.from(document.querySelectorAll("#zsa-contact-view .contact-social-card"));

    function updateContactFocusUI() {
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      const startBtnEl = document.getElementById("sub-start-btn");
      if (startBtnEl) startBtnEl.classList.toggle("focused", contactFocusIdx === -1);

      contactCardsEls().forEach((card, idx) => {
        const active = idx === contactFocusIdx;
        card.classList.toggle("pad-focused", active);
        if (active) {
          card.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }

    contactCardsEls().forEach((card, idx) => {
      card.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isContact) {
          contactFocusIdx = idx;
          updateContactFocusUI();
        }
      });
      card.addEventListener("click", () => {
        const url = card.getAttribute("data-url");
        const title = card.getAttribute("data-title") || "Kontakt ZSA";
        if (url) {
          launchUrlWithSleepDelay(url, title);
        }
      });
    });

    const CONTACT_SUPPORT_CACHE_KEY = "zsa_contact_support_cache_v2";

    const DEFAULT_SUPPORT_FALLBACK = {
      pedagog: [
        {
          name: "Agnieszka Czarnecka",
          role: "Pedagog",
          days: [
            { day: "Pn", slots: ["07:40–10:40"] },
            { day: "Wt", slots: ["07:40–10:40"] },
            { day: "Śr", slots: ["13:15–16:15"] },
            { day: "Czw", slots: ["13:15–16:15"] },
            { day: "Pt", slots: ["07:40–15:40"] }
          ]
        },
        {
          name: "Anna Karwowska",
          role: "Pedagog/terapeuta",
          days: [
            { day: "Pn", slots: ["08:00–08:55", "10:45–11:30", "15:05–17:00"] },
            { day: "Wt", slots: ["14:20–16:30"] },
            { day: "Śr", slots: ["08:00–08:55"] },
            { day: "Czw", slots: ["08:00–10:45", "11:50–12:45", "14:20–17:00"] },
            { day: "Pt", slots: ["08:00–09:40", "12:40–16:00"] }
          ]
        },
        {
          name: "Bożena Wiśniewska",
          role: "Pedagog specjalny",
          days: [
            { day: "Pn", slots: ["10:35–11:50", "13:25–16:45"] },
            { day: "Wt", slots: ["13:25–16:45"] },
            { day: "Śr", slots: ["07:55–11:00"] }
          ]
        },
        {
          name: "Magdalena Choińska",
          role: "Pedagog specjalny",
          days: [
            { day: "Pn", slots: ["13:00–15:00"] },
            { day: "Śr", slots: ["13:30–16:30"] },
            { day: "Czw", slots: ["13:00–15:00"] },
            { day: "Pt", slots: ["13:30–16:30"] }
          ]
        }
      ],
      psycholog: [
        {
          name: "Joanna Czenstkowska",
          role: "Psycholog",
          days: [
            { day: "Czw", slots: ["08:00–12:00"] }
          ]
        },
        {
          name: "Agnieszka Kłys",
          role: "Psycholog",
          days: [
            { day: "Wt", slots: ["15:00–17:15"] },
            { day: "Czw", slots: ["15:00–17:15"] }
          ]
        }
      ]
    };

    function formatSupportTimeSlots(cellEl) {
      if (!cellEl) return [];
      const clone = cellEl.cloneNode(true);
      clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
      clone.querySelectorAll("p, div, li").forEach((b) => {
        b.append("\n");
      });
      let txt = (clone.textContent || "").replace(/\u00a0/g, " ").trim();
      if (!txt || /^[-–—]+$/.test(txt)) return [];

      // Rozdziel sklejone przedziały godzinowe, np. "08.00 -8.5510.45-11.30" -> osobne linie
      txt = txt.replace(/(\d{1,2}[.:]\d{2})\s*(?=\d{1,2}[.:]\d{2}\s*[-–—])/g, "$1\n");

      const rawSlots = txt
        .split(/[\n;,]+/)
        .map((s) => s.replace(/\s+/g, " ").trim())
        .filter((s) => s && !/^[-–—]+$/.test(s));

      const normalized = [];
      rawSlots.forEach((slot) => {
        const rangeMatch = slot.match(/(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})/);
        if (rangeMatch) {
          const h1 = rangeMatch[1].padStart(2, "0");
          const m1 = rangeMatch[2];
          const h2 = rangeMatch[3].padStart(2, "0");
          const m2 = rangeMatch[4];
          const rest = slot.replace(rangeMatch[0], "").trim();
          normalized.push(rest ? `${h1}:${m1}–${h2}:${m2} (${rest})` : `${h1}:${m1}–${h2}:${m2}`);
        } else {
          normalized.push(slot);
        }
      });
      return normalized;
    }

    function shortPolishDay(dayText) {
      const low = String(dayText || "").toLowerCase().trim();
      if (low.startsWith("pon")) return "Pn";
      if (low.startsWith("wt")) return "Wt";
      if (low.startsWith("śr") || low.startsWith("sr")) return "Śr";
      if (low.startsWith("czw")) return "Czw";
      if (low.startsWith("pi") || low.startsWith("pt")) return "Pt";
      return dayText;
    }

    function parseSupportSpecialistsFromHtml(rawHtml) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawHtml || "", "text/html");
      doc.querySelectorAll("script, style, nav, header, footer, iframe").forEach((n) => n.remove());
      const scope = doc.querySelector(".entry-content, article, main") || doc.body;
      const table = scope.querySelector("table");
      if (!table) return [];

      const trList = Array.from(table.querySelectorAll("tr"));
      if (trList.length < 2) return [];

      // Zachowaj wszystkie komórki łącznie z pustą lewą górną kolumną, żeby wyrównać indeksy kolumn 1:1
      const grid = trList.map((tr) => Array.from(tr.querySelectorAll("th, td")));
      const dayRx = /^(poniedziałek|poniedzialek|wtorek|środa|sroda|czwartek|piątek|piatek)$/i;

      const firstDayRowIdx = grid.findIndex((row) =>
        row.some((td) => dayRx.test((td.textContent || "").replace(/\s+/g, " ").trim()))
      );
      if (firstDayRowIdx < 1) return [];

      const nameRow = grid[0] || [];
      const roleRow = firstDayRowIdx >= 2 ? (grid[1] || []) : [];

      // Określ kolumny specjalistów na podstawie pierwszego wiersza z dniem tygodnia
      const sampleDayRow = grid[firstDayRowIdx];
      const dayColIdx = sampleDayRow.findIndex((td) =>
        dayRx.test((td.textContent || "").replace(/\s+/g, " ").trim())
      );
      const specCount = sampleDayRow.length - (dayColIdx + 1);
      if (specCount <= 0) return [];

      // Dopasuj kolumny nazwisk/ról (obsługuje zarówno pusty <td> w lewym górnym rogu, jak i brak pustego <td>)
      const nameTextsAll = nameRow.map((td) => (td.textContent || "").replace(/\s+/g, " ").trim());
      const roleTextsAll = roleRow.map((td) => (td.textContent || "").replace(/\s+/g, " ").trim());
      const nameOffset = nameTextsAll.length >= sampleDayRow.length ? dayColIdx + 1 : Math.max(0, nameTextsAll.length - specCount);
      const roleOffset = roleTextsAll.length >= sampleDayRow.length ? dayColIdx + 1 : Math.max(0, roleTextsAll.length - specCount);

      const specialists = [];
      for (let s = 0; s < specCount; s++) {
        const name = nameTextsAll[nameOffset + s] || "";
        const role = roleTextsAll[roleOffset + s] || "";
        if (!name || /^[-–—]+$/.test(name)) continue;

        const days = [];
        for (let r = firstDayRowIdx; r < grid.length; r++) {
          const row = grid[r];
          const dayCell = row[dayColIdx];
          if (!dayCell) continue;
          const dayRaw = (dayCell.textContent || "").replace(/\s+/g, " ").trim();
          if (!dayRx.test(dayRaw)) continue;
          const slotCell = row[dayColIdx + 1 + s];
          const slots = formatSupportTimeSlots(slotCell);
          if (slots.length > 0) {
            days.push({ day: shortPolishDay(dayRaw), slots });
          }
        }
        specialists.push({ name, role, days });
      }

      return specialists;
    }

    async function fetchZsaSupportSpecialists(slug, fallbackUrl) {
      const wpApiUrl = `https://zsa.mans.edu.pl/wp-json/wp/v2/pages?slug=${encodeURIComponent(slug)}`;
      const apiText = await fetchTextWithFallback(wpApiUrl);
      if (apiText && apiText.trim().startsWith("[")) {
        try {
          const arr = JSON.parse(apiText);
          const rendered = arr?.[0]?.content?.rendered || "";
          const parsed = parseSupportSpecialistsFromHtml(rendered);
          if (parsed.length) return parsed;
        } catch (_) {}
      }
      const pageHtml = await fetchTextWithFallback(fallbackUrl);
      return pageHtml ? parseSupportSpecialistsFromHtml(pageHtml) : [];
    }

    function renderSupportBox(elId, specialists) {
      const el = document.getElementById(elId);
      if (!el) return;
      if (!Array.isArray(specialists) || specialists.length === 0) {
        el.innerHTML = `<span class="lib-muted">Brak danych o dyżurach — kliknij „Odśwież dyżury” przy połączeniu z internetem.</span>`;
        return;
      }

      el.innerHTML = `
        <div class="contact-spec-grid">
          ${specialists
            .map((sp) => {
              const daysHtml = (sp.days || []).length > 0
                ? sp.days
                    .map(
                      (d) => `
                        <div class="contact-spec-day-row">
                          <span class="contact-spec-day">${escapeHtmlDoc(d.day)}</span>
                          <div class="contact-spec-hours">
                            ${(d.slots || [])
                              .map((slot) => `<span class="contact-spec-chip">${escapeHtmlDoc(slot)}</span>`)
                              .join("")}
                          </div>
                        </div>
                      `
                    )
                    .join("")
                : `<div class="contact-spec-empty">Dyżury wg indywidualnych ustaleń</div>`;

              return `
                <div class="contact-spec-card">
                  <div class="contact-spec-head">
                    <strong class="contact-spec-name">${escapeHtmlDoc(sp.name)}</strong>
                    ${sp.role ? `<span class="contact-spec-role">${escapeHtmlDoc(sp.role)}</span>` : ""}
                  </div>
                  <div class="contact-spec-days">${daysHtml}</div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    }

    async function loadContactSupportSchedules(forceRefresh = false) {
      if (!forceRefresh) {
        try {
          const cached = JSON.parse(localStorage.getItem(CONTACT_SUPPORT_CACHE_KEY) || "null");
          if (cached && Date.now() - cached.ts < 6 * 3600 * 1000 && (cached.pedagog?.length || cached.psycholog?.length)) {
            renderSupportBox("contact-pedagog-live", cached.pedagog);
            renderSupportBox("contact-psycholog-live", cached.psycholog);
            return;
          }
        } catch (_) {}
      }

      const pedEl = document.getElementById("contact-pedagog-live");
      const psyEl = document.getElementById("contact-psycholog-live");
      if (forceRefresh) {
        if (pedEl) pedEl.innerHTML = `<span class="lib-muted">Odświeżanie dyżurów pedagogów...</span>`;
        if (psyEl) psyEl.innerHTML = `<span class="lib-muted">Odświeżanie dyżurów psychologa...</span>`;
      }

      const [pedagogLive, psychologLive] = await Promise.all([
        fetchZsaSupportSpecialists("dyzury-pedagogow", "https://zsa.mans.edu.pl/dyzury-pedagogow/"),
        fetchZsaSupportSpecialists("dyzury-psychologa", "https://zsa.mans.edu.pl/dyzury-psychologa/")
      ]);

      const pedagog = pedagogLive.length > 0 ? pedagogLive : DEFAULT_SUPPORT_FALLBACK.pedagog;
      const psycholog = psychologLive.length > 0 ? psychologLive : DEFAULT_SUPPORT_FALLBACK.psycholog;

      renderSupportBox("contact-pedagog-live", pedagog);
      renderSupportBox("contact-psycholog-live", psycholog);

      if (pedagogLive.length || psychologLive.length) {
        try {
          localStorage.setItem(CONTACT_SUPPORT_CACHE_KEY, JSON.stringify({ ts: Date.now(), pedagog, psycholog }));
        } catch (_) {}
      }
    }

    document.getElementById("contact-support-refresh-btn")?.addEventListener("click", () => {
      playCustomWav("select");
      loadContactSupportSchedules(true);
    });


    /* ============================================================================
       7F-2. APLIKACJA "NIEZBĘDNIK IT" (PROGRAMY NA LEKCJE I EGZAMINY INF.02/03/04)
       ============================================================================ */
    const IT_TOOLS_DB = [
      {
        id: "vscode",
        name: "Visual Studio Code",
        url: "https://code.visualstudio.com/",
        exams: ["INF.03", "INF.04"],
        cats: ["inf03", "inf04"],
        badge: "EDYTOR KODU • INF.03 / INF.04",
        desc: "Główny edytor do HTML5, CSS3, JavaScript, PHP, SQL, Pythona i Reacta używany na lekcjach i egzaminach praktycznych."
      },
      {
        id: "xampp",
        name: "XAMPP (Apache + MariaDB + PHP)",
        url: "https://www.apachefriends.org/pl/index.html",
        exams: ["INF.03", "INF.04"],
        cats: ["inf03", "inf04"],
        badge: "SERWER WWW & SQL • INF.03",
        desc: "Lokalny serwer Apache, PHP oraz phpMyAdmin do uruchamiania witryn i ćwiczenia zapytań bazodanowych MySQL/MariaDB."
      },
      {
        id: "teams",
        name: "Microsoft Teams",
        url: "https://teams.microsoft.com/",
        exams: ["SZKOŁA"],
        cats: ["grafika"],
        badge: "KOMUNIKACJA • ZAJĘCIA IT",
        desc: "Szkolna platforma do materiałów z lekcji, przesyłania projektów i kontaktu z nauczycielami przedmiotów zawodowych."
      },
      {
        id: "gimp",
        name: "GIMP",
        url: "https://www.gimp.org/downloads/",
        exams: ["INF.03"],
        cats: ["inf03", "grafika"],
        badge: "GRAFIKA RASTROWA • INF.03",
        desc: "Darmowy edytor grafiki używany na egzaminie INF.03 (skalowanie, kadrowanie, przezroczystość PNG, obróbka banerów)."
      },
      {
        id: "paintnet",
        name: "Paint.NET",
        url: "https://www.getpaint.net/download.html",
        exams: ["INF.03"],
        cats: ["inf03", "grafika"],
        badge: "GRAFIKA WINDOWS • INF.03",
        desc: "Szybki i lekki edytor grafiki rastrowej z warstwami dla Windows — popularna alternatywa dla GIMP-a na lekcjach WWW."
      },
      {
        id: "winscp",
        name: "WinSCP",
        url: "https://winscp.net/eng/download.php",
        exams: ["INF.02", "INF.03"],
        cats: ["inf02", "inf03"],
        badge: "SFTP / FTP / SCP • INF.02 / INF.03",
        desc: "Graficzny klient SFTP, FTP i SCP dla Windows do szybkiego przesyłania plików na serwery Linux i Windows Server."
      },
      {
        id: "putty",
        name: "PuTTY",
        url: "https://www.chiark.greenend.org.uk/~sgtatham/putty/latest.html",
        exams: ["INF.02"],
        cats: ["inf02"],
        badge: "KLIENT SSH / SERIAL • INF.02",
        desc: "Narzędzie do zdalnego łączenia się po SSH, Telnet i porcie szeregowym z serwerami Linux oraz switchami/routerami."
      },
      {
        id: "notepadpp",
        name: "Notepad++",
        url: "https://notepad-plus-plus.org/downloads/",
        exams: ["INF.02", "INF.03"],
        cats: ["inf02", "inf03"],
        badge: "EDYTOR TEKSTU • INF.02 / INF.03",
        desc: "Lekki edytor kodu i plików konfiguracyjnych dostępny na praktycznie każdym stanowisku egzaminacyjnym CKE."
      },
      {
        id: "packet-tracer",
        name: "Cisco Packet Tracer",
        url: "https://www.netacad.com/resources/lab/cisco-packet-tracer-resources",
        exams: ["INF.02"],
        cats: ["inf02"],
        badge: "SYMULATOR SIECI • INF.02",
        desc: "Symulator lokalnych sieci komputerowych (LSK / Miklsk): konfiguracja routerów, przełączników, VLAN, DHCP i adresacji IP."
      },
      {
        id: "virtualbox",
        name: "Oracle VirtualBox",
        url: "https://www.virtualbox.org/wiki/Downloads",
        exams: ["INF.02"],
        cats: ["inf02"],
        badge: "WIRTUALIZACJA • INF.02",
        desc: "Maszyny wirtualne do ćwiczeń z Windows Server, Active Directory, Ubuntu Server oraz konfiguracji interfejsów sieciowych (ASO)."
      },
      {
        id: "wireshark",
        name: "Wireshark",
        url: "https://www.wireshark.org/download.html",
        exams: ["INF.02"],
        cats: ["inf02"],
        badge: "ANALIZA SIECI • INF.02",
        desc: "Analizator pakietów i ruchu sieciowego (TCP/IP, DNS, DHCP, ICMP, HTTP) pomocny na lekcjach sieci i diagnostyki."
      },
      {
        id: "visual-studio",
        name: "Visual Studio Community",
        url: "https://visualstudio.microsoft.com/pl/vs/community/",
        exams: ["INF.04"],
        cats: ["inf04"],
        badge: "IDE C# / .NET / C++ • INF.04",
        desc: "Pełne środowisko programistyczne do aplikacji konsolowych i desktopowych (WPF, Windows Forms, .NET MAUI) na INF.04."
      },
      {
        id: "android-studio",
        name: "Android Studio",
        url: "https://developer.android.com/studio",
        exams: ["INF.04"],
        cats: ["inf04"],
        badge: "APLIKACJE MOBILNE • INF.04",
        desc: "Oficjalne środowisko do tworzenia aplikacji na Androida (Kotlin / Java / XML) z wbudowanym emulatorem pod egzamin INF.04."
      },
      {
        id: "nodejs",
        name: "Node.js (LTS) + npm",
        url: "https://nodejs.org/",
        exams: ["INF.04"],
        cats: ["inf04"],
        badge: "REACT / ANGULAR / JS • INF.04",
        desc: "Środowisko uruchomieniowe JavaScript wymagane do tworzenia aplikacji frontendowych React / Angular na egzaminie INF.04."
      },
      {
        id: "python",
        name: "Python",
        url: "https://www.python.org/downloads/",
        exams: ["INF.04"],
        cats: ["inf04"],
        badge: "PROGRAMOWANIE • INF.04 / MATURA",
        desc: "Interpreter Pythona używany na lekcjach programowania, informatyce rozszerzonej (Matura) oraz w części konsolowej INF.04."
      },
      {
        id: "git",
        name: "Git + GitHub",
        url: "https://git-scm.com/downloads",
        exams: ["INF.03", "INF.04"],
        cats: ["inf03", "inf04"],
        badge: "KONTROLA WERSJI • INF.03 / INF.04",
        desc: "System kontroli wersji do pracy nad projektami programistycznymi, repozytoriami GitHub oraz stronami na GitHub Pages."
      },
      {
        id: "dbeaver",
        name: "DBeaver Community",
        url: "https://dbeaver.io/download/",
        exams: ["INF.03", "INF.04"],
        cats: ["inf03", "inf04"],
        badge: "BAZY DANYCH SQL • SBD / PBD",
        desc: "Uniwersalny klient baz danych (MySQL, MariaDB, PostgreSQL, SQLite) z podglądem diagramów ERD i wygodnym edytorem SQL."
      },
      {
        id: "libreoffice",
        name: "LibreOffice",
        url: "https://pl.libreoffice.org/pobieranie/",
        exams: ["INF.02", "SZKOŁA"],
        cats: ["inf02", "grafika"],
        badge: "PAKIET BIUROWY • INF.02",
        desc: "Darmowy pakiet biurowy (Writer, Calc, Impress) używany do kosztorysów na INF.02, dokumentacji technicznej i prezentacji."
      },
      {
        id: "mdn",
        name: "MDN Web Docs (HTML / CSS / JS)",
        url: "https://developer.mozilla.org/pl/",
        exams: ["INF.03", "INF.04"],
        cats: ["inf03", "inf04", "egzaminy"],
        badge: "DOKUMENTACJA WEB • INF.03 / INF.04",
        desc: "Najlepsza dokumentacja znaczników HTML, właściwości CSS oraz funkcji JavaScript przydatna podczas nauki do egzaminu."
      },
      {
        id: "egzamin-informatyk",
        name: "Egzamin-Informatyk.pl (Testy)",
        url: "https://egzamin-informatyk.pl/",
        exams: ["INF.02", "INF.03", "INF.04"],
        cats: ["egzaminy", "inf02", "inf03", "inf04"],
        badge: "TESTY TEORETYCZNE • CKE",
        desc: "Baza oficjalnych pytań testowych (40 pytań z automatycznym sprawdzaniem) do egzaminów pisemnych INF.02, INF.03 i INF.04."
      },
      {
        id: "arkusze-cke",
        name: "Arkusze Praktyczne CKE (Arkusze.pl)",
        url: "https://arkusze.pl/egzamin-zawodowy/",
        exams: ["INF.02", "INF.03", "INF.04"],
        cats: ["egzaminy", "inf02", "inf03", "inf04"],
        badge: "ARKUSZE PRAKTYCZNE • CKE",
        desc: "Archiwum arkuszy praktycznych wraz z plikami źródłowymi do samodzielnego przerobienia przed egzaminem zawodowym."
      }
    ];

    let activeItToolsCat = "all";
    let itToolsSearchQuery = "";

    function renderItToolsView() {
      const gridEl = document.getElementById("it-tools-grid");
      const countEl = document.getElementById("it-tools-count");
      if (!gridEl) return;

      document.querySelectorAll("#it-tools-filters [data-it-cat]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-it-cat") === activeItToolsCat);
      });

      const q = normalizePlText(itToolsSearchQuery.trim());
      const filtered = IT_TOOLS_DB.filter((t) => {
        if (activeItToolsCat !== "all" && !t.cats.includes(activeItToolsCat)) return false;
        if (!q) return true;
        const hay = normalizePlText(`${t.name} ${t.badge} ${t.desc} ${t.exams.join(" ")} ${t.url}`);
        return hay.includes(q);
      });

      if (countEl) countEl.textContent = String(filtered.length);

      if (filtered.length === 0) {
        gridEl.innerHTML = `
          <div class="it-tools-empty">
            <strong>Brak pasujących programów</strong>
            <span>Wyczyść wyszukiwarkę lub wybierz kategorię „Wszystkie”.</span>
          </div>
        `;
        return;
      }

      gridEl.innerHTML = filtered
        .map((t) => {
          let host = "";
          try { host = new URL(t.url).hostname.replace(/^www\./, ""); } catch (_) {}
          const tagsHtml = t.exams
            .map((ex) => `<span class="it-exam-tag tag-${ex.toLowerCase().replace(/[^a-z0-9]/g, "")}">${escapeHtmlDoc(ex)}</span>`)
            .join("");
          return `
            <button type="button" class="dir-link-card it-tool-card" data-it-url="${escapeHtmlDoc(t.url)}" data-it-title="${escapeHtmlDoc(t.name)}">
              <div class="it-tool-card-top">
                <span class="dir-link-tag">${escapeHtmlDoc(t.badge)}</span>
                <div class="it-tool-tags">${tagsHtml}</div>
              </div>
              <span class="dir-link-name">${escapeHtmlDoc(t.name)}</span>
              <span class="dir-link-desc-preview">${escapeHtmlDoc(t.desc)}</span>
              <span class="dir-link-url">✕ Otwórz oficjalną stronę (${escapeHtmlDoc(host)}) ↗</span>
            </button>
          `;
        })
        .join("");

      gridEl.querySelectorAll(".it-tool-card").forEach((card) => {
        card.addEventListener("click", () => {
          const url = card.getAttribute("data-it-url");
          const title = card.getAttribute("data-it-title") || "Niezbędnik IT";
          if (url) {
            // Oficjalne strony pobierania (Microsoft, VS Code, GIMP, Teams) blokują iframe — otwórz bezpośrednio / przez Electron Web Mode
            launchUrlWithSleepDelay(url, title, { bypassWebIframe: true });
          }
        });
      });

      if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
      if (window.ZSA_I18N && typeof window.ZSA_I18N.rescanNow === "function") {
        window.ZSA_I18N.rescanNow();
      }
    }

    document.getElementById("it-tools-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-it-cat]");
      if (!btn) return;
      activeItToolsCat = btn.getAttribute("data-it-cat") || "all";
      playCustomWav("move");
      renderItToolsView();
    });

    document.getElementById("it-tools-search")?.addEventListener("input", (e) => {
      itToolsSearchQuery = e.target.value || "";
      renderItToolsView();
    });

    /* ============================================================================
       7G. SYSTEM PŁYT / KLUCZY (isDisc) ORAZ APLIKACJA "GOLDHEN" (ADMIN LOGIN)
       ============================================================================ */
    const DISC_ICON_SVG = `
      <span class="ps4-disc-icon" title="Wersja płytowa">
        <svg viewBox="0 0 24 24">
          <defs>
            <linearGradient id="ps4DiscGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#e8f6ff"/>
              <stop offset="45%" stop-color="#7ec8ff"/>
              <stop offset="100%" stop-color="#2b6cb0"/>
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="10" fill="url(#ps4DiscGrad)" stroke="rgba(255,255,255,0.75)" stroke-width="1"/>
          <circle cx="12" cy="12" r="3.4" fill="#04122c" stroke="rgba(255,255,255,0.85)" stroke-width="1"/>
        </svg>
      </span>
    `;

    const DISC_KEY_PREFIX = "ZSA-";
    const DISC_KEY_REGEX = /^ZSA-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

    let pendingDiscItem = null;
    const discModalEl = document.getElementById("ps4-disc-modal");
    const discKeyInputEl = document.getElementById("disc-key-input");
    const discKeyMsgEl = document.getElementById("disc-key-msg");

    function formatDiscKeyValue(rawValue) {
      let s = String(rawValue || "").toUpperCase();

      // Obsługa wklejenia pełnego klucza do pola z prefiksem oraz ochrona prefiksu "ZSA-"
      if (s.startsWith("ZSA-ZSA-")) {
        s = s.slice(8);
      } else if (s.startsWith("ZSA-")) {
        s = s.slice(4);
      } else if (s === "" || s === "Z" || s === "ZS" || s === "ZSA") {
        s = "";
      } else if (/^ZSA[^A-Z0-9]/.test(s)) {
        s = s.slice(4);
      } else if (/^ZSA[A-Z0-9]{8}$/.test(s)) {
        s = s.slice(3);
      }

      // Wyłącznie cyfry 0-9 oraz duże litery A-Z (maks. 8 znaków po "ZSA-")
      const body = s.replace(/[^A-Z0-9]/g, "").slice(0, 8);
      const part1 = body.slice(0, 4);
      const part2 = body.slice(4, 8);

      return part2.length > 0
        ? `${DISC_KEY_PREFIX}${part1}-${part2}`
        : `${DISC_KEY_PREFIX}${part1}`;
    }

    function enforceDiscKeyCaret() {
      if (!discKeyInputEl) return;
      const start = discKeyInputEl.selectionStart ?? 0;
      const end = discKeyInputEl.selectionEnd ?? 0;
      if (start === end && start < DISC_KEY_PREFIX.length) {
        const pos = Math.max(DISC_KEY_PREFIX.length, discKeyInputEl.value.length);
        try { discKeyInputEl.setSelectionRange(pos, pos); } catch (_) {}
      }
    }

    function syncDiscKeyInputFormat() {
      if (!discKeyInputEl) return;
      const formatted = formatDiscKeyValue(discKeyInputEl.value);
      if (discKeyInputEl.value !== formatted) {
        discKeyInputEl.value = formatted;
      }
      if (discKeyMsgEl && discKeyMsgEl.textContent) {
        discKeyMsgEl.textContent = "";
        discKeyMsgEl.classList.remove("ok");
      }
      enforceDiscKeyCaret();
    }

    function getUnlockedDiscsSet() {
      try {
        return new Set(JSON.parse(localStorage.getItem("zsa_unlocked_discs") || "[]"));
      } catch (_) {
        return new Set();
      }
    }

    function isDiscUnlocked(item) {
      if (!item || !item.isDisc) return true;
      return getUnlockedDiscsSet().has(item.id);
    }

    function markDiscUnlocked(itemId) {
      const set = getUnlockedDiscsSet();
      set.add(itemId);
      localStorage.setItem("zsa_unlocked_discs", JSON.stringify(Array.from(set)));
    }

    function isDiscModalOpen() {
      return Boolean(discModalEl && discModalEl.classList.contains("open"));
    }

    function openDiscModal(item) {
      if (!discModalEl || !item) return;
      pendingDiscItem = item;
      document.getElementById("disc-modal-cover").innerHTML = createCoverMarkup(item);
      document.getElementById("disc-modal-title").textContent = item.title;
      discKeyInputEl.value = DISC_KEY_PREFIX;
      discKeyMsgEl.textContent = "";
      discKeyMsgEl.classList.remove("ok");
      discModalEl.classList.add("open");
      playCustomWav("select");
      setTimeout(() => {
        if (window.ZSA_SPATIAL_NAV) {
          window.ZSA_SPATIAL_NAV.focusElement(discKeyInputEl);
        }
        if (isGamepadConnected && window.ZSA_PS4_OSK) {
          window.ZSA_PS4_OSK.open(discKeyInputEl);
        } else {
          discKeyInputEl.focus();
          try {
            discKeyInputEl.setSelectionRange(DISC_KEY_PREFIX.length, DISC_KEY_PREFIX.length);
          } catch (_) {}
        }
      }, 120);
    }

    function closeDiscModal() {
      if (!discModalEl) return;
      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) {
        window.ZSA_PS4_OSK.close(false);
      }
      discModalEl.classList.remove("open");
      pendingDiscItem = null;
      if (discKeyInputEl) discKeyInputEl.blur();
      if (window.ZSA_SPATIAL_NAV) window.ZSA_SPATIAL_NAV.clear();
      playCustomWav("back");
    }

    function validateAndActivateDiscKey() {
      if (!pendingDiscItem) return;
      const entered = formatDiscKeyValue(discKeyInputEl.value);
      discKeyInputEl.value = entered;

      if (entered === DISC_KEY_PREFIX) {
        discKeyMsgEl.textContent = "Wpisz klucz aktywacyjny w formacie ZSA-0000-0000.";
        discKeyMsgEl.classList.remove("ok");
        playCustomWav("back");
        return;
      }

      if (!DISC_KEY_REGEX.test(entered)) {
        discKeyMsgEl.textContent = "Nieprawidłowy format. Wymagany: ZSA-XXXX-XXXX (duże litery A–Z i cyfry 0–9).";
        discKeyMsgEl.classList.remove("ok");
        playCustomWav("back");
        return;
      }

      const allowed = Array.isArray(pendingDiscItem.discKeys)
        ? pendingDiscItem.discKeys.map((k) => String(k).trim().toUpperCase()).filter((k) => DISC_KEY_REGEX.test(k))
        : (pendingDiscItem.discKey
            ? [String(pendingDiscItem.discKey).trim().toUpperCase()].filter((k) => DISC_KEY_REGEX.test(k))
            : []);

      if (allowed.includes(entered)) {
        markDiscUnlocked(pendingDiscItem.id);
        discKeyMsgEl.textContent = "Klucz zaakceptowany! Uruchamianie gry...";
        discKeyMsgEl.classList.add("ok");
        playCustomWav("select");
        const targetItem = pendingDiscItem;
        setTimeout(() => {
          closeDiscModal();
          launchUrlWithSleepDelay(targetItem.url, targetItem.title);
        }, 420);
      } else {
        discKeyMsgEl.textContent = "Nieprawidłowy klucz. Kup grę w sklepie, aby otrzymać klucz.";
        discKeyMsgEl.classList.remove("ok");
        playCustomWav("back");
      }
    }

    document.getElementById("disc-buy-btn")?.addEventListener("click", () => {
      if (!pendingDiscItem) return;
      const shopUrl = pendingDiscItem.buyUrl || pendingDiscItem.url;
      if (shopUrl) {
        launchUrlWithSleepDelay(shopUrl, `Sklep — ${pendingDiscItem.title}`);
      }
    });

    document.getElementById("disc-activate-btn")?.addEventListener("click", validateAndActivateDiscKey);
    document.getElementById("disc-cancel-btn")?.addEventListener("click", closeDiscModal);
    discModalEl?.addEventListener("click", (e) => {
      if (e.target === discModalEl) closeDiscModal();
    });

    if (discKeyInputEl) {
      discKeyInputEl.addEventListener("input", syncDiscKeyInputFormat);
      discKeyInputEl.addEventListener("change", syncDiscKeyInputFormat);
      discKeyInputEl.addEventListener("focus", () => {
        if (!discKeyInputEl.value) discKeyInputEl.value = DISC_KEY_PREFIX;
        setTimeout(enforceDiscKeyCaret, 0);
      });
      discKeyInputEl.addEventListener("click", enforceDiscKeyCaret);
      discKeyInputEl.addEventListener("keydown", (e) => {
        const start = discKeyInputEl.selectionStart ?? 0;
        const end = discKeyInputEl.selectionEnd ?? 0;

        if (e.key === "Enter") {
          e.preventDefault();
          validateAndActivateDiscKey();
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeDiscModal();
        } else if (e.key === "Backspace" && start <= DISC_KEY_PREFIX.length && end <= DISC_KEY_PREFIX.length) {
          e.preventDefault();
        } else if (e.key === "ArrowLeft" && start <= DISC_KEY_PREFIX.length && !e.shiftKey) {
          e.preventDefault();
        }
        e.stopPropagation();
      });
    }

    /* --- Otwieranie i zamykanie widoku GoldHEN (logika panelu w osobnym pliku goldhen-admin.js) --- */
    let isGoldHenOpen = false;

    function openGoldHenApp(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (window.ZSA_DESKTOP_APP?.config?.allowAdminPanel === false) return;
      if (isSystemSleeping || isDiscModalOpen() || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (navLevel === "SUBMENU" && isGoldHenOpen) return;

      enteredSubmenuFromFolder = (navLevel === "FOLDER");
      isGoldHenOpen = true;
      navLevel = "SUBMENU";
      playCustomWav("select");
      syncUiState();
    }

    const psPlusGoldHenBtn = document.getElementById("ps-plus-goldhen-btn") || document.querySelector(".ps-plus-icon");
    if (window.ZSA_DESKTOP_APP?.config?.allowAdminPanel === false && psPlusGoldHenBtn) {
      psPlusGoldHenBtn.classList.add("desktop-admin-disabled");
      psPlusGoldHenBtn.title = "ZSA Łomża";
    }
    psPlusGoldHenBtn?.addEventListener("click", openGoldHenApp);

    document.getElementById("gh-exit-login-btn")?.addEventListener("click", () => navigateUp(true));
    document.getElementById("exit-action-shutdown")?.addEventListener("click", (e) => {
      e.stopPropagation();
      triggerZsaDesktopShutdown();
    });
    document.getElementById("exit-action-sleep")?.addEventListener("click", (e) => {
      e.stopPropagation();
      enterManualSleepMode();
    });
    document.getElementById("gh-exit-workspace-btn")?.addEventListener("click", () => navigateUp(true));


    let lastKnownPortrait = window.innerHeight >= window.innerWidth;
    let isMobileKeyboardOpen = false;
    let tvRemoteKeysRegistered = false;

    function registerSmartTvRemoteKeys() {
      if (tvRemoteKeysRegistered) return;
      tvRemoteKeysRegistered = true;
      try {
        if (window.tizen && window.tizen.tvinputdevice && typeof window.tizen.tvinputdevice.registerKeyBatch === "function") {
          window.tizen.tvinputdevice.registerKeyBatch([
            "ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue",
            "ChannelUp", "ChannelDown", "MediaRewind", "MediaFastForward",
            "MediaPlayPause", "Info", "Guide"
          ]);
        }
      } catch (_) {}
    }

    function detectRealMobile() {
      const ua = navigator.userAgent || "";
      const cfgDev = String(window.ZSA_DESKTOP_APP?.config?.device || "").toLowerCase();
      const paramDev = (new URLSearchParams(window.location.search).get("device") || "").toLowerCase();
      const urlDev = paramDev || (cfgDev && cfgDev !== "auto" ? cfgDev : "");

      const uaSmartTv = /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|Android TV|GoogleTV|AFT[A-Z0-9]+|AppleTV|tvOS|HbbTV|Viera|VIDAA|Hisense|Philips|Roku|PlayStation|Xbox|CrKey|MiTV|SHIELD|Nexus Player/i.test(ua);
      const hasTvApi = Boolean(window.tizen?.tvinputdevice || window.webOSSystem);
      const isForcedPc = urlDev === "pc";
      const isSmartTv = !isForcedPc && (urlDev === "tv" || (urlDev !== "phone" && urlDev !== "tablet" && (uaSmartTv || hasTvApi)));

      const hasTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
      const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
      const uaMobileOrTablet = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Tablet|PlayBook|Silk/i.test(ua);
      const uaDataMobile = Boolean(navigator.userAgentData && navigator.userAgentData.mobile);
      const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
      const noHover = window.matchMedia("(hover: none)").matches;

      const isTouchDevice = !isSmartTv && !isForcedPc && (
        urlDev === "phone" ||
        urlDev === "tablet" ||
        Boolean(hasTouch && (uaMobileOrTablet || isIPadOS || uaDataMobile || (coarsePointer && noHover)))
      );

      const screenType = screen.orientation && typeof screen.orientation.type === "string"
        ? screen.orientation.type
        : "";

      let isPortrait;
      if (isMobileKeyboardOpen) {
        isPortrait = lastKnownPortrait;
      } else if (/portrait/i.test(screenType)) {
        isPortrait = true;
      } else if (/landscape/i.test(screenType)) {
        isPortrait = false;
      } else {
        isPortrait = window.innerHeight >= window.innerWidth;
      }

      if (!isMobileKeyboardOpen) lastKnownPortrait = isPortrait;

      const shortestSide = Math.min(window.innerWidth, window.innerHeight);
      const isTablet = isTouchDevice && (
        urlDev === "tablet" ||
        (urlDev !== "phone" && (isIPadOS || /iPad|Tablet/i.test(ua) || shortestSide >= 620))
      );
      const isPhone = isTouchDevice && !isTablet;

      document.body.classList.toggle("is-tv", isSmartTv);
      document.body.classList.toggle("is-mobile", isTouchDevice);
      document.body.classList.toggle("is-tablet", isTablet);
      document.body.classList.toggle("is-phone", isPhone);
      document.body.classList.toggle("is-portrait", isTouchDevice && isPortrait);
      document.body.classList.toggle("is-landscape", isTouchDevice && !isPortrait);

      if (isSmartTv) registerSmartTvRemoteKeys();

      if (typeof syncShutdownDeviceGraphic === "function") syncShutdownDeviceGraphic();
      return { isTouchDevice, isTablet, isPhone, isSmartTv, isPortrait };
    }

    function isPhoneSocialLayout() {
      return document.body.classList.contains("is-phone") && !document.body.classList.contains("has-gamepad");
    }

    function updateMobileKeyboardState(open) {
      const mobile = document.body.classList.contains("is-mobile") && !document.body.classList.contains("has-gamepad");
      isMobileKeyboardOpen = Boolean(mobile && open);
      document.body.classList.toggle("mobile-kbd-open", isMobileKeyboardOpen);
    }

    document.addEventListener("focusin", (e) => {
      const el = e.target;
      if (!el || !document.body.classList.contains("is-mobile") || document.body.classList.contains("has-gamepad")) return;
      const tag = el.tagName;
      if (tag === "TEXTAREA" || (tag === "INPUT" && !["checkbox", "radio", "range", "color", "button", "submit"].includes((el.type || "text").toLowerCase()))) {
        updateMobileKeyboardState(true);
        setTimeout(() => {
          try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {}
        }, 260);
      }
    });

    document.addEventListener("focusout", () => {
      setTimeout(() => {
        const ae = document.activeElement;
        const stillTyping = ae && (ae.tagName === "TEXTAREA" || (ae.tagName === "INPUT" && !["checkbox", "radio", "range", "color"].includes((ae.type || "text").toLowerCase())));
        if (!stillTyping) updateMobileKeyboardState(false);
      }, 140);
    });

    function isPortraitTouchLayout() {
      // Tablety zawsze używają oryginalnej poziomej wstęgi PS4 (semi-mobile); telefony mają natywną siatkę 2-kolumnową
      return false;
    }

    detectRealMobile();



    /* ============================================================================
       8. MASZYNA STANÓW NAWIGACJI PS4 (ZUNIFIKOWANA: KLAWIATURA, MYSZ, DOTYK, PAD)
       ============================================================================ */
    let navLevel = "MAIN";
    let mainIndex = 0;
    let folderIndex = 0;
    let enteredSubmenuFromFolder = false;

    let cachedTileStep = 178;
    let cachedFocusX = 240;
    let cachedTileStepY = 106;
    let cachedFocusY = 165;

    function refreshLayoutMetrics() {
      const { isTouchDevice, isTablet, isPortrait } = detectRealMobile();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const bodyStyle = document.body.style;

      if (isTouchDevice) {
        let tileSize, activeSize, bottomBar, tileGap, focusX, focusY, ribbonY, previewSize, portraitX;

        if (isPortrait) {
          if (isTablet) {
            tileSize = Math.round(Math.max(108, Math.min(140, vw * 0.17)));
            activeSize = Math.round(Math.max(150, Math.min(194, vw * 0.24)));
            bottomBar = 36;
            tileGap = 16;
            focusY = Math.round(Math.max(110, Math.min(200, vh * 0.20)));
            portraitX = Math.round(Math.max(32, vw * 0.06));
          } else {
            tileSize = Math.round(Math.max(76, Math.min(102, vw * 0.22)));
            activeSize = Math.round(Math.max(106, Math.min(142, vw * 0.31)));
            bottomBar = 30;
            tileGap = 14;
            focusY = Math.round(Math.max(84, Math.min(165, vh * 0.19)));
            portraitX = Math.round(Math.max(14, vw * 0.05));
          }
          focusX = portraitX;
          ribbonY = 0;
          previewSize = tileSize;
        } else {
          if (isTablet) {
            tileSize = Math.round(Math.max(120, Math.min(156, vh * 0.21)));
            activeSize = Math.round(Math.max(170, Math.min(220, vh * 0.30)));
            bottomBar = 38;
            tileGap = 10;
            focusX = Math.round(Math.max(80, Math.min(165, vw * 0.12)));
            ribbonY = Math.round(Math.max(96, Math.min(144, vh * 0.19)));
          } else {
            tileSize = Math.round(Math.max(78, Math.min(122, vh * 0.27)));
            activeSize = Math.round(Math.max(110, Math.min(168, vh * 0.38)));
            bottomBar = 28;
            tileGap = 8;
            focusX = Math.round(Math.max(30, Math.min(100, vw * 0.09)));
            ribbonY = Math.round(Math.max(58, Math.min(100, vh * 0.19)));
          }
          focusY = ribbonY;
          portraitX = focusX;
          previewSize = Math.round(tileSize * 0.78);
        }

        bodyStyle.setProperty("--tile-size", `${tileSize}px`);
        bodyStyle.setProperty("--tile-active-size", `${activeSize}px`);
        bodyStyle.setProperty("--tile-bottom-bar", `${bottomBar}px`);
        bodyStyle.setProperty("--tile-gap", `${tileGap}px`);
        bodyStyle.setProperty("--focus-x", `${focusX}px`);
        bodyStyle.setProperty("--focus-y", `${focusY}px`);
        bodyStyle.setProperty("--ribbon-y", `${ribbonY}px`);
        bodyStyle.setProperty("--preview-tile-size", `${previewSize}px`);
        bodyStyle.setProperty("--portrait-x", `${portraitX}px`);

        cachedFocusX = focusX;
        cachedFocusY = focusY;
        cachedTileStep = tileSize + tileGap;
        cachedTileStepY = tileSize + tileGap;
      } else {
        ["--tile-size", "--tile-active-size", "--tile-bottom-bar", "--tile-gap", "--focus-x", "--focus-y", "--ribbon-y", "--preview-tile-size", "--portrait-x"]
          .forEach((prop) => bodyStyle.removeProperty(prop));

        const styles = getComputedStyle(document.body);
        const tileSize = parseFloat(styles.getPropertyValue("--tile-size")) || 168;
        const tileGap = parseFloat(styles.getPropertyValue("--tile-gap")) || 10;
        cachedFocusX = parseFloat(styles.getPropertyValue("--focus-x")) || 240;
        cachedTileStep = tileSize + tileGap;
        cachedFocusY = parseFloat(styles.getPropertyValue("--ribbon-y")) || 162;
        cachedTileStepY = cachedTileStep;
      }
    }

    const mainTrackEl = document.getElementById("main-ribbon-track");
    const folderTrackEl = document.getElementById("folder-ribbon-track");

    function createSvgOrTextMarkup(item, hidden = false) {
      const svgMarkup = (item?.svg || "").trim();
      const isGame = isGameSubmenuItem(item);
      const bg = (isGame && item?.fallbackBg)
        ? item.fallbackBg
        : "linear-gradient(155deg, var(--zsa-tile-top, #1a388c), var(--zsa-tile-bot, #102042))";
      const displayStyle = hidden ? "display:none;" : "";

      if (svgMarkup) {
        return `
          <div class="tile-system-art" style="${displayStyle}">
            ${svgMarkup}
            ${item.bottomLabel ? `<span class="tile-system-label">${item.bottomLabel}</span>` : ""}
          </div>
        `;
      }

      return `
        <div class="fallback-cover" style="${displayStyle} background:${bg};">
          <span>${item?.title || ""}</span>
        </div>
      `;
    }

    // Sub-menu (#sub-cover-box), gry i miniatury w folderze: cover.png -> svg -> sam tekst
    function createCoverMarkup(item) {
      const safeTitle = (item?.title || "").replace(/"/g, "&quot;");
      const src = (item?.cover || "").trim();

      if (!src) {
        return createSvgOrTextMarkup(item, false);
      }

      return `
        <img class="tile-cover-img" src="${src}" alt="${safeTitle}" decoding="async"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        ${createSvgOrTextMarkup(item, true)}
      `;
    }

    // Wstęga główna (Main Ribbon): svg -> cover.png -> sam tekst
    function createTileElement(item, index, onClick) {
      const tile = document.createElement("div");
      tile.className = "ps4-tile";

      let innerHtml = "";
      if (item.type === "folder") {
        const cells = item.items.slice(0, 3).map(sub => `
          <div class="folder-cell">${createCoverMarkup(sub)}</div>
        `).join("");
        innerHtml = `
          <div class="folder-grid-2x2">
            ${cells}
            <div class="folder-cell folder-icon-cell">
              <svg viewBox="0 0 24 24">
                <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
              </svg>
            </div>
          </div>
        `;
      } else if (item.type === "system" && (item.svg || "").trim()) {
        innerHtml = createSvgOrTextMarkup(item, false);
      } else {
        innerHtml = createCoverMarkup(item);
      }

      const discMarkup = item.isDisc ? DISC_ICON_SVG : "";
      const bottomBarHtml = item.type === "folder"
        ? `<svg class="down-arrow-glyph" viewBox="0 0 24 24"><path d="M12 17l-6-6h4V5h4v6h4l-6 6z"/></svg>`
        : item.isExit
          ? `<span>Wyłącz</span>`
          : `<span>Start</span>${discMarkup}`;

      tile.innerHTML = `
        <div class="ps4-tile-inner">${innerHtml}</div>
        <div class="tile-bottom-bar">${bottomBarHtml}</div>
        <div class="tile-side-title">${item.title}</div>
      `;

      tile.addEventListener("click", (e) => onClick(index, item, e));
      return tile;
    }
  function buildRibbons() {
      refreshLayoutMetrics();
      mainTrackEl.innerHTML = "";
      MAIN_RIBBON_ITEMS.forEach((item, idx) => {
        const el = createTileElement(item, idx, (clickedIdx, clickedItem, evt) => {
          if (isShuttingDown || isSystemSleeping || isDiscModalOpen() || performance.now() < wakeUpCooldownUntil) return;
          unlockAudioOnInteraction();

          if (navLevel === "SUBMENU") {
            navigateUp(true);
            return;
          }

          if (navLevel === "FOLDER") {
            navLevel = "MAIN";
            mainIndex = clickedIdx;
            playCustomWav("back");
            syncUiState();
            return;
          }

          if (mainIndex !== clickedIdx) {
            mainIndex = clickedIdx;
            if (!isPhoneSocialLayout()) {
              playCustomWav("move");
              syncUiState();
              return;
            }
          }

          if (clickedItem.isExit) {
            triggerPressAnimation();
            triggerZsaDesktopShutdown();
            return;
          }

          if (
            clickedItem.type === "folder" ||
            clickedItem.isTimetable ||
            clickedItem.isWhatsNew ||
            clickedItem.isDirections ||
            clickedItem.isTeachers ||
            clickedItem.isDocs ||
            clickedItem.isItTools ||
            clickedItem.isCalendar ||
            clickedItem.isBuses ||
            clickedItem.isContact ||
            clickedItem.isLibrus ||
            clickedItem.isCalculator ||
            clickedItem.isSettings ||
            clickedItem.isAuthors ||
            clickedItem.isGoldHen
          ) {
            navigateDown();
          } else if (evt && evt.target.closest(".tile-bottom-bar")) {
            launchActiveItem();
          } else {
            navigateDown();
          }
        });
        mainTrackEl.appendChild(el);
      });

      folderTrackEl.innerHTML = "";
      CUSTOM_GAMES_DATA.forEach((game, gIdx) => {
        const el = createTileElement({ ...game, type: "game" }, gIdx, (clickedIdx, _clickedItem, evt) => {
          if (isShuttingDown || isSystemSleeping || isDiscModalOpen() || performance.now() < wakeUpCooldownUntil) return;
          unlockAudioOnInteraction();

          if (navLevel === "SUBMENU") {
            navigateUp(true);
            return;
          }

          if (navLevel === "MAIN") {
            navLevel = "FOLDER";
            folderIndex = clickedIdx;
            playCustomWav("move");
            syncUiState();
          } else if (navLevel === "FOLDER") {
            if (folderIndex !== clickedIdx) {
              folderIndex = clickedIdx;
              if (!isPhoneSocialLayout()) {
                playCustomWav("move");
                syncUiState();
                return;
              }
            }
            if (evt && evt.target.closest(".tile-bottom-bar")) {
              launchActiveItem();
            } else {
              navigateDown();
            }
          }
        });
        folderTrackEl.appendChild(el);
      });

      syncUiState();
    }

    function getActiveGameItem() {
      if (navLevel === "SUBMENU" && isGoldHenOpen) {
        return GOLDHEN_APP_ITEM;
      }
      if (navLevel === "FOLDER" || (navLevel === "SUBMENU" && enteredSubmenuFromFolder)) {
        return CUSTOM_GAMES_DATA[folderIndex];
      }
      return MAIN_RIBBON_ITEMS[mainIndex];
    }

    function populateSubmenuScreen(item) {
      document.getElementById("sub-cover-box").innerHTML = createCoverMarkup(item);
      document.getElementById("sub-game-title").textContent = item.title;

      const zsaDirectionsViewEl = document.getElementById("zsa-directions-view");
      const zsaTeachersViewEl = document.getElementById("zsa-teachers-view");
      const zsaDocsViewEl = document.getElementById("zsa-docs-view");
      const zsaItToolsViewEl = document.getElementById("zsa-it-tools-view");
      const zsaCalendarViewEl = document.getElementById("zsa-calendar-view");
      const zsaBusesViewEl = document.getElementById("zsa-buses-view");
      const zsaContactViewEl = document.getElementById("zsa-contact-view");
      const zsaGoldHenViewEl = document.getElementById("zsa-goldhen-view");
      const gameInfoViewEl = document.getElementById("game-info-view");
      const zsaNewsViewEl = document.getElementById("zsa-news-view");
      const zsaTimetableViewEl = document.getElementById("zsa-timetable-view");
      const rightLabelEl = document.getElementById("sub-header-right-label");
      const leftNavLabelEl = document.getElementById("sub-left-nav-label");
      const startBtnEl = document.getElementById("sub-start-btn");
      const startBtnTextEl = document.getElementById("sub-start-btn-text");
      const zsaLibrusViewEl = document.getElementById("zsa-librus-view");
      const zsaCalcViewEl = document.getElementById("zsa-calculator-view");
      const zsaSettingsViewEl = document.getElementById("zsa-settings-view");
      const zsaAuthorsViewEl = document.getElementById("zsa-authors-view");
      const zsaExitViewEl = document.getElementById("zsa-exit-view");

      gameInfoViewEl.style.display = "none";
      zsaNewsViewEl.style.display = "none";
      zsaTimetableViewEl.style.display = "none";
      zsaDirectionsViewEl.style.display = "none";
      if (zsaTeachersViewEl) zsaTeachersViewEl.style.display = "none";
      if (zsaDocsViewEl) zsaDocsViewEl.style.display = "none";
      if (zsaItToolsViewEl) zsaItToolsViewEl.style.display = "none";
      if (zsaCalendarViewEl) zsaCalendarViewEl.style.display = "none";
      if (zsaBusesViewEl) zsaBusesViewEl.style.display = "none";
      if (!item.isBuses && typeof window.onCloseZsaBuses === "function") window.onCloseZsaBuses();
      if (zsaContactViewEl) zsaContactViewEl.style.display = "none";
      if (zsaGoldHenViewEl) zsaGoldHenViewEl.style.display = "none";
      if (zsaLibrusViewEl) zsaLibrusViewEl.style.display = "none";
      if (zsaCalcViewEl) zsaCalcViewEl.style.display = "none";
      if (zsaSettingsViewEl) zsaSettingsViewEl.style.display = "none";
      if (zsaAuthorsViewEl) zsaAuthorsViewEl.style.display = "none";
      if (zsaExitViewEl) zsaExitViewEl.style.display = "none";

      if (item.isWhatsNew) {
        zsaNewsViewEl.style.display = "flex";
        rightLabelEl.textContent = "Aktualności 2026";
        leftNavLabelEl.textContent = "Wieści ZSA";
        startBtnTextEl.textContent = "Portal ZSA";
        whatsNewFocusIndex = 0;
        renderZsaNewsList();
        setTimeout(scheduleMetroNewsGridLayout, 280);
        fetchLatestZsaNews2026();
      } else if (item.isTimetable) {
        zsaTimetableViewEl.style.display = "flex";
        rightLabelEl.textContent = "Rozkład Zajęć 2026";
        leftNavLabelEl.textContent = "Wybór Szkoły i Klasy";
        startBtnTextEl.textContent = "Pełny PDF";
        ttStep = "SCHOOL";
        ttFocusArea = "MAIN";
        renderTimetableUI();
      } else if (item.isDirections) {
        zsaDirectionsViewEl.style.display = "flex";
        rightLabelEl.textContent = "Technikum i Liceum";
        leftNavLabelEl.textContent = "Oferta Edukacyjna";
        startBtnTextEl.textContent = "Portal ZSA";
        dirStep = "LIST";
        dirFocusIdx = 0;
        updateDirectionsFocusUI();
      } else if (item.isTeachers) {
        if (zsaTeachersViewEl) zsaTeachersViewEl.style.display = "flex";
        rightLabelEl.textContent = "Godziny i Sale Nauczycieli (PDF)";
        leftNavLabelEl.textContent = "Wykaz Nauczycieli";
        startBtnTextEl.textContent = "Pełny PDF";
        tchStep = "LIST";
        tchFocusArea = "MAIN";
        renderTeachersUI();
        fetchCloudScheduleData();
      } else if (item.isItTools) {
        if (zsaItToolsViewEl) zsaItToolsViewEl.style.display = "flex";
        rightLabelEl.textContent = "INF.02 / INF.03 / INF.04";
        leftNavLabelEl.textContent = "Oprogramowanie IT";
        startBtnTextEl.textContent = "Kierunki ZSA";
        startBtnEl.classList.add("focused");
        const itScroll = document.getElementById("it-tools-scroll");
        if (itScroll) itScroll.scrollTop = 0;
        renderItToolsView();
      } else if (item.isDocs) {
        if (zsaDocsViewEl) zsaDocsViewEl.style.display = "flex";
        rightLabelEl.textContent = "Statuty, Regulaminy i Programy";
        leftNavLabelEl.textContent = "Dokumentacja ZSA";
        startBtnTextEl.textContent = "Pobierz Plik";
        docStep = "LIST";
        docFocusArea = "MAIN";
        renderDocsUI();
      } else if (item.isCalendar) {
        if (zsaCalendarViewEl) zsaCalendarViewEl.style.display = "flex";
        rightLabelEl.textContent = "Kalendarz ZSA";
        leftNavLabelEl.textContent = "Dni Wolne & Nieobecności";
        startBtnTextEl.textContent = "Odśwież Dane";
        calFocusArea = "GRID";
        if (typeof setCalendarSubMode === "function") setCalendarSubMode("cal");
        renderCalendarUI();
        fetchCloudScheduleData();
      } else if (item.isBuses) {
        if (zsaBusesViewEl) zsaBusesViewEl.style.display = "flex";
        rightLabelEl.textContent = "Kiedy Przyjedzie • Łomża";
        leftNavLabelEl.textContent = "Przystanek Szkolny";
        startBtnTextEl.textContent = "Kiedy Przyjedzie ↗";
        startBtnEl.classList.add("focused");
        if (typeof window.onOpenZsaBuses === "function") window.onOpenZsaBuses();
      } else if (item.isContact) {
        if (zsaContactViewEl) zsaContactViewEl.style.display = "flex";
        rightLabelEl.textContent = "Dane Kontaktowe";
        leftNavLabelEl.textContent = "Kontakt & Social Media";
        startBtnTextEl.textContent = "Portal ZSA";
        contactFocusIdx = 0;
        if (contactScrollWrapEl) contactScrollWrapEl.scrollTop = 0;
        updateContactFocusUI();
        loadContactSupportSchedules(false);
        if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
      } else if (item.isLibrus) {
        if (zsaLibrusViewEl) zsaLibrusViewEl.style.display = "flex";
        rightLabelEl.textContent = "Frekwencja i Oceny";
        leftNavLabelEl.textContent = "Szybki Librus";
        startBtnTextEl.textContent = "Portal Librus";
        startBtnEl.classList.add("focused");
        if (typeof window.onOpenSzybkiLibrus === "function") window.onOpenSzybkiLibrus();
      } else if (item.isCalculator) {
        if (zsaCalcViewEl) zsaCalcViewEl.style.display = "flex";
        rightLabelEl.textContent = "Średnia i Progi Punktowe";
        leftNavLabelEl.textContent = "Kalkulator Ocen";
        startBtnTextEl.textContent = "Szybki Librus";
        startBtnEl.classList.add("focused");
        if (typeof window.onOpenZsaCalculator === "function") window.onOpenZsaCalculator();
      } else if (item.isSettings) {
        if (zsaSettingsViewEl) zsaSettingsViewEl.style.display = "flex";
        rightLabelEl.textContent = "Personalizacja i System";
        leftNavLabelEl.textContent = "Ustawienia Systemu";
        startBtnTextEl.textContent = "Zastosuj i Wróć";
        startBtnEl.classList.add("focused");
        if (typeof window.onOpenZsaSettings === "function") window.onOpenZsaSettings();
      } else if (item.isAuthors) {
        if (zsaAuthorsViewEl) zsaAuthorsViewEl.style.display = "flex";
        rightLabelEl.textContent = "O projekcie • 4D AT";
        leftNavLabelEl.textContent = "Autorzy i Informacje";
        startBtnTextEl.textContent = "Kontakt ZSA";
        startBtnEl.classList.add("focused");
        const authorsScroll = document.getElementById("authors-scroll-wrap");
        if (authorsScroll) authorsScroll.scrollTop = 0;
      } else if (item.isExit) {
        if (zsaExitViewEl) zsaExitViewEl.style.display = "flex";
        rightLabelEl.textContent = "Opcje zasilania";
        leftNavLabelEl.textContent = "Zasilanie";
        startBtnTextEl.textContent = "Shutdown";
        startBtnEl.classList.add("focused");
      } else if (item.isGoldHen) {
        if (zsaGoldHenViewEl) zsaGoldHenViewEl.style.display = "flex";
        rightLabelEl.textContent = "Moduł Administracyjny";
        leftNavLabelEl.textContent = "Panel Admina";
        startBtnTextEl.textContent = "Wyjdź";
        startBtnEl.classList.add("focused");
        if (typeof window.renderGoldHenUI === "function") window.renderGoldHenUI();
      } else {
        gameInfoViewEl.style.display = "flex";
        rightLabelEl.textContent = "Informacje";
        leftNavLabelEl.textContent = "Informacje o grze";
        startBtnTextEl.innerHTML = item.isDisc
          ? `Start ${DISC_ICON_SVG.replace('class="ps4-disc-icon"', 'class="ps4-disc-icon inline-disc"')}`
          : "Start";
        startBtnEl.classList.add("focused");

        document.getElementById("sub-desc-tag").textContent = item.subtitle || "INFORMACJE • ZSA ŁOMŻA";
        document.getElementById("sub-desc-text").textContent = item.description || "";
        document.getElementById("sub-meta-author").textContent = item.author || "ZSA Łomża";
        document.getElementById("sub-meta-platform").textContent = item.platform || "Przeglądarka HTML5";
        document.getElementById("sub-meta-url").textContent = item.url || "https://zsalomza.github.io";
      }

      updateSubmenuBackdropMedia(item);
    }

    function isSpatialAppItem(item) {
      return Boolean(
        item &&
          (item.isLibrus ||
            item.isCalculator ||
            item.isSettings ||
            item.isGoldHen ||
            item.isCalendar ||
            item.isBuses ||
            item.isItTools ||
            item.isAuthors ||
            item.isExit)
      );
    }

    function syncUiState() {
      const verticalMode = isPortraitTouchLayout();

      if (navLevel !== "SUBMENU") {
        isGoldHenOpen = false;
        appReturnTargetId = null;
        document.body.classList.remove("submenu-xmb-theme");
        if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) window.ZSA_PS4_OSK.close(false);
        if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) window.ZSA_PS4_SELECT.close(true);
        if (window.ZSA_SPATIAL_NAV) window.ZSA_SPATIAL_NAV.clear();
        if (typeof window.onCloseZsaBuses === "function") window.onCloseZsaBuses();
      }

      if (isPhoneSocialLayout()) {
        mainTrackEl.style.transform = "";
        folderTrackEl.style.transform = "";
      } else if (verticalMode) {
        const mainTranslateY = cachedFocusY - mainIndex * cachedTileStepY;
        mainTrackEl.style.transform = `translate3d(0, ${Math.round(mainTranslateY)}px, 0)`;

        if (navLevel === "MAIN") {
          folderTrackEl.style.transform = `translate3d(0, ${Math.round(cachedFocusY)}px, 0)`;
        } else {
          const folderTranslateY = cachedFocusY - folderIndex * cachedTileStepY;
          folderTrackEl.style.transform = `translate3d(0, ${Math.round(folderTranslateY)}px, 0)`;
        }
      } else {
        const mainTranslateX = cachedFocusX - mainIndex * cachedTileStep;
        mainTrackEl.style.transform = `translate3d(${Math.round(mainTranslateX)}px, 0, 0)`;

        if (navLevel === "MAIN") {
          folderTrackEl.style.transform = `translate3d(${Math.round(cachedFocusX)}px, 0, 0)`;
        } else {
          const folderTranslateX = cachedFocusX - folderIndex * cachedTileStep;
          folderTrackEl.style.transform = `translate3d(${Math.round(folderTranslateX)}px, 0, 0)`;
        }
      }

      Array.from(mainTrackEl.children).forEach((el, idx) => {
        el.classList.toggle("active", idx === mainIndex);
      });

      Array.from(folderTrackEl.children).forEach((el, idx) => {
        el.classList.toggle("active", navLevel !== "MAIN" && idx === folderIndex);
      });

      const onFolderTile = MAIN_RIBBON_ITEMS[mainIndex]?.type === "folder";
      document.body.classList.toggle("folder-preview", !verticalMode && navLevel === "MAIN" && onFolderTile);
      document.body.classList.toggle("state-folder", navLevel === "FOLDER");
      document.body.classList.toggle("state-submenu", navLevel === "SUBMENU");
      document.body.classList.toggle("from-folder", navLevel === "SUBMENU" && enteredSubmenuFromFolder);

      const currentActiveItem = navLevel === "SUBMENU" ? getActiveGameItem() : null;
      const isInteractiveSubApp = Boolean(
        currentActiveItem && (
          currentActiveItem.isWhatsNew || currentActiveItem.isTimetable ||
          currentActiveItem.isDirections || currentActiveItem.isTeachers ||
          currentActiveItem.isItTools || currentActiveItem.isDocs || currentActiveItem.isCalendar || currentActiveItem.isBuses ||
          currentActiveItem.isContact || currentActiveItem.isLibrus ||
          currentActiveItem.isCalculator || currentActiveItem.isSettings ||
          currentActiveItem.isAuthors || currentActiveItem.isExit || currentActiveItem.isGoldHen
        )
      );
      document.body.classList.toggle("submenu-interactive-app", isInteractiveSubApp);
      document.body.classList.toggle("settings-live-bg", navLevel === "SUBMENU" && Boolean(currentActiveItem?.isSettings));

      if (navLevel === "SUBMENU") {
        populateSubmenuScreen(currentActiveItem);
        syncCrossAppReturnButtons(currentActiveItem?.id || "");
        const touchOnlyMobile = document.body.classList.contains("is-mobile") && !isGamepadConnected;
        const isSimplified = document.body.classList.contains("zsa-simplified-mode");
        if (isSimplified && window.ZSA_SPATIAL_NAV) {
          window.ZSA_SPATIAL_NAV.clear();
        } else if (isSpatialAppItem(currentActiveItem) && window.ZSA_SPATIAL_NAV && !touchOnlyMobile) {
          requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
        }
      } else {
        clearTimeout(newsImageDwellTimer);
        pauseBackdropVideo();
        if (document.activeElement && document.activeElement.tagName === "INPUT") {
          document.activeElement.blur();
        }
      }

      const btnPlayEl = document.getElementById("btn-play");
      if (btnPlayEl && !isGamepadConnected) {
        btnPlayEl.textContent = navLevel === "SUBMENU" ? "Start" : "Otwórz";
      }

      if (typeof syncPhoneChrome === "function") {
        syncPhoneChrome();
      }
      if (typeof syncSimplifiedShellUI === "function") {
        syncSimplifiedShellUI();
      }
      if (window.ZSA_SCHOOL_3D) {
        const activeIdx = navLevel === "FOLDER" ? folderIndex : mainIndex;
        const activeTotal = navLevel === "FOLDER" ? CUSTOM_GAMES_DATA.length : MAIN_RIBBON_ITEMS.length;
        window.ZSA_SCHOOL_3D.setRibbonPosition(activeIdx, activeTotal, navLevel);
      }
      syncBackgroundMusic();
    }

    function navigateLeft() {
      if (isSystemSleeping || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (isDiscModalOpen() && window.ZSA_SPATIAL_NAV) {
        window.ZSA_SPATIAL_NAV.move("left");
        return;
      }

      if (navLevel === "SUBMENU") {
        const activeItem = getActiveGameItem();

        if (isSpatialAppItem(activeItem) && window.ZSA_SPATIAL_NAV) {
          window.ZSA_SPATIAL_NAV.move("left");
          return;
        }

        if (activeItem?.isContact) {
          if (contactFocusIdx > 0) contactFocusIdx--;
          else contactFocusIdx = -1;
          playCustomWav("move");
          updateContactFocusUI();
          return;
        }

        if (activeItem?.isDocs) {
          if (docFocusArea === "BACK_BTN" || docFocusArea === "SEARCH_INPUT") {
            if (docSearchInputEl) docSearchInputEl.blur();
            docFocusArea = "START_BTN";
          } else if (docStep === "LIST" && docFocusArea === "MAIN") {
            if (docFocusIdx >= 3) docFocusIdx = Math.min(2, docFocusIdx - 3);
            else docFocusArea = "START_BTN";
          } else {
            docFocusArea = "START_BTN";
          }
          playCustomWav("move");
          syncDocsFocusVisuals();
          return;
        }

        if (activeItem?.isDirections) {
          if (dirStep === "LIST") {
            if (dirFocusIdx >= 2) dirFocusIdx -= 2;
            else dirFocusIdx = -1;
          } else {
            if (dirDetailFocus === "BACK_BTN") dirDetailFocus = "OPEN_URL";
            else dirDetailFocus = "START_BTN";
          }
          playCustomWav("move");
          updateDirectionsFocusUI();
          return;
        }

        if (activeItem?.isWhatsNew) {
          if (whatsNewFocusIndex >= 0) {
            const cards = Array.from(document.querySelectorAll("#zsa-news-list .zsa-news-card"));
            const leftIdx = findMetroTileInDirection(cards, whatsNewFocusIndex, "left");
            whatsNewFocusIndex = leftIdx !== -1 ? leftIdx : -2;
            playCustomWav("move");
            updateWhatsNewFocusUI();
          } else if (whatsNewFocusIndex !== -2) {
            whatsNewFocusIndex = -2;
            playCustomWav("move");
            updateWhatsNewFocusUI();
          }
          return;
        }

        if (activeItem?.isTimetable) {
          if (ttFocusArea === "WHERE_NOW") {
            const controls = getTimetableWhereNowControls();
            if (ttWhereFocusIdx > 0) {
              ttWhereFocusIdx--;
            } else {
              ttFocusArea = "PDF_BTN";
            }
            playCustomWav("move");
            syncTimetableFocusVisuals();
            return;
          }
          if (ttFocusArea === "BACK_BTN") {
            ttFocusArea = "PDF_BTN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
            return;
          }
          if (ttStep === "SCHOOL" && ttFocusArea === "MAIN") {
            if (ttSchoolFocusIdx > 0) ttSchoolFocusIdx--;
            else ttFocusArea = "PDF_BTN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
          } else if (ttStep === "CLASS" && ttFocusArea === "MAIN") {
            const cards = Array.from(ttClassStepEl.querySelectorAll(".tt-class-card"));
            const curCard = cards[ttClassFocusIdx];
            const prevCard = cards[ttClassFocusIdx - 1];
            if (prevCard && curCard && Math.abs(prevCard.getBoundingClientRect().top - curCard.getBoundingClientRect().top) < 18) {
              ttClassFocusIdx--;
            } else {
              ttFocusArea = "PDF_BTN";
            }
            playCustomWav("move");
            syncTimetableFocusVisuals();
          } else if (ttStep === "SCHEDULE" && ttFocusArea === "MAIN") {
            ttFocusArea = "PDF_BTN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
          }
          return;
        }

        if (activeItem?.isTeachers) {
          if (tchFocusArea === "BACK_BTN" || tchFocusArea === "SEARCH_INPUT") {
            if (tchSearchInputEl) tchSearchInputEl.blur();
            tchFocusArea = "PDF_BTN";
            playCustomWav("move");
            syncTeachersFocusVisuals();
            return;
          }
          if (tchStep === "LIST" && tchFocusArea === "MAIN") {
            const cards = Array.from(tchListStepEl.querySelectorAll(".tch-card"));
            const curCard = cards[tchFocusIdx];
            const prevCard = cards[tchFocusIdx - 1];
            if (prevCard && curCard && Math.abs(prevCard.getBoundingClientRect().top - curCard.getBoundingClientRect().top) < 18) {
              tchFocusIdx--;
            } else {
              tchFocusArea = "PDF_BTN";
            }
          } else {
            tchFocusArea = "PDF_BTN";
          }
          playCustomWav("move");
          syncTeachersFocusVisuals();
          return;
        }

        return;
      }

      if (navLevel === "MAIN") {
        if (mainIndex > 0) {
          mainIndex--;
          playCustomWav("move");
          syncUiState();
        }
      } else if (navLevel === "FOLDER") {
        if (folderIndex > 0) {
          folderIndex--;
          playCustomWav("move");
          syncUiState();
        }
      }
    }

    function navigateRight() {
      if (isSystemSleeping || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (isDiscModalOpen() && window.ZSA_SPATIAL_NAV) {
        window.ZSA_SPATIAL_NAV.move("right");
        return;
      }

      if (navLevel === "SUBMENU") {
        const activeItem = getActiveGameItem();

        if (isSpatialAppItem(activeItem) && window.ZSA_SPATIAL_NAV) {
          window.ZSA_SPATIAL_NAV.move("right");
          return;
        }

        if (activeItem?.isContact) {
          const maxIdx = contactCardsEls().length - 1;
          if (contactFocusIdx < maxIdx) {
            contactFocusIdx++;
            playCustomWav("move");
            updateContactFocusUI();
          }
          return;
        }

        if (activeItem?.isDocs) {
          if (docFocusArea === "START_BTN") {
            docFocusArea = docStep === "READER" ? "OPEN_FILE_BTN" : "MAIN";
          } else if (docStep === "LIST" && docFocusArea === "MAIN" && docFocusIdx < 3) {
            docFocusIdx = Math.min(DOCS_LIBRARY_DB.length - 1, docFocusIdx + 3);
          } else if (docStep === "READER") {
            docFocusArea = "BACK_BTN";
          }
          playCustomWav("move");
          syncDocsFocusVisuals();
          return;
        }

        if (activeItem?.isDirections) {
          if (dirStep === "LIST") {
            if (dirFocusIdx === -1) dirFocusIdx = 0;
            else if (dirFocusIdx < 2) dirFocusIdx += 2;
          } else {
            if (dirDetailFocus === "START_BTN") dirDetailFocus = "OPEN_URL";
            else if (dirDetailFocus === "OPEN_URL") dirDetailFocus = "BACK_BTN";
          }
          playCustomWav("move");
          updateDirectionsFocusUI();
          return;
        }

        if (activeItem?.isWhatsNew) {
          if (whatsNewFocusIndex < 0) {
            whatsNewFocusIndex = 0;
            playCustomWav("move");
            updateWhatsNewFocusUI();
          } else {
            const cards = Array.from(document.querySelectorAll("#zsa-news-list .zsa-news-card"));
            const rightIdx = findMetroTileInDirection(cards, whatsNewFocusIndex, "right");
            if (rightIdx !== -1) {
              whatsNewFocusIndex = rightIdx;
              playCustomWav("move");
              updateWhatsNewFocusUI();
            }
          }
          return;
        }

        if (activeItem?.isTimetable) {
          if (ttFocusArea === "WHERE_NOW") {
            const controls = getTimetableWhereNowControls();
            if (ttWhereFocusIdx < controls.length - 1) {
              ttWhereFocusIdx++;
              playCustomWav("move");
              syncTimetableFocusVisuals();
            }
            return;
          }
          if (ttFocusArea === "PDF_BTN") {
            ttFocusArea = "MAIN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
            return;
          }
          if (ttStep === "SCHOOL" && ttFocusArea === "MAIN" && ttSchoolFocusIdx < 1) {
            ttSchoolFocusIdx++;
            playCustomWav("move");
            syncTimetableFocusVisuals();
          } else if (ttStep === "CLASS" && ttFocusArea === "MAIN") {
            const list = DEFAULT_TIMETABLE_DB[ttSchoolKey] || [];
            if (ttClassFocusIdx < list.length - 1) {
              ttClassFocusIdx++;
              playCustomWav("move");
              syncTimetableFocusVisuals();
            }
          } else if (ttStep === "SCHEDULE" && ttFocusArea === "MAIN") {
            ttFocusArea = "BACK_BTN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
          }
          return;
        }

        if (activeItem?.isTeachers) {
          if (tchFocusArea === "PDF_BTN") {
            tchFocusArea = "MAIN";
            playCustomWav("move");
            syncTeachersFocusVisuals();
            return;
          }
          if (tchStep === "LIST" && tchFocusArea === "MAIN") {
            const filtered = getFilteredTeachers();
            if (tchFocusIdx < filtered.length - 1) {
              tchFocusIdx++;
              playCustomWav("move");
              syncTeachersFocusVisuals();
            }
          } else if (tchStep === "SCHEDULE" && tchFocusArea === "MAIN") {
            tchFocusArea = "BACK_BTN";
            playCustomWav("move");
            syncTeachersFocusVisuals();
          }
          return;
        }

        return;
      }

      if (navLevel === "MAIN") {
        if (mainIndex < MAIN_RIBBON_ITEMS.length - 1) {
          mainIndex++;
          playCustomWav("move");
          syncUiState();
        }
      } else if (navLevel === "FOLDER") {
        if (folderIndex < CUSTOM_GAMES_DATA.length - 1) {
          folderIndex++;
          playCustomWav("move");
          syncUiState();
        }
      }
    }

    let ttWhereFocusIdx = 0;
    function getTimetableWhereNowControls() {
      const ids = ["tt-where-select", "tt-where-open-btn", "tt-myclass-jump-btn"];
      return ids
        .map((id) => document.getElementById(id))
        .filter((el) => el && window.getComputedStyle(el).display !== "none");
    }

    const _baseSyncTimetableFocusVisuals = syncTimetableFocusVisuals;
    syncTimetableFocusVisuals = function () {
      _baseSyncTimetableFocusVisuals();
      const controls = getTimetableWhereNowControls();
      controls.forEach((el, idx) => {
        el.classList.toggle("pad-focused", ttStep === "SCHOOL" && ttFocusArea === "WHERE_NOW" && idx === ttWhereFocusIdx);
      });
    };

    function navigateDown() {
      if (isSystemSleeping || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (isDiscModalOpen() && window.ZSA_SPATIAL_NAV) {
        window.ZSA_SPATIAL_NAV.move("down");
        return;
      }

      if (navLevel === "SUBMENU") {
        const activeItem = getActiveGameItem();

        if (isSpatialAppItem(activeItem) && window.ZSA_SPATIAL_NAV) {
          window.ZSA_SPATIAL_NAV.move("down");
          return;
        }

        if (activeItem?.isContact) {
          if (contactFocusIdx === -1) {
            contactFocusIdx = 0;
            playCustomWav("move");
            updateContactFocusUI();
          } else if (contactScrollWrapEl) {
            contactScrollWrapEl.scrollBy({ top: 150, behavior: "smooth" });
            playCustomWav("move");
          }
          return;
        }

        if (activeItem?.isDocs) {
          if (docFocusArea === "SEARCH_INPUT" || docFocusArea === "BACK_BTN") {
            if (docSearchInputEl) docSearchInputEl.blur();
            docFocusArea = "MAIN";
            playCustomWav("move");
            syncDocsFocusVisuals();
            return;
          }
          if (docStep === "LIST" && docFocusArea === "MAIN") {
            if (docFocusIdx !== 2 && docFocusIdx < DOCS_LIBRARY_DB.length - 1) {
              docFocusIdx++;
              playCustomWav("move");
              syncDocsFocusVisuals();
            }
          } else if (docStep === "READER") {
            docReaderStepEl.scrollBy({ top: 170, behavior: "smooth" });
            playCustomWav("move");
          }
          return;
        }

        if (activeItem?.isDirections) {
          if (dirStep === "LIST") {
            if (dirFocusIdx === -1) dirFocusIdx = 0;
            else if (dirFocusIdx === 0 || dirFocusIdx === 2) dirFocusIdx++;
            playCustomWav("move");
            updateDirectionsFocusUI();
          } else {
            if (dirDetailFocus === "BACK_BTN") {
              dirDetailFocus = "OPEN_URL";
              updateDirectionsFocusUI();
            }
            dirDetailStepEl.scrollBy({ top: 150, behavior: "smooth" });
            playCustomWav("move");
          }
          return;
        }

        if (activeItem?.isWhatsNew) {
          if (whatsNewFocusIndex < 0) {
            whatsNewFocusIndex = 0;
            playCustomWav("move");
            updateWhatsNewFocusUI();
          } else {
            const cards = Array.from(document.querySelectorAll("#zsa-news-list .zsa-news-card"));
            const downIdx = findMetroTileInDirection(cards, whatsNewFocusIndex, "down");
            if (downIdx !== -1) {
              whatsNewFocusIndex = downIdx;
              playCustomWav("move");
              updateWhatsNewFocusUI();
            }
          }
          return;
        }

        if (activeItem?.isTimetable) {
          if (ttFocusArea === "BACK_BTN") {
            ttFocusArea = "MAIN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
            return;
          }
          if (ttStep === "SCHOOL" && ttFocusArea === "MAIN") {
            const controls = getTimetableWhereNowControls();
            if (controls.length > 0) {
              ttFocusArea = "WHERE_NOW";
              ttWhereFocusIdx = 0;
              playCustomWav("move");
              syncTimetableFocusVisuals();
            }
            return;
          }
          if (ttStep === "CLASS" && ttFocusArea === "MAIN") {
            const cards = Array.from(ttClassStepEl.querySelectorAll(".tt-class-card"));
            const alignedBelowIdx = findVerticallyAlignedCardIndex(cards, ttClassFocusIdx, 1);
            if (alignedBelowIdx !== -1) {
              ttClassFocusIdx = alignedBelowIdx;
              playCustomWav("move");
              syncTimetableFocusVisuals();
            }
          } else if (ttStep === "SCHEDULE") {
            ttFocusArea = "MAIN";
            syncTimetableFocusVisuals();
            ttScheduleStepEl.scrollBy({ top: 160, behavior: "smooth" });
            playCustomWav("move");
          }
          return;
        }

        if (activeItem?.isTeachers) {
          if (tchFocusArea === "SEARCH_INPUT" || tchFocusArea === "BACK_BTN") {
            if (tchSearchInputEl) tchSearchInputEl.blur();
            tchFocusArea = "MAIN";
            playCustomWav("move");
            syncTeachersFocusVisuals();
            return;
          }
          if (tchStep === "LIST" && tchFocusArea === "MAIN") {
            const cards = Array.from(tchListStepEl.querySelectorAll(".tch-card"));
            const alignedBelowIdx = findVerticallyAlignedCardIndex(cards, tchFocusIdx, 1);
            if (alignedBelowIdx !== -1) {
              tchFocusIdx = alignedBelowIdx;
              playCustomWav("move");
              syncTeachersFocusVisuals();
            }
          } else if (tchStep === "SCHEDULE") {
            tchFocusArea = "MAIN";
            syncTeachersFocusVisuals();
            tchScheduleStepEl.scrollBy({ top: 160, behavior: "smooth" });
            playCustomWav("move");
          }
          return;
        }

        return;
      }

      if (navLevel === "MAIN") {
        const current = MAIN_RIBBON_ITEMS[mainIndex];
        if (current.type === "folder") {
          navLevel = "FOLDER";
          playCustomWav("move");
          syncUiState();
        } else {
          enteredSubmenuFromFolder = false;
          navLevel = "SUBMENU";
          playCustomWav("select");
          syncUiState();
        }
      } else if (navLevel === "FOLDER") {
        enteredSubmenuFromFolder = true;
        navLevel = "SUBMENU";
        playCustomWav("select");
        syncUiState();
      }
    }

    function navigateUp(isBackButton = false) {
      if (isSystemSleeping || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) {
        if (isBackButton) window.ZSA_PS4_OSK.close(false);
        return;
      }

      if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) {
        if (isBackButton) window.ZSA_PS4_SELECT.close(false);
        return;
      }

      if (isDiscModalOpen()) {
        if (isBackButton) {
          closeDiscModal();
        } else if (window.ZSA_SPATIAL_NAV) {
          window.ZSA_SPATIAL_NAV.move("up");
        }
        return;
      }

      if (navLevel === "SUBMENU") {
        const activeItem = getActiveGameItem();

        if (isSpatialAppItem(activeItem) && window.ZSA_SPATIAL_NAV) {
          if (isBackButton) {
            if (activeItem.isGoldHen && typeof window.isGoldHenEditorOpen === "function" && window.isGoldHenEditorOpen()) {
              window.closeGoldHenEditor();
              requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
              return;
            }
            if (activeItem.isLibrus && typeof window.goBackSzybkiLibrusStep === "function" && window.goBackSzybkiLibrusStep()) {
              requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
              return;
            }
            if (activeItem.isCalculator && typeof window.goBackZsaCalculatorStep === "function" && window.goBackZsaCalculatorStep()) {
              requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
              return;
            }
            if (document.body.classList.contains("zsa-simplified-mode")) return;
            // Wyjście prosto do wstęgi
            navLevel = enteredSubmenuFromFolder ? "FOLDER" : "MAIN";
            playCustomWav("back");
            syncUiState();
            return;
          }

          const res = window.ZSA_SPATIAL_NAV.move("up");
          if (res === "EXIT_UP") {
            navLevel = enteredSubmenuFromFolder ? "FOLDER" : "MAIN";
            playCustomWav("back");
            syncUiState();
          }
          return;
        }

        if (activeItem?.isContact && !isBackButton && contactScrollWrapEl && contactScrollWrapEl.scrollTop > 10) {
          contactScrollWrapEl.scrollBy({ top: -150, behavior: "smooth" });
          playCustomWav("move");
          return;
        }

        if (activeItem?.isDocs) {
          if (docStep === "READER") {
            if (isBackButton) {
              closeDocReader();
              return;
            }
            if (docReaderStepEl.scrollTop > 10) {
              docReaderStepEl.scrollBy({ top: -170, behavior: "smooth" });
              playCustomWav("move");
              return;
            }
            closeDocReader();
            return;
          } else if (docStep === "LIST" && !isBackButton) {
            if (docFocusArea === "MAIN" && docFocusIdx !== 0 && docFocusIdx !== 3) {
              docFocusIdx--;
              playCustomWav("move");
              syncDocsFocusVisuals();
              return;
            } else if (docFocusArea === "MAIN") {
              docFocusArea = "SEARCH_INPUT";
              playCustomWav("move");
              syncDocsFocusVisuals();
              return;
            }
          }
        }

        if (activeItem?.isDirections) {
          if (dirStep === "DETAIL") {
            if (isBackButton) {
              closeDirectionDetail();
              return;
            }
            if (dirDetailStepEl.scrollTop > 10) {
              dirDetailStepEl.scrollBy({ top: -150, behavior: "smooth" });
              playCustomWav("move");
              return;
            }
            if (dirDetailFocus !== "BACK_BTN") {
              dirDetailFocus = "BACK_BTN";
              playCustomWav("move");
              updateDirectionsFocusUI();
              return;
            }
            closeDirectionDetail();
            return;
          }
          if (!isBackButton && (dirFocusIdx === 1 || dirFocusIdx === 3)) {
            dirFocusIdx--;
            playCustomWav("move");
            updateDirectionsFocusUI();
            return;
          }
        }

        if (activeItem?.isWhatsNew && !isBackButton) {
          if (whatsNewFocusIndex >= 0) {
            const cards = Array.from(document.querySelectorAll("#zsa-news-list .zsa-news-card"));
            const upIdx = findMetroTileInDirection(cards, whatsNewFocusIndex, "up");
            whatsNewFocusIndex = upIdx !== -1 ? upIdx : -1;
            playCustomWav("move");
            updateWhatsNewFocusUI();
            return;
          }
        }

        if (activeItem?.isTimetable) {
          if (ttStep === "SCHOOL" && ttFocusArea === "WHERE_NOW" && !isBackButton) {
            ttFocusArea = "MAIN";
            playCustomWav("move");
            syncTimetableFocusVisuals();
            return;
          }
          if (ttStep === "SCHEDULE") {
            if (!isBackButton && ttScheduleStepEl.scrollTop > 10) {
              ttScheduleStepEl.scrollBy({ top: -160, behavior: "smooth" });
              playCustomWav("move");
              return;
            }
            if (!isBackButton && ttFocusArea !== "BACK_BTN") {
              ttFocusArea = "BACK_BTN";
              playCustomWav("move");
              syncTimetableFocusVisuals();
              return;
            }
            ttStep = "CLASS";
            ttFocusArea = "MAIN";
            playCustomWav("back");
            renderTimetableUI();
            return;
          } else if (ttStep === "CLASS") {
            if (isBackButton) {
              ttStep = "SCHOOL";
              ttFocusArea = "MAIN";
              playCustomWav("back");
              renderTimetableUI();
              return;
            }
            if (ttFocusArea === "MAIN") {
              const cards = Array.from(ttClassStepEl.querySelectorAll(".tt-class-card"));
              const alignedAboveIdx = findVerticallyAlignedCardIndex(cards, ttClassFocusIdx, -1);
              if (alignedAboveIdx !== -1) {
                ttClassFocusIdx = alignedAboveIdx;
                playCustomWav("move");
                syncTimetableFocusVisuals();
                return;
              }
              ttFocusArea = "BACK_BTN";
              playCustomWav("move");
              syncTimetableFocusVisuals();
              return;
            } else if (ttFocusArea === "BACK_BTN") {
              ttStep = "SCHOOL";
              ttFocusArea = "MAIN";
              playCustomWav("back");
              renderTimetableUI();
              return;
            }
          }
        }

        if (activeItem?.isTeachers) {
          if (tchStep === "SCHEDULE") {
            if (!isBackButton && tchScheduleStepEl.scrollTop > 10) {
              tchScheduleStepEl.scrollBy({ top: -160, behavior: "smooth" });
              playCustomWav("move");
              return;
            }
            if (!isBackButton && tchFocusArea !== "BACK_BTN") {
              tchFocusArea = "BACK_BTN";
              playCustomWav("move");
              syncTeachersFocusVisuals();
              return;
            }
            tchStep = "LIST";
            tchFocusArea = "MAIN";
            playCustomWav("back");
            renderTeachersUI();
            return;
          } else if (tchStep === "LIST" && !isBackButton) {
            if (tchFocusArea === "MAIN") {
              const cards = Array.from(tchListStepEl.querySelectorAll(".tch-card"));
              const alignedAboveIdx = findVerticallyAlignedCardIndex(cards, tchFocusIdx, -1);
              if (alignedAboveIdx !== -1) {
                tchFocusIdx = alignedAboveIdx;
                playCustomWav("move");
                syncTeachersFocusVisuals();
                return;
              }
              tchFocusArea = "SEARCH_INPUT";
              playCustomWav("move");
              syncTeachersFocusVisuals();
              return;
            }
          }
        }

        if (document.body.classList.contains("zsa-simplified-mode")) return;
        navLevel = enteredSubmenuFromFolder ? "FOLDER" : "MAIN";
        playCustomWav("back");
        syncUiState();
      } else if (navLevel === "FOLDER") {
        navLevel = "MAIN";
        playCustomWav("back");
        syncUiState();
      }
    }

    function triggerPressAnimation() {
      const startBtn = document.getElementById("sub-start-btn");
      if (navLevel === "SUBMENU" && startBtn) {
        startBtn.classList.add("pressed");
        setTimeout(() => startBtn.classList.remove("pressed"), 160);
      } else {
        const activeTile = (navLevel === "FOLDER" ? folderTrackEl : mainTrackEl).querySelector(".ps4-tile.active");
        if (activeTile) {
          activeTile.classList.add("pressed");
          setTimeout(() => activeTile.classList.remove("pressed"), 160);
        }
      }
    }

    function launchActiveItem(inputSource = "key") {
      if (isShuttingDown || isSystemSleeping || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (isDiscModalOpen() && window.ZSA_SPATIAL_NAV) {
        window.ZSA_SPATIAL_NAV.activate(inputSource);
        return;
      }

      if (navLevel === "MAIN") {
        const curr = MAIN_RIBBON_ITEMS[mainIndex];
        if (curr?.isExit) {
          triggerPressAnimation();
          triggerZsaDesktopShutdown();
          return;
        }
        if (
          curr.type === "folder" ||
          curr.isWhatsNew ||
          curr.isLibrus ||
          curr.isCalculator ||
          curr.isSettings ||
          curr.isAuthors ||
          curr.isTimetable ||
          curr.isDirections ||
          curr.isTeachers ||
          curr.isItTools ||
          curr.isDocs ||
          curr.isCalendar ||
          curr.isBuses ||
          curr.isContact ||
          curr.isGoldHen
        ) {
          navigateDown();
          return;
        }
      }

      const item = getActiveGameItem();

      if (navLevel === "SUBMENU" && isSpatialAppItem(item) && window.ZSA_SPATIAL_NAV) {
        window.ZSA_SPATIAL_NAV.activate(inputSource);
        return;
      }

      if (navLevel === "SUBMENU" && item?.isContact) {
        if (contactFocusIdx >= 0) {
          const card = contactCardsEls()[contactFocusIdx];
          if (card) {
            const url = card.getAttribute("data-url");
            const title = card.getAttribute("data-title") || "Kontakt ZSA";
            if (url) launchUrlWithSleepDelay(url, title);
          }
          return;
        }
      }

      if (navLevel === "SUBMENU" && item?.isDocs) {
        const currentDoc = DOCS_LIBRARY_DB.find((d) => d.id === docSelectedId) || DOCS_LIBRARY_DB[docFocusIdx] || DOCS_LIBRARY_DB[0];
        if (docFocusArea === "START_BTN" || docFocusArea === "OPEN_FILE_BTN") {
          triggerPressAnimation();
          launchUrlWithSleepDelay(currentDoc.file, currentDoc.title);
          return;
        }
        if (docFocusArea === "BACK_BTN") {
          closeDocReader();
          return;
        }
        if (docFocusArea === "SEARCH_INPUT") {
          if (docSearchInputEl) {
            if ((inputSource === "gamepad" || isGamepadConnected) && window.ZSA_PS4_OSK) {
              window.ZSA_PS4_OSK.open(docSearchInputEl);
            } else {
              docSearchInputEl.focus();
            }
          }
          return;
        }
        if (docStep === "LIST") {
          const targetDoc = DOCS_LIBRARY_DB[docFocusIdx] || DOCS_LIBRARY_DB[0];
          openDocReader(targetDoc.id);
          return;
        } else if (docStep === "READER") {
          triggerPressAnimation();
          launchUrlWithSleepDelay(currentDoc.file, currentDoc.title);
          return;
        }
      }

      if (navLevel === "SUBMENU" && item?.isDirections) {
        if (dirStep === "LIST") {
          if (dirFocusIdx >= 0) {
            openDirectionDetail(dirFocusIdx);
            return;
          }
        } else if (dirStep === "DETAIL") {
          if (dirDetailFocus === "BACK_BTN") {
            closeDirectionDetail();
            return;
          } else if (dirDetailFocus === "OPEN_URL") {
            const data = DIRECTIONS_CONTENT_DB[dirSelectedIdx];
            if (data && data.url) {
              launchUrlWithSleepDelay(data.url, data.title);
            }
            return;
          }
        }
      }

      if (navLevel === "SUBMENU" && item?.isWhatsNew) {
        if (whatsNewFocusIndex === -1) {
          playCustomWav("select");
          fetchLatestZsaNews2026();
          return;
        } else if (whatsNewFocusIndex >= 0) {
          const art = getVisibleNewsArticles()[whatsNewFocusIndex];
          if (art && art.url) {
            launchUrlWithSleepDelay(art.url, art.title);
          }
          return;
        }
      }

      if (navLevel === "SUBMENU" && item?.isTimetable) {
        if (ttFocusArea === "WHERE_NOW") {
          const controls = getTimetableWhereNowControls();
          const target = controls[ttWhereFocusIdx];
          if (target) {
            if (target.tagName === "SELECT" && window.ZSA_PS4_SELECT) {
              window.ZSA_PS4_SELECT.open(target);
            } else {
              target.click();
            }
          }
          return;
        }
        if (ttFocusArea === "PDF_BTN") {
          triggerPressAnimation();
          launchUrlWithSleepDelay(item.url, "Pełny Plan Lekcji PDF (ZSA)");
          return;
        }
        if (ttFocusArea === "BACK_BTN") {
          navigateUp(true);
          return;
        }
        if (ttStep === "SCHOOL") {
          ttSchoolKey = ttSchoolFocusIdx === 0 ? "ALO" : "AT";
          ttClassFocusIdx = 0;
          ttStep = "CLASS";
          ttFocusArea = "MAIN";
          playCustomWav("select");
          renderTimetableUI();
          return;
        } else if (ttStep === "CLASS") {
          ttStep = "SCHEDULE";
          ttFocusArea = "MAIN";
          playCustomWav("select");
          renderTimetableUI();
          return;
        } else if (ttStep === "SCHEDULE") {
          triggerPressAnimation();
          launchUrlWithSleepDelay(item.url, "Pełny Plan Lekcji PDF (ZSA)");
          return;
        }
      }

      if (navLevel === "SUBMENU" && item?.isTeachers) {
        if (tchFocusArea === "PDF_BTN") {
          triggerPressAnimation();
          launchUrlWithSleepDelay(item.url, "Pełny Plan Lekcji PDF (ZSA)");
          return;
        }
        if (tchFocusArea === "BACK_BTN") {
          navigateUp(true);
          return;
        }
        if (tchFocusArea === "SEARCH_INPUT") {
          if (tchSearchInputEl) {
            if ((inputSource === "gamepad" || isGamepadConnected) && window.ZSA_PS4_OSK) {
              window.ZSA_PS4_OSK.open(tchSearchInputEl);
            } else {
              tchSearchInputEl.focus();
            }
          }
          return;
        }
        if (tchStep === "LIST") {
          const filtered = getFilteredTeachers();
          const chosen = filtered[tchFocusIdx];
          if (chosen) {
            tchSelectedCode = chosen.code;
            tchStep = "SCHEDULE";
            tchFocusArea = "MAIN";
            playCustomWav("select");
            renderTeachersUI();
          }
          return;
        } else if (tchStep === "SCHEDULE") {
          triggerPressAnimation();
          launchUrlWithSleepDelay(item.url, "Pełny Plan Lekcji PDF (ZSA)");
          return;
        }
      }

      if (item && item.isDisc && !isDiscUnlocked(item)) {
        triggerPressAnimation();
        openDiscModal(item);
        return;
      }

      if (item?.isBuses && typeof window.getActiveZsaBusUrl === "function") {
        triggerPressAnimation();
        launchUrlWithSleepDelay(window.getActiveZsaBusUrl(), item.title);
        return;
      }
      if (item && item.url) {
        triggerPressAnimation();
        launchUrlWithSleepDelay(item.url, item.title);
      }
    }

    const subStartBtnEl = document.getElementById("sub-start-btn");
    subStartBtnEl.addEventListener("mouseenter", () => {
      if (navLevel !== "SUBMENU") return;
      const item = getActiveGameItem();
      if (item?.isWhatsNew) {
        whatsNewFocusIndex = -2;
        updateWhatsNewFocusUI();
      } else if (item?.isTimetable) {
        ttFocusArea = "PDF_BTN";
        syncTimetableFocusVisuals();
      } else if (item?.isDirections) {
        if (dirStep === "LIST") dirFocusIdx = -1;
        else dirDetailFocus = "START_BTN";
        updateDirectionsFocusUI();
      } else if (item?.isTeachers) {
        tchFocusArea = "PDF_BTN";
        syncTeachersFocusVisuals();
      } else if (item?.isDocs) {
        docFocusArea = "START_BTN";
        syncDocsFocusVisuals();
      } else if (item?.isCalendar) {
        calFocusArea = "START_BTN";
        renderCalendarUI();
      } else if (item?.isContact) {
        contactFocusIdx = -1;
        updateContactFocusUI();
      }
    });

    subStartBtnEl.addEventListener("click", () => {
      const item = getActiveGameItem();
      if (item?.isGoldHen) {
        navigateUp(true);
        return;
      }
      if (item?.isCalculator) {
        triggerPressAnimation();
        if (typeof window.openZsaAppById === "function") window.openZsaAppById("librus-app");
        return;
      }
      if (item?.isSettings) {
        navigateUp(true);
        return;
      }
      if (item?.isItTools) {
        triggerPressAnimation();
        if (typeof window.openZsaAppById === "function") window.openZsaAppById("directions-app");
        return;
      }
      if (item?.isAuthors) {
        triggerPressAnimation();
        if (typeof window.openZsaAppById === "function") window.openZsaAppById("contact-app");
        return;
      }
      if (item?.isExit) {
        triggerPressAnimation();
        triggerZsaDesktopShutdown();
        return;
      }
      if (item?.isCalendar) {
        triggerPressAnimation();
        playCustomWav("select");
        fetchCloudScheduleData();
        return;
      }
      if (item?.isDocs) {
        const currentDoc = DOCS_LIBRARY_DB.find((d) => d.id === docSelectedId) || DOCS_LIBRARY_DB[docFocusIdx] || DOCS_LIBRARY_DB[0];
        if (currentDoc?.file) {
          triggerPressAnimation();
          launchUrlWithSleepDelay(currentDoc.file, currentDoc.title);
        }
        return;
      }
      if (item && item.isDisc && !isDiscUnlocked(item)) {
        triggerPressAnimation();
        openDiscModal(item);
        return;
      }
      if (item && item.url) {
        triggerPressAnimation();
        launchUrlWithSleepDelay(item.url, item.title);
      }
    });

    const zsaRefreshBtnHoverEl = document.getElementById("zsa-refresh-btn");
    if (zsaRefreshBtnHoverEl) {
      zsaRefreshBtnHoverEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isWhatsNew) {
          whatsNewFocusIndex = -1;
          updateWhatsNewFocusUI();
        }
      });
    }

    if (ttBackStepBtnEl) {
      ttBackStepBtnEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isTimetable) {
          ttFocusArea = "BACK_BTN";
          syncTimetableFocusVisuals();
        }
      });
    }

    if (dirBackStepBtnEl) {
      dirBackStepBtnEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isDirections && dirStep === "DETAIL") {
          dirDetailFocus = "BACK_BTN";
          updateDirectionsFocusUI();
        }
      });
    }

    if (tchBackStepBtnEl) {
      tchBackStepBtnEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isTeachers) {
          tchFocusArea = "BACK_BTN";
          syncTeachersFocusVisuals();
        }
      });
    }

    if (tchSearchInputEl) {
      tchSearchInputEl.addEventListener("mouseenter", () => {
        if (navLevel === "SUBMENU" && getActiveGameItem()?.isTeachers && tchStep === "LIST") {
          tchFocusArea = "SEARCH_INPUT";
          syncTeachersFocusVisuals();
        }
      });
      tchSearchInputEl.addEventListener("focus", () => {
        tchFocusArea = "SEARCH_INPUT";
        syncTeachersFocusVisuals();
      });
    }

    function normalizeTvRemoteKey(e) {
      const k = e.key || "";
      const kc = e.keyCode || e.which || 0;
      if (kc === 461 || kc === 10009 || kc === 4 || kc === 166 || k === "BrowserBack" || k === "GoBack" || k === "XF86Back") return "TV_BACK";
      if (kc === 23 || k === "Select" || k === "Accept" || k === "OK") return "TV_OK";
      if (kc === 403 || k === "ColorF0Red" || k === "Home" || k === "Guide" || k === "ContextMenu") return "TV_HOME";
      if (kc === 404 || k === "ColorF1Green") return "TV_REFRESH";
      if (kc === 405 || kc === 427 || kc === 412 || k === "ColorF2Yellow" || k === "ChannelUp" || k === "MediaRewind" || (document.body.classList.contains("is-tv") && k === "PageUp")) return "TV_PREV_TAB";
      if (kc === 406 || kc === 428 || kc === 417 || k === "ColorF3Blue" || k === "ChannelDown" || k === "MediaFastForward" || (document.body.classList.contains("is-tv") && k === "PageDown")) return "TV_NEXT_TAB";
      return "";
    }

    window.addEventListener("keydown", (e) => {
      if (isShuttingDown) { e.preventDefault(); return; }
      if (document.body.classList.contains("zsa-simplified-mode")) {
        if (isWebInternalBrowserOpen && (e.key === "F1" || (e.altKey && e.key === "Home") || e.key === "Escape")) {
          e.preventDefault();
          wakeUpFromSleepMode();
        }
        return;
      }
      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) return;
      if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) return;

      const tvCmd = normalizeTvRemoteKey(e);

      if (window.ZSA_INTRO && window.ZSA_INTRO.isBlockingInput()) {
        if (e.key === "Enter" || e.key === " " || e.key === "Escape" || tvCmd === "TV_OK" || tvCmd === "TV_BACK") {
          e.preventDefault();
          window.ZSA_INTRO.handleActionInput(tvCmd ? "tv" : "key");
        }
        return;
      }
      if (isDesktopWebModeOpen || isDesktopWebLaunching || isWebInternalBrowserOpen) {
        // W Built-in Web Mode pozwól normalnie pisać w pasku URL; wyjście tylko przez F1 / Alt+Home / Czerwony przycisk
        if (e.key === "F1" || (e.altKey && e.key === "Home") || tvCmd === "TV_HOME") {
          e.preventDefault();
          wakeUpFromSleepMode();
        }
        return;
      }
      if (isSystemSleeping) {
        e.preventDefault();
        wakeUpFromSleepMode();
        return;
      }
      if (performance.now() < wakeUpCooldownUntil) return;

      const activeEl = document.activeElement;
      const activeTag = activeEl ? activeEl.tagName : "";

      // Gdy użytkownik aktywnie wpisuje tekst klawiaturą fizyczną w INPUT / TEXTAREA:
      // Esc / ArrowUp / ArrowDown uwalnia kursor z powrotem do nawigacji strzałkami i WASD
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") {
        const inputType = (activeEl.type || "text").toLowerCase();
        const isNativeSpecial =
          inputType === "range" ||
          inputType === "checkbox" ||
          inputType === "color" ||
          inputType === "date" ||
          inputType === "time";
        if (!isNativeSpecial) {
          if (e.key === "Escape") {
            e.preventDefault();
            activeEl.blur();
            tchFocusArea = "MAIN";
            docFocusArea = "MAIN";
            playCustomWav("back");
            syncTeachersFocusVisuals();
            syncDocsFocusVisuals();
            if (window.ZSA_SPATIAL_NAV) window.ZSA_SPATIAL_NAV.focusElement(activeEl);
            return;
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            activeEl.blur();
            if (activeEl === tchSearchInputEl) {
              tchFocusArea = "MAIN";
              playCustomWav("move");
              syncTeachersFocusVisuals();
            } else if (activeEl === docSearchInputEl) {
              docFocusArea = "MAIN";
              playCustomWav("move");
              syncDocsFocusVisuals();
            } else if (window.ZSA_SPATIAL_NAV && window.ZSA_SPATIAL_NAV.isApplicable()) {
              window.ZSA_SPATIAL_NAV.focusElement(activeEl);
              window.ZSA_SPATIAL_NAV.move(e.key === "ArrowDown" ? "down" : "up");
            }
            return;
          }
          if (e.key === "Enter" && (activeEl === tchSearchInputEl || activeEl === docSearchInputEl)) {
            e.preventDefault();
            activeEl.blur();
            tchFocusArea = "MAIN";
            docFocusArea = "MAIN";
            playCustomWav("move");
            syncTeachersFocusVisuals();
            syncDocsFocusVisuals();
            return;
          }
          return;
        }
      }

      if (activeTag === "SELECT") {
        if (e.key === "Escape" || tvCmd === "TV_BACK") {
          e.preventDefault();
          activeEl.blur();
        }
        return;
      }

      if (tvCmd === "TV_BACK") {
        e.preventDefault(); navigateUp(true); return;
      } else if (tvCmd === "TV_OK") {
        e.preventDefault(); launchActiveItem("tv"); return;
      } else if (tvCmd === "TV_HOME") {
        e.preventDefault(); returnToRibbonMenu(); return;
      } else if (tvCmd === "TV_PREV_TAB") {
        e.preventDefault(); handleGamepadShoulder(-1); return;
      } else if (tvCmd === "TV_NEXT_TAB") {
        e.preventDefault(); handleGamepadShoulder(1); return;
      } else if (tvCmd === "TV_REFRESH") {
        e.preventDefault();
        const refBtn = ["#lib-refresh-btn", "#cal-refresh-btn", "#zsa-refresh-btn"]
          .map((s) => document.querySelector(s))
          .find((el) => el && el.offsetParent !== null);
        if (refBtn) refBtn.click();
        return;
      }

      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault(); navigateLeft();
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault(); navigateRight();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault(); navigateDown();
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault(); navigateUp(false);
      } else if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault(); navigateUp(true);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); launchActiveItem("key");
      }
    });

    let lastWheelTime = 0;
    window.addEventListener("wheel", (e) => {
      if (isShuttingDown) return;
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) return;
      if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) return;
      if (window.ZSA_INTRO && window.ZSA_INTRO.isBlockingInput()) return;
      if (isSystemSleeping || isDiscModalOpen() || performance.now() < wakeUpCooldownUntil) return;

      if (navLevel === "SUBMENU") {
        const scrollable = e.target.closest(
          ".zsa-news-list, .tt-class-grid, .tt-schedule-wrap, .dir-columns, .dir-detail-wrap, .tch-grid, .cal-board, .cal-details-panel, .cal-changes-list, .contact-scroll-wrap, .gh-empty-workspace, .lib-scroll-body, .lib-pane-scroll, .lib-att-inspector, .calc-scroll-pane, .set-scroll-pane, .authors-scroll-wrap, .bus-scroll-pane, .bus-sched-table-wrap"
        );
        if (scrollable) {
          return;
        }
        const activeItem = getActiveGameItem();
        if (
          activeItem?.isWhatsNew ||
          activeItem?.isTimetable ||
          activeItem?.isDirections ||
          activeItem?.isTeachers ||
          activeItem?.isItTools ||
          activeItem?.isDocs ||
          activeItem?.isCalendar ||
          activeItem?.isBuses ||
          activeItem?.isContact ||
          activeItem?.isGoldHen ||
          activeItem?.isLibrus ||
          activeItem?.isCalculator ||
          activeItem?.isSettings ||
          activeItem?.isAuthors ||
          activeItem?.isExit
        ) {
          return;
        }
      }

      const now = performance.now();
      if (now - lastWheelTime < 110) return;

      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (Math.abs(e.deltaX) > 8) {
          lastWheelTime = now;
          if (e.deltaX > 0) navigateRight();
          else navigateLeft();
        }
      } else if (Math.abs(e.deltaY) > 10) {
        lastWheelTime = now;
        if (navLevel === "SUBMENU") {
          if (e.deltaY < -20) navigateUp(true);
        } else {
          if (e.deltaY > 0) navigateRight();
          else navigateLeft();
        }
      }
    }, { passive: true });

    let touchStartX = 0;
    let touchStartY = 0;
    let touchLastX = 0;
    let touchLastY = 0;
    let touchSwipeDisabled = false;
    let touchAxis = "";
    let touchDidCrossAction = false;
    let ignoreClickUntil = 0;

    window.addEventListener("click", (e) => {
      if (performance.now() < ignoreClickUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    window.addEventListener("touchstart", (e) => {
      if (document.body.classList.contains("zsa-simplified-mode")) { touchSwipeDisabled = true; return; }
      if (window.ZSA_INTRO && window.ZSA_INTRO.isBlockingInput()) return;
      if (isSystemSleeping || e.touches.length !== 1) return;

      touchStartX = touchLastX = e.touches[0].clientX;
      touchStartY = touchLastY = e.touches[0].clientY;
      touchAxis = "";
      touchDidCrossAction = false;

      if (
        isPhoneSocialLayout() ||
        navLevel === "SUBMENU" ||
        isDiscModalOpen() ||
        (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) ||
        (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) ||
        Boolean(e.target.closest("input, textarea, select, button, a, label, .mobile-controls, .phone-bottom-nav, .ps4-top-bar"))
      ) {
        touchSwipeDisabled = true;
        return;
      }

      touchSwipeDisabled = false;
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (document.body.classList.contains("zsa-simplified-mode")) return;
      if (window.ZSA_INTRO && window.ZSA_INTRO.isBlockingInput()) return;
      if (isSystemSleeping || e.touches.length !== 1 || touchSwipeDisabled) return;
      if (performance.now() < wakeUpCooldownUntil) return;

      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;

      if (!touchAxis) {
        const totalDx = curX - touchStartX;
        const totalDy = curY - touchStartY;
        if (Math.hypot(totalDx, totalDy) < 14) return;
        touchAxis = Math.abs(totalDx) > Math.abs(totalDy) ? "x" : "y";
      }

      const dx = curX - touchLastX;
      const dy = curY - touchLastY;
      const portraitMode = isPortraitTouchLayout();

      if (portraitMode) {
        if (touchAxis === "y" && Math.abs(dy) >= 54) {
          ignoreClickUntil = performance.now() + 260;
          if (dy < 0) navigateRight();
          else navigateLeft();
          touchLastY = curY;
          touchLastX = curX;
        } else if (touchAxis === "x" && !touchDidCrossAction && Math.abs(dx) >= 74) {
          touchDidCrossAction = true;
          ignoreClickUntil = performance.now() + 260;
          if (dx < 0) navigateDown();
          else navigateUp(true);
          touchLastX = curX;
          touchLastY = curY;
        }
      } else {
        if (touchAxis === "x" && Math.abs(dx) >= 54) {
          ignoreClickUntil = performance.now() + 260;
          if (dx < 0) navigateRight();
          else navigateLeft();
          touchLastX = curX;
          touchLastY = curY;
        } else if (touchAxis === "y" && !touchDidCrossAction && Math.abs(dy) >= 68) {
          touchDidCrossAction = true;
          ignoreClickUntil = performance.now() + 260;
          if (dy < 0) navigateDown();
          else navigateUp(false);
          touchLastY = curY;
          touchLastX = curX;
        }
      }
    }, { passive: true });

    const resetTouchGesture = () => {
      touchAxis = "";
      touchDidCrossAction = false;
      touchSwipeDisabled = false;
    };
    window.addEventListener("touchend", resetTouchGesture, { passive: true });
    window.addEventListener("touchcancel", resetTouchGesture, { passive: true });

    document.getElementById("btn-left").addEventListener("click", navigateLeft);
    document.getElementById("btn-right").addEventListener("click", navigateRight);
    document.getElementById("btn-up").addEventListener("click", () => {
      if (isPortraitTouchLayout() && navLevel !== "SUBMENU") navigateLeft();
      else navigateUp(false);
    });
    document.getElementById("btn-down").addEventListener("click", () => {
      if (isPortraitTouchLayout() && navLevel !== "SUBMENU") navigateRight();
      else navigateDown();
    });
    document.getElementById("btn-back").addEventListener("click", () => navigateUp(true));
    document.getElementById("btn-play").addEventListener("click", () => launchActiveItem("touch"));

    function returnToRibbonMenu() {
      if (window.ZSA_INTRO && window.ZSA_INTRO.isBlockingInput()) return;
      if (isSystemSleeping || performance.now() < wakeUpCooldownUntil) return;
      unlockAudioOnInteraction();

      if (typeof isDiscModalOpen === "function" && isDiscModalOpen()) {
        closeDiscModal();
      }

      if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) {
        document.activeElement.blur();
      }

      if (navLevel === "SUBMENU") {
        if (document.body.classList.contains("zsa-simplified-mode")) return;
        navLevel = enteredSubmenuFromFolder ? "FOLDER" : "MAIN";
        playCustomWav("back");
        syncUiState();
      } else if (navLevel === "FOLDER") {
        navLevel = "MAIN";
        playCustomWav("back");
        syncUiState();
      }
    }

    document.getElementById("btn-return-menu")?.addEventListener("click", returnToRibbonMenu);

    window.zsaWakeUpFromSleep = function () {
      if (isSystemSleeping) wakeUpFromSleepMode();
    };

    window.zsaHandleNativeBack = function () {
      if (isShuttingDown) return true;
      if (window.ZSA_INTRO && typeof window.ZSA_INTRO.isActive === "function" && window.ZSA_INTRO.isActive()) {
        window.ZSA_INTRO.handleActionInput("back");
        return true;
      }
      if (isSystemSleeping) {
        wakeUpFromSleepMode();
        return true;
      }
      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) {
        window.ZSA_PS4_OSK.close(false);
        return true;
      }
      if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) {
        window.ZSA_PS4_SELECT.close(false);
        return true;
      }
      if (typeof isDiscModalOpen === "function" && isDiscModalOpen()) {
        closeDiscModal();
        return true;
      }
      if (navLevel === "SUBMENU" || navLevel === "FOLDER") {
        navigateUp(true);
        return true;
      }
      return false;
    };

    /* === TELEFON (SOCIAL MEDIA UX): PASEK DOLNY, NAGŁÓWEK, KARTY DNI PLANU I GEST KRAWĘDZIOWY === */
    var ttPhoneSelectedDay = ["Pn", "Pn", "Wt", "Sr", "Czw", "Pi", "Pn"][new Date().getDay()] || "Pn";
    var ttPhoneForceTable = false;

    let cachedClassLessonTeachersMap = null;
    function getTeachersForClassLesson(classId, dayKey, lessonNr) {
      if (!cachedClassLessonTeachersMap) {
        cachedClassLessonTeachersMap = new Map();
        if (typeof TEACHERS_PDF_DB !== "undefined" && Array.isArray(TEACHERS_PDF_DB)) {
          TEACHERS_PDF_DB.forEach((t) => {
            if (!t || !t.days) return;
            ["Pn", "Wt", "Sr", "Czw", "Pi"].forEach((dk) => {
              const entries = t.days[dk] || [];
              entries.forEach((e) => {
                if (!Array.isArray(e) || e.length < 3) return;
                const [nr, subj, clsId, room] = e;
                const key = `${clsId}|${dk}|${nr}`;
                if (!cachedClassLessonTeachersMap.has(key)) {
                  cachedClassLessonTeachersMap.set(key, []);
                }
                const arr = cachedClassLessonTeachersMap.get(key);
                if (!arr.some((x) => x.name === t.name && x.subj === subj)) {
                  arr.push({ code: t.code || "", name: t.name, subj: String(subj || "").trim(), room: String(room || "").trim() });
                }
              });
            });
          });
        }
      }
      return cachedClassLessonTeachersMap.get(`${classId}|${dayKey}|${lessonNr}`) || [];
    }

    function formatTeachersForPhoneLesson(classId, dayKey, lessonNr, slotText) {
      const list = getTeachersForClassLesson(classId, dayKey, lessonNr);
      if (list.length === 0) return "";
      if (list.length === 1) return list[0].name;

      // Jeśli w tej godzinie są grupy (np. Jn / Jh lub Mech / Prog / Inf), posortuj wg kolejności w opisie lekcji
      const slotLow = String(slotText || "").toLowerCase();
      const sorted = list.slice().sort((a, b) => {
        const tokA = a.subj.split(/[\s(]/)[0].toLowerCase();
        const tokB = b.subj.split(/[\s(]/)[0].toLowerCase();
        const posA = tokA ? slotLow.indexOf(tokA) : -1;
        const posB = tokB ? slotLow.indexOf(tokB) : -1;
        return (posA === -1 ? 999 : posA) - (posB === -1 ? 999 : posB);
      });

      // Deduplikuj powtórzonego nauczyciela na tej samej godzinie
      const uniqueNames = [...new Set(sorted.map((x) => x.name))];
      if (uniqueNames.length === 1) return uniqueNames[0];

      return sorted
        .map((x) => {
          const shortSubj = x.subj.replace(/\s*\([^)]*\)/g, "").trim();
          return shortSubj ? `${shortSubj}: ${x.name}` : x.name;
        })
        .join(" • ");
    }

    function renderPhoneTimetableDayCards(classObj) {
      const cardsEl = document.getElementById("tt-phone-day-cards");
      const wrapEl = document.getElementById("tt-schedule-step");
      const summaryEl = document.getElementById("tt-phone-day-summary");
      if (!cardsEl || !classObj) return;

      const weekMap = getActiveSchoolWeekIsoMap();
      const shortLabels = { Pn: "Pn", Wt: "Wt", Sr: "Śr", Czw: "Czw", Pi: "Pi" };

      // Zaktualizuj przyciski dni Pn–Pt o datę (np. 24.11) oraz kolorowe kropki kartkówek/zastępstw/odwołań
      document.querySelectorAll("#tt-phone-day-tabs [data-tt-day]").forEach((b) => {
        const dk = b.getAttribute("data-tt-day") || "Pn";
        const isActive = !ttPhoneForceTable && dk === ttPhoneSelectedDay;
        b.classList.toggle("active", isActive);
        const daySum = getDaySummaryForTimetable(classObj, dk, weekMap);
        const dateLbl = weekMap[dk]?.label || "";
        const dotsHtml = daySum.dots.length
          ? `<span class="tt-tab-dots">${daySum.dots.slice(0, 4).map((d) => `<i class="tt-tab-dot is-${d}"></i>`).join("")}</span>`
          : "";
        b.innerHTML = `<span class="tt-tab-day">${shortLabels[dk] || dk}</span><span class="tt-tab-date">${dateLbl}</span>${dotsHtml}`;
      });

      document.getElementById("tt-phone-table-toggle")?.classList.toggle("active", ttPhoneForceTable);
      if (wrapEl) wrapEl.classList.toggle("phone-show-full-table", ttPhoneForceTable);

      // Pasek podsumowania dnia nad kartami lekcji (wydarzenia bez godziny + szybki skrót logowania Librusa)
      if (summaryEl) {
        const daySum = getDaySummaryForTimetable(classObj, ttPhoneSelectedDay, weekMap);
        const isLibLogged = Boolean(window.ZSA_LIBRUS_STORE && window.ZSA_LIBRUS_STORE.isLoggedIn());
        const dayTitle = `${weekMap[ttPhoneSelectedDay]?.fullName || ttPhoneSelectedDay} • ${weekMap[ttPhoneSelectedDay]?.label || ""}`;
        const parts = [];

        if (!isLibLogged) {
          parts.push(`
            <div class="tt-phone-librus-cta">
              <span>Zaloguj się w <strong>Szybkim Librusie</strong>, aby widzieć kartkówki, sprawdziany, odwołane lekcje i zastępstwa.</span>
              <button type="button" class="zsa-refresh-btn lib-compact-btn" id="tt-phone-goto-librus-btn">Librus →</button>
            </div>
          `);
        }

        daySum.holidays.forEach((h) => {
          parts.push(`<div class="tt-detail-line is-holiday"><strong>Dzień wolny (${escapeCalHtml(dayTitle)}):</strong> ${escapeCalHtml(h.title || "Brak zajęć dydaktycznych")}</div>`);
        });

        daySum.unmatchedChanges.forEach((c) => {
          const fakeOv = { change: c, events: [], schoolAbsences: [] };
          parts.push(buildLibrusSlotDetailsHtml(fakeOv));
        });

        daySum.unmatchedEvents.forEach((ev) => {
          const fakeOv = { change: null, events: [ev], schoolAbsences: [] };
          parts.push(buildLibrusSlotDetailsHtml(fakeOv));
        });

        if (parts.length > 0) {
          summaryEl.style.display = "flex";
          summaryEl.innerHTML = parts.join("");
          document.getElementById("tt-phone-goto-librus-btn")?.addEventListener("click", () => {
            if (typeof window.openZsaAppById === "function") window.openZsaAppById("librus-app");
          });
        } else {
          summaryEl.style.display = "none";
          summaryEl.innerHTML = "";
        }
      }

      const slots = classObj.days[ttPhoneSelectedDay] || [];
      const rows = LESSON_HOURS.map((hourStr, idx) => {
        const text = (slots[idx] || "").trim();
        const ov = getLibrusSlotOverlay(classObj.id, ttPhoneSelectedDay, idx + 1, text, weekMap);
        return { nr: idx + 1, hour: hourStr, text, ov };
      }).filter((r) => Boolean(r.text || r.ov?.change));

      if (rows.length === 0) {
        cardsEl.innerHTML = `<div class="tt-phone-empty">Brak lekcji w wybranym dniu.</div>`;
        return;
      }

      const bell = getSchoolBellInfo(new Date());
      const todayKey = ["Nd", "Pn", "Wt", "Sr", "Czw", "Pi", "Sb"][new Date().getDay()];
      cardsEl.innerHTML = rows.map((r) => {
        const isLive = todayKey === ttPhoneSelectedDay && bell.phase === "LESSON" && bell.lessonNr === r.nr;
        const fullNames = buildLessonTooltip(r.text);
        const teachersLabel = formatTeachersForPhoneLesson(classObj.id, ttPhoneSelectedDay, r.nr, r.text);
        const subText = teachersLabel || fullNames;
        const isCanceled = Boolean(r.ov?.change?.isCanceled);
        const isSub = Boolean(r.ov?.change && !isCanceled);
        const isAbsence = !isCanceled && !isSub && Boolean(r.ov?.schoolAbsences?.length);
        const firstEvKind = !isCanceled && !isSub && !isAbsence && r.ov?.events?.length
          ? (r.ov.events[0].isHomework ? "homework" : classifyLibrusCalendarEvent(r.ov.events[0]))
          : "";
        const badgesHtml = buildLibrusSlotBadgesHtml(r.ov, false);
        const detailsHtml = buildLibrusSlotDetailsHtml(r.ov);
        const cardTone = isCanceled
          ? "is-canceled"
          : isSub
            ? "is-sub"
            : isAbsence
              ? "is-absence"
              : firstEvKind
                ? `kind-${firstEvKind}`
                : "";
        const mainText = r.text || escapeCalHtml(r.ov?.change?.subject || "Zastępstwo");
        return `
          <div class="tt-phone-lesson-card ${isLive ? "is-live-now" : ""} ${cardTone}">
            <div class="tt-phone-lesson-time">
              <span class="tt-phone-nr">${r.nr}.</span>
              <span>${r.hour}</span>
            </div>
            <div class="tt-phone-lesson-body">
              <div class="tt-phone-lesson-main ${isCanceled ? "is-canceled-text" : ""}">${mainText}</div>
              ${subText ? `<div class="tt-phone-lesson-sub">${subText}</div>` : ""}
              ${badgesHtml}
              ${detailsHtml}
            </div>
            ${isLive ? `<span class="tt-phone-live-tag">TERAZ</span>` : ""}
          </div>
        `;
      }).join("");
    }

    document.getElementById("tt-phone-day-tabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tt-day]");
      if (!btn) return;
      ttPhoneForceTable = false;
      ttPhoneSelectedDay = btn.getAttribute("data-tt-day") || "Pn";
      playCustomWav("move");
      const classObj = (DEFAULT_TIMETABLE_DB[ttSchoolKey] || [])[ttClassFocusIdx];
      if (classObj) renderPhoneTimetableDayCards(classObj);
    });

    document.getElementById("tt-phone-table-toggle")?.addEventListener("click", () => {
      ttPhoneForceTable = !ttPhoneForceTable;
      playCustomWav("move");
      const classObj = (DEFAULT_TIMETABLE_DB[ttSchoolKey] || [])[ttClassFocusIdx];
      if (classObj) renderPhoneTimetableDayCards(classObj);
    });

    function syncPhoneChrome() {
      const activeItem = navLevel === "SUBMENU" ? getActiveGameItem() : null;
      const activeId = activeItem ? activeItem.id : "home";

      document.querySelectorAll("#phone-bottom-nav [data-phone-nav]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-phone-nav") === activeId);
      });

      const titleEl = document.getElementById("phone-header-title");
      const actionEl = document.getElementById("phone-header-action");
      if (titleEl && activeItem) {
        const nextTitle = activeItem.title || "ZSA";
        if (titleEl.dataset.zsaRaw !== nextTitle) {
          titleEl.dataset.zsaRaw = nextTitle;
          titleEl.textContent = nextTitle;
        }
      }
      if (actionEl) {
        const startText = (document.getElementById("sub-start-btn-text")?.textContent || "").trim();
        const hideAction = !activeItem || activeItem.isSettings || activeItem.isGoldHen || activeItem.isLibrus || activeItem.isCalculator;
        actionEl.style.display = hideAction ? "none" : "inline-flex";
        const nextAction = startText || "Otwórz";
        if (actionEl.dataset.zsaRaw !== nextAction) {
          actionEl.dataset.zsaRaw = nextAction;
          actionEl.textContent = nextAction;
        }
      }

      const heroDate = document.getElementById("phone-hero-date");
      const heroBell = document.getElementById("phone-hero-bell");
      const clkDate = document.getElementById("ps4-clock-date");
      if (heroDate && clkDate) {
        const nextDateStr = `ZSA Łomża • ${clkDate.textContent}`;
        if (heroDate.textContent !== nextDateStr) heroDate.textContent = nextDateStr;
      }
      if (heroBell && typeof getSchoolBellInfo === "function") {
        const bell = getSchoolBellInfo(new Date());
        const rawBell = bell.shortText || "Poza godzinami lekcji";
        if (heroBell.dataset.zsaRaw !== rawBell) {
          heroBell.dataset.zsaRaw = rawBell;
          heroBell.innerHTML = bell.shortText ? `${window.ZSA_ICONS.bell}<span>${bell.shortText}</span>` : "Poza godzinami lekcji";
        }
        heroBell.classList.toggle("is-break", bell.phase === "BREAK" || bell.phase === "BEFORE");
      }

      const myClassBtn = document.getElementById("phone-hero-myclass-btn");
      if (myClassBtn) {
        if (runtimeSystemSettings.pinnedClass) {
          myClassBtn.style.display = "inline-flex";
          const rawMyClass = `Plan ${runtimeSystemSettings.pinnedClass}`;
          if (myClassBtn.dataset.zsaRaw !== rawMyClass) {
            myClassBtn.dataset.zsaRaw = rawMyClass;
            myClassBtn.textContent = rawMyClass;
          }
        } else {
          myClassBtn.style.display = "none";
        }
      }
    }

    document.getElementById("phone-header-back")?.addEventListener("click", () => navigateUp(true));
    document.getElementById("phone-folder-back-btn")?.addEventListener("click", () => navigateUp(true));
    document.getElementById("phone-header-action")?.addEventListener("click", () => document.getElementById("sub-start-btn")?.click());
    document.getElementById("phone-hero-librus-btn")?.addEventListener("click", () => window.openZsaAppById("librus-app"));
    document.getElementById("phone-hero-plan-btn")?.addEventListener("click", () => window.openZsaAppById("timetable-app"));
    document.getElementById("phone-hero-myclass-btn")?.addEventListener("click", () => {
      if (runtimeSystemSettings.pinnedClass) openSpecificClassSchedule(runtimeSystemSettings.pinnedClass);
    });

    document.querySelectorAll("#phone-bottom-nav [data-phone-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-phone-nav");
        if (target === "home") {
          returnToRibbonMenu();
          return;
        }
        const cur = navLevel === "SUBMENU" ? getActiveGameItem() : null;
        if (cur && cur.id === target) {
          if (target === "librus-app" && typeof window.goBackSzybkiLibrusStep === "function") {
            let guard = 0;
            while (guard++ < 4 && window.goBackSzybkiLibrusStep()) {}
          } else if (target === "calculator-app" && typeof window.goBackZsaCalculatorStep === "function") {
            window.goBackZsaCalculatorStep();
          }
          return;
        }
        window.openZsaAppById(target);
      });
    });

    // Gest cofania od lewej krawędzi ekranu na telefonie (iOS / Instagram edge-swipe)
    let edgeSwipeActive = false;
    let edgeStartX = 0, edgeStartY = 0;
    window.addEventListener("touchstart", (e) => {
      if (!isPhoneSocialLayout() || navLevel === "MAIN" || e.touches.length !== 1) { edgeSwipeActive = false; return; }
      edgeStartX = e.touches[0].clientX;
      edgeStartY = e.touches[0].clientY;
      edgeSwipeActive = edgeStartX <= 26;
    }, { passive: true });
    window.addEventListener("touchend", (e) => {
      if (!edgeSwipeActive || !e.changedTouches.length) return;
      edgeSwipeActive = false;
      const dx = e.changedTouches[0].clientX - edgeStartX;
      const dy = Math.abs(e.changedTouches[0].clientY - edgeStartY);
      if (dx >= 68 && dy < 55) navigateUp(true);
    }, { passive: true });

    // Płynne przeliczenie układu po obróceniu telefonu (Portrait <-> Landscape)
    let orientationResizeTimer = null;
    window.addEventListener("orientationchange", () => {
      clearTimeout(orientationResizeTimer);
      orientationResizeTimer = setTimeout(() => {
        resizeCanvas();
        if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
      }, 140);
    });

    /* ============================================================================
       OBSŁUGA KONTROLERA + AUTOMATYCZNE PRZEŁĄCZANIE IKON (PAD / PC / TELEFON)
       ============================================================================ */
    let isGamepadConnected = false;
    let lastPadTime = 0;

    function checkAnyGamepadConnected() {
      if (!navigator.getGamepads) return false;
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) return true;
      }
      return false;
    }

    function syncInputPromptsUI() {
      isGamepadConnected = checkAnyGamepadConnected();
      document.body.classList.toggle("has-gamepad", isGamepadConnected);
      if (typeof updateDesktopWebModeBarHints === "function") updateDesktopWebModeBarHints();

      const isMobile = document.body.classList.contains("is-mobile");
      const isTv = document.body.classList.contains("is-tv");
      const mode = isGamepadConnected ? "PAD" : (isTv ? "TV" : (isMobile ? "MOBILE" : "PC"));

      const crossText = mode === "PAD" ? "✕" : mode === "TV" ? "OK" : (mode === "PC" ? "Spacja" : "");
      const circleText = mode === "PAD" ? "○" : mode === "TV" ? "Wstecz" : (mode === "PC" ? "Backspace" : "");
      const navText = mode === "PAD" || mode === "TV" ? "◀ ▶ ▲ ▼" : (mode === "PC" ? "Strzałki / WASD" : "");
      const isSimplified = document.body.classList.contains("zsa-simplified-mode");
      const inlinePrefix = isSimplified ? "" : (mode === "PAD" ? "✕ " : mode === "TV" ? "[OK] " : (mode === "PC" ? "[Spacja] " : ""));

      document.querySelectorAll(".ds4-badge").forEach((badge) => {
        if (badge.classList.contains("cross")) {
          badge.textContent = crossText;
        } else if (badge.classList.contains("circle")) {
          badge.textContent = circleText;
        } else {
          badge.textContent = navText;
        }
      });

      const btnBackEl = document.getElementById("btn-back");
      const btnPlayEl = document.getElementById("btn-play");
      const btnMenuEl = document.getElementById("btn-return-menu");
      if (btnBackEl) btnBackEl.textContent = isGamepadConnected ? "○ Wróć" : "← Wróć";
      if (btnPlayEl) btnPlayEl.textContent = isGamepadConnected ? "✕ Start" : (navLevel === "SUBMENU" ? "Start" : "Otwórz");
      if (btnMenuEl) btnMenuEl.innerHTML = `${window.ZSA_ICONS.home} Menu`;

      document.querySelectorAll(".tt-school-count, .dir-link-url").forEach((el) => {
        const clean = el.textContent.replace(/^(\[Spacja\]\s*|\[OK\]\s*|✕\s*)/, "");
        el.textContent = `${inlinePrefix}${clean}`;
      });

      const newsStatusEl = document.getElementById("zsa-news-status-text");
      if (newsStatusEl && !newsStatusEl.textContent.includes("Sprawdzanie")) {
        if (mode === "PAD") {
          newsStatusEl.textContent = "Kafelki ZSA — nawiguj padem (◀ ▶ ▲ ▼) i naciśnij ✕, aby otworzyć artykuł";
        } else if (mode === "TV") {
          newsStatusEl.textContent = "Kafelki ZSA — nawiguj pilotem (◀ ▶ ▲ ▼) i naciśnij OK, aby otworzyć";
        } else if (mode === "MOBILE") {
          newsStatusEl.textContent = "Przesuwaj kafelki i dotknij wpisu, aby otworzyć artykuł";
        } else {
          newsStatusEl.textContent = "Kafelki ZSA — nawiguj strzałkami (◀ ▶ ▲ ▼) lub kliknij, aby otworzyć artykuł";
        }
      }

      document.querySelectorAll(".zsa-news-card").forEach((card) => {
        const hintEl = card.querySelector(".zsa-news-dwell-hint");
        if (!hintEl) return;
        if (mode === "PAD") {
          hintEl.textContent = "✕ Otwórz";
        } else if (mode === "TV") {
          hintEl.textContent = "[OK] Otwórz";
        } else if (mode === "MOBILE") {
          hintEl.textContent = "Otwórz";
        } else {
          hintEl.textContent = "[Spacja] Otwórz";
        }
      });
    }

    const _origRenderZsaNewsList = renderZsaNewsList;
    renderZsaNewsList = function () {
      _origRenderZsaNewsList();
      syncInputPromptsUI();
    };

    window.addEventListener("gamepadconnected", syncInputPromptsUI);
    window.addEventListener("gamepaddisconnected", syncInputPromptsUI);
    window.addEventListener("resize", () => {
      detectRealMobile();
      syncInputPromptsUI();
    });

    syncInputPromptsUI();

    const padPrevButtons = {};
    let padDirHoldStart = 0;
    let padDirActiveKey = "";

    function handleGamepadShoulder(delta) {
      if (navLevel !== "SUBMENU") return false;
      const item = getActiveGameItem();
      if (!item) return false;

      if (item.isLibrus && typeof window.cycleSzybkiLibrusSection === "function") {
        if (window.cycleSzybkiLibrusSection(delta)) {
          if (window.ZSA_SPATIAL_NAV) requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
          return true;
        }
        return false;
      }

      if (item.isCalculator && typeof window.cycleZsaCalculatorSection === "function") {
        if (window.cycleZsaCalculatorSection(delta)) {
          if (window.ZSA_SPATIAL_NAV) requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
          return true;
        }
        return false;
      }

      if (item.isSettings) {
        const tabs = Array.from(document.querySelectorAll("#zsa-settings-view .set-cat-item")).filter(
          (el) => el.offsetParent !== null
        );
        if (tabs.length < 2) return false;
        const curIdx = Math.max(0, tabs.findIndex((el) => el.classList.contains("active")));
        const nextIdx = (curIdx + delta + tabs.length) % tabs.length;
        tabs[nextIdx].click();
        if (window.ZSA_SPATIAL_NAV) {
          requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
        }
        return true;
      }

      if (item.isCalendar) {
        document.getElementById(delta < 0 ? "cal-prev-month" : "cal-next-month")?.click();
        return true;
      }

      if (item.isBuses && typeof window.cycleZsaBusesTab === "function") {
        if (window.cycleZsaBusesTab(delta)) {
          if (window.ZSA_SPATIAL_NAV) requestAnimationFrame(() => window.ZSA_SPATIAL_NAV.ensureFocus(true));
          return true;
        }
        return false;
      }

      if (item.isGoldHen) {
        document.getElementById(delta < 0 ? "gh-prev-month" : "gh-next-month")?.click();
        return true;
      }

      return false;
    }

    function pollBuiltInWebModeGamepad(pad, now, dtSec, btns, edges, dirTriggered) {
      const desktop = getDesktopAppBridge();
      if (!desktop) return;

      // Przycisk PS zawsze wraca do Menu PS4 (w obu trybach: Kursor i Gra)
      if (edges.ps) {
        wakeUpFromSleepMode();
        return;
      }

      // SHARE (8) lub L3 (10) przełącza Tryb Kursora PS4 <-> Tryb Gry (Pass-Through)
      if (edges.share || edges.l3) {
        setDesktopWebPadMode(desktopWebPadMode === "game" ? "cursor" : "game", true);
        return;
      }

      // W Trybie Gry pad steruje grą — powrót do menu przez PS lub kombinację L1 + R1 + OPTIONS
      if (desktopWebPadMode === "game") {
        if (btns.l1 && btns.r1 && edges.options) {
          wakeUpFromSleepMode();
        }
        return;
      }

      // === TRYB PRZEGLĄDARKI PS4 (KURSOR + SCROLL + SPATIAL D-PAD + ZOOM + OSK) ===
      if (edges.options) {
        wakeUpFromSleepMode();
        return;
      }

      const safeDt = Math.min(0.05, Math.max(0.004, dtSec || 0.016));

      // 1. Lewy analog (L-Stick): płynny wirtualny kursor PS4 (niezależny od 60Hz/144Hz)
      const lx = pad.axes[0] || 0;
      const ly = pad.axes[1] || 0;
      const lMag = Math.hypot(lx, ly);
      if (lMag > 0.16) {
        const norm = Math.min(1, (lMag - 0.16) / 0.84);
        const speedPxPerSec = 940 * (0.28 + 0.72 * norm * norm);
        const dx = (lx / lMag) * speedPxPerSec * safeDt;
        const dy = (ly / lMag) * speedPxPerSec * safeDt;
        desktop.webCursorMove?.(dx, dy);
      }

      // 2. Prawy analog (R-Stick): płynne przewijanie strony (jak w przeglądarce PS4)
      const rx = pad.axes[2] || 0;
      const ry = pad.axes[3] || 0;
      if (Math.abs(rx) > 0.18 || Math.abs(ry) > 0.18) {
        const sx = Math.abs(rx) > 0.18 ? Math.sign(rx) * Math.pow((Math.abs(rx) - 0.18) / 0.82, 1.5) * 920 * safeDt : 0;
        const sy = Math.abs(ry) > 0.18 ? Math.sign(ry) * Math.pow((Math.abs(ry) - 0.18) / 0.82, 1.5) * 1180 * safeDt : 0;
        desktop.webScroll?.(sx, sy);
      }

      // 3. Krzyżak (D-Pad): inteligentny skok między linkami/przyciskami + auto-scroll
      if (dirTriggered === "U") desktop.webSpatialMove?.("up");
      else if (dirTriggered === "D") desktop.webSpatialMove?.("down");
      else if (dirTriggered === "L") desktop.webSpatialMove?.("left");
      else if (dirTriggered === "R") desktop.webSpatialMove?.("right");

      // 4. Krzyżyk (✕): kliknięcie lewym przyciskiem pod kursorem PS4
      if (edges.cross) {
        desktop.webCursorClick?.("left");
      }

      // 5. Kółko (○): krótkie naciśnięcie = Wstecz w przeglądarce | przytrzymanie 0.65s = Wyjdź do Menu PS4
      if (btns.circle) {
        if (!webPadCircleHoldStart) {
          webPadCircleHoldStart = now;
          webPadCircleHoldTriggered = false;
        } else if (!webPadCircleHoldTriggered && now - webPadCircleHoldStart >= 650) {
          webPadCircleHoldTriggered = true;
          wakeUpFromSleepMode();
          return;
        }
      } else if (webPadCircleHoldStart) {
        const wasLong = webPadCircleHoldTriggered;
        webPadCircleHoldStart = 0;
        webPadCircleHoldTriggered = false;
        if (!wasLong) {
          desktop.webBack?.();
        }
      }

      // 6. L1 / R1: Wstecz / Dalej w historii przeglądarki
      if (edges.l1) desktop.webBack?.();
      if (edges.r1) desktop.webForward?.();

      // 7. Trójkąt (△): otwórz pasek adresu z klawiaturą PS4 OSK
      if (edges.triangle) {
        openDesktopUrlBarWithOsk();
        return;
      }

      // 8. Kwadrat (□): Odśwież / Zatrzymaj stronę
      if (edges.square) {
        desktop.webReload?.();
      }

      // 9. L2 / R2: Pomniejsz / Powiększ stronę (Zoom PS4) | R3: Reset 100%
      if (edges.r3) {
        desktop.webZoom?.(0, true);
      } else if (now - webPadLastZoomAt > 180) {
        if (btns.r2) {
          webPadLastZoomAt = now;
          desktop.webZoom?.(0.1, false);
        } else if (btns.l2) {
          webPadLastZoomAt = now;
          desktop.webZoom?.(-0.1, false);
        }
      }
    }

    function pollGamepad(now, dtSec = 0.016) {
      const currentlyConnected = checkAnyGamepadConnected();
      if (currentlyConnected !== isGamepadConnected) {
        syncInputPromptsUI();
      }

      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0] || pads[1] || pads[2] || pads[3];
      if (!pad) return;

      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed || (pad.buttons[idx]?.value ?? 0) > 0.45);
      const edge = (name, isDown) => {
        const was = Boolean(padPrevButtons[name]);
        padPrevButtons[name] = isDown;
        return isDown && !was;
      };

      const crossBtn = pressed(0);
      const circleBtn = pressed(1);
      const squareBtn = pressed(2);
      const triangleBtn = pressed(3);
      const l1Btn = pressed(4);
      const r1Btn = pressed(5);
      const l2Btn = pressed(6);
      const r2Btn = pressed(7);
      const shareBtn = pressed(8);
      const optionsBtn = pressed(9);
      const l3Btn = pressed(10);
      const r3Btn = pressed(11);
      const psBtn = pressed(16);

      if (typeof window.touchSzybkiLibrusActivity === "function") {
        const anyStick = Math.abs(pad.axes[0] || 0) > 0.35 || Math.abs(pad.axes[1] || 0) > 0.35;
        const anyBtn = crossBtn || circleBtn || l1Btn || r1Btn || pressed(2) || pressed(3) || pressed(12) || pressed(13) || pressed(14) || pressed(15);
        if (anyStick || anyBtn) window.touchSzybkiLibrusActivity(true);
      }

      if (window.ZSA_PS4_OSK && window.ZSA_PS4_OSK.isOpen()) {
        padPrevButtons.cross = crossBtn;
        padPrevButtons.circle = circleBtn;
        padPrevButtons.l1 = l1Btn;
        padPrevButtons.r1 = r1Btn;
        window.ZSA_PS4_OSK.pollGamepad(pad, now);
        return;
      }

      if (
        window.ZSA_PS4_OSK &&
        typeof window.ZSA_PS4_OSK.isRecentlyClosed === "function" &&
        window.ZSA_PS4_OSK.isRecentlyClosed()
      ) {
        padPrevButtons.cross = crossBtn;
        padPrevButtons.circle = circleBtn;
        return;
      }

      const axX = pad.axes[0] || 0;
      const axY = pad.axes[1] || 0;
      const up = pressed(12) || axY < -0.55;
      const down = pressed(13) || axY > 0.55;
      const left = pressed(14) || axX < -0.55;
      const right = pressed(15) || axX > 0.55;
      const dirKey = left ? "L" : right ? "R" : down ? "D" : up ? "U" : "";

      const crossEdge = edge("cross", crossBtn);
      const circleEdge = edge("circle", circleBtn);
      const squareEdge = edge("square", squareBtn);
      const triangleEdge = edge("triangle", triangleBtn);
      const l1Edge = edge("l1", l1Btn);
      const r1Edge = edge("r1", r1Btn);
      const shareEdge = edge("share", shareBtn);
      const optionsEdge = edge("options", optionsBtn);
      const l3Edge = edge("l3", l3Btn);
      const r3Edge = edge("r3", r3Btn);
      const psEdge = edge("ps", psBtn);

      let dirTriggered = "";
      if (!dirKey) {
        padDirActiveKey = "";
        padDirHoldStart = 0;
      } else if (dirKey !== padDirActiveKey) {
        padDirActiveKey = dirKey;
        padDirHoldStart = now;
        lastPadTime = now;
        dirTriggered = dirKey;
      } else {
        const heldMs = now - padDirHoldStart;
        const repeatInterval = heldMs > 260 ? 130 : 260;
        if (now - lastPadTime >= repeatInterval) {
          lastPadTime = now;
          dirTriggered = dirKey;
        }
      }

      if (window.ZSA_PS4_SELECT && window.ZSA_PS4_SELECT.isOpen()) {
        if (dirTriggered === "U") window.ZSA_PS4_SELECT.move(-1);
        else if (dirTriggered === "D") window.ZSA_PS4_SELECT.move(1);
        else if (crossEdge) window.ZSA_PS4_SELECT.confirm();
        else if (circleEdge) window.ZSA_PS4_SELECT.close(false);
        return;
      }

      if (window.ZSA_INTRO && window.ZSA_INTRO.isBlockingInput()) {
        if (psEdge || crossEdge || circleEdge || optionsEdge) {
          window.ZSA_INTRO.handleActionInput("gamepad");
        }
        return;
      }

      // Jeśli trwa otwieranie wbudowanej przeglądarki (300ms delay), nie wybudzaj jej ruchem pada
      if (isDesktopWebLaunching) {
        return;
      }

      // Wbudowana przeglądarka (Built-in Web Mode) ma własne sterowanie padem jak w przeglądarce PS4!
      if (isDesktopWebModeOpen) {
        // Osobny D-Pad trigger tylko z krzyżaka (żeby lewy analog nie podwajał skoku spatialMove!)
        const dpadDir = pressed(14) ? "L" : pressed(15) ? "R" : pressed(13) ? "D" : pressed(12) ? "U" : "";
        const webDirTriggered = dpadDir ? dirTriggered : "";
        pollBuiltInWebModeGamepad(
          pad,
          now,
          dtSec,
          { cross: crossBtn, circle: circleBtn, square: squareBtn, triangle: triangleBtn, l1: l1Btn, r1: r1Btn, l2: l2Btn, r2: r2Btn },
          { cross: crossEdge, circle: circleEdge, square: squareEdge, triangle: triangleEdge, l1: l1Edge, r1: r1Edge, share: shareEdge, options: optionsEdge, l3: l3Edge, r3: r3Edge, ps: psEdge },
          webDirTriggered
        );
        return;
      }

      if (isWebInternalBrowserOpen) {
        if (psEdge) {
          wakeUpFromSleepMode();
        }
        return;
      }

      if (isSystemSleeping) {
        if (crossEdge || circleEdge || dirTriggered) {
          wakeUpFromSleepMode();
        }
        return;
      }

      if (now < wakeUpCooldownUntil) return;

      if (l1Edge && handleGamepadShoulder(-1)) return;
      if (r1Edge && handleGamepadShoulder(1)) return;

      if (dirTriggered === "L") navigateLeft();
      else if (dirTriggered === "R") navigateRight();
      else if (dirTriggered === "D") navigateDown();
      else if (dirTriggered === "U") navigateUp(false);
      else if (circleEdge) navigateUp(true);
      else if (crossEdge) launchActiveItem("gamepad");
    }

    /* ============================================================================
       8B. ZEGAR 24-GODZINNY + ZEGAR NA ŻYWO W PLANIE LEKCJI (Z WYKRYWANIEM PRZERWY/LEKCJI)
       ============================================================================ */
    const clockDateEl = document.getElementById("ps4-clock-date");
    const clockTimeEl = document.getElementById("ps4-clock-time");
    const clockBellEl = document.getElementById("ps4-clock-bell");
    const ttClockTimeEl = document.getElementById("tt-clock-time");
    const ttClockStatusEl = document.getElementById("tt-clock-status");

    function parseHmToMinutes(hmStr) {
      const [h, m] = hmStr.trim().split(":").map(Number);
      return h * 60 + m;
    }

    function formatMinutesLeftLabel(remSec) {
      if (remSec <= 0) return "0 min";
      if (remSec < 60) return `${remSec} s`;
      return `${Math.ceil(remSec / 60)} min`;
    }

    function getSchoolBellInfo(dateObj = new Date()) {
      const dow = dateObj.getDay();
      if (dow === 0 || dow === 6) {
        return { phase: "NONE", fullText: "", shortText: "" };
      }

      const nowSec = dateObj.getHours() * 3600 + dateObj.getMinutes() * 60 + dateObj.getSeconds();
      const nowMin = dateObj.getHours() * 60 + dateObj.getMinutes();

      for (let i = 0; i < LESSON_HOURS.length; i++) {
        const [startStr, endStr] = LESSON_HOURS[i].split("-");
        const sMin = parseHmToMinutes(startStr);
        const eMin = parseHmToMinutes(endStr);
        if (nowSec >= sMin * 60 && nowSec < eMin * 60) {
          const remSec = eMin * 60 - nowSec;
          const remMin = Math.max(1, Math.ceil(remSec / 60));
          const remLabel = remSec < 60 ? `${remSec} s` : `${remMin} min`;
          return {
            phase: "LESSON",
            lessonNr: i + 1,
            endStr: endStr.trim(),
            remainingMin: remMin,
            remainingSec: remSec,
            fullText: `• Trwa ${i + 1}. lekcja (do ${endStr.trim()} • ${remLabel} pozostało)`,
            shortText: `${i + 1}. lek. • ${remLabel} do dzwonka`
          };
        }
      }

      for (let i = 0; i < BREAK_HOURS.length; i++) {
        const [startStr, endStr] = BREAK_HOURS[i].time.split("-");
        const sMin = parseHmToMinutes(startStr);
        const eMin = parseHmToMinutes(endStr);
        if (nowSec >= sMin * 60 && nowSec < eMin * 60) {
          const remSec = eMin * 60 - nowSec;
          const remMin = Math.max(1, Math.ceil(remSec / 60));
          const remLabel = remSec < 60 ? `${remSec} s` : `${remMin} min`;
          return {
            phase: "BREAK",
            breakNr: BREAK_HOURS[i].nr,
            nextLessonNr: BREAK_HOURS[i].nr + 1,
            endStr: endStr.trim(),
            remainingMin: remMin,
            remainingSec: remSec,
            fullText: `• Trwa ${BREAK_HOURS[i].nr}. przerwa (do ${endStr.trim()} • ${remLabel} do dzwonka)`,
            shortText: `Przerwa ${BREAK_HOURS[i].nr}. • ${remLabel} do dzwonka`
          };
        }
      }

      const firstStartMin = parseHmToMinutes(LESSON_HOURS[0].split("-")[0]);
      if (nowMin >= firstStartMin - 60 && nowSec < firstStartMin * 60) {
        const remSec = firstStartMin * 60 - nowSec;
        const remMin = Math.max(1, Math.ceil(remSec / 60));
        const remLabel = remSec < 60 ? `${remSec} s` : `${remMin} min`;
        return {
          phase: "BEFORE",
          nextLessonNr: 1,
          remainingMin: remMin,
          remainingSec: remSec,
          fullText: `• Do 1. dzwonka (8:00) • ${remLabel} pozostało`,
          shortText: `Do 1. lekcji • ${remLabel}`
        };
      }

      return { phase: "NONE", fullText: "", shortText: "" };
    }

    function getCurrentSchoolBellStatus(dateOrMinutes) {
      if (dateOrMinutes instanceof Date) {
        return getSchoolBellInfo(dateOrMinutes).fullText;
      }
      const d = new Date();
      return getSchoolBellInfo(d).fullText;
    }

    /* Tytułowanie nauczycieli (Pan / Pani) + wykrywanie aktualnej lekcji na żywo */
    const KNOWN_MALE_TEACHER_CODES = new Set([
      "RBućkowski", "RChodorowski", "PDuchnowski", "MFilipkowski", "PFilipkowski",
      "KJaskółka", "PKodzis", "RKowalczyk", "KKrzemiński", "ALutrzykowski",
      "AMakowski", "JNarewski", "APiotrowski", "ŁPolkowski", "MiSakowski",
      "ASkołozdrzy", "DZawojski", "AZwierciadłowski", "EŻebrowski", "WŻelechowski"
    ]);

    const KNOWN_FEMALE_TEACHER_CODES = new Set([
      "BBorawska", "JBućkowska", "IDudzińska", "ADzbeńska", "BDzięgielewska",
      "MJankowska", "BJasińska", "AKarwowska", "EKownacka", "ŻMucharska",
      "BNarewska", "PNiecikowska", "MPawłowska", "EPiotrowska", "EPowichrowska",
      "MRadlińska", "MRosińska", "MSalomońska", "ESobotka", "ASzulcW",
      "ATchórzewska", "ATrepanowska", "BWiśniewska", "AZambrzycka"
    ]);

    function formatTeacherHonorific(teacher) {
      if (!teacher || !teacher.name) return "";
      const parts = teacher.name.trim().split(/\s+/);
      const surname = parts[parts.length - 1] || teacher.name;

      if (KNOWN_MALE_TEACHER_CODES.has(teacher.code)) return `Pan ${surname}`;
      if (KNOWN_FEMALE_TEACHER_CODES.has(teacher.code)) return `Pani ${surname}`;

      const first = parts[0] || "";
      if (first.length > 2 && !first.endsWith(".")) {
        return first.toLowerCase().endsWith("a") ? `Pani ${surname}` : `Pan ${surname}`;
      }
      if (/(ska|cka|dzka)$/i.test(surname)) return `Pani ${surname}`;
      if (/(ski|cki|dzki)$/i.test(surname)) return `Pan ${surname}`;
      return teacher.name;
    }

    function getTeacherLiveStatus(teacher, nowDate = new Date()) {
      if (!teacher || !teacher.days) return null;
      const dayKeys = ["Nd", "Pn", "Wt", "Sr", "Czw", "Pi", "Sb"];
      const dayKey = dayKeys[nowDate.getDay()];
      if (!["Pn", "Wt", "Sr", "Czw", "Pi"].includes(dayKey)) return null;

      const bell = getSchoolBellInfo(nowDate);
      const honorific = formatTeacherHonorific(teacher);
      const todayAbs = getTeacherAbsencesOnDate(teacher.code, formatIsoLocal(nowDate));

      if (bell.phase === "LESSON") {
        const entries = (teacher.days[dayKey] || []).filter((e) => e[0] === bell.lessonNr);
        if (entries.length === 0) return null;

        const hourRange = LESSON_HOURS[bell.lessonNr - 1];
        const isBlocked = todayAbs.some((a) => doesLessonOverlapAbsence(hourRange, a));
        if (isBlocked) return null;

        const classes = [...new Set(entries.map((e) => e[2]).filter(Boolean))].join(", ");
        const rooms = [...new Set(entries.map((e) => e[3]).filter((r) => r && r !== "—"))].join(", ");
        const subject = [...new Set(entries.map((e) => e[1]).filter(Boolean))].join(" / ");
        const remLabel = formatMinutesLeftLabel(bell.remainingSec);
        const roomPart = rooms ? `w Sali ${rooms}` : "w trakcie zajęć";

        return {
          state: "LIVE",
          text: `${honorific} – Lekcja ${roomPart} (klasa ${classes}), kończy za ${remLabel}`,
          room: rooms || "—",
          classes,
          subject,
          remainingLabel: remLabel
        };
      }

      if (bell.phase === "BREAK" || bell.phase === "BEFORE") {
        const nextNr = bell.nextLessonNr;
        const entries = (teacher.days[dayKey] || []).filter((e) => e[0] === nextNr);
        if (entries.length === 0) return null;

        const hourRange = LESSON_HOURS[nextNr - 1];
        const isBlocked = todayAbs.some((a) => doesLessonOverlapAbsence(hourRange, a));
        if (isBlocked) return null;

        const classes = [...new Set(entries.map((e) => e[2]).filter(Boolean))].join(", ");
        const rooms = [...new Set(entries.map((e) => e[3]).filter((r) => r && r !== "—"))].join(", ");
        const remLabel = formatMinutesLeftLabel(bell.remainingSec);
        const roomPart = rooms ? `Sala ${rooms}` : "wg planu";

        return {
          state: "NEXT",
          text: `${honorific} – Następna za ${remLabel}: ${roomPart} (${classes})`
        };
      }

      return null;
    }

    function buildTeacherLiveCardMarkup(liveInfo) {
      if (!liveInfo) return "";
      if (liveInfo.state === "LIVE") {
        return `
          <div class="tch-live-pill is-live">
            <span class="tch-live-dot"></span>
            <span class="tch-live-text">${liveInfo.text}</span>
          </div>
        `;
      }
      if (liveInfo.state === "NEXT") {
        return `
          <div class="tch-live-pill is-next">
            <span class="tch-next-dot"></span>
            <span class="tch-live-text">${liveInfo.text}</span>
          </div>
        `;
      }
      return "";
    }

    function refreshLiveTeacherCards(nowDate) {
      if (navLevel !== "SUBMENU" || !getActiveGameItem()?.isTeachers) return;

      if (tchStep === "LIST" && tchListStepEl) {
        tchListStepEl.querySelectorAll(".tch-card-live-side[data-live-tcode]").forEach((slotEl) => {
          const code = slotEl.getAttribute("data-live-tcode");
          const teacher = TEACHERS_PDF_DB.find((t) => t.code === code);
          if (!teacher) return;
          const liveInfo = getTeacherLiveStatus(teacher, nowDate);
          const cardEl = slotEl.closest(".tch-card");
          if (cardEl) cardEl.classList.toggle("has-live-lesson", liveInfo?.state === "LIVE");
          const nextHtml = buildTeacherLiveCardMarkup(liveInfo);
          if (slotEl.dataset.zsaRaw !== nextHtml) {
            slotEl.dataset.zsaRaw = nextHtml;
            slotEl.innerHTML = nextHtml;
          }
        });
      } else if (tchStep === "SCHEDULE" && tchSummaryBannerEl) {
        const bannerEl = tchSummaryBannerEl.querySelector("[data-live-banner-tcode]");
        if (bannerEl) {
          const code = bannerEl.getAttribute("data-live-banner-tcode");
          const teacher = TEACHERS_PDF_DB.find((t) => t.code === code);
          const liveInfo = teacher ? getTeacherLiveStatus(teacher, nowDate) : null;
          if (liveInfo && liveInfo.state === "LIVE") {
            bannerEl.style.display = "inline-flex";
            const span = bannerEl.querySelector("span:last-child");
            if (span && span.dataset.zsaRaw !== liveInfo.text) {
              span.dataset.zsaRaw = liveInfo.text;
              span.textContent = liveInfo.text;
            }
          } else {
            bannerEl.style.display = "none";
          }
        }
      }
    }

    /* Dwukierunkowa nawigacja między powiązanymi aplikacjami (Szybki Librus <-> Terminarz <-> Kalkulator Ocen) */
    var appReturnTargetId = null;
    const CROSS_APP_LABELS = {
      "librus-app": "Szybki Librus",
      "calendar-app": "Terminarz",
      "calculator-app": "Kalkulator Ocen"
    };

    function syncCrossAppReturnButtons(activeAppId) {
      const showReturn = Boolean(
        appReturnTargetId &&
        appReturnTargetId !== activeAppId &&
        CROSS_APP_LABELS[appReturnTargetId]
      );
      const retLabel = showReturn ? `← ${CROSS_APP_LABELS[appReturnTargetId]}` : "";

      const pairs = [
        { app: "librus-app", btnId: "lib-return-prev-btn" },
        { app: "calendar-app", btnId: "cal-return-prev-btn" },
        { app: "calculator-app", btnId: "calc-return-prev-btn" }
      ];
      pairs.forEach(({ app, btnId }) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        if (app === activeAppId && showReturn) {
          btn.textContent = retLabel;
          btn.style.display = "inline-flex";
        } else {
          btn.style.display = "none";
        }
      });

      // W Terminarzu ukryj duplikat przycisku skrótu, jeśli ten sam cel jest już przyciskiem "← Wróć do ..."
      const calToLib = document.getElementById("cal-goto-librus-btn");
      const calToCalc = document.getElementById("cal-goto-calc-btn");
      if (calToLib) calToLib.style.display = (activeAppId === "calendar-app" && appReturnTargetId === "librus-app") ? "none" : "inline-flex";
      if (calToCalc) calToCalc.style.display = (activeAppId === "calendar-app" && appReturnTargetId === "calculator-app") ? "none" : "inline-flex";

      const calcToLib = document.getElementById("calc-top-librus-btn");
      const calcToTerm = document.getElementById("calc-top-terminarz-btn");
      if (calcToLib) calcToLib.style.display = (activeAppId === "calculator-app" && appReturnTargetId === "librus-app") ? "none" : "inline-flex";
      if (calcToTerm) calcToTerm.style.display = (activeAppId === "calculator-app" && appReturnTargetId === "calendar-app") ? "none" : "inline-flex";
    }

    window.returnToPreviousZsaApp = function () {
      if (!appReturnTargetId) return false;
      const target = appReturnTargetId;
      window.openZsaAppById(target, { isReturn: true });
      return true;
    };

    window.openZsaAppById = function (appId, opts = {}) {
      if (appId === "settings-app" && window.ZSA_DESKTOP_APP?.config?.allowSettings === false) return;
      const targetIdx = MAIN_RIBBON_ITEMS.findIndex((item) => item.id === appId);
      if (targetIdx === -1) return;

      const prevItem = navLevel === "SUBMENU" ? getActiveGameItem() : null;
      const prevId = prevItem?.id || "";

      if (opts && opts.isReturn) {
        // Po powrocie ustaw poprzednią aplikację jako cel powrotu tylko jeśli to inna z trójki
        appReturnTargetId = prevId && prevId !== appId && CROSS_APP_LABELS[prevId] ? prevId : null;
      } else if (prevId && prevId !== appId && CROSS_APP_LABELS[prevId]) {
        appReturnTargetId = prevId;
      }

      isGoldHenOpen = false;
      enteredSubmenuFromFolder = false;
      mainIndex = targetIdx;
      navLevel = "SUBMENU";
      playCustomWav(opts && opts.isReturn ? "back" : "select");
      syncUiState();
    };

    document.getElementById("cal-return-prev-btn")?.addEventListener("click", () => window.returnToPreviousZsaApp());
    document.getElementById("cal-goto-librus-btn")?.addEventListener("click", () => window.openZsaAppById("librus-app"));
    document.getElementById("cal-goto-calc-btn")?.addEventListener("click", () => window.openZsaAppById("calculator-app"));
    document.getElementById("lib-return-prev-btn")?.addEventListener("click", () => window.returnToPreviousZsaApp());
    document.getElementById("calc-return-prev-btn")?.addEventListener("click", () => window.returnToPreviousZsaApp());

    function syncSimpleShellHeader(d, bell) {
      if (!document.body.classList.contains("zsa-simplified-mode")) return;
      const sc = document.getElementById("zsa-simple-clock");
      const sb = document.getElementById("zsa-simple-bell");
      if (sc) {
        const day = String(d.getDate()).padStart(2, "0");
        const mon = String(d.getMonth() + 1).padStart(2, "0");
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        sc.textContent = `${day}.${mon}.${d.getFullYear()} • ${hh}:${mm}`;
      }
      if (sb) {
        sb.textContent = bell?.shortText ? bell.shortText : "";
        sb.style.display = bell?.shortText ? "inline" : "none";
      }
    }

    function updateClock() {
      if (document.hidden) return;
      const d = new Date();
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      const hours24 = String(d.getHours()).padStart(2, "0");
      const mins = String(d.getMinutes()).padStart(2, "0");
      const secs = String(d.getSeconds()).padStart(2, "0");
      const bell = getSchoolBellInfo(d);

      clockDateEl.textContent = `${day}.${month}.${year}`;
      clockTimeEl.textContent = `${hours24}:${mins}`;

      if (clockBellEl) {
        if (bell.shortText && runtimeSystemSettings.showBellInTopBar) {
          if (clockBellEl.dataset.zsaRaw !== bell.shortText) {
            clockBellEl.dataset.zsaRaw = bell.shortText;
            clockBellEl.innerHTML = `${window.ZSA_ICONS.bell}<span>${bell.shortText}</span>`;
          }
          clockBellEl.style.display = "inline-flex";
          clockBellEl.classList.toggle("is-break", bell.phase === "BREAK" || bell.phase === "BEFORE");
        } else {
          clockBellEl.style.display = "none";
        }
      }

      if (ttClockTimeEl) {
        ttClockTimeEl.textContent = `${hours24}:${mins}:${secs}`;
      }
      if (ttClockStatusEl) {
        if (ttClockStatusEl.dataset.zsaRaw !== bell.fullText) {
          ttClockStatusEl.dataset.zsaRaw = bell.fullText;
          ttClockStatusEl.textContent = bell.fullText;
        }
      }

      refreshLiveTeacherCards(d);
      if (typeof syncPhoneChrome === "function") syncPhoneChrome();
      syncSimpleShellHeader(d, bell);
      if (typeof updateMyClassTopBarChip === "function") updateMyClassTopBarChip(d);
      if (
        typeof refreshWhereNowBox === "function" &&
        typeof window.getZsaAllClassIds === "function" &&
        navLevel === "SUBMENU" &&
        getActiveGameItem()?.isTimetable &&
        ttStep === "SCHOOL"
      ) {
        refreshWhereNowBox(d);
      }
    }
    updateClock();
    setInterval(updateClock, 1000);

    /* ============================================================================
       9. ULEPSZONE TŁO XMB / PS4 SILK WAVE (CIĄGŁY PRZEPŁYW + DYNAMICZNY REFORM)
       ============================================================================ */
    const canvas = document.getElementById("ps4-wave-canvas");
    const ctx = canvas.getContext("2d", { alpha: true });
    const bgCacheCanvas = document.createElement("canvas");
    const bgCacheCtx = bgCacheCanvas.getContext("2d", { alpha: false });

    const RENDER_SCALE = IS_LOW_END_PC ? 0.42 : 0.52;
    let cw = 0, ch = 0;
    let waveGradients = [];
    let crestGradients = [];
    let waveStep = 18;
    let waveXPoints = new Float32Array(0);
    let waveNxPoints = new Float32Array(0);
    let wavePowPoints = new Float32Array(0);
    let wavePowRevPoints = new Float32Array(0);

    // Płynny, czasowy morph fal (1 = Welcome: góra-lewo, 0 = domyślne Home Menu)
    let introWaveBlend = 1;
    let waveMorphActive = false;
    let waveMorphStart = 0;
    let waveMorphDuration = 1550;
    let waveMorphFrom = 1;
    let waveMorphTo = 1;

    // Ciągłe akumulatory fazy — zero skoków, zero resetów i zero szarpania przy zmianie kierunku
    let wavePhaseMain = 0;
    let wavePhaseSec = 0;
    let waveBreathePhase = 0;
    let lastWaveTickNow = performance.now();

    const xmbSparkles = Array.from({ length: IS_LOW_END_PC ? 8 : 12 }, () => ({
      x: Math.random(),
      y: 0.30 + Math.random() * 0.58,
      r: 0.8 + Math.random() * 1.25,
      speedX: 0.00009 + Math.random() * 0.00012,
      phase: Math.random() * Math.PI * 2
    }));

    let waveParallaxX = 0;

    function rebuildCanvasCache() {
      bgCacheCanvas.width = cw;
      bgCacheCanvas.height = ch;

      const isPortrait = ch > cw;
      const diag = Math.hypot(cw, ch);
      waveStep = Math.max(6, Math.round(cw / (IS_LOW_END_PC ? 42 : 68)));
      const numPts = Math.floor((cw + waveStep) / waveStep) + 1;
      waveXPoints = new Float32Array(numPts);
      waveNxPoints = new Float32Array(numPts);
      wavePowPoints = new Float32Array(numPts);
      wavePowRevPoints = new Float32Array(numPts);
      for (let i = 0; i < numPts; i++) {
        const x = i * waveStep;
        const nx = Math.min(1, x / Math.max(1, cw));
        waveXPoints[i] = x;
        waveNxPoints[i] = nx;
        wavePowPoints[i] = Math.pow(nx, 1.12);
        wavePowRevPoints[i] = Math.pow(1 - nx, 1.15);
      }

      const theme = activeCanvasTheme;
      const bgStops = theme?.bgStops || ["#122668", "#1b337d", "#182947", "#0d172b"];
      const glowStops = theme?.glow || ["rgba(242, 134, 58, 0.14)", "rgba(56, 108, 212, 0.14)", "rgba(13, 23, 43, 0)"];

      // Gładkie tło bazowe dopasowane do orientacji ekranu
      const bgGrad = bgCacheCtx.createLinearGradient(0, 0, isPortrait ? cw * 0.45 : cw * 0.85, ch);
      bgGrad.addColorStop(0, bgStops[0]);
      bgGrad.addColorStop(0.38, bgStops[1]);
      bgGrad.addColorStop(0.74, bgStops[2]);
      bgGrad.addColorStop(1, bgStops[3]);
      bgCacheCtx.fillStyle = bgGrad;
      bgCacheCtx.fillRect(0, 0, cw, ch);

      // Miękki dwupunktowy mesh świetlny (idealnie okrągły również na telefonach i tabletach)
      const g1x = isPortrait ? cw * 0.22 : cw * 0.56;
      const g1y = isPortrait ? ch * 0.16 : ch * 0.28;
      const g1r = diag * (isPortrait ? 0.62 : 0.52);
      const glow1 = bgCacheCtx.createRadialGradient(g1x, g1y, diag * 0.02, g1x, g1y, g1r);
      glow1.addColorStop(0, glowStops[0]);
      glow1.addColorStop(0.52, glowStops[1]);
      glow1.addColorStop(1, glowStops[2]);
      bgCacheCtx.fillStyle = glow1;
      bgCacheCtx.fillRect(0, 0, cw, ch);

      const g2x = isPortrait ? cw * 0.86 : cw * 0.18;
      const g2y = isPortrait ? ch * 0.78 : ch * 0.82;
      const g2r = diag * 0.54;
      const glow2 = bgCacheCtx.createRadialGradient(g2x, g2y, diag * 0.01, g2x, g2y, g2r);
      glow2.addColorStop(0, glowStops[1]);
      glow2.addColorStop(1, "rgba(0, 0, 0, 0)");
      bgCacheCtx.fillStyle = glow2;
      bgCacheCtx.fillRect(0, 0, cw, ch);

      const fillConfigs = theme?.waves || [
        ["rgba(16, 30, 62, 0.36)", "rgba(24, 54, 138, 0.26)", "rgba(128, 168, 232, 0.08)"],
        ["rgba(24, 44, 96, 0.30)", "rgba(222, 112, 46, 0.16)", "rgba(255, 174, 112, 0.09)"],
        ["rgba(35, 56, 92, 0.22)", "rgba(160, 188, 224, 0.12)", "rgba(236, 242, 249, 0.04)"]
      ];

      waveGradients = fillConfigs.map((stops) => {
        const g = ctx.createLinearGradient(0, ch * 0.22, cw, ch * 0.92);
        g.addColorStop(0, stops[0]);
        g.addColorStop(0.55, stops[1]);
        g.addColorStop(1, stops[2]);
        return g;
      });

      crestGradients = theme?.crests || [
        "rgba(196, 216, 245, 0.24)",
        "rgba(255, 198, 152, 0.32)",
        "rgba(228, 236, 246, 0.20)"
      ];
    }

    window.applyZsaSystemSettings = function (settings, theme) {
      if (settings) {
        Object.assign(runtimeSystemSettings, settings);
        OPEN_APPS_IN_NEW_TAB = Boolean(runtimeSystemSettings.openInNewTab);
      }
      if (theme) {
        activeCanvasTheme = theme;
      }
      if (!runtimeSystemSettings.musicEnabled) {
        trackRegistry.forEach((track) => track.pauseAll());
      }
      if (cw > 0 && ch > 0) {
        rebuildCanvasCache();
        drawPs4XmbWave(performance.now());
      }
      syncBackgroundMusic();
      updateClock();
    };

    function resizeCanvas() {
      if (isMobileKeyboardOpen) return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const isPhone = document.body.classList.contains("is-phone");
      const isTablet = document.body.classList.contains("is-tablet");

      // Zachowujemy dokładny współczynnik proporcji (zero rozciągania na mobile/tablet)
      const maxLongEdge = IS_LOW_END_PC ? 640 : isPhone ? 760 : isTablet ? 900 : 1080;
      const baseScale = isPhone ? 0.85 : isTablet ? 0.78 : RENDER_SCALE;
      const scale = Math.min(baseScale, maxLongEdge / Math.max(vw, vh));

      cw = Math.max(180, Math.round(vw * scale));
      ch = Math.max(180, Math.round(vh * scale));
      canvas.width = cw;
      canvas.height = ch;
      refreshLayoutMetrics();
      rebuildCanvasCache();
      drawPs4XmbWave(performance.now());
      syncUiState();
    }
    window.addEventListener("resize", resizeCanvas);

    function drawPs4XmbWave(time) {
      const dtSec = Math.min(0.05, Math.max(0, (time - lastWaveTickNow) / 1000));
      lastWaveTickNow = time;

      // Jedwabista krzywa cubic ease-in-out podczas dynamicznego przeformowania fal do Home Screen
      if (waveMorphActive) {
        const u = Math.min(1, Math.max(0, (time - waveMorphStart) / Math.max(1, waveMorphDuration)));
        const ease = u < 0.5
          ? 4 * u * u * u
          : 1 - Math.pow(-2 * u + 2, 3) / 2;
        introWaveBlend = waveMorphFrom + (waveMorphTo - waveMorphFrom) * ease;
        if (u >= 1) {
          introWaveBlend = waveMorphTo;
          waveMorphActive = false;
        }
      }

      const b = introWaveBlend;
      const isInIntro = document.body.classList.contains("state-intro");

      if (!isInIntro && window.ZSA_SCHOOL_3D && window.ZSA_SCHOOL_3D.isActive()) {
        ctx.clearRect(0, 0, cw, ch);
      } else {
        ctx.drawImage(bgCacheCanvas, 0, 0);
      }

      if (!runtimeSystemSettings.wavesEnabled && !isInIntro) {
        return;
      }

      const targetParallax = (navLevel === "FOLDER" ? folderIndex : mainIndex) * 0.11;
      waveParallaxX += (targetParallax - waveParallaxX) * 0.045;

      // Spokojne, powolne płynięcie jedwabnych fal PS4 (Calm Flow)
      wavePhaseMain += dtSec * (0.23 * (1 - b) - 0.31 * b);
      wavePhaseSec += dtSec * (0.15 * (1 - b) - 0.20 * b);
      waveBreathePhase += dtSec * 0.34;

      // Subtelne uniesienie wstęg w połowie transformacji (efekt 3D jedwabiu PS4 Flow)
      const midMorphBillow = Math.sin(b * Math.PI);
      const nPts = waveXPoints.length;

      for (let w = 0; w < 3; w++) {
        const phaseOffset = w * 1.45 + waveParallaxX * (1 - b) * (0.65 + w * 0.28);
        const speedMult = 1 - w * 0.15;

        // Domyślne Home Menu: dół-lewo -> góra-prawo (łagodniejszy kąt w pionie na telefonach)
        const isPortraitBg = ch > cw;
        const homeLeft = ch * ((isPortraitBg ? 0.72 : 0.86) + w * 0.055);
        const homeRight = ch * ((isPortraitBg ? 0.42 : 0.24) + w * 0.085);

        // Intro Welcome: płynna przekątna dół-prawo -> góra-lewo z ciągłym oddychaniem (ZERO resetów!)
        const breathe = Math.sin(waveBreathePhase + w * 1.35) * ch * 0.024 * b;
        const introLeft = ch * (0.14 + w * 0.115) + breathe;
        const introRight = ch * (0.90 + w * 0.06) - breathe * 0.45;

        const lift = midMorphBillow * ch * (0.045 - w * 0.015);
        const baseLeft = homeLeft * (1 - b) + introLeft * b - lift;
        const baseRight = homeRight * (1 - b) + introRight * b - lift * 0.35;
        const slopeDelta = baseRight - baseLeft;

        const ribbonThickness = ch * ((0.26 - w * 0.036) + b * 0.048 + midMorphBillow * 0.022);
        const amp1 = ch * (0.044 + b * 0.014 + midMorphBillow * 0.012);
        const amp2 = ch * (0.022 + b * 0.008);
        const ampBot = ch * (0.038 + b * 0.012);

        ctx.beginPath();
        for (let i = 0; i < nPts; i++) {
          const nx = waveNxPoints[i];
          const curve = wavePowPoints[i] * (1 - b) + (1 - wavePowRevPoints[i]) * b;
          const diagY = baseLeft + slopeDelta * curve;
          const yTop = diagY
            + Math.sin(nx * 3.4 - wavePhaseMain * speedMult + phaseOffset) * amp1
            + Math.cos(nx * 1.9 + wavePhaseSec - phaseOffset) * amp2;
          if (i === 0) ctx.moveTo(waveXPoints[i], yTop);
          else ctx.lineTo(waveXPoints[i], yTop);
        }

        ctx.strokeStyle = crestGradients[w];
        ctx.lineWidth = w === 1 ? 1.15 : 0.8;
        ctx.stroke();

        for (let i = nPts - 1; i >= 0; i--) {
          const nx = waveNxPoints[i];
          const curve = wavePowPoints[i] * (1 - b) + (1 - wavePowRevPoints[i]) * b;
          const diagY = baseLeft + slopeDelta * curve;
          const wave1 = Math.sin(nx * 2.9 - wavePhaseMain * speedMult * 0.85 + phaseOffset + 0.65) * ampBot;
          const twist = (0.55 + 0.45 * Math.sin(nx * 2.3 + wavePhaseSec * 0.72 + w)) * ribbonThickness;
          ctx.lineTo(waveXPoints[i], diagY + wave1 + twist);
        }

        ctx.closePath();
        ctx.fillStyle = waveGradients[w];
        ctx.fill();
      }

      if (!runtimeSystemSettings.sparklesEnabled && !isInIntro) return;
      ctx.fillStyle = activeCanvasTheme?.sparkle || "rgba(255, 224, 196, 0.38)";
      const sparkleDir = 1 - 2 * b; // +1 w prawo (Home), -1 w lewo-górę (Welcome)
      for (let i = 0; i < xmbSparkles.length; i++) {
        const s = xmbSparkles[i];
        s.x += s.speedX * sparkleDir * (1 + b * 0.45);
        if (b > 0.1) {
          s.y -= s.speedX * 0.65 * b;
        }
        if (s.x > 1.04) s.x = -0.04;
        else if (s.x < -0.04) {
          s.x = 1.03;
          s.y = 0.36 + Math.random() * 0.56;
        }
        if (s.y < -0.04) {
          s.y = 1.02;
          s.x = 0.25 + Math.random() * 0.78;
        }

        const px = s.x * cw;
        const py = (s.y - s.x * 0.25 * (1 - b) + Math.sin(waveBreathePhase * 1.4 + s.phase) * 0.016) * ch;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* Mostek dla intro.js (preloading, audio, płynne wyciszanie, dynamiczny reform fal) */
    window.ZSA_CORE_BRIDGE = {
      resetToHomeDefault() {
        isGoldHenOpen = false;
        enteredSubmenuFromFolder = false;
        navLevel = "MAIN";
        mainIndex = 0;
        folderIndex = 0;
        syncUiState();
      },
      getPreloadAssets() {
        const imgSet = new Set();
        const pushImg = (src) => {
          if (src && !/^https?:\/\//i.test(src) && !isVideoFile(src)) imgSet.add(src);
        };
        CUSTOM_GAMES_DATA.forEach((g) => { pushImg(g.cover); pushImg(g.background); });
        MAIN_RIBBON_ITEMS.forEach((i) => { pushImg(i.cover); pushImg(i.background); });

        const shouldPreloadAudio = Boolean(runtimeSystemSettings.musicEnabled || runtimeSystemSettings.sfxEnabled);
        const audioList = shouldPreloadAudio
          ? [
              SOUND_CONFIG.move,
              SOUND_CONFIG.select,
              SOUND_CONFIG.back,
              SOUND_CONFIG.introStartup,
              SOUND_CONFIG.introWelcomeMusic,
              SOUND_CONFIG.loginSound,
              SOUND_CONFIG.systemMusic
            ].filter(Boolean)
          : [];

        return { images: Array.from(imgSet), audio: audioList };
      },
      playOneShot: playOneShotConfigAudio,
      fadeOutOneShot: fadeOutOneShotAudio,
      playSfx: playCustomWav,
      unlockAudio: unlockAudioOnInteraction,
      syncMusic: syncBackgroundMusic,
      setWaveIntroImmediate() {
        waveMorphActive = false;
        introWaveBlend = 1;
        waveMorphFrom = 1;
        waveMorphTo = 1;
      },
      startWaveMorphToHome(durationMs = 1550) {
        waveMorphFrom = introWaveBlend;
        waveMorphTo = 0;
        waveMorphStart = performance.now();
        waveMorphDuration = Math.max(400, durationMs);
        waveMorphActive = true;
      }
    };

    /* ============================================================================
       10. ZJEDNOCZONA PĘTLA GŁÓWNA (AUDIO + GAMEPAD + CANVAS + SLEEP RECOVERY)
       ============================================================================ */
    let lastAudioTime = performance.now();
    let lastCanvasFrameTime = 0;
    let lastGamepadIdlePoll = 0;

    function mainLoop(now) {
      const dtSec = Math.min(0.1, (now - lastAudioTime) / 1000);
      lastAudioTime = now;

      for (let i = 0; i < trackRegistry.length; i++) trackRegistry[i].tick(dtSec);

      const isSimplified = document.body.classList.contains("zsa-simplified-mode");

      if (!document.hidden && !isSimplified) {
        if (!isShuttingDown) {
          if (isGamepadConnected || now - lastGamepadIdlePoll >= 250) {
            lastGamepadIdlePoll = now;
            pollGamepad(now, dtSec);
          }
        }
        const inXmbSubmenu = (navLevel === "SUBMENU" && (document.body.classList.contains("settings-live-bg") || document.body.classList.contains("submenu-xmb-theme")));
        const inIntro = document.body.classList.contains("state-intro") || document.body.classList.contains("state-intro-zoomout");
        const inShutdown = isShuttingDown || document.body.classList.contains("state-shutdown");
        if (!isSystemSleeping && (navLevel !== "SUBMENU" || inXmbSubmenu || inIntro || inShutdown)) {
          if (!runtimeSystemSettings.reducedMotion || inIntro || inShutdown) {
            const throttleMs = IS_LOW_END_PC ? 42 : 22;
            if (now - lastCanvasFrameTime >= throttleMs) {
              lastCanvasFrameTime = now;
              drawPs4XmbWave(now);
            }
          }
        }
      }
      requestAnimationFrame(mainLoop);
    }

    function restoreScreenAfterTabOrSleep() {
      document.body.classList.toggle("tab-hidden", document.hidden);
      if (!document.hidden) {
        resizeCanvas();
      }
    }

    document.addEventListener("visibilitychange", restoreScreenAfterTabOrSleep);
    window.addEventListener("focus", restoreScreenAfterTabOrSleep);
    window.addEventListener("pageshow", restoreScreenAfterTabOrSleep);
    
    /* ============================================================================
       11. TRYB CZYSTA SZKOŁA, "GDZIE TERAZ MA KLASA?", MOJA KLASA I EGZAMINY ZSA
       ============================================================================ */
    const ZSA_EXAMS_COUNTDOWN = [
      { title: "Egzaminy zawodowe — sesja zimowa", tag: "TECHNIKUM • INF.02 / INF.03 / INF.04 / SPL / MEC", date: "2027-01-12", note: "Część pisemna i praktyczna (styczeń 2027)" },
      { title: "Ferie zimowe (woj. podlaskie)", tag: "PRZERWA ZIMOWA • ZSA ŁOMŻA", date: "2027-01-25", note: "Dwutygodniowy wypoczynek zimowy" },
      { title: "Matura 2027 — start egzaminów", tag: "LICEUM & TECHNIKUM • CKE", date: "2027-05-04", note: "Język polski, Matematyka, Język angielski (poziom podstawowy)" },
      { title: "Egzaminy zawodowe — sesja letnia", tag: "TECHNIKUM • KWALIFIKACJE", date: "2027-06-07", note: "Sesja letnia dla oddziałów Technikum" },
      { title: "Zakończenie roku szkolnego / Wakacje", tag: "WAKACJE 2027", date: "2027-06-25", note: "Rozdanie świadectw i początek wakacji" }
    ];

    const ALL_RIBBON_ITEMS_MASTER = MAIN_RIBBON_ITEMS.slice();
    if (!isDesktopShutdownTileVisible()) {
      for (let i = MAIN_RIBBON_ITEMS.length - 1; i >= 0; i--) {
        if (MAIN_RIBBON_ITEMS[i]?.isExit) MAIN_RIBBON_ITEMS.splice(i, 1);
      }
    }
    let lastCleanSchoolMode = false;

    window.getZsaAllClassIds = function () {
      return [
        ...(DEFAULT_TIMETABLE_DB.ALO || []).map((c) => c.id),
        ...(DEFAULT_TIMETABLE_DB.AT || []).map((c) => c.id)
      ];
    };

    function findClassEntryById(classId) {
      for (const schoolKey of ["ALO", "AT"]) {
        const idx = (DEFAULT_TIMETABLE_DB[schoolKey] || []).findIndex((c) => c.id === classId);
        if (idx !== -1) return { schoolKey, idx, obj: DEFAULT_TIMETABLE_DB[schoolKey][idx] };
      }
      return null;
    }

    function getClassLiveStatus(classObj, nowDate = new Date()) {
      if (!classObj || !classObj.days) return null;
      const dayKeys = ["Nd", "Pn", "Wt", "Sr", "Czw", "Pi", "Sb"];
      const dayKey = dayKeys[nowDate.getDay()];
      if (!["Pn", "Wt", "Sr", "Czw", "Pi"].includes(dayKey)) return null;

      const bell = getSchoolBellInfo(nowDate);
      const dayLessons = classObj.days[dayKey] || [];

      if (bell.phase === "LESSON") {
        const slot = (dayLessons[bell.lessonNr - 1] || "").trim();
        const rem = formatMinutesLeftLabel(bell.remainingSec);
        if (!slot) return { state: "FREE", text: `Okienko / brak lekcji (${bell.lessonNr}. godz.)` };
        return { state: "LIVE", text: `Teraz: ${slot} • ${rem}`, short: `${slot} (${rem})` };
      }
      if (bell.phase === "BREAK" || bell.phase === "BEFORE") {
        const slot = (dayLessons[bell.nextLessonNr - 1] || "").trim();
        const rem = formatMinutesLeftLabel(bell.remainingSec);
        if (!slot) return { state: "FREE", text: `Następna (${bell.nextLessonNr}. godz.): brak zajęć` };
        return { state: "NEXT", text: `Za ${rem}: ${slot}`, short: `Za ${rem}: ${slot}` };
      }
      return null;
    }

    function openSpecificClassSchedule(classId) {
      const found = findClassEntryById(classId);
      if (!found) return;
      if (typeof window.openZsaAppById === "function") window.openZsaAppById("timetable-app");
      ttSchoolKey = found.schoolKey;
      ttClassFocusIdx = found.idx;
      ttStep = "SCHEDULE";
      ttFocusArea = "MAIN";
      renderTimetableUI();
    }

    function refreshWhereNowBox(nowDate = new Date()) {
      const selEl = document.getElementById("tt-where-select");
      const resEl = document.getElementById("tt-where-result");
      const jumpBtn = document.getElementById("tt-myclass-jump-btn");
      const boxEl = document.getElementById("tt-where-now-box");
      if (!selEl || !resEl) return;

      if (boxEl) boxEl.style.display = ttStep === "SCHOOL" ? "flex" : "none";

      if (selEl.options.length === 0) {
        selEl.innerHTML = window.getZsaAllClassIds()
          .map((id) => `<option value="${id}">${id}</option>`)
          .join("");
        selEl.value = runtimeSystemSettings.pinnedClass || "4D AT";
      }

      if (jumpBtn) {
        if (runtimeSystemSettings.pinnedClass) {
          jumpBtn.style.display = "inline-flex";
          const rawJump = `Mój plan (${runtimeSystemSettings.pinnedClass}) →`;
          if (jumpBtn.dataset.zsaRaw !== rawJump) {
            jumpBtn.dataset.zsaRaw = rawJump;
            jumpBtn.textContent = rawJump;
          }
        } else {
          jumpBtn.style.display = "none";
        }
      }

      const chosen = findClassEntryById(selEl.value);
      if (!chosen) return;
      const live = getClassLiveStatus(chosen.obj, nowDate);
      let nextWhereHtml = "";
      if (!live) {
        nextWhereHtml = `<span class="lib-muted">Klasa <strong>${chosen.obj.id}</strong> (wych. ${chosen.obj.tutor}) — obecnie poza godzinami lekcyjnymi (Pn–Pt 8:00–16:45).</span>`;
      } else if (live.state === "LIVE") {
        nextWhereHtml = `<span class="tch-live-pill is-live" style="width:auto;"><span class="tch-live-dot"></span><span><strong>${chosen.obj.id}</strong> • ${live.text}</span></span>`;
      } else {
        nextWhereHtml = `<span class="tch-live-pill is-next" style="width:auto;"><span class="tch-next-dot"></span><span><strong>${chosen.obj.id}</strong> • ${live.text}</span></span>`;
      }
      if (resEl.dataset.zsaRaw !== nextWhereHtml) {
        resEl.dataset.zsaRaw = nextWhereHtml;
        resEl.innerHTML = nextWhereHtml;
      }
    }

    function updateMyClassTopBarChip(nowDate = new Date()) {
      const chip = document.getElementById("ps4-clock-myclass");
      if (!chip) return;
      const pinned = runtimeSystemSettings.pinnedClass;
      if (!pinned) {
        chip.style.display = "none";
        return;
      }
      const found = findClassEntryById(pinned);
      const live = found ? getClassLiveStatus(found.obj, nowDate) : null;
      chip.style.display = "inline-flex";
      const rawChip = live && live.short ? `${pinned} • ${live.short}` : `Plan: ${pinned}`;
      if (chip.dataset.zsaRaw !== rawChip) {
        chip.dataset.zsaRaw = rawChip;
        chip.textContent = rawChip;
      }
    }

    const whereSelectEl = document.getElementById("tt-where-select");
    if (whereSelectEl) {
      whereSelectEl.addEventListener("change", () => refreshWhereNowBox());
      whereSelectEl.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          whereSelectEl.blur();
        }
        e.stopPropagation();
      });
    }

    document.getElementById("tt-where-open-btn")?.addEventListener("click", () => {
      const val = document.getElementById("tt-where-select")?.value;
      if (val) openSpecificClassSchedule(val);
    });
    document.getElementById("tt-myclass-jump-btn")?.addEventListener("click", () => {
      if (runtimeSystemSettings.pinnedClass) openSpecificClassSchedule(runtimeSystemSettings.pinnedClass);
    });
    document.getElementById("ps4-clock-myclass")?.addEventListener("click", () => {
      if (runtimeSystemSettings.pinnedClass) openSpecificClassSchedule(runtimeSystemSettings.pinnedClass);
    });

    // Rozszerzenie renderTimetableUI o live badge na kartach klas i pasek "Gdzie teraz ma klasa?"
    const _origRenderTimetableUI = renderTimetableUI;
    renderTimetableUI = function () {
      _origRenderTimetableUI();
      refreshWhereNowBox(new Date());
      if (ttStep === "CLASS") {
        const now = new Date();
        const classes = DEFAULT_TIMETABLE_DB[ttSchoolKey] || [];
        Array.from(ttClassStepEl.querySelectorAll(".tt-class-card")).forEach((card, idx) => {
          const live = getClassLiveStatus(classes[idx], now);
          if (live && live.state !== "FREE") {
            const pill = document.createElement("div");
            pill.className = `tt-class-live-mini ${live.state === "LIVE" ? "is-live" : "is-next"}`;
            pill.textContent = live.state === "LIVE" ? `● ${live.short}` : `◷ ${live.short}`;
            card.appendChild(pill);
          }
        });
      }
    };

    // Zakładka Egzaminy wewnątrz Terminarza
    function renderExamsCountdown() {
      const grid = document.getElementById("cal-exams-grid");
      if (!grid) return;
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const todayIso = formatIsoLocal(now);

      const librusUpcoming = getAllLibrusCalendarEvents()
        .filter((ev) => ev && ev.date && ev.date >= todayIso)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 12)
        .map((ev) => ({
          title: ev.subject ? `${ev.subject} — ${ev.content || ev.category}` : (ev.content || ev.category || "Wydarzenie"),
          tag: `LIBRUS • ${(ev.category || "WYDARZENIE").toUpperCase()}`,
          date: ev.date,
          note: [ev.teacher ? `Nauczyciel: ${ev.teacher}` : "", ev.lessonNo ? `Lekcja ${ev.lessonNo}` : ""]
            .filter(Boolean)
            .join(" • ") || "",
          isLibrus: true,
          evKind: classifyLibrusCalendarEvent(ev),
        }));

      const allItems = [...librusUpcoming, ...ZSA_EXAMS_COUNTDOWN];

      grid.innerHTML = allItems.map((ex) => {
        const target = new Date(ex.date + "T00:00:00");
        const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
        const daysLabel = diffDays > 0 ? `za ${diffDays} dni` : diffDays === 0 ? "DZIŚ!" : `${Math.abs(diffDays)} dni temu`;
        const tone = diffDays <= 7 && diffDays >= 0 ? "is-soon" : diffDays < 0 ? "is-past" : "";
        const [y, m, d] = ex.date.split("-");
        return `
          <div class="cal-exam-card ${tone} ${ex.isLibrus ? `is-librus-exam kind-${ex.evKind || "exam"}` : ""}">
            <div class="cal-exam-top">
              <span class="dir-link-tag">${escapeCalHtml(ex.tag)}</span>
              <span class="cal-exam-days">${daysLabel}</span>
            </div>
            <div class="cal-exam-title">${escapeCalHtml(ex.title)}</div>
            <div class="cal-exam-date">Data: <strong>${d}.${m}.${y}</strong>${ex.note ? ` • ${escapeCalHtml(ex.note)}` : ""}</div>
          </div>
        `;
      }).join("");
    }

    function setCalendarSubMode(mode) {
      const target = mode === "exams" ? "exams" : mode === "changes" ? "changes" : "cal";
      const calLayout = document.querySelector("#zsa-calendar-view .cal-layout");
      const changesView = document.getElementById("cal-changes-view");
      const examsView = document.getElementById("cal-exams-view");
      if (calLayout) calLayout.style.display = target === "cal" ? "grid" : "none";
      if (changesView) changesView.style.display = target === "changes" ? "flex" : "none";
      if (examsView) examsView.style.display = target === "exams" ? "flex" : "none";
      document.getElementById("cal-mode-cal-btn")?.classList.toggle("active", target === "cal");
      document.getElementById("cal-mode-changes-btn")?.classList.toggle("active", target === "changes");
      document.getElementById("cal-mode-exams-btn")?.classList.toggle("active", target === "exams");
      renderCalendarChangesStrip();
      if (target === "changes") renderCalendarChangesView();
      if (target === "exams") renderExamsCountdown();
    }

    document.getElementById("cal-mode-cal-btn")?.addEventListener("click", () => { playCustomWav("move"); setCalendarSubMode("cal"); });
    document.getElementById("cal-mode-changes-btn")?.addEventListener("click", () => { playCustomWav("move"); setCalendarSubMode("changes"); });
    document.getElementById("cal-mode-exams-btn")?.addEventListener("click", () => { playCustomWav("move"); setCalendarSubMode("exams"); });
    document.getElementById("cal-changes-back-cal-btn")?.addEventListener("click", () => { playCustomWav("back"); setCalendarSubMode("cal"); });
    document.getElementById("cal-changes-filter")?.addEventListener("change", () => { playCustomWav("move"); renderCalendarChangesView(); });
    ["cal-prev-month", "cal-next-month", "cal-today-btn"].forEach((id) => {
      document.getElementById(id)?.addEventListener("click", () => setCalendarSubMode("cal"));
    });

    // Podpięcie Trybu Czysta Szkoła oraz Mojej Klasy do applyZsaSystemSettings
    var lastHideSettingsMode = false;
    var lastShowShutdownTile = isDesktopShutdownTileVisible();
    const _origApplySettings = window.applyZsaSystemSettings;
    window.applyZsaSystemSettings = function (settings, theme) {
      const prevClean = lastCleanSchoolMode;
      const nextClean = Boolean(settings?.cleanSchoolMode);
      document.body.classList.toggle("is-games-mode", !nextClean);
      const nextHideSettings = window.ZSA_DESKTOP_APP?.config?.allowSettings === false;
      const nextShowShutdownTile = isDesktopShutdownTileVisible();
      if (
        nextClean !== prevClean ||
        nextHideSettings !== lastHideSettingsMode ||
        nextShowShutdownTile !== lastShowShutdownTile
      ) {
        const activeId = MAIN_RIBBON_ITEMS[mainIndex]?.id;
        MAIN_RIBBON_ITEMS.length = 0;
        ALL_RIBBON_ITEMS_MASTER.forEach((item) => {
          if (nextClean && (item.id === "folder-games" || item.id === "leaderboards-tv")) return;
          if (nextHideSettings && item.id === "settings-app") return;
          if (item.isExit && !nextShowShutdownTile) return;
          MAIN_RIBBON_ITEMS.push(item);
        });
        lastCleanSchoolMode = nextClean;
        lastHideSettingsMode = nextHideSettings;
        lastShowShutdownTile = nextShowShutdownTile;
        const foundIdx = MAIN_RIBBON_ITEMS.findIndex((i) => i.id === activeId);
        mainIndex = foundIdx >= 0 ? foundIdx : 0;
        if (navLevel === "FOLDER" && nextClean) navLevel = "MAIN";
        buildRibbons();
      }
      _origApplySettings(settings, theme);
      const isSimpleNow = Boolean(settings?.simplifiedMode);
      if (isSimpleNow) {
        document.querySelectorAll(".pad-focused, .zsa-spatial-focused").forEach((el) => {
          el.classList.remove("pad-focused", "zsa-spatial-focused");
        });
        if (window.ZSA_SPATIAL_NAV) window.ZSA_SPATIAL_NAV.clear();
        syncSimplifiedShellUI();
        syncSimpleShellHeader(new Date(), getSchoolBellInfo(new Date()));
        if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
      } else {
        window.scrollTo(0, 0);
        if (typeof syncInputPromptsUI === "function") syncInputPromptsUI();
        resizeCanvas();
        if (window.ZSA_SCHOOL_3D && typeof window.ZSA_SCHOOL_3D.setRibbonPosition === "function") {
          window.ZSA_SCHOOL_3D.setRibbonPosition(mainIndex, MAIN_RIBBON_ITEMS.length, navLevel);
        }
      }
      updateMyClassTopBarChip(new Date());
      refreshWhereNowBox(new Date());
    };

    function syncSimplifiedShellUI() {
      if (!document.body.classList.contains("zsa-simplified-mode")) return;

      // W trybie uproszczonym nigdy nie zostajemy na ukrytej wstędze MAIN — domyślnie Plan Lekcji
      if (navLevel !== "SUBMENU") {
        const defaultIdx = MAIN_RIBBON_ITEMS.findIndex((i) => i.id === "timetable-app");
        mainIndex = defaultIdx >= 0 ? defaultIdx : 0;
        enteredSubmenuFromFolder = false;
        navLevel = "SUBMENU";
        syncUiState();
        return;
      }

      const navEl = document.getElementById("zsa-simple-nav");
      if (!navEl) return;
      const activeId = getActiveGameItem()?.id || "";
      const items = MAIN_RIBBON_ITEMS.filter((i) => i.type !== "folder" && !i.isExit);

      navEl.innerHTML = items
        .map((item) => `
          <button
            type="button"
            class="zsa-simple-tab ${item.id === activeId ? "active" : ""}"
            data-simple-app="${item.id}"
          >${item.title}</button>
        `)
        .join("");

      navEl.querySelectorAll("[data-simple-app]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-simple-app");
          if (id && typeof window.openZsaAppById === "function") {
            window.openZsaAppById(id);
            window.scrollTo({ top: 0 });
          }
        });
      });

      syncSimpleShellHeader(new Date(), getSchoolBellInfo(new Date()));
    }

    document.getElementById("zsa-simple-disable-btn")?.addEventListener("click", () => {
      if (window.ZSA_SETTINGS_MANAGER && typeof window.ZSA_SETTINGS_MANAGER.set === "function") {
        window.ZSA_SETTINGS_MANAGER.set("simplifiedMode", false);
      }
    });

    buildRibbons();
    resizeCanvas();
    updateMyClassTopBarChip(new Date());
    requestAnimationFrame(mainLoop);

    // Odroczone ładowanie sieciowe (nie blokuje startu i pierwszego klatkowania)
    loadCachedZsaNews();
    const runDeferredStartupFetches = () => {
      fetchLatestZsaNews2026(false);
      fetchCloudScheduleData();
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(runDeferredStartupFetches, { timeout: 1400 });
    } else {
      setTimeout(runDeferredStartupFetches, 750);
    }
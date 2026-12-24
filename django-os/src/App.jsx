import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Check,
  Terminal,
  Activity,
  Crosshair,
  Clock,
  Award,
  AlertTriangle,
  FastForward,
  RefreshCw
} from 'lucide-react';

// --- KONSTANTEN & KATEGORIEN ---
const CATEGORIES = [
  { id: 'ALL', label: 'ALLE SYSTEME', short: 'ALL' },
  { id: 'SEEELE', label: 'DIE SEEELE / DTSEH', short: 'SEEELE // DTSEH' },
  { id: 'UEBERLEBEN', label: 'ÜberLeben', short: 'ÜBERLEBEN // YT' },
  { id: 'SPORT', label: 'Sport & Fitness', short: 'SPORT // PHYSIS' },
  { id: 'ORGA', label: 'Journalismus / Orga', short: 'JOUR // ORGA' }
];

const INITIAL_TASKS = [
  { id: 't-1', timeSlot: '04:00', title: 'Logic Pro Vocal-Arrangement & Stem-Bounce', category: 'SEEELE', priority: 'FOCUS', completed: true, blocksCompleted: 2, blocksTarget: 2 },
  { id: 't-2', timeSlot: '05:00', title: 'Final Cut Rohschnitt & Color-Grading (Folge 14)', category: 'UEBERLEBEN', priority: 'FOCUS', completed: true, blocksCompleted: 2, blocksTarget: 2 },
  { id: 't-3', timeSlot: '07:00', title: 'Kurzhantel-Session (Schwer) + 5km Zonen-Lauf', category: 'SPORT', priority: 'FOCUS', completed: false, blocksCompleted: 0, blocksTarget: 1 },
  { id: 't-4', timeSlot: '08:00', title: 'Recherchedossier & Skript-Strukturierung', category: 'ORGA', priority: 'FOCUS', completed: false, blocksCompleted: 0, blocksTarget: 2 },
  { id: 't-5', timeSlot: '10:00', title: 'Synthesizer-Patch Design (Sub-Bass & Texturen)', category: 'SEEELE', priority: 'OPTIONAL', completed: false, blocksCompleted: 0, blocksTarget: 1 },
  { id: 't-6', timeSlot: '11:00', title: 'Thumbnail-Konzept & Metadaten-Optimierung', category: 'UEBERLEBEN', priority: 'OPTIONAL', completed: false, blocksCompleted: 0, blocksTarget: 1 }
];

// "Heute" wird nicht mehr gespeichert, sondern aus der Systemuhr abgeleitet.
const INITIAL_WEEK_DATA = [
  { day: 'MO', label: 'Montag', focusBlocks: 6, goalsCompleted: 5, targetBlocks: 8 },
  { day: 'DI', label: 'Dienstag', focusBlocks: 7, goalsCompleted: 6, targetBlocks: 8 },
  { day: 'MI', label: 'Mittwoch', focusBlocks: 4, goalsCompleted: 2, targetBlocks: 8 },
  { day: 'DO', label: 'Donnerstag', focusBlocks: 0, goalsCompleted: 0, targetBlocks: 8 },
  { day: 'FR', label: 'Freitag', focusBlocks: 0, goalsCompleted: 0, targetBlocks: 8 },
  { day: 'SA', label: 'Samstag', focusBlocks: 0, goalsCompleted: 0, targetBlocks: 6 },
  { day: 'SO', label: 'Sonntag', focusBlocks: 0, goalsCompleted: 0, targetBlocks: 4 }
];

const INITIAL_MILESTONES = [
  { id: 'm-1', text: 'DTSEH Master-Chain für 3 Tracks finalisiert', source: 'MANUAL' },
  { id: 'm-2', text: 'ÜberLeben Schnitt-Workflow um 30% beschleunigt', source: 'MANUAL' }
];

const INITIAL_REFLECTION = {
  wentWell: '04:00 Uhr Kaltstart funktioniert fehlerfrei. Hohe kognitive Dichte in den ersten 3 Blöcken beim Vocal-Editing.',
  bottleneck: 'Nachmittags leichter Fokus-Abfall bei administrativen Orga-Tasks. Puffer-Phasen (15m) strikter vom Bildschirm trennen.'
};

const EARLY_SLOTS = [
  '04:00', '05:00', '06:00', '07:00', '08:00', '09:00',
  '10:00', '11:00', '12:00', '13:00', '14:00', '15:00',
  '16:00', '17:00', '18:00', '19:00', '20:00'
];

const FOCUS_SECONDS = 45 * 60;
const BUFFER_SECONDS = 15 * 60;
const DAY_CODES = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];

// Montag der aktuellen Woche als Schlüssel (YYYY-MM-DD, lokale Zeit)
const getWeekKey = (date = new Date()) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const loadJSON = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const saveJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Storage error:', e);
  }
};

// Wiederkehrende Klassen-Bausteine
const BTN_PRIMARY =
  'border border-teal bg-teal text-bg hover:brightness-110 transition-colors';
const BTN_GHOST =
  'border border-line bg-surface text-ink/80 hover:text-ink hover:border-teal transition-colors';
const INPUT =
  'bg-surface border border-line text-ink placeholder-ink/55 focus:outline-none focus:border-teal';

export default function App() {
  // --- STATE INITIALISIERUNG (MIT LOCALSTORAGE) ---
  const [tasks, setTasks] = useState(() => loadJSON('django_os_tasks_v1', INITIAL_TASKS));

  const [weekData, setWeekData] = useState(() => {
    const saved = loadJSON('django_os_week_v2', null);
    if (!saved) return INITIAL_WEEK_DATA;
    // Neue Woche -> Zähler zurücksetzen
    if (loadJSON('django_os_weekkey_v2', null) !== getWeekKey()) {
      return saved.map((d) => ({ ...d, focusBlocks: 0, goalsCompleted: 0 }));
    }
    return saved;
  });

  const [manualMilestones, setManualMilestones] = useState(() =>
    loadJSON('django_os_milestones_v1', INITIAL_MILESTONES)
  );
  const [reflection, setReflection] = useState(() =>
    loadJSON('django_os_reflection_v1', INITIAL_REFLECTION)
  );

  // UI & Filter State
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedTaskId, setSelectedTaskId] = useState('t-3');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('SEEELE');
  const [newTaskPriority, setNewTaskPriority] = useState('FOCUS');
  const [newTaskTime, setNewTaskTime] = useState('06:00');
  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [confirmModal, setConfirmModal] = useState(null); // null | 'RESET_DEMO' | 'CLEAR_ALL'
  const [systemClock, setSystemClock] = useState(new Date());

  // 45 / 15 Timer State
  const [timerMode, setTimerMode] = useState('FOCUS');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [timerNotification, setTimerNotification] = useState(null);

  const endAtRef = useRef(0); // Endzeitpunkt (ms) des laufenden Timers
  const completeRef = useRef(() => {});
  const notificationTimeoutRef = useRef(null);

  // Heutiger Wochentag wird aus der Systemuhr abgeleitet (wandert um Mitternacht mit)
  const todayCode = DAY_CODES[systemClock.getDay()];

  // --- PERSISTENZ EFFEKTE ---
  useEffect(() => saveJSON('django_os_tasks_v1', tasks), [tasks]);
  useEffect(() => {
    saveJSON('django_os_week_v2', weekData);
    saveJSON('django_os_weekkey_v2', getWeekKey());
  }, [weekData]);
  useEffect(() => saveJSON('django_os_milestones_v1', manualMilestones), [manualMilestones]);
  useEffect(() => saveJSON('django_os_reflection_v1', reflection), [reflection]);

  // Live System-Uhr
  useEffect(() => {
    const clockInterval = setInterval(() => setSystemClock(new Date()), 1000);
    return () => clearInterval(clockInterval);
  }, []);

  // --- 45/15 RHYTHMUS TIMER LOGIK (zeitstempelbasiert, driftfrei) ---
  useEffect(() => {
    if (!isRunning) return undefined;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        completeRef.current();
      }
    }, 250);
    return () => clearInterval(interval);
  }, [isRunning]);

  // Web Audio API Synthesizer für dezentes, kühles akustisches Signal
  const playCyberBeep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(264, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch {
      // Ignorieren falls AudioContext blockiert
    }
  };

  const showNotification = (text) => {
    setTimerNotification(text);
    clearTimeout(notificationTimeoutRef.current);
    notificationTimeoutRef.current = setTimeout(() => setTimerNotification(null), 6000);
  };

  const handlePhaseComplete = () => {
    playCyberBeep();
    setIsRunning(false);

    if (timerMode === 'FOCUS') {
      if (selectedTaskId) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === selectedTaskId ? { ...t, blocksCompleted: (t.blocksCompleted || 0) + 1 } : t
          )
        );
      }
      setWeekData((prev) =>
        prev.map((d) => (d.day === todayCode ? { ...d, focusBlocks: d.focusBlocks + 1 } : d))
      );
      showNotification('45M FOKUS-BLOCK LOGGED // WECHSEL AUF 15M PUFFER');
      setTimerMode('BUFFER');
      setSecondsLeft(BUFFER_SECONDS);
    } else {
      showNotification('15M TRANSITION BEENDET // BEREIT FÜR NÄCHSTEN 45M BLOCK');
      setTimerMode('FOCUS');
      setSecondsLeft(FOCUS_SECONDS);
    }
  };
  // Immer die aktuelle Version bereithalten (vermeidet veraltete Closures im Intervall)
  completeRef.current = handlePhaseComplete;

  const toggleTimer = () => {
    if (isRunning) {
      setSecondsLeft(Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000)));
      setIsRunning(false);
    } else {
      endAtRef.current = Date.now() + secondsLeft * 1000;
      setIsRunning(true);
    }
  };

  const switchTimerMode = (mode) => {
    setIsRunning(false);
    setTimerMode(mode);
    setSecondsLeft(mode === 'FOCUS' ? FOCUS_SECONDS : BUFFER_SECONDS);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(timerMode === 'FOCUS' ? FOCUS_SECONDS : BUFFER_SECONDS);
  };

  const selectTaskForTimer = (task) => {
    setSelectedTaskId(task.id);
    if (!isRunning && timerMode !== 'FOCUS') {
      setTimerMode('FOCUS');
      setSecondsLeft(FOCUS_SECONDS);
    }
  };

  // --- TASK HANDLER ---
  const adjustToday = (field, delta) => {
    setWeekData((prev) =>
      prev.map((d) =>
        d.day === todayCode ? { ...d, [field]: Math.max(0, d[field] + delta) } : d
      )
    );
  };

  const toggleTaskCompleted = (taskId) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nowCompleted = !target.completed;
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed: nowCompleted } : t)));
    adjustToday('goalsCompleted', nowCompleted ? 1 : -1);
  };

  const toggleTaskPriority = (taskId) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, priority: t.priority === 'FOCUS' ? 'OPTIONAL' : 'FOCUS' } : t
      )
    );
  };

  const deleteTask = (taskId) => {
    const target = tasks.find((t) => t.id === taskId);
    if (target && target.completed) adjustToday('goalsCompleted', -1);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTaskId === taskId) setSelectedTaskId(null);
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newItem = {
      id: 't-' + Date.now(),
      timeSlot: newTaskTime,
      title: newTaskTitle.trim(),
      category: newTaskCategory,
      priority: newTaskPriority,
      completed: false,
      blocksCompleted: 0,
      blocksTarget: newTaskPriority === 'FOCUS' ? 2 : 1
    };

    setTasks([...tasks, newItem].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)));
    setNewTaskTitle('');
    setSelectedTaskId(newItem.id);
  };

  // --- WOCHEN-MATRIX HANDLER ---
  const adjustDayMetric = (dayCode, field, delta) => {
    setWeekData((prev) =>
      prev.map((d) =>
        d.day === dayCode ? { ...d, [field]: Math.max(0, (d[field] || 0) + delta) } : d
      )
    );
  };

  // --- MEILENSTEINE HANDLER ---
  const handleAddMilestone = (e) => {
    e.preventDefault();
    if (!newMilestoneText.trim()) return;
    setManualMilestones((prev) => [
      ...prev,
      { id: 'm-' + Date.now(), text: newMilestoneText.trim(), source: 'MANUAL' }
    ]);
    setNewMilestoneText('');
  };

  const deleteManualMilestone = (id) => {
    setManualMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  // --- SYSTEM RESET HANDLER ---
  const executeSystemReset = (mode) => {
    if (mode === 'RESET_DEMO') {
      setTasks(INITIAL_TASKS);
      setWeekData(INITIAL_WEEK_DATA);
      setManualMilestones(INITIAL_MILESTONES);
      setReflection(INITIAL_REFLECTION);
      setSelectedTaskId('t-3');
    } else if (mode === 'CLEAR_ALL') {
      setTasks([]);
      setWeekData(INITIAL_WEEK_DATA.map((d) => ({ ...d, focusBlocks: 0, goalsCompleted: 0 })));
      setManualMilestones([]);
      setReflection({ wentWell: '', bottleneck: '' });
      setSelectedTaskId(null);
    }
    setIsRunning(false);
    setTimerMode('FOCUS');
    setSecondsLeft(FOCUS_SECONDS);
    setConfirmModal(null);
  };

  // --- BERECHNETE METRIKEN ---
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const focusTasks = tasks.filter((t) => t.priority === 'FOCUS');
  const completedFocusTasks = focusTasks.filter((t) => t.completed).length;
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const filteredTasks =
    activeCategory === 'ALL' ? tasks : tasks.filter((t) => t.category === activeCategory);

  const activeTaskObj = tasks.find((t) => t.id === selectedTaskId) || null;

  const autoMilestones = tasks
    .filter((t) => t.completed && t.priority === 'FOCUS')
    .map((t) => ({ id: `auto-${t.id}`, text: t.title, category: t.category, source: 'AUTO' }));

  const totalWeeklyFocusBlocks = weekData.reduce((acc, d) => acc + d.focusBlocks, 0);
  const totalWeeklyGoals = weekData.reduce((acc, d) => acc + d.goalsCompleted, 0);
  const totalWeeklyMinutes = totalWeeklyFocusBlocks * 45;
  const totalWeeklyHours = (totalWeeklyMinutes / 60).toFixed(1);
  const todayFocusBlocks = weekData.find((d) => d.day === todayCode)?.focusBlocks || 0;

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formattedDate = new Intl.DateTimeFormat('de-DE', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
    .format(systemClock)
    .toUpperCase();

  const formattedTime = systemClock.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const totalCycleSeconds = timerMode === 'FOCUS' ? FOCUS_SECONDS : BUFFER_SECONDS;
  const timerProgressPercent = Math.round(
    ((totalCycleSeconds - secondsLeft) / totalCycleSeconds) * 100
  );

  const modeBtn = (active) =>
    `px-3 py-1 border transition-colors ${
      active
        ? 'border-teal bg-teal text-bg font-bold'
        : 'border-line bg-bg text-ink/70 hover:text-ink'
    }`;

  return (
    <div className="min-h-screen bg-bg text-ink pb-16">
      {/* OBERE SYSTEM-STATUSLEISTE */}
      <div className="border-b border-line bg-bg px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink/70">
        <div className="flex items-center gap-3">
          <span className="inline-block w-2 h-2 bg-teal" />
          <span className="tracking-widest text-ink">SYS.OP // DJANGO_OS v4.5</span>
          <span className="hidden md:inline text-line">|</span>
          <span className="hidden md:inline">PROTOKOLL: 04:00 EARLY-START // 45/15 RHYTHMUS</span>
        </div>
        <div className="flex items-center gap-4">
          <span>LOC: DE_BER</span>
          <span className="text-line">|</span>
          <span className="text-strong font-semibold">{formattedTime}</span>
        </div>
      </div>

      {/* HAUPTCONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-8 bg-cyber-grid">
        {/* 1. HEADER */}
        <header className="border border-line bg-surface p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-teal rounded-tl-[8px]" />
          <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-teal rounded-tr-[8px]" />
          <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-teal rounded-bl-[8px]" />
          <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-teal rounded-br-[8px]" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-strong tracking-widest uppercase">
                <Terminal className="w-3.5 h-3.5 text-teal" />
                <span>{formattedDate} // TAGESTAKTUNG AKTIV</span>
              </div>
              <h1 className="font-comfortaa text-2xl sm:text-4xl font-bold tracking-tight text-strong">
                WILLKOMMEN ZURÜCK, DJANGO.
              </h1>
              <p className="text-xs sm:text-sm font-mono text-ink/70">
                Fokus-Architektur ab <span className="text-ink">04:00 Uhr</span>. 45 Minuten
                kompromisslose Tiefe, 15 Minuten Dekompression.
              </p>
            </div>

            <div className="lg:col-span-5 border border-line bg-bg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-comfortaa text-xs uppercase tracking-wider text-strong">
                  Tages-Performance
                </span>
                <span className="font-mono text-xl font-bold text-strong">
                  {completionPercentage}%
                </span>
              </div>

              <div className="w-full h-4 bg-surface border border-line p-0.5">
                <div
                  className="h-full bg-muted transition-all duration-500 relative"
                  style={{ width: `${completionPercentage}%` }}
                >
                  {completionPercentage > 0 && (
                    <div className="absolute right-0 top-0 bottom-0 w-1 bg-teal" />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono">
                <div className="border border-line bg-surface px-2.5 py-1.5">
                  <div className="text-ink/65">ZIELE</div>
                  <div className="text-strong font-bold">
                    {completedTasks} / {totalTasks}
                  </div>
                </div>
                <div className="border border-line bg-surface px-2.5 py-1.5">
                  <div className="text-ink/65">KERN-FOKUS</div>
                  <div className="text-strong font-bold">
                    {completedFocusTasks} / {focusTasks.length}
                  </div>
                </div>
                <div className="border border-line bg-surface px-2.5 py-1.5">
                  <div className="text-ink/65">HEUTE (45M)</div>
                  <div className="text-strong font-bold">{todayFocusBlocks} BLÖCKE</div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* 2. HAUPT-GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LINKE SPALTE */}
          <div className="lg:col-span-7 space-y-6">
            {/* 45/15 TIMER */}
            <section className="border border-line bg-surface p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-teal" />
                  <h2 className="font-comfortaa text-sm sm:text-base font-semibold uppercase tracking-wider text-strong">
                    45 / 15 Rhythmus-Timer
                  </h2>
                </div>
                <div className="flex items-center gap-1 font-mono text-xs">
                  <button onClick={() => switchTimerMode('FOCUS')} className={modeBtn(timerMode === 'FOCUS')}>
                    45M FOKUS
                  </button>
                  <button onClick={() => switchTimerMode('BUFFER')} className={modeBtn(timerMode === 'BUFFER')}>
                    15M TRANSITION
                  </button>
                </div>
              </div>

              {timerNotification && (
                <div
                  role="status"
                  className="border border-teal bg-raised px-3 py-2 text-xs font-mono text-ink flex items-center justify-between"
                >
                  <span>{timerNotification}</span>
                  <button onClick={() => setTimerNotification(null)} className="text-xs underline ml-4">
                    OK
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-bg border border-line p-4">
                <div className="sm:col-span-5 text-center sm:text-left border-b sm:border-b-0 sm:border-r border-line pb-4 sm:pb-0 sm:pr-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-ink/65 mb-1">
                    {timerMode === 'FOCUS' ? 'AKTIVE FOKUS-PHASE' : 'PUFFER / REKALKULATION'}
                  </div>
                  <div
                    className="font-mono text-5xl sm:text-6xl font-bold tracking-tighter text-orange"
                    aria-label="Verbleibende Zeit"
                  >
                    {formatTimer(secondsLeft)}
                  </div>
                  <div className="mt-2 w-full h-1.5 bg-surface border border-line">
                    <div
                      className="h-full bg-teal transition-all duration-300"
                      style={{ width: `${timerProgressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="sm:col-span-7 flex flex-col justify-between space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono text-ink/65">
                      <span>GEKOPPELTE AUFGABE:</span>
                      {activeTaskObj && (
                        <span className="text-strong">
                          SLOT {activeTaskObj.timeSlot} // {activeTaskObj.blocksCompleted} BLÖCKE
                        </span>
                      )}
                    </div>
                    <div className="border border-line bg-surface px-3 py-2 text-xs sm:text-sm font-comfortaa truncate">
                      {activeTaskObj ? (
                        <span className="text-ink">{activeTaskObj.title}</span>
                      ) : (
                        <span className="text-ink/60">
                          Kein Ziel ausgewählt (Unten aus Liste wählen)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={toggleTimer}
                      className={`flex-1 py-2.5 px-4 border border-teal font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors ${
                        isRunning
                          ? 'bg-bg text-teal hover:bg-surface'
                          : 'bg-teal text-bg hover:brightness-110'
                      }`}
                    >
                      {isRunning ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> PAUSE
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> START {timerMode === 'FOCUS' ? '45M' : '15M'}
                        </>
                      )}
                    </button>

                    <button
                      onClick={resetTimer}
                      title="Timer zurücksetzen"
                      aria-label="Timer zurücksetzen"
                      className={`p-2.5 ${BTN_GHOST}`}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>

                    <button
                      onClick={handlePhaseComplete}
                      title="Block direkt abschließen & loggen"
                      className={`py-2.5 px-3 font-mono text-[11px] flex items-center gap-1.5 ${BTN_GHOST}`}
                    >
                      <FastForward className="w-3.5 h-3.5 text-teal" />
                      <span>LOG BLOCK</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* TÄGLICHE ZIELE */}
            <section className="border border-line bg-surface p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="flex items-center gap-2.5">
                  <Crosshair className="w-4 h-4 text-teal" />
                  <h2 className="font-comfortaa text-sm sm:text-base font-semibold uppercase tracking-wider text-strong">
                    Tägliche Ziele & Fokus-Blöcke (Ab 04:00)
                  </h2>
                </div>
                <span className="font-mono text-xs text-ink/70">{filteredTasks.length} EINTRÄGE</span>
              </div>

              {/* KATEGORIE-FILTER */}
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3 py-1.5 text-xs font-mono border transition-colors ${
                        isActive
                          ? 'border-teal bg-teal text-bg font-bold'
                          : 'border-line bg-bg text-ink/70 hover:text-ink hover:border-ink/40'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* FORMULAR */}
              <form onSubmit={handleAddTask} className="bg-bg border border-line p-3.5 space-y-3">
                <div className="text-[11px] font-mono text-strong uppercase tracking-wider">
                  + NEUES TAGESZIEL / FOKUS-BLOCK EINSPEISEN
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-2">
                    <select
                      aria-label="Uhrzeit"
                      value={newTaskTime}
                      onChange={(e) => setNewTaskTime(e.target.value)}
                      className={`w-full h-full px-2.5 py-2 text-xs font-mono ${INPUT}`}
                    >
                      {EARLY_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-10">
                    <input
                      type="text"
                      aria-label="Aufgabe"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Aufgabe definieren (z.B. 04:00 - Logic Pro Mixing, Rohschnitt, Kurzhanteln)..."
                      className={`w-full px-3 py-2 text-xs sm:text-sm font-comfortaa ${INPUT}`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Kategorie"
                      value={newTaskCategory}
                      onChange={(e) => setNewTaskCategory(e.target.value)}
                      className={`px-2.5 py-1.5 text-xs font-mono ${INPUT}`}
                    >
                      {CATEGORIES.filter((c) => c.id !== 'ALL').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setNewTaskPriority((p) => (p === 'FOCUS' ? 'OPTIONAL' : 'FOCUS'))}
                      className={`px-2.5 py-1.5 border text-xs font-mono transition-colors ${
                        newTaskPriority === 'FOCUS'
                          ? 'border-teal bg-raised text-ink'
                          : 'border-line bg-surface text-ink/70'
                      }`}
                    >
                      PRIO: {newTaskPriority === 'FOCUS' ? 'KERN-FOKUS' : 'OPTIONAL'}
                    </button>
                  </div>

                  <button
                    type="submit"
                    className={`px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${BTN_GHOST}`}
                  >
                    <Plus className="w-3.5 h-3.5" /> HINZUFÜGEN
                  </button>
                </div>
              </form>

              {/* AUFGABEN-LISTE */}
              <div className="space-y-2">
                {filteredTasks.length === 0 ? (
                  <div className="border border-line bg-bg p-8 text-center font-mono text-xs text-ink/60">
                    KEINE EINTRÄGE IN DIESEM FILTER-SEKTOR VORHANDEN.
                  </div>
                ) : (
                  filteredTasks.map((task) => {
                    const catObj = CATEGORIES.find((c) => c.id === task.category) || CATEGORIES[1];
                    const isSelectedForTimer = selectedTaskId === task.id;

                    return (
                      <div
                        key={task.id}
                        className={`border transition-all p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          task.completed
                            ? 'border-line bg-bg/60 opacity-75'
                            : isSelectedForTimer
                            ? 'border-teal bg-bg'
                            : 'border-line bg-bg hover:border-ink/40'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            onClick={() => toggleTaskCompleted(task.id)}
                            aria-label="Als erledigt markieren"
                            aria-pressed={task.completed}
                            className={`mt-0.5 w-5 h-5 flex-shrink-0 border flex items-center justify-center transition-colors ${
                              task.completed
                                ? 'border-teal bg-teal text-bg'
                                : 'border-line bg-surface hover:border-teal'
                            }`}
                            title="Als erledigt markieren"
                          >
                            {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>

                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="tag font-mono text-xs font-bold px-2.5 py-0.5 bg-surface border border-line text-strong">
                                {task.timeSlot}
                              </span>
                              <span className="tag font-mono text-[10px] px-2.5 py-0.5 bg-surface border border-line text-ink/80">
                                {catObj.short}
                              </span>
                              <button
                                onClick={() => toggleTaskPriority(task.id)}
                                title="Priorität umschalten (Fokus vs. Optional)"
                                className={`tag font-mono text-[10px] px-2.5 py-0.5 border transition-colors ${
                                  task.priority === 'FOCUS'
                                    ? 'border-teal bg-raised text-ink font-semibold'
                                    : 'border-line bg-surface text-ink/65'
                                }`}
                              >
                                {task.priority === 'FOCUS' ? '★ FOKUS' : 'OPTIONAL'}
                              </button>
                            </div>

                            <p
                              className={`font-comfortaa text-sm break-words ${
                                task.completed ? 'line-through text-ink/60' : 'text-ink'
                              }`}
                            >
                              {task.title}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 flex-shrink-0 border-t sm:border-t-0 border-line pt-2 sm:pt-0">
                          <div
                            className="px-2 py-1 bg-surface border border-line font-mono text-[11px] text-ink/80"
                            title="Absolvierte 45-Minuten Blöcke"
                          >
                            {task.blocksCompleted || 0}/{task.blocksTarget || 1} BL
                          </div>

                          <button
                            onClick={() => selectTaskForTimer(task)}
                            className={`px-2.5 py-1 border font-mono text-[11px] flex items-center gap-1 transition-colors ${
                              isSelectedForTimer
                                ? 'border-teal bg-teal text-bg font-bold'
                                : 'border-line bg-surface text-ink/80 hover:text-ink hover:border-teal'
                            }`}
                            title="Für 45/15 Timer auswählen"
                          >
                            <Play className="w-3 h-3" />
                            <span>{isSelectedForTimer ? 'AKTIV' : 'TIMER'}</span>
                          </button>

                          <button
                            onClick={() => deleteTask(task.id)}
                            aria-label="Ziel entfernen"
                            className="p-1.5 border border-line bg-surface text-ink/65 hover:text-ink hover:border-ink/40 transition-colors"
                            title="Ziel entfernen"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* RECHTE SPALTE */}
          <div className="lg:col-span-5 space-y-6">
            {/* WOCHEN-MATRIX */}
            <section className="border border-line bg-surface p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2.5">
                  <Activity className="w-4 h-4 text-teal" />
                  <h2 className="font-comfortaa text-sm sm:text-base font-semibold uppercase tracking-wider text-strong">
                    Wochen-Matrix (Mo – So)
                  </h2>
                </div>
                <span className="font-mono text-xs text-strong font-bold">
                  {totalWeeklyHours} STD FOKUS
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono">
                <div className="border border-line bg-bg p-3">
                  <div className="text-[10px] text-ink/65 uppercase">45M FOKUS-BLÖCKE (WOCHE)</div>
                  <div className="text-2xl font-bold text-strong mt-1">
                    {totalWeeklyFocusBlocks}{' '}
                    <span className="text-xs font-normal text-ink/80">({totalWeeklyMinutes} Min)</span>
                  </div>
                </div>
                <div className="border border-line bg-bg p-3">
                  <div className="text-[10px] text-ink/65 uppercase">ERLEDIGTE ZIELE (WOCHE)</div>
                  <div className="text-2xl font-bold text-strong mt-1">
                    {totalWeeklyGoals}{' '}
                    <span className="text-xs font-normal text-ink/80">TASKS</span>
                  </div>
                </div>
              </div>

              <div className="border border-line bg-bg p-4 space-y-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-ink/65">
                  <span>TAG // AUSLASTUNG</span>
                  <span>BLÖCKE (45M) & ZIELE</span>
                </div>

                <div className="space-y-3">
                  {weekData.map((dayItem) => {
                    const isToday = dayItem.day === todayCode;
                    const barPercent = Math.min(100, Math.round((dayItem.focusBlocks / 10) * 100));

                    return (
                      <div key={dayItem.day} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <div className="flex items-center gap-2">
                            <span className={`w-7 font-bold ${isToday ? 'text-strong' : 'text-ink'}`}>
                              {dayItem.day}
                            </span>
                            {isToday && (
                              <span className="tag text-[10px] px-2.5 bg-teal text-bg">HEUTE</span>
                            )}
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => adjustDayMetric(dayItem.day, 'focusBlocks', -1)}
                                aria-label={`${dayItem.day}: Fokus-Block abziehen`}
                                className="w-5 h-5 border border-line bg-surface text-ink/80 hover:text-ink hover:border-teal flex items-center justify-center text-[11px]"
                                title="Fokus-Block abziehen"
                              >
                                -
                              </button>
                              <span className="w-14 text-center text-ink">{dayItem.focusBlocks} BL</span>
                              <button
                                onClick={() => adjustDayMetric(dayItem.day, 'focusBlocks', 1)}
                                aria-label={`${dayItem.day}: Fokus-Block hinzufügen`}
                                className="w-5 h-5 border border-line bg-surface text-ink/80 hover:text-ink hover:border-teal flex items-center justify-center text-[11px]"
                                title="Fokus-Block hinzufügen"
                              >
                                +
                              </button>
                            </div>

                            <span className="text-line">|</span>

                            <span className="w-16 text-right text-ink/80">
                              {dayItem.goalsCompleted} ZIELE
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2.5 bg-surface border border-line overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isToday ? 'bg-teal' : 'bg-muted'
                            }`}
                            style={{ width: `${barPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* REFLEXION & MEILENSTEINE */}
            <section className="border border-line bg-surface p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-teal" />
                  <h2 className="font-comfortaa text-sm sm:text-base font-semibold uppercase tracking-wider text-strong">
                    Wochen-Reflexion & Meilensteine
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-ink/65">AUTO + MANUELL</span>
              </div>

              <div className="space-y-2.5">
                <div className="text-[11px] font-mono text-ink/70 uppercase">
                  ERREICHTE SCHLÜSSEL-ERGEBNISSE DIESER WOCHE:
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {autoMilestones.map((item) => (
                    <div
                      key={item.id}
                      className="border border-line bg-bg px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2 h-2 bg-teal flex-shrink-0" />
                        <span className="font-comfortaa text-xs text-ink truncate">{item.text}</span>
                      </div>
                      <span className="tag font-mono text-[10px] px-2.5 py-0.5 bg-surface border border-line text-strong flex-shrink-0">
                        TOP-ZIEL
                      </span>
                    </div>
                  ))}

                  {manualMilestones.map((item) => (
                    <div
                      key={item.id}
                      className="border border-line bg-bg px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2 h-2 bg-muted flex-shrink-0" />
                        <span className="font-comfortaa text-xs text-ink break-words">{item.text}</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="tag font-mono text-[10px] px-2.5 py-0.5 bg-surface border border-line text-ink/70">
                          LOG
                        </span>
                        <button
                          onClick={() => deleteManualMilestone(item.id)}
                          aria-label="Meilenstein löschen"
                          className="text-ink/65 hover:text-ink p-0.5"
                          title="Meilenstein löschen"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {autoMilestones.length === 0 && manualMilestones.length === 0 && (
                    <div className="border border-line bg-bg p-4 text-center font-mono text-xs text-ink/60">
                      Noch keine Meilensteine protokolliert.
                    </div>
                  )}
                </div>

                <form onSubmit={handleAddMilestone} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    aria-label="Meilenstein"
                    value={newMilestoneText}
                    onChange={(e) => setNewMilestoneText(e.target.value)}
                    placeholder="Weiteren Meilenstein manuell festhalten..."
                    className={`flex-1 px-3 py-1.5 text-xs font-comfortaa ${INPUT} bg-bg`}
                  />
                  <button
                    type="submit"
                    className={`px-3 py-1.5 font-mono text-xs font-bold uppercase ${BTN_GHOST}`}
                  >
                    + LOG
                  </button>
                </form>
              </div>

              <div className="space-y-3 pt-2 border-t border-line">
                <div className="space-y-1.5">
                  <label className="block font-mono text-[11px] text-strong uppercase">
                    // WAS LIEF GUT? (SYSTEM-STÄRKEN & FLOW)
                  </label>
                  <textarea
                    rows={2}
                    value={reflection.wentWell}
                    onChange={(e) => setReflection((prev) => ({ ...prev, wentWell: e.target.value }))}
                    placeholder="Kurze Analyse: Welche Routinen oder Zeitblöcke brachten den größten Output?"
                    className={`w-full p-2.5 text-xs font-comfortaa resize-none ${INPUT} bg-bg`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-mono text-[11px] text-strong uppercase">
                    // WO LAG DER ENGPASS? (REIBUNG & JUSTIERUNG)
                  </label>
                  <textarea
                    rows={2}
                    value={reflection.bottleneck}
                    onChange={(e) => setReflection((prev) => ({ ...prev, bottleneck: e.target.value }))}
                    placeholder="Engpässe identifizieren: Welche Störfaktoren werden nächste Woche eliminiert?"
                    className={`w-full p-2.5 text-xs font-comfortaa resize-none ${INPUT} bg-bg`}
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* 4. FOOTER */}
        <footer className="border border-line bg-surface px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="font-mono text-xs text-ink flex items-center gap-2">
              <span className="w-2 h-2 bg-teal" />
              <span>LOCAL_STORAGE PERSISTENZ AKTIV</span>
            </div>
            <p className="font-mono text-[11px] text-ink/65">
              Alle Änderungen an Zielen, Timer-Blöcken und Reflexionen werden automatisch lokal gespeichert.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setConfirmModal('RESET_DEMO')}
              className="px-3 py-1.5 border border-line bg-bg hover:border-teal text-xs font-mono text-ink/80 hover:text-ink flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-teal" />
              <span>DEMO-STAND WIEDERHERSTELLEN</span>
            </button>

            <button
              onClick={() => setConfirmModal('CLEAR_ALL')}
              className="px-3 py-1.5 border border-line bg-bg hover:border-ink text-xs font-mono text-ink/70 hover:text-ink flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>ALLE DATEN LEEREN</span>
            </button>
          </div>
        </footer>
      </div>

      {/* MODAL */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-bg/85 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full border border-teal bg-surface p-6 space-y-4">
            <div className="flex items-center gap-2 text-strong font-mono text-xs uppercase tracking-widest">
              <AlertTriangle className="w-4 h-4 text-teal" />
              <span>SYSTEM-BESTÄTIGUNG ERFORDERLICH</span>
            </div>

            <h3 className="font-comfortaa text-lg font-bold text-strong">
              {confirmModal === 'RESET_DEMO'
                ? 'Demo-Daten für Django wiederherstellen?'
                : 'Komplettes Dashboard leeren?'}
            </h3>

            <p className="font-mono text-xs text-ink/80 leading-relaxed">
              {confirmModal === 'RESET_DEMO'
                ? 'Dein aktueller Stand wird auf die realistischen 04:00-Uhr Beispieldaten (DIE SEEELE, ÜberLeben, Kurzhantel-Session) zurückgesetzt.'
                : 'Alle Aufgaben, Wochen-Metriken und Reflexionen werden unwiderruflich auf Null gesetzt, sodass du komplett leer starten kannst.'}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 border border-line bg-bg text-xs font-mono text-ink/80 hover:text-ink"
              >
                ABBRECHEN
              </button>
              <button
                onClick={() => executeSystemReset(confirmModal)}
                className={`px-4 py-2 text-xs font-mono font-bold ${BTN_PRIMARY}`}
              >
                AUSFÜHREN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

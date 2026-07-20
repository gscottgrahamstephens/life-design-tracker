import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Search, 
  Sparkles, 
  CheckCircle2, 
  Trash2, 
  Plus, 
  FileUp, 
  FileDown, 
  X, 
  ArrowLeft, 
  ArrowRight, 
  BookOpen, 
  Sliders, 
  Eye, 
  HelpCircle, 
  Send, 
  RefreshCw, 
  AlertCircle, 
  Calendar,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Target,
  Bookmark
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Blessing, 
  Chapter, 
  LifeDesignTracker, 
  CoachMessage,
  CheckInLog,
  MSI76Log
} from "./types";
import { MSI76Card } from "./components/MSI76Card";
import { MSI76Modal } from "./components/MSI76Modal";
import { ActiveFocusCenter } from "./components/ActiveFocusCenter";

// Static blessings list fallback in case the API is loading
import initialBlessingsData from "./data/blessings_data.json";

export default function App() {
  // Navigation / View State
  const [activeTab, setActiveTab] = useState<"dashboard" | "wizard">("dashboard");
  const [isPrinciplesModalOpen, setIsPrinciplesModalOpen] = useState(false);
  const [isDataPrivacyOpen, setIsDataPrivacyOpen] = useState(false);
  const [milestoneNudge, setMilestoneNudge] = useState<{
    type: 'msi' | 'tracker' | 'streak';
    title: string;
    subtitle: string;
  } | null>(null);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(() => {
    try {
      const hasSeen = localStorage.getItem("hasSeenWelcome");
      return hasSeen !== "true";
    } catch (e) {
      return false;
    }
  });

  const handleCloseHelpModal = () => {
    try {
      localStorage.setItem("hasSeenWelcome", "true");
    } catch (e) {
      console.error("Failed to save welcome state", e);
    }
    setIsHelpModalOpen(false);
  };
  const [chapters, setChapters] = useState<Chapter[]>(initialBlessingsData as Chapter[]);
  const [trackers, setTrackers] = useState<LifeDesignTracker[]>([]);
  const [selectedBlessing, setSelectedBlessing] = useState<Blessing | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<{ chapterNum: number; title: string } | null>(null);

  // Active Focus State
  const [activeFocusIds, setActiveFocusIds] = useState<number[]>([]);

  // MSI-76 state
  const [msi76Logs, setMsi76Logs] = useState<MSI76Log[]>([]);
  const [showMSIModal, setShowMSIModal] = useState(false);
  const [selectedMSILog, setSelectedMSILog] = useState<MSI76Log | null>(null);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [activeChapterFilter, setActiveChapterFilter] = useState<number | null>(null);

  // Wizard Flow State
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [step1, setStep1] = useState({ selfRating: 5, currentBehaviors: "", currentDecisions: "", currentAttitudes: "" });
  const [step2, setStep2] = useState({ idealVision: "", idealBehaviors: "", idealDecisions: "", idealAttitudes: "" });
  const [step3, setStep3] = useState({ mindsetBlocks: "", environmentalObstacles: "", systemHabitObstacles: "" });
  const [step4, setStep4] = useState({ environmentStructure: "", routineModification: "", decisionFilters: "", commitmentAdjustments: "" });
  const [step5, setStep5] = useState({ checkInRoutine: "", reflectionCycle: "weekly" as "weekly" | "monthly" });
  const [smart, setSmart] = useState({
    simple: false,
    measurable: false,
    accountable: false,
    realistic: false,
    timely: false,
    notes: ""
  });
  const [mai, setMai] = useState({ minimal: "", acceptable: "", ideal: "" });
  
  // Active tracker details / editing state
  const [editingTrackerId, setEditingTrackerId] = useState<string | null>(null);
  const [viewingTracker, setViewingTracker] = useState<LifeDesignTracker | null>(null);
  const [showCheckInModal, setShowCheckInModal] = useState<boolean>(false);
  const [checkInTracker, setCheckInTracker] = useState<LifeDesignTracker | null>(null);
  const [checkInRating, setCheckInRating] = useState<number>(5);
  const [checkInText, setCheckInText] = useState<string>("");
  const [checkInStatus, setCheckInStatus] = useState<'minimal' | 'acceptable' | 'ideal' | 'none'>('none');

  // UI state for collapsing / expanding sections
  const [isBlessingsExpanded, setIsBlessingsExpanded] = useState(false);

  // AI Coach Sidebar State
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [coachInput, setCoachInput] = useState("");
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const [showCoachPanel, setShowCoachPanel] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Save status indicator state
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const isInitialMount = useRef(true);
  const saveTimeoutRef = useRef<any>(null);

  // Load chapters and local trackers on mount
  useEffect(() => {
    fetch("/api/blessings")
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("Failed to load blessings API");
      })
      .then((data) => setChapters(data))
      .catch((err) => console.log("Using local JSON blessings fallback:", err));

    let loadedTrackers: LifeDesignTracker[] = [];
    const saved = localStorage.getItem("mangs_trackers");
    if (saved) {
      try {
        loadedTrackers = JSON.parse(saved);
        setTrackers(loadedTrackers);
      } catch (e) {
        console.error("Error reading trackers from localStorage:", e);
      }
    }
    const savedMSI = localStorage.getItem("mangs_msi76_logs");
    if (savedMSI) {
      try {
        setMsi76Logs(JSON.parse(savedMSI));
      } catch (e) {
        console.error("Error reading MSI logs from localStorage:", e);
      }
    }
    const savedActiveFocus = localStorage.getItem("mangs_active_focus_ids");
    if (savedActiveFocus) {
      try {
        setActiveFocusIds(JSON.parse(savedActiveFocus));
      } catch (e) {
        console.error("Error reading active focus ids from localStorage:", e);
      }
    }

    // Load active tab
    const savedTab = localStorage.getItem("mangs_active_tab");
    if (savedTab) {
      setActiveTab(savedTab as any);
    }

    // Load Wizard states
    const savedBlessing = localStorage.getItem("mangs_wizard_selected_blessing");
    if (savedBlessing) {
      try { setSelectedBlessing(JSON.parse(savedBlessing)); } catch (e) {}
    }
    const savedChapter = localStorage.getItem("mangs_wizard_selected_chapter");
    if (savedChapter) {
      try { setSelectedChapter(JSON.parse(savedChapter)); } catch (e) {}
    }
    const savedEditingId = localStorage.getItem("mangs_wizard_editing_id");
    if (savedEditingId && savedEditingId !== "null") {
      setEditingTrackerId(savedEditingId);
    }
    const savedStep = localStorage.getItem("mangs_wizard_step");
    if (savedStep) {
      setWizardStep(parseInt(savedStep));
    }
    const s1 = localStorage.getItem("mangs_wizard_step1");
    if (s1) {
      try { setStep1(JSON.parse(s1)); } catch (e) {}
    }
    const s2 = localStorage.getItem("mangs_wizard_step2");
    if (s2) {
      try { setStep2(JSON.parse(s2)); } catch (e) {}
    }
    const s3 = localStorage.getItem("mangs_wizard_step3");
    if (s3) {
      try { setStep3(JSON.parse(s3)); } catch (e) {}
    }
    const s4 = localStorage.getItem("mangs_wizard_step4");
    if (s4) {
      try { setStep4(JSON.parse(s4)); } catch (e) {}
    }
    const s5 = localStorage.getItem("mangs_wizard_step5");
    if (s5) {
      try { setStep5(JSON.parse(s5)); } catch (e) {}
    }
    const sSmart = localStorage.getItem("mangs_wizard_smart");
    if (sSmart) {
      try { setSmart(JSON.parse(sSmart)); } catch (e) {}
    }
    const sMai = localStorage.getItem("mangs_wizard_mai");
    if (sMai) {
      try { setMai(JSON.parse(sMai)); } catch (e) {}
    }
    const sCoachMsgs = localStorage.getItem("mangs_wizard_coach_messages");
    if (sCoachMsgs) {
      try { setCoachMessages(JSON.parse(sCoachMsgs)); } catch (e) {}
    }

    // Load check-in modal state
    const sShowCheckIn = localStorage.getItem("mangs_show_check_in_modal");
    if (sShowCheckIn === "true") {
      setShowCheckInModal(true);
    }
    const sCheckInTrackerId = localStorage.getItem("mangs_check_in_tracker_id");
    if (sCheckInTrackerId) {
      const activeList = loadedTrackers.length > 0 ? loadedTrackers : (saved ? JSON.parse(saved) : []);
      const found = activeList.find((t: any) => t.id === sCheckInTrackerId);
      if (found) setCheckInTracker(found);
    }
    const sCheckInRating = localStorage.getItem("mangs_check_in_rating");
    if (sCheckInRating) {
      setCheckInRating(parseInt(sCheckInRating));
    }
    const sCheckInStatus = localStorage.getItem("mangs_check_in_status");
    if (sCheckInStatus) {
      setCheckInStatus(sCheckInStatus as any);
    }
    const sCheckInText = localStorage.getItem("mangs_check_in_text");
    if (sCheckInText) {
      setCheckInText(sCheckInText);
    }

    // Mark mount completed
    setTimeout(() => {
      isInitialMount.current = false;
    }, 100);
  }, []);

  // Autosave Effect
  useEffect(() => {
    if (isInitialMount.current) return;

    setSaveStatus('saving');

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem("mangs_trackers", JSON.stringify(trackers));
        localStorage.setItem("mangs_msi76_logs", JSON.stringify(msi76Logs));
        localStorage.setItem("mangs_active_focus_ids", JSON.stringify(activeFocusIds));
        localStorage.setItem("mangs_active_tab", activeTab);
        
        localStorage.setItem("mangs_wizard_selected_blessing", JSON.stringify(selectedBlessing));
        localStorage.setItem("mangs_wizard_selected_chapter", JSON.stringify(selectedChapter));
        localStorage.setItem("mangs_wizard_editing_id", editingTrackerId || "null");
        localStorage.setItem("mangs_wizard_step", wizardStep.toString());
        localStorage.setItem("mangs_wizard_step1", JSON.stringify(step1));
        localStorage.setItem("mangs_wizard_step2", JSON.stringify(step2));
        localStorage.setItem("mangs_wizard_step3", JSON.stringify(step3));
        localStorage.setItem("mangs_wizard_step4", JSON.stringify(step4));
        localStorage.setItem("mangs_wizard_step5", JSON.stringify(step5));
        localStorage.setItem("mangs_wizard_smart", JSON.stringify(smart));
        localStorage.setItem("mangs_wizard_mai", JSON.stringify(mai));
        localStorage.setItem("mangs_wizard_coach_messages", JSON.stringify(coachMessages));

        localStorage.setItem("mangs_show_check_in_modal", showCheckInModal ? "true" : "false");
        localStorage.setItem("mangs_check_in_tracker_id", checkInTracker?.id || "");
        localStorage.setItem("mangs_check_in_rating", checkInRating.toString());
        localStorage.setItem("mangs_check_in_status", checkInStatus);
        localStorage.setItem("mangs_check_in_text", checkInText);

        setSaveStatus('saved');
      } catch (e) {
        console.error("Autosave failed:", e);
      }
    }, 500);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [
    trackers,
    msi76Logs,
    activeFocusIds,
    activeTab,
    selectedBlessing,
    selectedChapter,
    editingTrackerId,
    wizardStep,
    step1,
    step2,
    step3,
    step4,
    step5,
    smart,
    mai,
    coachMessages,
    showCheckInModal,
    checkInTracker,
    checkInRating,
    checkInStatus,
    checkInText
  ]);

  // Accidental exit guard
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'saving') {
        const message = "Are you sure you want to leave? Changes you made may not be saved.";
        e.preventDefault();
        e.returnValue = message;
        return message;
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [saveStatus]);

  // Save trackers helper
  const saveTrackersToStorage = (updated: LifeDesignTracker[]) => {
    setTrackers(updated);
  };

  const saveMSILogsToStorage = (updated: MSI76Log[]) => {
    setMsi76Logs(updated);
  };

  const handleSaveMSILog = (log: Omit<MSI76Log, 'id'>) => {
    const newLog: MSI76Log = { ...log, id: Date.now().toString() };
    const updated = [...msi76Logs, newLog];
    saveMSILogsToStorage(updated);
    setShowMSIModal(false);

    if (msi76Logs.length === 0) {
      setMilestoneNudge({
        type: 'msi',
        title: "Assessment Completed! 🎉",
        subtitle: "You've successfully completed your initial MSI-76 Assessment to discover your top growth opportunities."
      });
    }
  };

  const handleViewMSILog = (log: MSI76Log) => {
    setSelectedMSILog(log);
    setShowMSIModal(true);
  };

  const handleToggleFocusId = (blessingId: number) => {
    let updated;
    if (activeFocusIds.includes(blessingId)) {
      updated = activeFocusIds.filter(id => id !== blessingId);
    } else {
      if (activeFocusIds.length >= 3) {
        alert("You can only select a maximum of 3 blessings to activate for your tracking period to avoid overwhelm.");
        return;
      }
      updated = [...activeFocusIds, blessingId];
    }
    setActiveFocusIds(updated);
  };

  const handleSaveQuickCheckIn = (
    trackerId: string, 
    rating: number, 
    status: 'minimal' | 'acceptable' | 'ideal' | 'none', 
    text: string
  ) => {
    const tracker = trackers.find(t => t.id === trackerId);
    if (!tracker) return;

    const newLog: CheckInLog = {
      id: Math.random().toString(36).substring(2, 9),
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      selfRating: rating,
      text: text,
      status: status
    };

    const updatedLogs = [newLog, ...(tracker.logs || [])];
    const updatedTracker: LifeDesignTracker = {
      ...tracker,
      logs: updatedLogs,
      step1: {
        ...tracker.step1,
        selfRating: rating
      },
      updatedAt: new Date().toISOString()
    };

    const updatedTrackers = trackers.map(t => t.id === trackerId ? updatedTracker : t);
    saveTrackersToStorage(updatedTrackers);

    if (updatedLogs.length === 7) {
      setMilestoneNudge({
        type: 'streak',
        title: "7-Day Tracking Milestone! 🏆",
        subtitle: `Incredible dedication! You've logged 7 check-ins for "${tracker.blessingEnglish}" and built a solid habit.`
      });
    }
  };

  const handleSaveMultipleReflections = (type: 'weekly' | 'monthly', notes: Record<number, string>) => {
    const updatedTrackers = trackers.map(t => {
      if (activeFocusIds.includes(t.blessingId)) {
        const note = notes[t.blessingId] || "";
        const newLog: CheckInLog = {
          id: Math.random().toString(36).substring(2, 9),
          date: `${type === 'weekly' ? 'Weekly' : 'Monthly'} Reflection: ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`,
          selfRating: t.step1.selfRating,
          text: note,
          status: 'none'
        };
        return {
          ...t,
          logs: [newLog, ...(t.logs || [])],
          updatedAt: new Date().toISOString()
        };
      }
      return t;
    });
    saveTrackersToStorage(updatedTrackers);
    alert(`Your ${type} reflections have been saved successfully!`);
  };

  // Scroll coach panel to bottom on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [coachMessages, isCoachLoading]);

  // Scroll to top when wizard is opened
  useEffect(() => {
    if (activeTab === "wizard") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeTab]);

  // SMART filters computations
  const filteredChapters = useMemo(() => {
    return chapters.map((chap) => {
      const filteredBlessings = chap.blessings.filter((b) => {
        const matchesSearch = b.english.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              b.pali.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesChapter = activeChapterFilter === null || chap.chapter === activeChapterFilter;
        return matchesSearch && matchesChapter;
      });
      return { ...chap, blessings: filteredBlessings };
    }).filter((chap) => chap.blessings.length > 0);
  }, [chapters, searchQuery, activeChapterFilter]);

  // Launch wizard for a specific blessing
  const handleStartWizard = (blessing: Blessing, chapter: Chapter) => {
    setSelectedBlessing(blessing);
    setSelectedChapter({ chapterNum: chapter.chapter, title: chapter.title });
    setEditingTrackerId(null);
    
    // Reset state
    setWizardStep(1);
    setStep1({ selfRating: 5, currentBehaviors: "", currentDecisions: "", currentAttitudes: "" });
    setStep2({ idealVision: "", idealBehaviors: "", idealDecisions: "", idealAttitudes: "" });
    setStep3({ mindsetBlocks: "", environmentalObstacles: "", systemHabitObstacles: "" });
    setStep4({ environmentStructure: "", routineModification: "", decisionFilters: "", commitmentAdjustments: "" });
    setStep5({ checkInRoutine: "", reflectionCycle: "weekly" });
    setSmart({ simple: false, measurable: false, accountable: false, realistic: false, timely: false, notes: "" });
    setMai({ minimal: "", acceptable: "", ideal: "" });

    // Set initial Coach Messages
    setCoachMessages([
      {
        role: "assistant",
        text: `Welcome! I am G. Scott Graham, your Life Design Coach. You have chosen Blessing #${blessing.id}: "${blessing.english}". Let's work together to weave this ancient wisdom into your modern routine. Let's start with Step 1: Assess. Rate your current standing across life areas, and analyze where you stand today versus your ideal vision of this blessing.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    setActiveTab("wizard");
  };

  // Edit existing tracker
  const handleEditTracker = (tracker: LifeDesignTracker) => {
    setSelectedBlessing({ id: tracker.blessingId, english: tracker.blessingEnglish, pali: tracker.blessingPali });
    setSelectedChapter({ chapterNum: tracker.chapterNum, title: tracker.chapterTitle });
    setEditingTrackerId(tracker.id);
    
    setWizardStep(tracker.currentWizardStep || 1);
    setStep1(tracker.step1);
    setStep2(tracker.step2);
    setStep3(tracker.step3);
    setStep4(tracker.step4);
    setStep5(tracker.step5);
    setSmart(tracker.smart);
    setMai(tracker.mai);

    setCoachMessages([
      {
        role: "assistant",
        text: `Hello again! Let's refine your tracker for "${tracker.blessingEnglish}". We are currently on Step ${tracker.currentWizardStep || 1}. How can I assist you in optimizing this plan?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);

    setActiveTab("wizard");
  };

  // Submit step inputs to the Coach API for advice
  const askCoach = async (overrideInput?: string) => {
    if (!selectedBlessing) return;
    const promptToSend = overrideInput || coachInput;
    if (!promptToSend.trim()) return;

    const userMsg: CoachMessage = {
      role: "user",
      text: promptToSend === "COACH_SUGGEST_STRATEGY" ? "Please suggest concrete blueprint strategies for this blessing." : promptToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setCoachMessages(prev => [...prev, userMsg]);
    if (!overrideInput) setCoachInput("");
    setIsCoachLoading(true);

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blessing: {
            id: selectedBlessing.id,
            english: selectedBlessing.english,
            pali: selectedBlessing.pali,
            chapterNum: selectedChapter?.chapterNum || 1,
            chapterTitle: selectedChapter?.title || ""
          },
          currentStep: wizardStep,
          stepData: {
            step1,
            step2,
            step3,
            step4,
            step5,
            smart,
            mai
          },
          messages: coachMessages.concat(userMsg),
          userInput: promptToSend
        })
      });

      if (!response.ok) throw new Error("API response error");
      const data = await response.json();

      setCoachMessages(prev => [...prev, {
        role: "assistant",
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (e: any) {
      console.error(e);
      setCoachMessages(prev => [...prev, {
        role: "assistant",
        text: "I was reflecting deeply but encountered a small connection issue. Let's try again, or continue with your draft!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsCoachLoading(false);
    }
  };

  // Fill redesign fields with a specific blueprint suggestion
  const handleApplyBlueprint = (field: 'environmentStructure' | 'routineModification' | 'decisionFilters' | 'commitmentAdjustments', text: string) => {
    setStep4(prev => ({
      ...prev,
      [field]: prev[field] ? prev[field] + "\n" + text : text
    }));
  };

  // Apply a blueprint suggestion to Step 2 fields
  const handleApplyBlueprintToStep2 = (field: 'idealVision' | 'idealBehaviors' | 'idealDecisions' | 'idealAttitudes', text: string) => {
    setStep2(prev => ({
      ...prev,
      [field]: prev[field] ? prev[field] + "\n" + text : text
    }));
  };

  // Get active blueprint list for current selected blessing
  const activeBlueprints = useMemo(() => {
    if (!selectedBlessing) return [];
    
    // Look up matching blueprint recommendations based on selectedBlessing ID
    const blueprints: Record<number, Array<{ label: string; text: string; field: keyof typeof step4 }>> = {
      1: [
        { label: "Limit Toxic Digital Platforms", text: "Delete outrage-inducing social media apps or toxic news alerts from my primary phone screen.", field: "environmentStructure" },
        { label: "Detachment Pause", text: "Create a default 10-minute quiet space before replying to demanding or unconstructive contacts.", field: "routineModification" }
      ],
      2: [
        { label: "Wisdom Circle Time", text: "Schedule a monthly lunch with a professional mentor or wise role model.", field: "routineModification" },
        { label: "Curate Intention", text: "Join an ethical self-development or book discussion group.", field: "commitmentAdjustments" }
      ],
      3: [
        { label: "Mentor Gratitude Routine", text: "Send an appreciation email detailing a specific lesson learned to a teacher every quarter.", field: "routineModification" },
        { label: "Humility Exercise", text: "Begin each conversation by asking questions to learn from the other person's direct expertise.", field: "decisionFilters" }
      ],
      4: [
        { label: "Mindfulness Space", text: "Set up a clean, dedicated meditation corner with comfortable seating and zero electronics.", field: "environmentStructure" },
        { label: "Digital Boundary Setup", text: "Filter my digital feed to unfollow platforms that promote continuous envy and distraction.", field: "environmentStructure" }
      ],
      5: [
        { label: "Daily Generosity Trigger", text: "Perform one anonymous, daily act of kindness or charity.", field: "routineModification" },
        { label: "Integrity Anchor", text: "Pause to reflect on the long-term ethical impact before signing agreements or committing funds.", field: "decisionFilters" }
      ],
      6: [
        { label: "Morning Intention Setup", text: "Spend the first 5 minutes of my day clarifying my core ethical values.", field: "routineModification" },
        { label: "Small Self-Discipline Habit", text: "Complete my most challenging task first thing in the morning to build mental resilience.", field: "routineModification" }
      ],
      7: [
        { label: "Wisdom Reading Block", text: "Dedicate 20 minutes before bed to reading classic works of wisdom or science, summarizing one key lesson.", field: "routineModification" }
      ],
      8: [
        { label: "Deliberate Mastery Focus", text: "Block 90 minutes of daily 'deep work' with notifications turned off to refine my craft.", field: "environmentStructure" },
        { label: "Constructive Feedback Loop", text: "Ask a respected peer for critical feedback on my recent work once per month.", field: "routineModification" }
      ],
      9: [
        { label: "Ethical Standards Anchor", text: "Write down 3 core personal ethical non-negotiables and review them daily.", field: "environmentStructure" }
      ],
      10: [
        { label: "The Kindness Check", text: "Before speaking, ask: Is it true? Is it necessary? Is it kind?", field: "decisionFilters" }
      ],
      11: [
        { label: "Uninterrupted Connection Time", text: "Schedule a weekly, distraction-free phone call or visit to help parents with tasks.", field: "routineModification" }
      ],
      12: [
        { label: "No-Phone Zone Creation", text: "Declare the dining table a phone-free area during family dinners.", field: "environmentStructure" }
      ],
      13: [
        { label: "Core Values Work Alignment", text: "Ensure my projects respect personal time boundaries by turning off work notifications after 6 PM.", field: "environmentStructure" }
      ],
      14: [
        { label: "Anonymous Giving", text: "Make a small, recurring anonymous contribution to a community cause.", field: "routineModification" }
      ],
      15: [
        { label: "Ethical Pause", text: "Pause for 3 breaths before responding to stressful or aggressive situations.", field: "decisionFilters" }
      ],
      16: [
        { label: "Support Boundaries", text: "Check in on family members, offering emotional help while maintaining structured personal boundaries.", field: "commitmentAdjustments" }
      ],
      17: [
        { label: "Evening Self-Reflection", text: "Ask: 'Did my actions today leave any harm?' before sleeping.", field: "routineModification" }
      ],
      18: [
        { label: "10-Second Impulse Shield", text: "Count to 10 slowly before acting on unwholesome habits or temptations.", field: "decisionFilters" },
        { label: "Positive Replacement Routine", text: "Whenever the urge for a bad habit strikes, immediately perform 2 minutes of stretching.", field: "routineModification" }
      ],
      19: [
        { label: "Environmental Temptation Reduction", text: "Keep physical items associated with bad habits completely out of my home space.", field: "environmentStructure" }
      ],
      20: [
        { label: "Mindful Unwinding", text: "Replace a mindless drink or scrolling session with a 10-minute guided meditation.", field: "routineModification" }
      ],
      21: [
        { label: "Diligence Timer", text: "Set a daily 10-minute timer for structured reading, with no multitasking allowed.", field: "routineModification" }
      ],
      22: [
        { label: "Deep Listening Drill", text: "Listen entirely to others without preparing my response or interrupting.", field: "decisionFilters" }
      ],
      23: [
        { label: "Quiet Contribution", text: "Help clean up or organize a shared space without letting anyone know I did it.", field: "routineModification" }
      ],
      24: [
        { label: "Gratitude Comparison Shield", text: "Limit digital exposure to aspirational lifestyles that provoke envy.", field: "environmentStructure" }
      ],
      25: [
        { label: "Direct Thank-You Routine", text: "Express specific, heartfelt gratitude to one person daily.", field: "routineModification" }
      ],
      26: [
        { label: "Wisdom Reading Ritual", text: "Dedicate Sunday mornings to study uplifting, timeless literature.", field: "routineModification" }
      ],
      27: [
        { label: "Delay Training", text: "Use long lines or slow traffic as opportunities to focus entirely on slow breathing.", field: "decisionFilters" }
      ],
      28: [
        { label: "Mentorship Critique Session", text: "Present my plans to a mentor and ask for critical, honest feedback.", field: "commitmentAdjustments" }
      ],
      29: [
        { label: "Noble Companions", text: "Limit time spent in unwholesome social circles, prioritizing noble associations.", field: "commitmentAdjustments" }
      ],
      30: [
        { label: "Philosophical Dialogue", text: "Gently steer small talk toward meaningful discussion about ethics and life values.", field: "decisionFilters" }
      ],
      31: [
        { label: "Sensory Restraint Challenge", text: "Skip one minor sensory indulgence (e.g. sweet snack, extra video) daily.", field: "decisionFilters" }
      ],
      32: [
        { label: "Mindfulness Anchoring", text: "Maintain a daily, uninterrupted 20-minute meditation sitting.", field: "routineModification" }
      ],
      33: [
        { label: "Craving Detection Drill", text: "Observe and label 'wanting' or 'clinging' as it arises during daily tasks.", field: "decisionFilters" }
      ],
      34: [
        { label: "Release Ritual", text: "Intentionally let go of an attachment to an exact plan if conditions change.", field: "decisionFilters" }
      ],
      35: [
        { label: "Equanimity Reflection", text: "Remind myself daily that praise and blame, gain and loss, are temporary waves.", field: "routineModification" }
      ],
      36: [
        { label: "Comfort with Discomfort", text: "Sit with sadness or grief for 5 minutes without turning to distractions.", field: "routineModification" }
      ],
      37: [
        { label: "Desire Simplification", text: "Donate 3 items I no longer need to reduce physical clutter and mental attachment.", field: "environmentStructure" }
      ],
      38: [
        { label: "Stillness Integration", text: "Incorporate 5 minutes of profound, silent sitting into my afternoon routine.", field: "routineModification" }
      ]
    };

    return blueprints[selectedBlessing.id] || [
      { label: "Simple Habit Anchor", text: "Attach my new behavior immediately following a long-established daily habit.", field: "routineModification" },
      { label: "Visual Prompting", text: "Write my core objective on a sticky note and place it directly on my computer monitor.", field: "environmentStructure" }
    ];
  }, [selectedBlessing]);

  // Save the complete plan
  const handleSaveTracker = () => {
    if (!selectedBlessing) return;

    const isNewCompleted = wizardStep === 5 && !!mai.minimal && !!mai.acceptable && !!mai.ideal;
    const newTracker: LifeDesignTracker = {
      id: editingTrackerId || Math.random().toString(36).substring(2, 9),
      blessingId: selectedBlessing.id,
      blessingEnglish: selectedBlessing.english,
      blessingPali: selectedBlessing.pali,
      chapterNum: selectedChapter?.chapterNum || 1,
      chapterTitle: selectedChapter?.title || "",
      createdAt: editingTrackerId ? (trackers.find(t => t.id === editingTrackerId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      step1,
      step2,
      step3,
      step4,
      step5,
      smart,
      mai,
      isCompleted: isNewCompleted,
      currentWizardStep: wizardStep,
      logs: editingTrackerId ? (trackers.find(t => t.id === editingTrackerId)?.logs || []) : [],
      isActive: editingTrackerId ? (trackers.find(t => t.id === editingTrackerId)?.isActive || false) : false
    };

    let updatedTrackers;
    if (editingTrackerId) {
      updatedTrackers = trackers.map(t => t.id === editingTrackerId ? newTracker : t);
    } else {
      updatedTrackers = [newTracker, ...trackers];
    }

    saveTrackersToStorage(updatedTrackers);
    setActiveTab("dashboard");
    setSelectedBlessing(null);
    setEditingTrackerId(null);

    if (isNewCompleted) {
      setMilestoneNudge({
        type: 'tracker',
        title: "Life Design Tracker Activated! 🌟",
        subtitle: `You've completed your Life Design Tracker for "${newTracker.blessingEnglish}" and it is now active.`
      });
    }
  };

  // Delete Tracker
  const handleDeleteTracker = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this Life Design Tracker?")) {
      const updated = trackers.filter(t => t.id !== id);
      saveTrackersToStorage(updated);
      if (viewingTracker?.id === id) setViewingTracker(null);
    }
  };

  const handleToggleActive = (tracker: LifeDesignTracker) => {
    if (!tracker.isActive && trackers.filter(t => t.isActive).length >= 3) {
      alert("You can only activate a maximum of 3 blessings.");
      return;
    }
    const updated = trackers.map(t => t.id === tracker.id ? { ...t, isActive: !t.isActive } : t);
    saveTrackersToStorage(updated);
  };

  // Export Data to JSON backup file
  const handleExportBackup = () => {
    try {
      const backupData: Record<string, string> = {};
      const keys = [
        "mangs_trackers",
        "mangs_msi76_logs",
        "mangs_active_focus_ids",
        "mangs_active_tab",
        "mangs_wizard_selected_blessing",
        "mangs_wizard_selected_chapter",
        "mangs_wizard_editing_id",
        "mangs_wizard_step",
        "mangs_wizard_step1",
        "mangs_wizard_step2",
        "mangs_wizard_step3",
        "mangs_wizard_step4",
        "mangs_wizard_step5",
        "mangs_wizard_smart",
        "mangs_wizard_mai",
        "mangs_wizard_coach_messages",
        "mangs_show_check_in_modal",
        "mangs_check_in_tracker_id",
        "mangs_check_in_rating",
        "mangs_check_in_status",
        "mangs_check_in_text",
        "hasSeenWelcome"
      ];
      
      for (const key of keys) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          backupData[key] = val;
        }
      }
      
      const dataStr = JSON.stringify(backupData, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', 'life-design-backup.json');
      linkElement.click();
    } catch (e) {
      alert("Failed to export backup: " + e);
    }
  };

  // Import Data from JSON backup file
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            for (const [key, value] of Object.entries(parsed)) {
              if (typeof value === "string") {
                localStorage.setItem(key, value);
              }
            }
            alert("Backup imported successfully! Reloading dashboard...");
            window.location.reload();
          } else if (Array.isArray(parsed)) {
            // Support legacy tracker-only format
            localStorage.setItem("mangs_trackers", JSON.stringify(parsed));
            alert("Legacy trackers imported successfully! Reloading dashboard...");
            window.location.reload();
          } else {
            alert("Invalid backup file format.");
          }
        } catch (error) {
          alert("Failed to import backup file. Make sure it is a valid JSON file.");
        }
      };
    }
  };

  // Log checking action
  const handleOpenCheckIn = (tracker: LifeDesignTracker, e: React.MouseEvent) => {
    e.stopPropagation();
    setCheckInTracker(tracker);
    setCheckInRating(tracker.step1.selfRating);
    setCheckInText("");
    setCheckInStatus('none');
    setShowCheckInModal(true);
  };

  const handleSaveCheckIn = () => {
    if (!checkInTracker) return;

    const newLog: CheckInLog = {
      id: Math.random().toString(36).substring(2, 9),
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      selfRating: checkInRating,
      text: checkInText,
      status: checkInStatus
    };

    const updatedLogs = [newLog, ...(checkInTracker.logs || [])];
    const updatedTracker: LifeDesignTracker = {
      ...checkInTracker,
      logs: updatedLogs,
      step1: {
        ...checkInTracker.step1,
        selfRating: checkInRating // Update with the latest rating
      },
      updatedAt: new Date().toISOString()
    };

    const updatedTrackers = trackers.map(t => t.id === checkInTracker.id ? updatedTracker : t);
    saveTrackersToStorage(updatedTrackers);
    
    // Update active viewing modal details if open
    if (viewingTracker?.id === checkInTracker.id) {
      setViewingTracker(updatedTracker);
    }

    setShowCheckInModal(false);
    setCheckInTracker(null);
  };

  const renderBlessingsMatrix = () => {
    return (
      <div className="space-y-6">
        {/* SMART Filters & Search Box */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search blessings by Pali keyword or English translation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 min-h-[48px] rounded-xl border border-stone-300 bg-white text-stone-800 text-sm focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Horizontal Chapter Quick-Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full md:max-w-2xl text-stone-500">
            <button
              onClick={() => setActiveChapterFilter(null)}
              className={`px-4 py-3 min-h-[44px] sm:min-h-[48px] text-xs sm:text-sm font-semibold rounded-xl shrink-0 border transition-all cursor-pointer ${
                activeChapterFilter === null
                  ? "bg-[#C27D38] text-white border-[#C27D38]"
                  : "bg-white text-stone-600 border-stone-200 hover:bg-[#FAF6F0]"
              }`}
            >
              All Chapters
            </button>
            {chapters.map((chap) => (
              <button
                key={chap.chapter}
                onClick={() => setActiveChapterFilter(chap.chapter)}
                className={`px-4 py-3 min-h-[44px] sm:min-h-[48px] text-xs sm:text-sm font-semibold rounded-xl shrink-0 border transition-all cursor-pointer ${
                  activeChapterFilter === chap.chapter
                    ? "bg-[#C27D38] text-white border-[#C27D38]"
                    : "bg-white text-stone-600 border-stone-200 hover:bg-[#FAF6F0]"
                }`}
                title={chap.title}
              >
                Ch {chap.chapter}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Results / Blessings Matrix */}
        <div className="space-y-8">
          {filteredChapters.map((chap) => (
            <div key={chap.chapter} className="space-y-4">
              <h4 className="text-sm font-semibold tracking-wider uppercase text-stone-500 font-mono flex items-center gap-2">
                <span>Chapter {chap.chapter}:</span>
                <span className="text-stone-800 normal-case tracking-normal font-sans font-medium">{chap.title}</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {chap.blessings.map((blessing) => {
                  const isCurrentlyTracked = trackers.some(t => t.blessingId === blessing.id);
                  return (
                    <div
                      key={blessing.id}
                      className="bg-white border border-amber-100/20 rounded-xl p-5 hover:border-[#C27D38]/40 transition-all flex flex-col justify-between gap-4 group hover:shadow-md"
                    >
                      <div className="space-y-2">
                        <div className="flex justify-between items-start">
                          <label className="flex items-center gap-1.5 cursor-pointer" onClick={(e) => e.stopPropagation()}>
                            <input 
                              type="checkbox"
                              checked={activeFocusIds.includes(blessing.id)}
                              onChange={() => handleToggleFocusId(blessing.id)}
                              className="rounded border-stone-300 text-[#C27D38] focus:ring-[#C27D38] h-3.5 w-3.5 cursor-pointer"
                            />
                            <span className="text-[10px] font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded select-none">
                              Focus No. {blessing.id}
                            </span>
                          </label>
                          {isCurrentlyTracked && (
                            <span className="text-[10px] text-[#2E7D32] bg-[#E8F5E9] border border-[#2E7D32]/20 px-2 py-0.5 rounded font-mono inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Active Design
                            </span>
                          )}
                        </div>
                        <h5 className="font-serif font-bold text-stone-900 group-hover:text-[#C27D38] transition-colors">
                          {blessing.english}
                        </h5>
                        <p className="text-xs text-stone-400 font-mono italic">
                          {blessing.pali}
                        </p>
                      </div>

                      <button
                        onClick={() => handleStartWizard(blessing, chap)}
                        className="w-full text-center text-xs sm:text-sm min-h-[48px] py-3 px-4 rounded-xl border border-amber-100/60 bg-[#FAF6F0] text-[#C27D38] font-bold hover:bg-[#C27D38] hover:text-white hover:border-[#C27D38] transition-all cursor-pointer shadow-sm"
                      >
                        {isCurrentlyTracked ? "Revamp Design Plan" : "Design Lifestyle Plan"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredChapters.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-stone-200 text-stone-500">
              <HelpCircle className="w-8 h-8 text-stone-300 mx-auto mb-2" />
              <p className="text-sm font-medium">No blessings match your filter criteria.</p>
              <button 
                onClick={() => { setSearchQuery(""); setActiveChapterFilter(null); }}
                className="text-amber-700 text-xs hover:underline mt-2 font-medium"
              >
                Reset Search Filters
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] font-sans text-[#2D3748] flex flex-col antialiased">
      {/* Dynamic Navigation Header */}
      <header className="border-b border-amber-100/40 bg-[#FDFBF7] relative">
        {/* Autosave Status Indicator */}
        <div className="absolute top-4 right-6 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100/30 border border-stone-200/20 text-[11px] font-mono select-none transition-all duration-300">
          {saveStatus === 'saving' ? (
            <span className="flex items-center gap-1.5 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C27D38]" />
              <span className="text-stone-600 font-semibold">Saving...</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 opacity-50 hover:opacity-100 transition-opacity">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span className="text-stone-500 font-medium">✓ All changes saved</span>
            </span>
          )}
        </div>

        <div className="flex justify-center pt-8">
          <img 
            src="https://mangalasutta.com/wp-content/uploads/2026/07/lotus.webp" 
            alt="Lotus Logo" 
            className="w-[60px] h-auto object-contain"
            style={{ width: "60px", height: "auto" }}
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="max-w-7xl mx-auto px-6 pb-8 pt-4 flex flex-col items-center justify-center text-center gap-6">
          <div className="space-y-4 flex flex-col items-center text-center w-full">
            <div className="space-y-2 flex flex-col items-center text-center max-w-3xl">
              <h1 className="text-2xl sm:text-3.5xl font-serif font-bold tracking-tight text-stone-900 text-center">
                Living the Maṅgala Sutta
              </h1>
              <p className="text-md sm:text-lg font-serif italic font-medium text-[#C27D38] text-center">
                Concrete Action & Environmental Design
              </p>
              <p className="text-sm text-stone-600 leading-relaxed text-center">
                Transforming spiritual intentions into deliberate lifestyle habits. This workspace is designed to help you actively shape your environment, routines, and daily choices so that virtuous living becomes your default reality.
              </p>
            </div>

            {/* Resource Hub Button Row */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 w-full">
                <button
                  onClick={() => setIsHelpModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[48px] text-xs sm:text-sm font-semibold text-[#C27D38] bg-[#FAF6F0] hover:bg-[#FAF6F0]/80 border border-amber-200 rounded-xl transition-all cursor-pointer shadow-sm w-full sm:w-auto"
                >
                  <HelpCircle className="w-4 h-4 text-[#C27D38]" />
                  How to Use
                </button>
                <button
                  onClick={() => setIsPrinciplesModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[48px] text-xs sm:text-sm font-semibold text-stone-800 bg-[#FDFBF7] hover:bg-stone-100 border border-amber-100/60 rounded-xl transition-all cursor-pointer shadow-sm w-full sm:w-auto"
                >
                  <BookOpen className="w-4 h-4 text-[#C27D38]" />
                  Life Design Principles
                </button>
                <a
                  href="https://gscottgraham.com/book/living-the-mangala-sutta"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[48px] text-xs sm:text-sm font-semibold text-stone-800 bg-[#FDFBF7] hover:bg-stone-100 border border-amber-100/60 rounded-xl transition-all shadow-sm w-full sm:w-auto"
                >
                  <Bookmark className="w-4 h-4 text-[#C27D38]" />
                  Get the Book
                </a>
                <a
                  href="https://open.spotify.com/track/2wMzwiznZeL896akmYituM"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[48px] text-xs sm:text-sm font-semibold text-stone-800 bg-[#FDFBF7] hover:bg-stone-100 border border-amber-100/60 rounded-xl transition-all shadow-sm w-full sm:w-auto"
                >
                  <svg className="w-4 h-4 text-[#C27D38]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                  Listen to the Chant on Spotify
                </a>
              </div>
            </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">

        <AnimatePresence mode="wait">
          {activeTab === "dashboard" && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-10"
            >
              {activeFocusIds.length > 0 ? (
                /* ========================================================= */
                /* ACTIVE TRACKING STATE                                     */
                /* ========================================================= */
                <div className="space-y-10">
                  {/* Consolidated Active Life Design Tracker Workspace */}
                  <div className="space-y-6">
                    <ActiveFocusCenter 
                      activeFocusIds={activeFocusIds}
                      trackers={trackers}
                      chapters={chapters}
                      msi76Logs={msi76Logs}
                      onToggleFocusId={handleToggleFocusId}
                      onStartWizard={handleStartWizard}
                      onSaveCheckIn={handleSaveQuickCheckIn}
                      onSaveMultipleReflections={handleSaveMultipleReflections}
                      onViewTracker={setViewingTracker}
                    />
                  </div>

                  {/* Collapse or move the "MSI-76 Assessment" card below the active tracker workspace */}
                  <div className="pt-6 border-t border-amber-100/20">
                    <MSI76Card logs={msi76Logs} onLogScores={() => setShowMSIModal(true)} onViewLog={handleViewMSILog} />
                    <MSI76Modal
                      isOpen={showMSIModal}
                      onClose={() => { setShowMSIModal(false); setSelectedMSILog(null); }}
                      onSave={handleSaveMSILog}
                      initialData={selectedMSILog || undefined}
                    />
                  </div>

                  {/* Expandable Footer Section for Blessings Matrix */}
                  <div className="pt-6 border-t border-amber-100/20">
                    <button
                      onClick={() => setIsBlessingsExpanded(!isBlessingsExpanded)}
                      className="w-full flex items-center justify-between p-5 bg-[#FDFBF7] border border-amber-200/40 rounded-2xl text-stone-900 font-serif font-bold text-base sm:text-lg hover:bg-[#FAF6F0] hover:border-amber-200 transition-all shadow-sm"
                    >
                      <span className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#C27D38]" /> View/Edit All 38 Blessings
                      </span>
                      <span className="text-xs font-mono text-[#C27D38] uppercase tracking-wider bg-white border border-[#C27D38]/20 px-3 py-1 rounded-lg">
                        {isBlessingsExpanded ? "Hide 38 Blessings" : "Show 38 Blessings"}
                      </span>
                    </button>

                    {isBlessingsExpanded && (
                      <div className="mt-8 space-y-10">
                        {/* Book Blueprint Framework Banner */}
                        <div className="bg-[#FDFBF7] border border-amber-100/40 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
                          <div className="space-y-4 max-w-2xl">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF6F0] text-[#C27D38] border border-amber-100/30">
                              <Sparkles className="w-3.5 h-3.5" /> Book Blueprint Framework Active
                            </span>
                            <blockquote className="border-l-4 border-[#C27D38] pl-4 space-y-1.5">
                              <p className="text-xl sm:text-2xl font-serif font-bold tracking-tight text-stone-900">
                                "Design wins over willpower every single time."
                              </p>
                              <footer className="text-xs text-stone-500 font-mono">
                                — G. Scott Graham, <cite className="not-italic font-semibold text-stone-700">Living the Maṅgala Sutta</cite>
                              </footer>
                            </blockquote>
                            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                              Select 1-3 blessings to focus on and systematically restructure your physical, social, and habit environments for resilient lifestyle change.
                            </p>
                          </div>
                        </div>

                        {/* Full 38 Blessings Menu */}
                        <div id="blessings-menu" className="space-y-6 pt-6 border-t border-amber-100/30">
                          <div className="space-y-2">
                            <h3 className="text-xl sm:text-2xl font-serif font-bold tracking-tight text-stone-900">
                              The 38 Blessings of Maṅgala Sutta
                            </h3>
                            <p className="text-sm text-stone-500 max-w-3xl">
                              Search and filter blessings below to design a personalized life redesign plan.
                            </p>
                          </div>

                          {renderBlessingsMatrix()}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* ========================================================= */
                /* SELECTION STATE                                           */
                /* ========================================================= */
                <div className="space-y-10">
                  {/* MSI-76 Assessment Card at the top */}
                  <div>
                    <MSI76Card logs={msi76Logs} onLogScores={() => setShowMSIModal(true)} onViewLog={handleViewMSILog} />
                    <MSI76Modal
                      isOpen={showMSIModal}
                      onClose={() => { setShowMSIModal(false); setSelectedMSILog(null); }}
                      onSave={handleSaveMSILog}
                      initialData={selectedMSILog || undefined}
                    />
                  </div>

                  {/* IF user has assessment scores, display Recommended Focus Area directly below */}
                  {msi76Logs.length > 0 && (
                    <div className="pt-6 border-t border-amber-100/20">
                      <ActiveFocusCenter 
                        activeFocusIds={activeFocusIds}
                        trackers={trackers}
                        chapters={chapters}
                        msi76Logs={msi76Logs}
                        onToggleFocusId={handleToggleFocusId}
                        onStartWizard={handleStartWizard}
                        onSaveCheckIn={handleSaveQuickCheckIn}
                        onSaveMultipleReflections={handleSaveMultipleReflections}
                        showRecommendationsOnly={true}
                      />
                    </div>
                  )}

                  {/* Book Blueprint Framework card below recommendations */}
                  <div className="bg-[#FDFBF7] border border-amber-100/40 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
                    <div className="space-y-4 max-w-2xl">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF6F0] text-[#C27D38] border border-amber-100/30">
                        <Sparkles className="w-3.5 h-3.5" /> Book Blueprint Framework Active
                      </span>
                      <blockquote className="border-l-4 border-[#C27D38] pl-4 space-y-1.5">
                        <p className="text-xl sm:text-2xl font-serif font-bold tracking-tight text-stone-900">
                          "Design wins over willpower every single time."
                        </p>
                        <footer className="text-xs text-stone-500 font-mono">
                          — G. Scott Graham, <cite className="not-italic font-semibold text-stone-700">Living the Maṅgala Sutta</cite>
                        </footer>
                      </blockquote>
                      <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                        Select 1-3 blessings to focus on and systematically restructure your physical, social, and habit environments for resilient lifestyle change.
                      </p>
                    </div>
                    {trackers.length === 0 && (
                      <a
                        href="#blessings-menu"
                        className="bg-[#C27D38] hover:bg-[#A36125] text-white font-semibold text-sm min-h-[48px] px-6 py-3 rounded-xl transition-all shadow-md hover:shadow-lg inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer w-full md:w-auto"
                      >
                        Select Your First Blessing <Plus className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {/* Full uncollapsed Blessings List */}
                  <div id="blessings-menu" className="space-y-6 pt-6 border-t border-amber-100/30">
                    <div className="space-y-2">
                      <h3 className="text-xl sm:text-2xl font-serif font-bold tracking-tight text-stone-900">
                        The 38 Blessings of Maṅgala Sutta
                      </h3>
                      <p className="text-sm text-stone-500 max-w-3xl">
                        Search and filter blessings below to design a personalized life redesign plan.
                      </p>
                    </div>

                    {renderBlessingsMatrix()}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "wizard" && selectedBlessing && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Wizard Form and Spectrum Workspace - Left 8 columns */}
              <div className="lg:col-span-8 space-y-6">
                {/* Back Link */}
                <button
                  onClick={() => {
                    if (confirm("Are you sure you want to exit the designer? Stale progress will not be saved unless submitted.")) {
                      setActiveTab("dashboard");
                      setSelectedBlessing(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-stone-500 hover:text-[#C27D38] px-4 py-2 hover:bg-[#FAF6F0] rounded-xl transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                </button>

                {/* Header card displaying current blessing */}
                <div className="bg-white border border-amber-100/20 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 bottom-0 w-[4px] bg-[#C27D38]" />
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#C27D38] font-semibold">
                      Designing Active Routine for Chapter {selectedChapter?.chapterNum || 1}: {selectedChapter?.title || ""}
                    </span>
                    <h3 className="text-xl font-serif font-bold text-stone-900 tracking-tight">
                      Blessing #{selectedBlessing.id}: {selectedBlessing.english}
                    </h3>
                    <p className="text-xs font-mono text-stone-400 italic">
                      {selectedBlessing.pali}
                    </p>
                  </div>
                </div>

                {/* 5-Step Progress Bead Ribbon */}
                <div className="bg-white border border-amber-100/20 rounded-xl p-4 flex justify-between items-center shadow-sm overflow-x-auto">
                  {[
                    { step: 1, label: "Assess" },
                    { step: 2, label: "Vision" },
                    { step: 3, label: "Barriers" },
                    { step: 4, label: "Defaults" },
                    { step: 5, label: "Continuous" }
                  ].map((s) => (
                    <button
                      key={s.step}
                      onClick={() => setWizardStep(s.step)}
                      className="flex items-center gap-2 group shrink-0 p-1 rounded-lg hover:bg-[#FAF6F0] transition-colors"
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                          wizardStep === s.step
                            ? "bg-[#C27D38] text-white shadow-sm scale-110"
                            : wizardStep > s.step
                            ? "bg-stone-800 text-white"
                            : "bg-stone-100 text-stone-400 border border-stone-200"
                        }`}
                      >
                        {s.step}
                      </div>
                      <span
                        className={`text-xs font-semibold pr-4 ${
                          wizardStep === s.step
                            ? "text-[#C27D38] font-bold"
                            : "text-stone-500"
                        }`}
                      >
                        {s.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Dynamic Steps Panels inside Wizard */}
                <div className="bg-white border border-amber-100/20 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 min-h-[400px]">
                  {wizardStep === 1 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <div className="space-y-2">
                        <h4 className="text-xl font-serif font-bold text-stone-900">Step 1: Assess Your Present Reality</h4>
                        <p className="text-sm text-stone-500">
                          To map a realistic course, honestly analyze your current situation and where you stand today in practice.
                        </p>
                      </div>

                      <div className="space-y-6">
                        {/* Rating Slider */}
                        <div className="bg-[#FAF6F0] border border-amber-100/20 p-5 rounded-2xl space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                              Current Standing Rating
                            </span>
                            <span className="text-lg font-bold font-mono text-[#C27D38] bg-white border border-amber-100/30 px-3 py-0.5 rounded-lg shadow-sm">
                              {step1.selfRating} / 10
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={step1.selfRating}
                            onChange={(e) => setStep1({ ...step1, selfRating: parseInt(e.target.value) })}
                            className="w-full accent-[#C27D38] bg-stone-200 rounded-lg h-2"
                          />
                          <div className="flex justify-between text-[10px] font-mono text-stone-400">
                            <span>1 - Completely Absent</span>
                            <span>5 - Moderately Integrated</span>
                            <span>10 - Perfect Daily default</span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Current Concrete Behaviors
                          </label>
                          <textarea
                            placeholder="What do you currently do? E.g., 'I spend 10 minutes reading teachings before sleeping'"
                            value={step1.currentBehaviors}
                            onChange={(e) => setStep1({ ...step1, currentBehaviors: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Current Key Decisions
                          </label>
                          <textarea
                            placeholder="What choices or habits are currently guiding your actions?"
                            value={step1.currentDecisions}
                            onChange={(e) => setStep1({ ...step1, currentDecisions: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Current Mindset & Attitudes
                          </label>
                          <textarea
                            placeholder="What is your current mental state or attitude regarding this blessing?"
                            value={step1.currentAttitudes}
                            onChange={(e) => setStep1({ ...step1, currentAttitudes: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {wizardStep === 2 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <div className="space-y-2">
                        <h4 className="text-xl font-serif font-bold text-stone-900">Step 2: Vision of Your Ideal Situation</h4>
                        <p className="text-sm text-stone-500">
                          Define the ideal vision and the future habits, decisions, and mindset you want to cultivate to fully embody this blessing.
                        </p>
                      </div>

                      {/* Main Workspace grid: left side is input forms (Top, Middle, Bottom Panels), right side is Inspiration Guide */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Main Forms Workspace (Top, Middle, Bottom Panels) */}
                        <div className="lg:col-span-8 space-y-6">
                          {/* TOP PANEL: Ideal Vision Statement */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold uppercase font-mono tracking-wider text-[#C27D38] flex items-center gap-1">
                              <Target className="w-3.5 h-3.5" /> The Ideal Vision Statement
                            </label>
                            <textarea
                              placeholder="Describe what your life looks like when embodying this blessing fully."
                              value={step2.idealVision}
                              onChange={(e) => setStep2({ ...step2, idealVision: e.target.value })}
                              rows={3}
                              className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                            />
                          </div>

                          {/* MIDDLE PANEL: Three Parallel Ideal Entry Boxes */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                                Ideal Concrete Behaviors
                              </label>
                              <textarea
                                placeholder="What would you like to do? E.g., 'Speak only when necessary.'"
                                value={step2.idealBehaviors}
                                onChange={(e) => setStep2({ ...step2, idealBehaviors: e.target.value })}
                                rows={3}
                                className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                                Ideal Key Decisions
                              </label>
                              <textarea
                                placeholder="What new decisions or commitments will guide your future actions?"
                                value={step2.idealDecisions}
                                onChange={(e) => setStep2({ ...step2, idealDecisions: e.target.value })}
                                rows={3}
                                className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                                Ideal Mindset & Attitudes
                              </label>
                              <textarea
                                placeholder="What mindset or inner nobility do you want to cultivate?"
                                value={step2.idealAttitudes}
                                onChange={(e) => setStep2({ ...step2, idealAttitudes: e.target.value })}
                                rows={3}
                                className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                              />
                            </div>
                          </div>

                          {/* BOTTOM PANEL: MAI Spectrum input range fields and interactive SMART evaluation checkboxes */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-amber-100/20">
                            {/* Real-time SMART Checklist */}
                            <div className="bg-white border border-amber-100/20 rounded-xl p-4 shadow-sm space-y-3">
                              <h5 className="font-semibold text-stone-950 flex items-center gap-1.5 text-xs uppercase font-mono tracking-wider text-stone-500">
                                <ShieldCheck className="w-4 h-4 text-[#C27D38]" /> Book SMART Criteria Evaluation
                              </h5>
                              <p className="text-[10px] text-stone-500 leading-normal">
                                Verify that your lifestyle adjustments follow G. Scott Graham's exact principles:
                              </p>

                              <div className="space-y-2">
                                {[
                                  { key: "simple" as const, title: "Simple", desc: "No complex routines, manageable immediately" },
                                  { key: "measurable" as const, title: "Measurable", desc: "Built-in metric of Action + Awareness" },
                                  { key: "accountable" as const, title: "Accountable", desc: "Shared checking system (friend/log)" },
                                  { key: "realistic" as const, title: "Realistic", desc: "Leverages a highly attainable minimal threshold" },
                                  { key: "timely" as const, title: "Timely", desc: "Fits your current physical/social landscape" }
                                ].map((item) => (
                                  <label
                                    key={item.key}
                                    className="flex items-start gap-2 cursor-pointer group p-0.5 hover:bg-[#FAF6F0] rounded transition-colors text-xs"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={smart[item.key]}
                                      onChange={(e) => setSmart({ ...smart, [item.key]: e.target.checked })}
                                      className="mt-0.5 rounded border-stone-300 text-[#C27D38] focus:ring-[#C27D38] h-3.5 w-3.5"
                                    />
                                    <div>
                                      <span className="font-bold text-stone-800 block group-hover:text-stone-950 transition-colors text-[11px]">
                                        {item.title}
                                      </span>
                                      <span className="text-[9px] text-stone-500 leading-tight block">{item.desc}</span>
                                    </div>
                                  </label>
                                ))}
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] uppercase font-mono font-semibold tracking-wider text-stone-500">
                                  SMART Refinement Notes
                                </label>
                                <input
                                  type="text"
                                  placeholder="E.g., 'Accountable via Sunday email logs...'"
                                  value={smart.notes}
                                  onChange={(e) => setSmart({ ...smart, notes: e.target.value })}
                                  className="w-full p-3 text-xs sm:text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] shadow-sm"
                                />
                              </div>
                            </div>

                            {/* Dynamic MAI Spectrum Builder Card */}
                            <div className="bg-white border border-amber-100/20 rounded-xl p-4 shadow-sm space-y-3">
                              <h5 className="font-semibold text-stone-950 flex items-center gap-1.5 text-xs uppercase font-mono tracking-wider text-stone-500">
                                <Target className="w-4 h-4 text-[#C27D38]" /> Interactive MAI Spectrum
                              </h5>
                              <p className="text-[10px] text-stone-500 leading-normal">
                                Replace all-or-nothing thinking with a modular spectrum. Fill these goals carefully:
                              </p>

                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-[#C27D38] flex justify-between">
                                    <span>1. Minimal Threshold (Success Anchor)</span>
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="Lowest effort success marker"
                                    value={mai.minimal}
                                    onChange={(e) => setMai({ ...mai, minimal: e.target.value })}
                                    className="w-full p-2 rounded border border-stone-300 text-xs focus:ring-1 focus:ring-[#C27D38] focus:border-[#C27D38]"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-stone-800 flex justify-between">
                                    <span>2. Acceptable Threshold (Healthy Progress)</span>
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="Consistent target on an average day"
                                    value={mai.acceptable}
                                    onChange={(e) => setMai({ ...mai, acceptable: e.target.value })}
                                    className="w-full p-2 rounded border border-stone-300 text-xs focus:ring-1 focus:ring-stone-600 focus:border-stone-600"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-[#2E7D32] flex justify-between">
                                    <span>3. Ideal Threshold (Optimal Vision)</span>
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="Best scenario, high energy"
                                    value={mai.ideal}
                                    onChange={(e) => setMai({ ...mai, ideal: e.target.value })}
                                    className="w-full p-2 rounded border border-stone-300 text-xs focus:ring-1 focus:ring-[#2E7D32] focus:border-[#2E7D32]"
                                  />
                                </div>

                                {/* Visual Sliding Spectrum illustration */}
                                <div className="pt-1">
                                  <div className="h-1.5 rounded bg-gradient-to-r from-[#D97706] via-stone-400 to-[#2E7D32] w-full opacity-80" />
                                  <div className="flex justify-between text-[8px] font-mono tracking-wider text-stone-400 uppercase pt-1">
                                    <span>Bad Day (Min)</span>
                                    <span>Steady (Acc)</span>
                                    <span>Best Day (Ideal)</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* SIDE/ADJACENT PANEL: Book Blueprint Suggestions (Inspiration Guide) */}
                        <div className="lg:col-span-4 bg-amber-50/65 border border-amber-200/80 p-4 rounded-xl space-y-3 self-stretch">
                          <div className="flex items-center gap-1.5 border-b border-amber-200/50 pb-2">
                            <Sparkles className="w-4 h-4 text-amber-800 shrink-0" />
                            <div>
                              <span className="text-xs uppercase font-mono tracking-wider font-bold text-amber-900 block">
                                Inspiration Guide
                              </span>
                              <span className="text-[10px] text-amber-700 block leading-tight">
                                G. Scott Graham's Book Blueprints
                              </span>
                            </div>
                          </div>

                          {activeBlueprints.length > 0 ? (
                            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                              {activeBlueprints.map((bp, i) => {
                                // Map old blueprint fields to new Step 2 destinations
                                let targetField: 'idealBehaviors' | 'idealDecisions' | 'idealVision' = 'idealBehaviors';
                                let targetLabel = 'Behaviors';
                                if (bp.field === 'routineModification') {
                                  targetField = 'idealBehaviors';
                                  targetLabel = 'Ideal Behaviors';
                                } else if (bp.field === 'decisionFilters' || bp.field === 'commitmentAdjustments') {
                                  targetField = 'idealDecisions';
                                  targetLabel = 'Ideal Decisions';
                                } else {
                                  targetField = 'idealVision';
                                  targetLabel = 'Ideal Vision';
                                }

                                return (
                                  <div key={i} className="bg-white p-2.5 rounded-lg border border-amber-200/60 shadow-sm space-y-2 text-xs">
                                    <div className="space-y-0.5">
                                      <span className="font-bold text-stone-900 block text-[11px]">{bp.label}</span>
                                      <p className="text-stone-600 leading-relaxed text-[10px]">{bp.text}</p>
                                    </div>
                                    <div className="flex flex-wrap gap-1 pt-1.5 border-t border-stone-100">
                                      <button
                                        type="button"
                                        onClick={() => handleApplyBlueprintToStep2(targetField, bp.text)}
                                        className="text-[9px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-1.5 py-0.5 rounded transition-colors"
                                      >
                                        + Use as {targetLabel}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleApplyBlueprintToStep2('idealVision', bp.text)}
                                        className="text-[9px] text-stone-500 hover:text-stone-750 hover:bg-stone-100 px-1 py-0.5 rounded transition-colors"
                                        title="Use as vision instead"
                                      >
                                        As Vision
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-amber-700 italic">
                              No premade blueprints available for this blessing. Tap into your intuition and craft your own!
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {wizardStep === 3 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <div className="space-y-2">
                        <h4 className="text-xl font-serif font-bold text-stone-900">Step 3: Categorize Your Obstacles & Barriers</h4>
                        <p className="text-sm text-stone-500">
                          Willpower is a finite resource. Identify and partition your obstacles into clear, tangible buckets to design specific counter-measures.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-[#C27D38]">
                            🧠 Mindset Blocks & Beliefs
                          </label>
                          <textarea
                            placeholder="What negative stories, anxieties, or automatic doubts arise? E.g., 'I feel guilty ignoring emails' or 'I worry people will judge me if I'm silent.'"
                            value={step3.mindsetBlocks}
                            onChange={(e) => setStep3({ ...step3, mindsetBlocks: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-[#C27D38]">
                            🏡 Environmental & Social Obstacles
                          </label>
                          <textarea
                            placeholder="What physical spaces, notification prompts, or peer pressures disrupt you? E.g., 'My workspace is messy' or 'Uplifting friends are too far away.'"
                            value={step3.environmentalObstacles}
                            onChange={(e) => setStep3({ ...step3, environmentalObstacles: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-[#C27D38]">
                            ⚙️ Lack of Systems & Existing Habits
                          </label>
                          <textarea
                            placeholder="What structure is missing? E.g., 'No clear reading routine block' or 'No specific check-in mechanism for my goals.'"
                            value={step3.systemHabitObstacles}
                            onChange={(e) => setStep3({ ...step3, systemHabitObstacles: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {wizardStep === 4 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <div className="space-y-2">
                        <h4 className="text-xl font-serif font-bold text-stone-900">Step 4: Designing Defaults</h4>
                        <p className="text-sm text-stone-500">
                          Set up physical supports and adjust your routines to make your new behaviors as frictionless as possible, bypassing the barriers selected in Step 3.
                        </p>
                      </div>

                      {/* Active Barrier Reference Panel */}
                      <div className="bg-[#FAF6F0] border border-amber-100/20 rounded-xl p-4 space-y-2">
                        <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-stone-500">
                          Active Obstacles Reference (From Step 3)
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          <div className="bg-white p-3 rounded-xl border border-amber-100/10 shadow-sm">
                            <span className="font-bold text-stone-900 block mb-1">🧠 Mindset Blocks</span>
                            <p className="text-stone-600 mt-0.5 italic leading-relaxed">{step3.mindsetBlocks || "No mindset blocks specified"}</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-amber-100/10 shadow-sm">
                            <span className="font-bold text-stone-900 block mb-1">🏡 Environmental Cues</span>
                            <p className="text-stone-600 mt-0.5 italic leading-relaxed">{step3.environmentalObstacles || "No environmental obstacles specified"}</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-amber-100/10 shadow-sm">
                            <span className="font-bold text-stone-900 block mb-1">⚙️ System/Habit Gaps</span>
                            <p className="text-stone-600 mt-0.5 italic leading-relaxed">{step3.systemHabitObstacles || "No systems/habit gaps specified"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Physical Environment Setup
                          </label>
                          <textarea
                            placeholder="E.g., Place your meditation cushion in a dedicated, quiet corner and keep your Dhamma book on your nightstand instead of your phone."
                            value={step4.environmentStructure}
                            onChange={(e) => setStep4({ ...step4, environmentStructure: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Routine & Trigger Adjustments
                          </label>
                          <textarea
                            placeholder="E.g., Set a gentle mindfulness chime on your desktop to remind you to practice a 10-second pause before opening emails or speaking in meetings."
                            value={step4.routineModification}
                            onChange={(e) => setStep4({ ...step4, routineModification: e.target.value })}
                            rows={3}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {wizardStep === 5 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-6"
                    >
                      <div className="space-y-2">
                        <h4 className="text-xl font-serif font-bold text-stone-900">Step 5: Establish Continuous Reflection</h4>
                        <p className="text-sm text-stone-500">
                          Create an immutable check-in routine to keep yourself on path. Review your targets regularly.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Check-in Interval
                          </label>
                          <div className="flex flex-col sm:flex-row gap-4">
                            <button
                              type="button"
                              onClick={() => setStep5({ ...step5, reflectionCycle: "weekly" })}
                              className={`flex-1 py-3 px-4 min-h-[48px] rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                                step5.reflectionCycle === "weekly"
                                  ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                                  : "bg-white text-stone-600 border-stone-300 hover:bg-[#FAF6F0]"
                              }`}
                            >
                              Weekly Check-in (Recommended)
                            </button>
                            <button
                              type="button"
                              onClick={() => setStep5({ ...step5, reflectionCycle: "monthly" })}
                              className={`flex-1 py-3 px-4 min-h-[48px] rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                                step5.reflectionCycle === "monthly"
                                  ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                                  : "bg-white text-stone-600 border-stone-300 hover:bg-[#FAF6F0]"
                              }`}
                            >
                              Monthly Reflection
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase font-mono tracking-wider text-stone-500">
                            Checking Mechanism & Routine Detail
                          </label>
                          <textarea
                            placeholder="Detail how you check in. E.g., 'Review my active MAI logs every Sunday morning with a cup of tea' or 'Share progress with my mentor monthly.'"
                            value={step5.checkInRoutine}
                            onChange={(e) => setStep5({ ...step5, checkInRoutine: e.target.value })}
                            rows={4}
                            className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm sm:text-base focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Bottom Navigation Buttons for Wizard steps */}
                <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-[#FAF6F0] border border-amber-100/20 p-4 rounded-2xl shadow-sm">
                  <button
                    onClick={() => {
                      if (wizardStep > 1) setWizardStep(wizardStep - 1);
                    }}
                    disabled={wizardStep === 1}
                    className="min-h-[48px] px-6 py-3 text-sm font-semibold border border-stone-300 rounded-xl bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center"
                  >
                    Previous Step
                  </button>

                  <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                    {wizardStep < 5 ? (
                      <button
                        onClick={() => setWizardStep(wizardStep + 1)}
                        className="min-h-[48px] px-6 py-3 text-sm font-bold bg-stone-900 text-white rounded-xl hover:bg-stone-800 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        Next Step <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={handleSaveTracker}
                        className="min-h-[48px] px-6 py-3 text-sm font-bold bg-[#2E7D32] hover:bg-[#15803D] text-white rounded-xl transition-all shadow-md shadow-green-700/10 cursor-pointer flex items-center justify-center"
                      >
                        {editingTrackerId ? "Save Refinements" : "Complete & Activate Tracker"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Coach AI Sidebar Companion - Right 4 columns */}
              <div className="lg:col-span-4 space-y-4">
                <div className="bg-white border border-amber-100/20 rounded-3xl shadow-sm flex flex-col h-[650px] sticky top-24 overflow-hidden">
                  {/* Coach panel header */}
                  <div className="border-b border-amber-100/10 bg-[#FAF6F0] px-5 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="bg-amber-100/60 p-1.5 rounded-xl border border-amber-200/50">
                        <Sparkles className="w-4 h-4 text-[#C27D38] animate-pulse" />
                      </div>
                      <div>
                        <span className="font-semibold text-stone-950 text-sm block">G. Scott Graham</span>
                        <span className="text-[10px] text-green-700 font-mono block">● Online AI Coach</span>
                      </div>
                    </div>
                    <button
                      onClick={() => askCoach("COACH_SUGGEST_STRATEGY")}
                      title="Generate relevant book suggestions"
                      className="text-xs text-[#C27D38] bg-white hover:bg-[#FAF6F0] border border-amber-100/30 px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer shadow-sm"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Book suggestions
                    </button>
                  </div>

                  {/* Coach Message Log */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF6F0]/30">
                    <AnimatePresence initial={false}>
                      {coachMessages.map((msg, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className={`flex flex-col max-w-[85%] ${
                            msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
                          }`}
                        >
                          <div
                            className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                              msg.role === "user"
                                ? "bg-stone-900 text-white rounded-br-none"
                                : "bg-white border border-amber-100/20 text-stone-850 rounded-bl-none shadow-sm"
                            }`}
                          >
                            {msg.text.split("\n").map((line, idx) => (
                              <React.Fragment key={idx}>
                                {line}
                                <br />
                              </React.Fragment>
                            ))}
                          </div>
                          <span className="text-[9px] font-mono text-stone-400 mt-1 uppercase px-1">
                            {msg.timestamp}
                          </span>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {isCoachLoading && (
                      <div className="flex items-center gap-1.5 mr-auto max-w-[80%] bg-white border border-amber-100/10 p-3 rounded-2xl rounded-bl-none shadow-sm">
                        <RefreshCw className="w-3.5 h-3.5 text-[#C27D38] animate-spin" />
                        <span className="text-xs text-stone-400 italic">Coach Graham is contemplating...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Quick-Prompt Recommendation chips */}
                  <div className="px-4 py-2 bg-[#FAF6F0] border-t border-amber-100/10 overflow-x-auto whitespace-nowrap flex gap-2">
                    <button
                      onClick={() => askCoach("Is my current design Simple enough according to the book?")}
                      className="px-3 py-1.5 text-[10px] font-medium bg-white text-stone-600 border border-amber-100/10 rounded-full hover:bg-[#FAF6F0] shrink-0 cursor-pointer shadow-sm"
                    >
                      "Is my design Simple?"
                    </button>
                    <button
                      onClick={() => askCoach("How do I establish a highly realistic Minimal target?")}
                      className="px-3 py-1.5 text-[10px] font-medium bg-white text-stone-600 border border-amber-100/10 rounded-full hover:bg-[#FAF6F0] shrink-0 cursor-pointer shadow-sm"
                    >
                      "Define Minimal Target"
                    </button>
                    <button
                      onClick={() => askCoach("What is a reliable external checking accountability mechanism?")}
                      className="px-3 py-1.5 text-[10px] font-medium bg-white text-stone-600 border border-amber-100/10 rounded-full hover:bg-[#FAF6F0] shrink-0 cursor-pointer shadow-sm"
                    >
                      "Accountability Ideas"
                    </button>
                  </div>

                  {/* Coach prompt input footer */}
                  <div className="p-4 border-t border-amber-100/10 bg-white flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Ask the coach for advice on this step..."
                      value={coachInput}
                      onChange={(e) => setCoachInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') askCoach();
                      }}
                      disabled={isCoachLoading}
                      className="flex-1 p-3 rounded-xl border border-stone-300 bg-white text-xs focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] disabled:opacity-60 shadow-sm"
                    />
                    <button
                      onClick={() => askCoach()}
                      disabled={!coachInput.trim() || isCoachLoading}
                      className="p-3 bg-stone-900 text-white rounded-xl hover:bg-stone-800 disabled:opacity-40 transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}


        </AnimatePresence>
      </main>

      {/* Data & Privacy Accordion */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-8 mb-4">
        <div className="border border-stone-200/60 rounded-2xl bg-stone-50/50 overflow-hidden transition-all">
          <button
            onClick={() => setIsDataPrivacyOpen(!isDataPrivacyOpen)}
            className="w-full flex items-center justify-between px-5 py-4 text-stone-500 hover:text-stone-800 transition-colors text-xs font-mono font-bold tracking-wide uppercase cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-stone-400" />
              Data & Privacy
            </span>
            {isDataPrivacyOpen ? (
              <ChevronUp className="w-4 h-4 text-stone-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-stone-500" />
            )}
          </button>
          
          <AnimatePresence initial={false}>
            {isDataPrivacyOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-t border-stone-200/40 px-5 pb-5 pt-3 space-y-4"
              >
                <p className="text-xs text-stone-500 leading-relaxed max-w-3xl">
                  Your data is automatically saved to this specific browser on this device. It is 100% private and never uploaded to a cloud server. <span className="font-semibold text-stone-600">Note:</span> Clearing your browser data or switching devices will require you to manually move your data.
                </p>
                
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleExportBackup}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#C27D38]" />
                    Export Backup File
                  </button>
                  
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 rounded-lg shadow-sm transition-all cursor-pointer">
                    <FileUp className="w-3.5 h-3.5 text-[#C27D38]" />
                    Import Backup File
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer Area */}
      <footer className="border-t border-stone-200 bg-white py-6 mt-12 text-center text-xs text-stone-400 font-mono">
        <p>© 2026 Maṅgala Sutta Life Design Tracker. Based on "Living the Maṅgala Sutta" by G. Scott Graham.</p>
        <p className="mt-1 text-[10px]">Designed elegantly for high-integrity lifestyle transformation.</p>
      </footer>

      {/* MODAL 1: Detail View of Selected Tracker */}
      <AnimatePresence>
        {viewingTracker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setViewingTracker(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FDFBF7] border border-amber-100/20 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-6"
            >
              {/* Close Button */}
              <button
                onClick={() => setViewingTracker(null)}
                className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-800 hover:bg-[#FAF6F0] rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-[10px] font-mono text-[#C27D38] bg-white border border-amber-100/30 px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm inline-block">
                  Active Life Design Blueprint
                </span>
                <h3 className="text-2xl font-serif font-bold text-stone-950 tracking-tight pt-1">
                  Blessing #{viewingTracker.blessingId}: {viewingTracker.blessingEnglish}
                </h3>
                <p className="text-xs font-mono text-[#C27D38] italic">
                  {viewingTracker.blessingPali}
                </p>
              </div>

              {/* MAI Spectrum Block */}
              <div className="bg-white border border-amber-100/20 p-5 rounded-2xl space-y-3 shadow-sm">
                <h4 className="font-bold text-stone-900 text-xs uppercase tracking-wider font-mono">
                  Your MAI Spectrum Target Range
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#FAF6F0] border border-amber-100/20 p-3.5 rounded-xl">
                    <span className="text-[9px] uppercase tracking-wider font-mono text-[#C27D38] block font-bold">Minimal (Success Anchor)</span>
                    <p className="text-xs text-stone-900 mt-1 font-medium">{viewingTracker.mai.minimal || "Not configured"}</p>
                  </div>
                  <div className="bg-stone-50 border border-stone-200/50 p-3.5 rounded-xl">
                    <span className="text-[9px] uppercase tracking-wider font-mono text-stone-500 block font-bold">Acceptable (Middle Ground)</span>
                    <p className="text-xs text-stone-950 mt-1 font-medium">{viewingTracker.mai.acceptable || "Not configured"}</p>
                  </div>
                  <div className="bg-green-50/30 border border-green-100/30 p-3.5 rounded-xl">
                    <span className="text-[9px] uppercase tracking-wider font-mono text-[#2E7D32] block font-bold">Ideal (Optimal Peak)</span>
                    <p className="text-xs text-stone-900 mt-1 font-medium">{viewingTracker.mai.ideal || "Not configured"}</p>
                  </div>
                </div>
              </div>

              {/* Tabs of the 5-step draft info */}
              <div className="space-y-4">
                <h4 className="font-bold text-stone-900 text-xs uppercase tracking-wider font-mono">
                  5-Step Restructuring Blueprint
                </h4>

                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                  <div className="border-l-2 border-amber-200/50 pl-4 space-y-1">
                    <span className="text-[10px] uppercase font-mono text-[#C27D38] block font-semibold">Step 1: Present Reality</span>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      <strong>Standing Rating:</strong> {viewingTracker.step1.selfRating}/10 <br />
                      <strong>Current Concrete Behaviors:</strong> {viewingTracker.step1.currentBehaviors || "—"} <br />
                      <strong>Current Key Decisions:</strong> {viewingTracker.step1.currentDecisions || "—"} <br />
                      <strong>Current Mindset & Attitudes:</strong> {viewingTracker.step1.currentAttitudes || "—"}
                    </p>
                  </div>

                  <div className="border-l-2 border-amber-200/50 pl-4 space-y-1">
                    <span className="text-[10px] uppercase font-mono text-[#C27D38] block font-semibold">Step 2: Vision</span>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      <strong>The Ideal Vision Statement:</strong> {viewingTracker.step2.idealVision || "—"} <br />
                      <strong>Ideal Concrete Behaviors:</strong> {viewingTracker.step2.idealBehaviors || "—"} <br />
                      <strong>Ideal Key Decisions:</strong> {viewingTracker.step2.idealDecisions || "—"} <br />
                      <strong>Ideal Mindset & Attitudes:</strong> {viewingTracker.step2.idealAttitudes || "—"}
                    </p>
                  </div>

                  <div className="border-l-2 border-amber-200/50 pl-4 space-y-1">
                    <span className="text-[10px] uppercase font-mono text-[#C27D38] block font-semibold">Step 3: Barriers</span>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      <strong>Mindset:</strong> {viewingTracker.step3.mindsetBlocks || "—"} <br />
                      <strong>Environment:</strong> {viewingTracker.step3.environmentalObstacles || "—"} <br />
                      <strong>Habit/Systems:</strong> {viewingTracker.step3.systemHabitObstacles || "—"}
                    </p>
                  </div>

                  <div className="border-l-2 border-amber-200/50 pl-4 space-y-1">
                    <span className="text-[10px] uppercase font-mono text-[#C27D38] block font-semibold">Step 4: Designing Defaults</span>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      <strong>Physical Environment Setup:</strong> {viewingTracker.step4.environmentStructure || "—"} <br />
                      <strong>Routine & Trigger Adjustments:</strong> {viewingTracker.step4.routineModification || "—"}
                    </p>
                  </div>

                  <div className="border-l-2 border-amber-200/50 pl-4 space-y-1">
                    <span className="text-[10px] uppercase font-mono text-[#C27D38] block font-semibold">Step 5: Reflection Setup</span>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      <strong>Cycle:</strong> Every {viewingTracker.step5.reflectionCycle} <br />
                      <strong>Details:</strong> {viewingTracker.step5.checkInRoutine || "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reflection Logs List */}
              <div className="space-y-3 pt-4 border-t border-stone-200/50">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-stone-900 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#C27D38]" /> Reflection check-in Logs
                  </h4>
                  <button
                    onClick={(e) => {
                      setViewingTracker(null);
                      handleOpenCheckIn(viewingTracker, e);
                    }}
                    className="text-xs text-[#C27D38] bg-white hover:bg-[#FAF6F0] border border-amber-100/30 px-3.5 py-2 rounded-xl font-bold shadow-sm transition-all cursor-pointer"
                  >
                    + Check-in Now
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
                  {(viewingTracker.logs || []).map((log) => (
                    <div key={log.id} className="bg-white border border-amber-100/10 p-3.5 rounded-2xl space-y-2 text-xs shadow-sm">
                      <div className="flex justify-between items-center font-mono">
                        <span className="font-bold text-stone-600">{log.date}</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] uppercase px-2 py-0.5 rounded font-bold ${
                            log.status === 'ideal' ? 'bg-green-100 text-[#2E7D32]' :
                            log.status === 'acceptable' ? 'bg-stone-200 text-stone-850' :
                            log.status === 'minimal' ? 'bg-amber-150 text-[#C27D38]' :
                            'bg-stone-100 text-stone-400'
                          }`}>
                            Threshold met: {log.status}
                          </span>
                          <span className="font-bold text-[#C27D38]">Rating: {log.selfRating}/10</span>
                        </div>
                      </div>
                      <p className="text-stone-750 leading-relaxed italic">
                        "{log.text || "No reflection text written."}"
                      </p>
                    </div>
                  ))}

                  {(viewingTracker.logs || []).length === 0 && (
                    <p className="text-center py-6 text-xs text-stone-400 italic">
                      No reflection logs yet. Establish consistency by adding your first check-in!
                    </p>
                  )}
                </div>
              </div>

              {/* Action buttons inside detail view */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-stone-200/50">
                <button
                  type="button"
                  onClick={() => {
                    setViewingTracker(null);
                    handleEditTracker(viewingTracker);
                  }}
                  className="min-h-[48px] flex-1 py-3 bg-stone-900 text-white hover:bg-stone-800 text-xs sm:text-sm font-bold rounded-xl text-center cursor-pointer shadow-sm transition-all"
                >
                  Edit Blueprint Setup
                </button>
                <button
                  type="button"
                  onClick={() => setViewingTracker(null)}
                  className="min-h-[48px] flex-1 py-3 bg-[#FAF6F0] hover:bg-amber-100/10 border border-amber-100/15 text-stone-750 text-xs sm:text-sm font-bold rounded-xl text-center cursor-pointer transition-all"
                >
                  Close Blueprint
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL 2: Daily Check-in Logging Popup */}
      <AnimatePresence>
        {showCheckInModal && checkInTracker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCheckInModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FDFBF7] border border-amber-100/20 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative space-y-6"
            >
              {/* Close Icon */}
              <button
                onClick={() => setShowCheckInModal(false)}
                className="absolute top-4 right-4 p-2 text-stone-400 hover:text-[#C27D38] hover:bg-[#FAF6F0] rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-[10px] font-mono text-[#C27D38] uppercase tracking-wider block font-bold">
                  Progress Log Check-in
                </span>
                <h3 className="text-xl font-serif font-bold text-stone-900">
                  {checkInTracker.blessingEnglish}
                </h3>
              </div>

              <div className="space-y-4">
                {/* 1. Self Rating Slider */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold text-stone-500 font-mono uppercase">
                    <span>Rate Current Alignment Today</span>
                    <span className="text-[#C27D38] font-bold font-mono bg-white border border-amber-100/30 px-3 py-0.5 rounded-lg shadow-sm">
                      {checkInRating}/10
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={checkInRating}
                    onChange={(e) => setCheckInRating(parseInt(e.target.value))}
                    className="w-full accent-[#C27D38] bg-stone-200 h-1.5 rounded-lg"
                  />
                </div>

                {/* 2. Threshold check */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-500 font-mono uppercase block">
                    Which MAI Threshold did you reach?
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <button
                      type="button"
                      onClick={() => setCheckInStatus('minimal')}
                      className={`p-2.5 rounded-xl border font-medium transition-all cursor-pointer ${
                        checkInStatus === 'minimal'
                          ? "bg-[#FAF6F0] text-[#C27D38] border-amber-300 font-bold"
                          : "bg-white text-stone-600 border-stone-200 hover:bg-[#FAF6F0]"
                      }`}
                      title={checkInTracker.mai.minimal}
                    >
                      <span className="block text-[8px] uppercase tracking-wider text-[#C27D38]">Min Threshold</span>
                      <span className="truncate block mt-0.5">{checkInTracker.mai.minimal || "Met Minimal"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCheckInStatus('acceptable')}
                      className={`p-2.5 rounded-xl border font-medium transition-all cursor-pointer ${
                        checkInStatus === 'acceptable'
                          ? "bg-stone-200 text-stone-900 border-stone-400 font-bold"
                          : "bg-white text-stone-600 border-stone-200 hover:bg-[#FAF6F0]"
                      }`}
                      title={checkInTracker.mai.acceptable}
                    >
                      <span className="block text-[8px] uppercase tracking-wider text-stone-500">Acceptable</span>
                      <span className="truncate block mt-0.5">{checkInTracker.mai.acceptable || "Met Acceptable"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCheckInStatus('ideal')}
                      className={`p-2.5 rounded-xl border font-medium transition-all col-span-2 cursor-pointer ${
                        checkInStatus === 'ideal'
                          ? "bg-green-50 text-[#2E7D32] border-[#2E7D32] font-bold"
                          : "bg-white text-stone-600 border-stone-200 hover:bg-[#FAF6F0]"
                      }`}
                      title={checkInTracker.mai.ideal}
                    >
                      <span className="block text-[8px] uppercase tracking-wider text-[#2E7D32]">Ideal Threshold</span>
                      <span className="truncate block mt-0.5">{checkInTracker.mai.ideal || "Met Ideal"}</span>
                    </button>
                  </div>
                </div>

                {/* 3. Reflection text */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-500 font-mono uppercase block">
                    Reflection Notes & Awareness Context
                  </label>
                  <textarea
                    placeholder="Describe how your redesigned space or routine helped you keep consistency today. Note any surprising barriers."
                    value={checkInText}
                    onChange={(e) => setCheckInText(e.target.value)}
                    rows={3}
                    className="w-full p-3.5 rounded-xl border border-stone-300 bg-white text-stone-850 text-sm focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] transition-colors shadow-sm"
                  />
                </div>
              </div>

              {/* Submit check-in buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveCheckIn}
                  className="min-h-[48px] flex-1 py-3 bg-stone-900 text-white hover:bg-stone-800 text-sm font-bold rounded-xl cursor-pointer transition-all shadow-sm"
                >
                  Save Progress Reflection
                </button>
                <button
                  type="button"
                  onClick={() => setShowCheckInModal(false)}
                  className="min-h-[48px] flex-1 py-3 bg-[#FAF6F0] hover:bg-amber-100/10 border border-amber-100/15 text-stone-750 text-sm font-bold rounded-xl cursor-pointer transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {isPrinciplesModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 md:p-8"
            onClick={() => setIsPrinciplesModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FDFBF7] border border-amber-100/20 rounded-3xl p-6 sm:p-10 max-w-4xl w-full max-h-[85vh] overflow-y-auto shadow-2xl relative space-y-8"
            >
              {/* Close Icon in Upper Right */}
              <button
                onClick={() => setIsPrinciplesModalOpen(false)}
                className="absolute top-6 right-6 p-2 text-stone-400 hover:text-[#C27D38] hover:bg-[#FAF6F0] rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-3 text-center sm:text-left">
                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-[#C27D38] bg-white px-3.5 py-1.5 rounded-lg border border-amber-100/30 shadow-sm inline-block">
                  Philosophical & Coaching Framework
                </span>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-stone-900">
                  Life Design Principles & Framework
                </h3>
                <p className="text-sm sm:text-base text-stone-700 leading-relaxed max-w-3xl">
                  This tracker is based on G. Scott Graham’s life design framework, which organizes the 38 blessings of the classic Maṅgala Sutta into highly practical life design principles, clear goals, examples, and clarifications to guide personal growth. Graham approaches this framework not as a traditional translator or philosopher, but as a practical life coach.
                </p>
              </div>

              <div className="space-y-6">
                {/* Section: The Power of Environmental Design */}
                <div className="bg-[#FAF6F0] border border-amber-100/30 p-6 rounded-2xl space-y-3 shadow-sm">
                  <h4 className="text-lg font-serif font-bold text-stone-900">
                    The Power of Environmental Design
                  </h4>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    Most goal-setting fails because it treats change as a test of willpower. This framework operates on a core law: your physical and digital environments shape your behavior far more reliably than willpower ever can. True spiritual practice means proactively organizing your surroundings, schedules, and visual cues so that right action becomes your natural, effortless default choice, while unwholesome distractions face high friction.
                  </p>
                </div>

                {/* Section: The Book-Specific SMART Criteria */}
                <div className="bg-white border border-amber-100/10 p-6 rounded-2xl space-y-4 shadow-sm">
                  <h4 className="text-lg font-serif font-bold text-stone-900">
                    The Book-Specific SMART Criteria
                  </h4>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    To ensure your lifestyle designs are built for long-term survival, every action plan must pass five strict filters:
                  </p>
                  <ul className="space-y-3.5 text-sm text-stone-700">
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[110px] shrink-0 font-mono text-xs uppercase tracking-wider">Simple:</span>
                      <span>Clear, concise, and manageable, completely bypassing overcomplication or dense jargon.</span>
                    </li>
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[110px] shrink-0 font-mono text-xs uppercase tracking-wider">Measurable:</span>
                      <span>Built-in tracking that blends Action + Awareness using specific numbers, frequencies, or logging deadlines.</span>
                    </li>
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[110px] shrink-0 font-mono text-xs uppercase tracking-wider">Accountable:</span>
                      <span>Specifying an external checking mechanism (like checking in with a friend, a mentor, or a dedicated log) to empower your commitment rather than nag you.</span>
                    </li>
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[110px] shrink-0 font-mono text-xs uppercase tracking-wider">Realistic:</span>
                      <span>Challenging enough to stretch your character but fully attainable by mapping it to a flexible range of effort.</span>
                    </li>
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[110px] shrink-0 font-mono text-xs uppercase tracking-wider">Timely:</span>
                      <span>Rooted deeply in your current stage of life, prioritizing foundational environmental adjustments before attempting advanced internal transformations.</span>
                    </li>
                  </ul>
                </div>

                {/* Section: The MAI Spectrum Rule */}
                <div className="bg-white border border-amber-100/10 p-6 rounded-2xl space-y-4 shadow-sm">
                  <h4 className="text-lg font-serif font-bold text-stone-900">
                    The MAI Spectrum Rule
                  </h4>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    Traditional goal-tracking easily stalls because it relies on rigid, all-or-nothing check boxes. This framework introduces the flexible MAI Spectrum to maintain momentum:
                  </p>
                  <ul className="space-y-3.5 text-sm text-stone-700">
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[150px] shrink-0 font-mono text-xs uppercase tracking-wider">Minimal Threshold:</span>
                      <span>The absolute lowest, easiest level of effort that still counts as a success to preserve your daily/weekly consistency on difficult days.</span>
                    </li>
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-stone-700 min-w-[150px] shrink-0 font-mono text-xs uppercase tracking-wider">Acceptable Threshold:</span>
                      <span>Your middle-ground target for a normal day under standard conditions.</span>
                    </li>
                    <li className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#2E7D32] min-w-[150px] shrink-0 font-mono text-xs uppercase tracking-wider">Ideal Threshold:</span>
                      <span>The optimal outcome if your time, energy, and environment line up perfectly.</span>
                    </li>
                  </ul>
                </div>

                {/* Section: The 5-Step Life Design Process */}
                <div className="bg-white border border-amber-100/10 p-6 rounded-2xl space-y-4 shadow-sm">
                  <h4 className="text-lg font-serif font-bold text-stone-900">
                    The 5-Step Life Design Process
                  </h4>
                  <div className="space-y-3.5 text-sm text-stone-700">
                    <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[140px] shrink-0 font-mono text-xs uppercase tracking-wider">Step 1 (Assess):</span>
                      <span>An honest, initial evaluation of your current baseline conditions and sliding-scale status.</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[140px] shrink-0 font-mono text-xs uppercase tracking-wider">Step 2 (Vision):</span>
                      <span>Defining your ideal vision statement alongside the specific behaviors, choices, and mindsets you want to manifest.</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[140px] shrink-0 font-mono text-xs uppercase tracking-wider">Step 3 (Identify):</span>
                      <span>Uncovering the active Mindset Blocks, Environmental Obstacles, or Lack of Routine Systems standing in your way.</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[140px] shrink-0 font-mono text-xs uppercase tracking-wider">Step 4 (Design):</span>
                      <span>Proactively setting up physical environment supports and routine trigger adjustments to minimize behavioral friction.</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-1 sm:gap-2">
                      <span className="font-bold text-[#C27D38] min-w-[140px] shrink-0 font-mono text-xs uppercase tracking-wider">Step 5 (Reflect):</span>
                      <span>Committing to regular, recurring check-ins to track your evolution, update your systems, and continue growing.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-stone-200/50 flex justify-end">
                <button
                  onClick={() => setIsPrinciplesModalOpen(false)}
                  className="min-h-[48px] bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm px-8 py-3 rounded-xl transition-all cursor-pointer shadow-sm hover:shadow"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {isHelpModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 md:p-8"
            onClick={handleCloseHelpModal}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FDFBF7] border border-amber-100/20 rounded-3xl p-6 sm:p-10 max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl relative space-y-6"
            >
              {/* Close Icon in Upper Right */}
              <button
                onClick={handleCloseHelpModal}
                className="absolute top-6 right-6 p-2 text-stone-400 hover:text-[#C27D38] hover:bg-[#FAF6F0] rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-3">
                <h3 className="text-xl sm:text-2xl font-serif font-bold tracking-tight text-stone-900 flex items-center gap-2">
                  🤔 New to the Life Design Tracker? Start Here!
                </h3>
              </div>

              <div className="space-y-4 text-sm sm:text-base text-stone-700 leading-relaxed font-serif">
                <p className="font-bold text-stone-900 italic text-md">
                  A 2,500-Year-Old Blueprint for Modern Life
                </p>
                <p>
                  In ancient India, traditions say that humans and angels argued for twelve years about what truly makes a life "blessed." They finally asked the Buddha, who responded with the Maṅgala Sutta—a sequential list of 38 practical blessings (or life protections) that step-by-step lead from basic survival to total inner freedom.
                </p>
                <p>
                  This app is the digital companion to G. Scott Graham’s book, <span className="font-semibold italic text-[#C27D38]">Living the Maṅgala Sutta</span>. It bridges ancient wisdom with modern behavioral science to help you systematically restructure your environment for real, lasting change.
                </p>
              </div>

              <div className="border-t border-dashed border-stone-300 my-6" />

              <div className="space-y-4">
                <h4 className="text-base sm:text-lg font-serif font-bold text-stone-900 flex items-center gap-2">
                  🛠️ How to Use This App in 3 Simple Steps:
                </h4>

                <div className="space-y-4 text-sm text-stone-700 font-sans">
                  <div className="space-y-2">
                    <p className="font-semibold text-stone-900 flex items-center gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FAF6F0] border border-amber-200 text-xs font-mono font-bold text-[#C27D38]">1</span>
                      Step 1: Triage or Choose
                    </p>
                    <ul className="pl-7 space-y-1.5 list-none text-stone-600">
                      <li className="flex items-start gap-1.5">
                        <span className="text-[#C27D38] font-bold shrink-0">•</span>
                        <span>
                          <strong className="text-stone-800">Option A (Recommended):</strong> Click the MSI-76 Assessment button below. This 76-question inventory highlights your lowest-scoring areas, automatically bubbling up the top 1–2 categories that offer your highest opportunity for growth.
                        </span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-[#C27D38] font-bold shrink-0">•</span>
                        <span>
                          <strong className="text-stone-800">Option B:</strong> Skip the test entirely! Scroll straight down to the full list of 38 blessings and manually pick what you want to work on.
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <p className="font-semibold text-stone-900 flex items-center gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FAF6F0] border border-amber-200 text-xs font-mono font-bold text-[#C27D38]">2</span>
                      Step 2: Commit to a Focus
                    </p>
                    <p className="pl-7 text-stone-600">
                      Select 1 to 3 blessings to build your upcoming Life Design Plan around.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="font-semibold text-stone-900 flex items-center gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#FAF6F0] border border-amber-200 text-xs font-mono font-bold text-[#C27D38]">3</span>
                      Step 3: Restructure & Track
                    </p>
                    <p className="pl-7 text-stone-600 leading-relaxed">
                      Once you lock in your choices, the dashboard automatically shifts into Active Tracking Mode. The clutter disappears, leaving you with a dedicated workspace to design your physical, social, and habit environments for your chosen blessings.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-dashed border-stone-300 my-6" />

              <div className="space-y-4">
                <h4 className="text-base sm:text-lg font-serif font-bold text-stone-900 flex items-center gap-2">
                  🔒 Accounts & Privacy FAQ
                </h4>

                <div className="space-y-4 text-xs sm:text-sm text-stone-700 font-sans">
                  <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/40 space-y-4">
                    <div className="space-y-1">
                      <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <span className="text-[#C27D38] text-xs">●</span>
                        Do I need to create an account?
                      </p>
                      <p className="text-stone-600 pl-3.5 leading-relaxed">
                        No accounts, no passwords, and no cloud tracking. To guarantee your absolute privacy, this app is entirely serverless. Your data is stored 100% locally within this specific browser on this specific device.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <span className="text-[#C27D38] text-xs">●</span>
                        What this means for your privacy:
                      </p>
                      <p className="text-stone-600 pl-3.5 leading-relaxed">
                        Your assessments, habits, and journals are completely yours. No one else can see them, and they are never uploaded to an external server.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <span className="text-[#C27D38] text-xs">●</span>
                        What this means for your device:
                      </p>
                      <p className="text-stone-600 pl-3.5 leading-relaxed">
                        Because your data lives in this browser's memory, switching to a different device (like moving from your laptop to your phone) or clearing your browser history will clear your tracker.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <span className="text-[#C27D38] text-xs">•</span>
                        How to move or save your data:
                      </p>
                      <p className="text-stone-600 pl-3.5 leading-relaxed">
                        If you want to switch devices or keep an insurance policy for your history, simply scroll down to the "Data & Privacy" section in the footer and click "Export Backup File". You can upload that file on any device using "Import Backup File" to restore your workspace instantly.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-stone-200/50 flex justify-end">
                <button
                  onClick={handleCloseHelpModal}
                  className="min-h-[48px] bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm px-8 py-3 rounded-xl transition-all cursor-pointer shadow-sm hover:shadow"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {milestoneNudge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setMilestoneNudge(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FDFBF7] border border-amber-100/20 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative space-y-6 text-center"
            >
              {/* Close Button */}
              <button
                onClick={() => setMilestoneNudge(null)}
                className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100/50 rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center space-y-3">
                <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center border border-amber-100/50 text-[#C27D38]">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-serif font-bold tracking-tight text-stone-900">
                  {milestoneNudge.title}
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  {milestoneNudge.subtitle}
                </p>
              </div>

              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/40 text-xs text-stone-500 leading-relaxed">
                Amazing job! 🎉 Because your data lives 100% privately on this device, tap below to download a quick backup copy to keep your progress history safe.
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={() => {
                    handleExportBackup();
                    setMilestoneNudge(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all cursor-pointer shadow-sm hover:shadow"
                >
                  <FileDown className="w-4 h-4 text-amber-400" />
                  Download Safekeeping Backup
                </button>
                <button
                  onClick={() => setMilestoneNudge(null)}
                  className="w-full min-h-[40px] text-stone-500 hover:text-[#C27D38] font-semibold text-xs py-2 transition-all cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

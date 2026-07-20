import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, CheckCircle2, Target, Calendar, AlertCircle, 
  BookOpen, Sliders, ArrowRight 
} from "lucide-react";
import { Blessing, Chapter, LifeDesignTracker, MSI76Log, CheckInLog } from "../types";

interface ActiveFocusCenterProps {
  activeFocusIds: number[];
  trackers: LifeDesignTracker[];
  chapters: Chapter[];
  msi76Logs: MSI76Log[];
  onToggleFocusId: (id: number) => void;
  onStartWizard: (blessing: Blessing, chapter: Chapter) => void;
  onSaveCheckIn: (
    trackerId: string, 
    rating: number, 
    status: 'minimal' | 'acceptable' | 'ideal' | 'none', 
    text: string
  ) => void;
  onSaveMultipleReflections: (
    type: 'weekly' | 'monthly', 
    notes: Record<number, string>
  ) => void;
  showRecommendationsOnly?: boolean;
  showFocusPeriodOnly?: boolean;
  onViewTracker?: (tracker: LifeDesignTracker) => void;
}

const CATEGORY_MAP = [
  { key: 'foundation', name: '1. Foundation of Association', chapterNum: 1 },
  { key: 'environmental', name: '2. Environmental & Directional Stability', chapterNum: 2 },
  { key: 'learning', name: '3. Learning & Skill', chapterNum: 3 },
  { key: 'family', name: '4. Family & Livelihood', chapterNum: 4 },
  { key: 'generosity', name: '5. Generosity & Moral Clarity', chapterNum: 5 },
  { key: 'restraint', name: '6. Restraint & Vigilance', chapterNum: 6 },
  { key: 'virtues', name: '7. Inner Virtues', chapterNum: 7 },
  { key: 'mental', name: '8. Mental Strength', chapterNum: 8 },
  { key: 'practice', name: '9. Deep Practice & Insight', chapterNum: 9 },
  { key: 'unshakable', name: '10. The Unshakable Mind', chapterNum: 10 },
] as const;

export const ActiveFocusCenter: React.FC<ActiveFocusCenterProps> = ({
  activeFocusIds,
  trackers,
  chapters,
  msi76Logs,
  onToggleFocusId,
  onStartWizard,
  onSaveCheckIn,
  onSaveMultipleReflections,
  showRecommendationsOnly = false,
  showFocusPeriodOnly = false,
  onViewTracker,
}) => {
  // Local states for quick logging
  const [quickRatings, setQuickRatings] = useState<Record<number, number>>({});
  const [quickStatus, setQuickStatus] = useState<Record<number, 'minimal' | 'acceptable' | 'ideal' | 'none'>>({});
  const [quickTexts, setQuickTexts] = useState<Record<number, string>>({});

  // Local states for Weekly/Monthly Reflection Modal
  const [showReflectionModal, setShowReflectionModal] = useState(false);
  const [reflectionType, setReflectionType] = useState<"weekly" | "monthly">("weekly");
  const [reflectionNotes, setReflectionNotes] = useState<Record<number, string>>({});

  // 1. Compute recommended categories based on MSI-76 scores
  const recommendedCategories = useMemo(() => {
    if (msi76Logs.length === 0) return [];
    
    // Sort logs to get the most recent assessment
    const sortedLogs = [...msi76Logs].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const mostRecent = sortedLogs[0];

    const categoriesWithScores = CATEGORY_MAP.map(cat => ({
      ...cat,
      score: mostRecent.scores[cat.key as keyof typeof mostRecent.scores] ?? 1.0,
      date: mostRecent.date
    }));

    // Sort by score ascending, then by category/chapter number (from 1 to 10)
    categoriesWithScores.sort((a, b) => {
      if (a.score !== b.score) {
        return a.score - b.score;
      }
      return a.chapterNum - b.chapterNum; // sequential chapter number tiebreaker
    });

    // Select only the first 2 recommended categories
    return categoriesWithScores.slice(0, 2);
  }, [msi76Logs]);

  // Helper to find all 38 blessings list in a flat array
  const flatBlessings = useMemo(() => {
    return chapters.flatMap((c) => 
      c.blessings.map((b) => ({ ...b, chapter: c }))
    );
  }, [chapters]);

  // Handle saving of quick logs
  const handleQuickLogSubmit = (blessingId: number, trackerId: string) => {
    const rating = quickRatings[blessingId] || 7;
    const status = quickStatus[blessingId] || "minimal";
    const text = quickTexts[blessingId] || "";

    onSaveCheckIn(trackerId, rating, status, text);

    // Reset fields for this blessing
    setQuickTexts(prev => ({ ...prev, [blessingId]: "" }));
    alert("Daily practice progress logged successfully!");
  };

  const handleOpenReflection = (type: "weekly" | "monthly") => {
    setReflectionType(type);
    const initialNotes: Record<number, string> = {};
    activeFocusIds.forEach(id => {
      initialNotes[id] = "";
    });
    setReflectionNotes(initialNotes);
    setShowReflectionModal(true);
  };

  const handleReflectionSubmit = () => {
    onSaveMultipleReflections(reflectionType, reflectionNotes);
    setShowReflectionModal(false);
    setReflectionNotes({});
  };

  const getActiveCycleInfo = () => {
    const now = new Date();
    // Default cycle starting July 19, 2026 as per user requirement / current metadata
    const start = new Date(2026, 6, 19); // Month is 0-indexed, so 6 is July
    const end = new Date(2026, 7, 30); // August 30, 2026

    // Calculate week of 6
    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const diffMs = now.getTime() - start.getTime();
    let weekNum = Math.ceil(diffMs / msPerWeek);
    if (weekNum < 1) weekNum = 1;
    if (weekNum > 6) weekNum = 6;

    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    const startStr = start.toLocaleDateString('en-US', options);
    const endStr = end.toLocaleDateString('en-US', options);

    return `Current Cycle: ${startStr} – ${endStr} | Week ${weekNum} of 6`;
  };

  return (
    <div className="space-y-8">
      {/* 1. Recommended Focus Areas (MSI-76 Integration) */}
      {!showFocusPeriodOnly && recommendedCategories.length > 0 && (
        <div id="recommended-focus-areas" className="bg-[#FDFBF7] border border-amber-200/50 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-serif font-bold text-stone-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C27D38]" /> Recommended Focus Areas
            </h3>
            <p className="text-xs text-stone-500">
              Based on your MSI-76 scores from {new Date(recommendedCategories[0].date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}, these categories show the highest opportunity for growth.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendedCategories.map((cat) => {
              const chapter = chapters.find(c => c.chapter === cat.chapterNum);
              const chapterBlessings = chapter?.blessings || [];
              return (
                <div key={cat.key} className="bg-white border border-stone-200/60 p-5 rounded-xl space-y-4 shadow-xs">
                  <div className="flex justify-between items-center border-b border-stone-100 pb-2">
                    <h4 className="font-serif font-bold text-stone-800 text-sm sm:text-base">
                      {cat.name}
                    </h4>
                    <span className="text-xs font-mono font-bold text-[#C27D38] bg-[#FAF6F0] px-2.5 py-0.5 rounded-md border border-[#C27D38]/20">
                      Score: {cat.score.toFixed(1)}
                    </span>
                  </div>
                  
                  <p className="text-xs text-stone-850 font-bold">
                    Choose a blessing from this category to build your Life Design Plan around:
                  </p>

                  <div className="space-y-2.5">
                    {chapterBlessings.map((b) => {
                      const isSelected = activeFocusIds.includes(b.id);
                      const hasPlan = trackers.some(t => t.blessingId === b.id);
                      return (
                        <div key={b.id} className="flex items-start gap-2.5 p-2 hover:bg-[#FAF6F0] rounded-xl transition-all">
                          <input 
                            type="checkbox"
                            id={`rec-blessing-${b.id}`}
                            checked={isSelected}
                            onChange={() => onToggleFocusId(b.id)}
                            className="mt-1 rounded border-stone-300 text-[#C27D38] focus:ring-[#C27D38] h-4 w-4 cursor-pointer"
                          />
                          <div className="flex-1 min-w-0">
                            <label htmlFor={`rec-blessing-${b.id}`} className="text-xs font-bold text-stone-800 cursor-pointer block hover:text-[#C27D38] transition-colors leading-tight">
                              {b.english}
                            </label>
                            <p className="text-[10px] text-stone-400 font-mono italic leading-none mt-0.5">
                              {b.pali}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5">
                              {hasPlan ? (
                                <span className="text-[9px] text-[#2E7D32] font-semibold bg-[#E8F5E9] px-1.5 py-0.5 rounded font-mono">
                                  Plan Designed
                                </span>
                              ) : (
                                <button
                                  onClick={() => onStartWizard(b, chapter!)}
                                  className="text-[9px] text-[#C27D38] hover:underline font-bold inline-flex items-center gap-0.5"
                                >
                                  + Design Lifestyle Plan <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Consolidated Active Life Design Tracker Workspace Card */}
      {!showRecommendationsOnly && activeFocusIds.length > 0 && (
        <div className="bg-white border border-amber-200/50 rounded-3xl p-6 shadow-sm space-y-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[4px] bg-[#C27D38]" />

          {/* Header Area */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 flex items-center gap-2.5">
                <Target className="w-6 h-6 text-[#C27D38]" /> Active Life Design Tracker
                <span className="text-xs bg-[#FAF6F0] border border-amber-100 text-[#C27D38] px-2.5 py-0.5 rounded-full font-mono font-bold">
                  {activeFocusIds.length} / 3 Active Focuses
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-stone-500">
                Systematically restructuring environments to default to wholesome habits and minimize willpower strain.
              </p>
            </div>

            {/* Reflection buttons in Header */}
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => handleOpenReflection("weekly")}
                className="text-xs bg-white hover:bg-[#FAF6F0] text-[#C27D38] border border-amber-100/40 px-3.5 py-2.5 rounded-xl font-bold shadow-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" /> Weekly Check-in
              </button>
              <button
                onClick={() => handleOpenReflection("monthly")}
                className="text-xs bg-white hover:bg-[#FAF6F0] text-stone-700 border border-stone-200 px-3.5 py-2.5 rounded-xl font-bold shadow-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" /> Monthly Check-in
              </button>
            </div>
          </div>

          {/* Metadata Timeline Bar */}
          <div className="bg-[#FAF6F0] border border-amber-100/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 text-stone-800">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
              <Calendar className="w-4 h-4 text-[#C27D38]" />
              <span>{getActiveCycleInfo()}</span>
            </div>
            <div className="text-[10px] sm:text-xs font-mono text-stone-500 bg-white px-2.5 py-1 rounded-md border border-amber-100/10">
              Book Framework Rule: "Design wins over willpower"
            </div>
          </div>

          {/* 1-3 Active Blessings Workspaces Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
            {activeFocusIds.map((id) => {
              const blessingInfo = flatBlessings.find(fb => fb.id === id);
              if (!blessingInfo) return null;

              const tracker = trackers.find(t => t.blessingId === id);

              return (
                <div 
                  key={id}
                  className="bg-stone-50/50 border border-stone-200/60 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-5 hover:border-amber-100 hover:bg-white transition-all duration-200"
                >
                  {/* Top Blessing Identity */}
                  <div className="space-y-1.5 border-b border-stone-200/50 pb-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono font-bold text-[#C27D38] bg-white border border-[#C27D38]/20 px-2.5 py-0.5 rounded-md">
                        Focus No. {id}
                      </span>
                      <button
                        onClick={() => onToggleFocusId(id)}
                        className="text-stone-400 hover:text-red-500 text-xs font-mono font-semibold transition-colors"
                        title="Remove from Active Focus"
                      >
                        Deactivate
                      </button>
                    </div>
                    <h4 className="font-serif font-bold text-stone-900 text-base line-clamp-1">
                      {blessingInfo.english}
                    </h4>
                    <p className="text-xs text-stone-400 font-mono italic truncate">
                      {blessingInfo.pali}
                    </p>
                  </div>

                  {tracker ? (
                    <div className="space-y-5 flex-1 flex flex-col justify-between">
                      {/* 1. MAI Threshold Targets */}
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block">
                          MAI Threshold Blueprints
                        </span>
                        <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                          <div className="bg-amber-50/40 border border-amber-100/40 p-2 rounded-xl" title={tracker.mai.minimal}>
                            <span className="block text-[8px] uppercase font-mono tracking-tight text-[#C27D38] font-bold">Minimal (Anchor)</span>
                            <span className="truncate block font-semibold text-stone-800 mt-0.5">{tracker.mai.minimal || "—"}</span>
                          </div>
                          <div className="bg-stone-100/50 border border-stone-200 p-2 rounded-xl" title={tracker.mai.acceptable}>
                            <span className="block text-[8px] uppercase font-mono tracking-tight text-stone-500 font-bold">Acceptable</span>
                            <span className="truncate block font-semibold text-stone-800 mt-0.5">{tracker.mai.acceptable || "—"}</span>
                          </div>
                          <div className="bg-green-50/30 border border-green-200 p-2 rounded-xl" title={tracker.mai.ideal}>
                            <span className="block text-[8px] uppercase font-mono tracking-tight text-[#2E7D32] font-bold">Ideal (Optimal)</span>
                            <span className="truncate block font-semibold text-stone-800 mt-0.5">{tracker.mai.ideal || "—"}</span>
                          </div>
                        </div>
                      </div>

                      {/* 2. Environment Restructuring Blocks & Defaults */}
                      <div className="bg-[#FDFBF7] border border-amber-100/35 rounded-xl p-3.5 space-y-2.5 text-xs">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block">
                          Environment Restructuring Defaults
                        </span>
                        {tracker.step4.environmentStructure ? (
                          <div className="space-y-2">
                            <div className="flex items-start gap-2 text-stone-700">
                              <span className="w-1.5 h-1.5 bg-[#C27D38] rounded-full shrink-0 mt-1.5" />
                              <div>
                                <span className="font-semibold text-stone-800 block text-[10px] uppercase font-mono">Physical Setup:</span>
                                <p className="text-stone-600 font-serif italic text-xs">"{tracker.step4.environmentStructure}"</p>
                              </div>
                            </div>
                            {tracker.step4.routineModification && (
                              <div className="flex items-start gap-2 text-stone-700 border-t border-amber-100/20 pt-2">
                                <span className="w-1.5 h-1.5 bg-green-600 rounded-full shrink-0 mt-1.5" />
                                <div>
                                  <span className="font-semibold text-stone-800 block text-[10px] uppercase font-mono">Routine Trigger:</span>
                                  <p className="text-stone-600 font-serif italic text-xs">"{tracker.step4.routineModification}"</p>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-[10px] text-stone-400 italic">No environment defaults structured yet.</p>
                        )}
                      </div>

                      {/* 3. Actionable Design Checklists (Micro-Checks) */}
                      <div className="space-y-2 bg-white/60 border border-stone-200/50 p-3 rounded-xl">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block">
                          Active Design Checklist
                        </span>
                        <div className="space-y-2 pt-1">
                          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-700 hover:text-stone-900">
                            <input type="checkbox" className="rounded border-stone-300 text-[#C27D38] focus:ring-[#C27D38] h-3.5 w-3.5 mt-0.5" />
                            <span>Physical setup triggers configured and active</span>
                          </label>
                          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-700 hover:text-stone-900">
                            <input type="checkbox" className="rounded border-stone-300 text-[#C27D38] focus:ring-[#C27D38] h-3.5 w-3.5 mt-0.5" />
                            <span>Conscious awareness anchor maintained</span>
                          </label>
                        </div>
                      </div>

                      {/* 4. Daily Practice Logging / Reflection Workspace */}
                      <div className="pt-3 border-t border-stone-200/60 space-y-3">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-stone-500 font-bold block">
                          Submit Daily Practice Log
                        </span>

                        {/* Rating slider */}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-stone-500">Rating:</span>
                          <input 
                            type="range"
                            min="1"
                            max="10"
                            value={quickRatings[id] || 7}
                            onChange={(e) => setQuickRatings(prev => ({ ...prev, [id]: parseInt(e.target.value) }))}
                            className="flex-1 accent-[#C27D38] h-1 bg-stone-200 rounded-lg cursor-pointer"
                          />
                          <span className="font-mono font-bold text-[#C27D38]">
                            {quickRatings[id] || 7}/10
                          </span>
                        </div>

                        {/* Status Selectors */}
                        <div className="grid grid-cols-3 gap-1 text-[10px] text-center font-bold">
                          <button
                            type="button"
                            onClick={() => setQuickStatus(prev => ({ ...prev, [id]: 'minimal' }))}
                            className={`p-1.5 rounded border transition-all ${
                              (quickStatus[id] || 'minimal') === 'minimal' 
                                ? "bg-[#FAF6F0] text-[#C27D38] border-[#C27D38]/50"
                                : "bg-white text-stone-500 border-stone-200 hover:bg-stone-50"
                            }`}
                          >
                            Minimal
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuickStatus(prev => ({ ...prev, [id]: 'acceptable' }))}
                            className={`p-1.5 rounded border transition-all ${
                              quickStatus[id] === 'acceptable'
                                ? "bg-stone-200 text-stone-850 border-stone-300"
                                : "bg-white text-stone-500 border-stone-200 hover:bg-stone-50"
                            }`}
                          >
                            Acceptable
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuickStatus(prev => ({ ...prev, [id]: 'ideal' }))}
                            className={`p-1.5 rounded border transition-all ${
                              quickStatus[id] === 'ideal'
                                ? "bg-green-50 text-[#2E7D32] border-[#2E7D32]/50"
                                : "bg-white text-stone-500 border-stone-200 hover:bg-stone-50"
                            }`}
                          >
                            Ideal
                          </button>
                        </div>

                        {/* Notes Input */}
                        <input 
                          type="text"
                          placeholder="Quick reflection, obstacles, or breakthroughs..."
                          value={quickTexts[id] || ""}
                          onChange={(e) => setQuickTexts(prev => ({ ...prev, [id]: e.target.value }))}
                          className="w-full p-2.5 text-xs border border-stone-300 rounded-xl focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] bg-white text-stone-800"
                        />

                        {/* Submit Button */}
                        <button
                          type="button"
                          onClick={() => handleQuickLogSubmit(id, tracker.id)}
                          className="w-full text-center text-xs py-2 px-4 rounded-xl bg-stone-900 text-white font-bold hover:bg-stone-800 transition-colors shadow-sm cursor-pointer"
                        >
                          Submit Daily Progress Log
                        </button>
                      </div>

                      {/* 5. Additional actions footer for this blessing */}
                      <div className="pt-3 border-t border-stone-100 flex justify-between items-center text-xs text-stone-500">
                        <button
                          onClick={() => onStartWizard(blessingInfo, blessingInfo.chapter)}
                          className="font-bold text-[#C27D38] hover:underline"
                        >
                          Revamp Design Plan
                        </button>
                        
                        <button
                          onClick={() => {
                            if (onViewTracker) {
                              onViewTracker(tracker);
                            }
                          }}
                          className="text-stone-650 font-semibold hover:text-stone-950 hover:underline inline-flex items-center gap-0.5"
                        >
                          View Blueprint & Logs <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col justify-center items-center py-8 text-center space-y-4 bg-[#FAF6F0]/45 border border-dashed border-stone-200 rounded-2xl p-5">
                      <AlertCircle className="w-8 h-8 text-[#C27D38]/60" />
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-stone-800">Plan Not Yet Designed</p>
                        <p className="text-[11px] text-stone-500 max-w-[200px] leading-relaxed">
                          No Life Design Plan designed yet. Restructure your physical and social environments to build consistency.
                        </p>
                      </div>
                      <button
                        onClick={() => onStartWizard(blessingInfo, blessingInfo.chapter)}
                        className="text-xs py-2.5 px-4 rounded-xl bg-[#C27D38] hover:bg-[#A66A2E] text-white font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Sliders className="w-3.5 h-3.5" /> Design Lifestyle Plan
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Weekly & Monthly Reflections Modal */}
      <AnimatePresence>
        {showReflectionModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowReflectionModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FDFBF7] border border-amber-100/20 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative space-y-6 max-h-[85vh] overflow-y-auto"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-[#C27D38] uppercase tracking-wider block font-bold">
                  Periodic Reflection Cycle
                </span>
                <h3 className="text-xl font-serif font-bold text-stone-900 capitalize">
                  {reflectionType} Reflection & Check-In
                </h3>
                <p className="text-xs text-stone-500">
                  Reflect deeply on how your physical, digital, and social environmental setups helped you embody these active blessings during this {reflectionType} cycle.
                </p>
              </div>

              <div className="space-y-6">
                {activeFocusIds.map(id => {
                  const blessingInfo = flatBlessings.find(fb => fb.id === id);
                  const tracker = trackers.find(t => t.blessingId === id);
                  if (!blessingInfo) return null;

                  return (
                    <div key={id} className="border-t border-stone-200/60 pt-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-serif font-bold text-stone-950 text-sm">
                            Blessing No. {id}: {blessingInfo.english}
                          </h4>
                          {tracker && (
                            <p className="text-[10px] text-stone-500 leading-normal mt-0.5">
                              <span className="font-bold">Minimal:</span> {tracker.mai.minimal || "—"} | <span className="font-bold">Acceptable:</span> {tracker.mai.acceptable || "—"} | <span className="font-bold">Ideal:</span> {tracker.mai.ideal || "—"}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider font-mono text-stone-500 block">
                          {reflectionType} Reflection Notes:
                        </label>
                        <textarea
                          placeholder={tracker ? "Reflect on your habit threshold alignment, unexpected environmental obstacles, or shifts in mindset..." : "Design a Lifestyle Plan first to unlock full reflection insights."}
                          value={reflectionNotes[id] || ""}
                          onChange={(e) => setReflectionNotes(prev => ({ ...prev, [id]: e.target.value }))}
                          rows={2}
                          disabled={!tracker}
                          className="w-full p-2.5 text-xs rounded-lg border border-stone-300 bg-white text-stone-850 focus:outline-none focus:border-[#C27D38] focus:ring-1 focus:ring-[#C27D38] disabled:opacity-50"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={handleReflectionSubmit}
                  className="flex-1 py-3 bg-stone-900 text-white hover:bg-stone-800 text-xs sm:text-sm font-bold rounded-xl cursor-pointer transition-all shadow-sm"
                >
                  Save Period Reflection Logs
                </button>
                <button
                  type="button"
                  onClick={() => setShowReflectionModal(false)}
                  className="py-3 px-5 bg-[#FAF6F0] hover:bg-amber-100/10 border border-amber-100/15 text-stone-750 text-xs sm:text-sm font-bold rounded-xl cursor-pointer transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

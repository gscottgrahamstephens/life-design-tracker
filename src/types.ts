export interface Blessing {
  id: number;
  pali: string;
  english: string;
}

export interface Chapter {
  chapter: number;
  title: string;
  blessings: Blessing[];
}

export interface TrackerStep1 {
  selfRating: number;
  currentBehaviors: string;
  currentDecisions: string;
  currentAttitudes: string;
}

export interface TrackerStep2 {
  idealVision: string;
  idealBehaviors: string;
  idealDecisions: string;
  idealAttitudes: string;
}

export interface TrackerStep3 {
  mindsetBlocks: string;
  environmentalObstacles: string;
  systemHabitObstacles: string;
}

export interface TrackerStep4 {
  environmentStructure: string;
  routineModification: string;
  decisionFilters: string;
  commitmentAdjustments: string;
}

export interface TrackerStep5 {
  checkInRoutine: string;
  reflectionCycle: 'weekly' | 'monthly';
}

export interface SmartCriteria {
  simple: boolean;
  measurable: boolean;
  accountable: boolean;
  realistic: boolean;
  timely: boolean;
  notes: string;
}

export interface MaiSpectrum {
  minimal: string;
  acceptable: string;
  ideal: string;
}

export interface CheckInLog {
  id: string;
  date: string;
  selfRating: number;
  text: string;
  status: 'minimal' | 'acceptable' | 'ideal' | 'none';
}

export interface LifeDesignTracker {
  id: string;
  blessingId: number;
  blessingEnglish: string;
  blessingPali: string;
  chapterNum: number;
  chapterTitle: string;
  createdAt: string;
  updatedAt: string;
  step1: TrackerStep1;
  step2: TrackerStep2;
  step3: TrackerStep3;
  step4: TrackerStep4;
  step5: TrackerStep5;
  smart: SmartCriteria;
  mai: MaiSpectrum;
  isCompleted: boolean;
  currentWizardStep: number; // 1 to 5
  logs: CheckInLog[];
  isActive: boolean;
}

export interface CoachMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface MSI76Log {
  id: string;
  date: string;
  scores: {
    foundation: number;
    environmental: number;
    learning: number;
    family: number;
    generosity: number;
    restraint: number;
    virtues: number;
    mental: number;
    practice: number;
    unshakable: number;
  };
}

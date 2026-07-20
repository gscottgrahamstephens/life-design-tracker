import React from 'react';
import { MSI76Log } from '../types';

interface MSI76CardProps {
  logs: MSI76Log[];
  onLogScores: () => void;
  onViewLog: (log: MSI76Log) => void;
}

export const MSI76Card: React.FC<MSI76CardProps> = ({ logs, onLogScores, onViewLog }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-amber-100/50 shadow-sm">
      <h2 className="text-xl font-serif font-bold text-stone-900 mb-2">MSI-76 Assessment</h2>
      <div className="text-sm text-stone-600 mb-4 space-y-3">
        <p>
          The Maṅgala Sutta Inventory (MSI-76) will identify how the 38 blessings of the Maṅgala Sutta show up in your daily life, relationships, choices, conduct, and inner development.
        </p>
        <p>
          After entering your scores, you will see your recommended categories to choose from, followed by an actionable checklist to build your Life Design Plan. If you prefer, you can skip the assessment entirely and manually select 1 to 3 blessings from the full list below.
        </p>
      </div>
      <div className="flex gap-4 mb-6">
        <a 
          href="https://mangalasutta.com/mangala-sutta-inventory/" 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex-1 text-center bg-[#C27D38] text-white py-2 px-4 rounded-lg font-medium hover:bg-[#A66A2E] transition-colors"
        >
          Take MSI-76 Inventory
        </a>
        <button 
          onClick={onLogScores}
          className="flex-1 bg-[#FAF6F0] text-[#C27D38] border border-[#C27D38]/30 py-2 px-4 rounded-lg font-medium hover:bg-[#F2EFE9] transition-colors"
        >
          Log My Scores
        </button>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-stone-600 mb-2">Historical Assessments</h3>
        {logs.length === 0 ? (
          <p className="text-sm text-stone-400 italic">No assessments logged yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {logs.map(log => (
              <button 
                key={log.id} 
                onClick={() => onViewLog(log)}
                className="text-sm text-stone-600 bg-stone-50 py-1.5 px-3 rounded-md hover:bg-stone-100 transition-colors"
              >
                {new Date(log.date).toLocaleDateString()}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

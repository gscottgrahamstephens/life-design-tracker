import React, { useState } from 'react';
import { MSI76Log } from '../types';
import { X } from 'lucide-react';

interface MSI76ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (log: Omit<MSI76Log, 'id'>) => void;
  initialData?: MSI76Log;
}

export const MSI76Modal: React.FC<MSI76ModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
  const [date, setDate] = useState(initialData?.date || new Date().toISOString().split('T')[0]);
  const [scores, setScores] = useState(initialData?.scores || {
    foundation: 1.0, environmental: 1.0, learning: 1.0, family: 1.0, generosity: 1.0,
    restraint: 1.0, virtues: 1.0, mental: 1.0, practice: 1.0, unshakable: 1.0
  });

  if (!isOpen) return null;

  const labels = [
    { key: 'foundation', label: '1. Foundation of Association' },
    { key: 'environmental', label: '2. Environmental & Directional Stability' },
    { key: 'learning', label: '3. Learning & Skill' },
    { key: 'family', label: '4. Family & Livelihood' },
    { key: 'generosity', label: '5. Generosity & Moral Clarity' },
    { key: 'restraint', label: '6. Restraint & Vigilance' },
    { key: 'virtues', label: '7. Inner Virtues' },
    { key: 'mental', label: '8. Mental Strength' },
    { key: 'practice', label: '9. Deep Practice & Insight' },
    { key: 'unshakable', label: '10. The Unshakable Mind' }
  ] as const;

  return (
    <div className="fixed inset-0 bg-stone-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-serif font-bold text-stone-900">
            {initialData ? 'Assessment History' : 'Log MSI-76 Scores'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-stone-100 rounded-full"><X className="w-5 h-5" /></button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Date</label>
            <input 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)}
              disabled={!!initialData}
              className="w-full p-2 border border-stone-200 rounded-lg"
            />
          </div>
          
          {labels.map(({ key, label }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-stone-700 mb-1">{label}</label>
              <input 
                type="number" 
                step="0.1" 
                min="1.0" 
                max="5.0"
                value={scores[key as keyof typeof scores]}
                onChange={(e) => setScores({ ...scores, [key]: parseFloat(e.target.value) })}
                disabled={!!initialData}
                className="w-full p-2 border border-stone-200 rounded-lg"
              />
            </div>
          ))}
        </div>

        {!initialData && (
          <div className="flex gap-3 mt-8">
            <button onClick={onClose} className="flex-1 py-2 rounded-lg border border-stone-200 font-medium">Cancel</button>
            <button onClick={() => onSave({ date, scores })} className="flex-1 py-2 rounded-lg bg-[#C27D38] text-white font-medium">Save Scores</button>
          </div>
        )}
      </div>
    </div>
  );
};

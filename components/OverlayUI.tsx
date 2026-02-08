import React from 'react';
import { motion } from 'framer-motion';
import { Dataset } from '../types';

interface OverlayUIProps {
  datasets: Dataset[];
  selectedId: string;
  onSelect: (id: string) => void;
  isRotationLocked: boolean;
  onToggleRotationLock: () => void;
  currentColor: string;
  onColorChange: (color: string) => void;
}

export const OverlayUI: React.FC<OverlayUIProps> = ({ 
  datasets, 
  selectedId, 
  onSelect,
  isRotationLocked,
  onToggleRotationLock,
  currentColor,
  onColorChange
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 z-10 font-sans">
      
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="flex justify-between items-start"
      >
        <div>
          <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
            Jelly<span style={{ color: currentColor, transition: 'color 0.3s ease' }}>Charts</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1 tracking-wide font-medium">
            Interactive Physics Visualization
          </p>
        </div>
      </motion.header>

      {/* Controls Container */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8 }}
        className="pointer-events-auto self-center flex flex-col gap-4 items-center"
      >
        {/* Dataset Selector */}
        <div className="bg-white/70 backdrop-blur-xl border border-white/40 rounded-2xl p-1.5 shadow-xl shadow-gray-200/50 flex gap-1">
          {datasets.map((ds) => (
            <button
              key={ds.id}
              onClick={() => onSelect(ds.id)}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                selectedId === ds.id
                  ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-white/50'
              }`}
            >
              {ds.name}
            </button>
          ))}
        </div>

        {/* Combined Customization Bar */}
        <div className="flex items-center gap-4 bg-white/80 backdrop-blur-xl border border-white/50 rounded-full px-5 py-2.5 shadow-lg shadow-gray-200/40">
          
          {/* Color Picker Section */}
          <div className="flex items-center gap-3">
             <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Color</span>
             <div className="relative flex items-center group cursor-pointer">
                <input 
                  type="color" 
                  value={currentColor}
                  onChange={(e) => onColorChange(e.target.value)}
                  className="absolute inset-0 opacity-0 w-8 h-8 cursor-pointer z-20"
                  aria-label="Change chart color"
                />
                <div 
                  className="w-6 h-6 rounded-full border-2 border-white shadow-sm ring-1 ring-gray-200 transition-transform duration-200 group-hover:scale-110" 
                  style={{ backgroundColor: currentColor }}
                />
             </div>
          </div>

          <div className="w-px h-4 bg-gray-300/50"></div>

          {/* View Options Section */}
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Controls</span>
            <button
              onClick={onToggleRotationLock}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                isRotationLocked 
                  ? 'bg-gray-900 text-white shadow-md' 
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {isRotationLocked ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                    <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v2a2 2 0 00-2 2v6a2 2 0 002 2h8a2 2 0 002-2v-6a2 2 0 00-2-2v-2a4 4 0 00-4-4zm-2 6V6a2 2 0 114 0v2H8z" clipRule="evenodd" />
                  </svg>
                  Locked
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                    <path d="M10 2a5 5 0 00-5 5v2a2 2 0 00-2 2v5a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7V7a3 3 0 116 0v2h2V7a5 5 0 00-5-5z" />
                  </svg>
                  Free
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Footer Info */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-6 right-8 text-xs font-medium text-gray-400"
      >
        WebGL Physics Engine • R3F
      </motion.footer>
    </div>
  );
};
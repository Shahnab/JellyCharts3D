import React, { useEffect, useState } from 'react';
import { Scene } from './components/Scene';
import { OverlayUI } from './components/OverlayUI';
import { getDatasets } from './services/dataService';
import { Dataset } from './types';

const App: React.FC = () => {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [isRotationLocked, setIsRotationLocked] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const data = await getDatasets();
      setDatasets(data);
      if (data.length > 0) {
        setSelectedDatasetId(data[0].id);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const handleColorChange = (newColor: string) => {
    setDatasets(prev => prev.map(ds => 
      ds.id === selectedDatasetId ? { ...ds, color: newColor } : ds
    ));
  };

  const currentDataset = datasets.find(d => d.id === selectedDatasetId);

  return (
    <div className="relative w-full h-screen bg-[#f5f5f7] overflow-hidden">
      {/* Loading State */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f5f5f7] z-50">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
            <p className="text-gray-500 text-sm font-medium">Loading Physics...</p>
          </div>
        </div>
      )}

      {/* 3D Scene - Always mounted to preserve WebGL context */}
      <div className="absolute inset-0 z-0">
        <Scene 
          currentDataset={currentDataset} 
          isRotationLocked={isRotationLocked}
        />
      </div>

      {/* UI Overlay */}
      <OverlayUI 
        datasets={datasets} 
        selectedId={selectedDatasetId} 
        onSelect={setSelectedDatasetId} 
        isRotationLocked={isRotationLocked}
        onToggleRotationLock={() => setIsRotationLocked(!isRotationLocked)}
        currentColor={currentDataset?.color || '#0ea5e9'}
        onColorChange={handleColorChange}
      />
    </div>
  );
};

export default App;
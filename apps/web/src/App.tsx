import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Sprout, 
  Calendar, 
  Camera, 
  BookOpen, 
  ArrowLeft, 
  Trash2, 
  X, 
  Database, 
  Image as ImageIcon,
  Heart,
  ChevronRight,
  TrendingUp,
  FileText,
  AlertCircle
} from 'lucide-react';
import { Plant, JournalEntry, PlantWithEntries } from './types';

export default function App() {
  // App navigation and view state
  const [view, setView] = useState<'dashboard' | 'plant-detail'>('dashboard');
  const [selectedPlantId, setSelectedPlantId] = useState<number | null>(null);
  
  // Data state
  const [plants, setPlants] = useState<Plant[]>([]);
  const [globalEntries, setGlobalEntries] = useState<JournalEntry[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<PlantWithEntries | null>(null);
  
  // UI states
  const [loading, setLoading] = useState(true);
  const [isAddPlantOpen, setIsAddPlantOpen] = useState(false);
  const [isAddEntryOpen, setIsAddEntryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'timeline' | 'plants'>('timeline');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Forms state: Add Plant
  const [newPlantName, setNewPlantName] = useState('');
  const [newPlantSpecies, setNewPlantSpecies] = useState('');
  const [newPlantDesc, setNewPlantDesc] = useState('');
  const [plantImageFile, setPlantImageFile] = useState<File | null>(null);
  const [plantImagePreview, setPlantImagePreview] = useState<string | null>(null);
  const fileInputRefPlant = useRef<HTMLInputElement>(null);

  // Forms state: Add Entry
  const [newEntryPlantId, setNewEntryPlantId] = useState('');
  const [newEntryNote, setNewEntryNote] = useState('');
  const [entryImageFiles, setEntryImageFiles] = useState<File[]>([]);
  const [entryImagePreviews, setEntryImagePreviews] = useState<string[]>([]);
  const fileInputRefEntry = useRef<HTMLInputElement>(null);

  // Loading indicator for submissions
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, []);

  // Fetch plant details if selectedPlantId changes
  useEffect(() => {
    if (selectedPlantId !== null) {
      fetchPlantDetails(selectedPlantId);
    }
  }, [selectedPlantId]);

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [plantsRes, entriesRes] = await Promise.all([
        fetch('/api/plants').then(res => res.json()),
        fetch('/api/journal-entries').then(res => res.json())
      ]);

      if (plantsRes.success) setPlants(plantsRes.data);
      if (entriesRes.success) setGlobalEntries(entriesRes.data);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setErrorMsg('Failed to load journal details. Please verify the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPlantDetails = async (id: number) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/plants/${id}`);
      const json = await res.json();
      if (json.success) {
        setSelectedPlant(json.data);
      } else {
        setErrorMsg(json.error || 'Failed to fetch plant details');
      }
    } catch (err: any) {
      console.error('Error fetching plant details:', err);
      setErrorMsg('Failed to connect to backend.');
    }
  };

  // Image helpers
  const handlePlantImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPlantImageFile(file);
      setPlantImagePreview(URL.createObjectURL(file));
    }
  };

  const handleEntryImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const filesArray = Array.from(files);
      setEntryImageFiles(prev => [...prev, ...filesArray]);
      
      const newPreviews = filesArray.map(file => URL.createObjectURL(file));
      setEntryImagePreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeEntryImage = (index: number) => {
    setEntryImageFiles(prev => prev.filter((_, i) => i !== index));
    setEntryImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Actions
  const handleCreatePlant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlantName.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    const formData = new FormData();
    formData.append('name', newPlantName.trim());
    formData.append('species', newPlantSpecies.trim());
    formData.append('description', newPlantDesc.trim());
    if (plantImageFile) {
      formData.append('image', plantImageFile);
    }

    try {
      const res = await fetch('/api/plants', {
        method: 'POST',
        body: formData
      });
      const json = await res.json();

      if (json.success) {
        // Reset and close
        setNewPlantName('');
        setNewPlantSpecies('');
        setNewPlantDesc('');
        setPlantImageFile(null);
        setPlantImagePreview(null);
        setIsAddPlantOpen(false);
        
        // Refresh
        await fetchData();
      } else {
        setErrorMsg(json.error || 'Failed to create plant');
      }
    } catch (err) {
      setErrorMsg('Network error while saving plant.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const pid = newEntryPlantId || (selectedPlantId ? String(selectedPlantId) : '');
    if (!pid || !newEntryNote.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    const formData = new FormData();
    formData.append('plantId', pid);
    formData.append('note', newEntryNote.trim());
    entryImageFiles.forEach(file => {
      formData.append('images', file);
    });

    try {
      const res = await fetch('/api/journal-entries', {
        method: 'POST',
        body: formData
      });
      const json = await res.json();

      if (json.success) {
        // Reset and close
        setNewEntryNote('');
        setEntryImageFiles([]);
        setEntryImagePreviews([]);
        setIsAddEntryOpen(false);
        
        // Refresh
        await fetchData();
        if (selectedPlantId !== null) {
          await fetchPlantDetails(selectedPlantId);
        }
      } else {
        setErrorMsg(json.error || 'Failed to add log entry');
      }
    } catch (err) {
      setErrorMsg('Network error while saving entry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePlant = async (id: number) => {
    if (!confirm('Are you sure you want to delete this plant and all its logs? This cannot be undone.')) {
      return;
    }
    
    try {
      const res = await fetch(`/api/plants/${id}`, {
        method: 'DELETE'
      });
      const json = await res.json();

      if (json.success) {
        setView('dashboard');
        setSelectedPlantId(null);
        setSelectedPlant(null);
        fetchData();
      } else {
        setErrorMsg(json.error || 'Failed to delete plant');
      }
    } catch (err) {
      setErrorMsg('Network error while deleting plant.');
    }
  };

  const handleDeleteEntry = async (id: number) => {
    if (!confirm('Delete this journal entry?')) return;

    try {
      const res = await fetch(`/api/journal-entries/${id}`, {
        method: 'DELETE'
      });
      const json = await res.json();

      if (json.success) {
        fetchData();
        if (selectedPlantId !== null) {
          fetchPlantDetails(selectedPlantId);
        }
      } else {
        setErrorMsg(json.error || 'Failed to delete entry');
      }
    } catch (err) {
      setErrorMsg('Network error while deleting entry.');
    }
  };

  // Navigate to plant details
  const showPlantDetails = (id: number) => {
    setSelectedPlantId(id);
    setView('plant-detail');
    window.scrollTo(0, 0);
  };

  const backToDashboard = () => {
    setView('dashboard');
    setSelectedPlantId(null);
    setSelectedPlant(null);
    fetchData();
  };

  // Format helper for relative timestamps
  const formatTime = (timeStr: string) => {
    try {
      const date = new Date(timeStr.replace(' ', 'T')); // Handle SQLite default format
      return date.toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return timeStr;
    }
  };

  return (
    <div className="min-h-screen bg-earth-50 text-stone-900 pb-16 transition-colors duration-200">
      
      {/* Header Bar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={backToDashboard}>
            <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center text-brand-700 shadow-sm shadow-brand-200/50">
              <Sprout className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight tracking-tight text-brand-800">SproutJournal</h1>
              <p className="text-xs text-stone-500 font-medium">Local-first plant care tracker</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => {
                setErrorMsg(null);
                setIsAddPlantOpen(true);
              }}
              className="p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 font-semibold text-sm transition-all flex items-center space-x-2 cursor-pointer shadow-sm shadow-brand-100/50"
            >
              <Plus className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">Add Plant</span>
            </button>
            
            <button 
              onClick={() => {
                setErrorMsg(null);
                // Preselect first plant if available
                if (plants.length > 0) {
                  setNewEntryPlantId(String(plants[0].id));
                }
                setIsAddEntryOpen(true);
              }}
              className="p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm transition-all flex items-center space-x-2 cursor-pointer shadow-md shadow-brand-700/25"
            >
              <Camera className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">New Log</span>
            </button>
          </div>
        </div>
      </header>

      {/* Global Error Banner */}
      {errorMsg && (
        <div className="max-w-4xl mx-auto px-4 mt-4">
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start space-x-3 text-red-800 shadow-sm animate-pulse">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1 text-sm font-medium">
              <p>{errorMsg}</p>
              <button 
                onClick={() => setErrorMsg(null)}
                className="mt-1.5 text-xs text-red-600 hover:text-red-800 font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        
        {loading ? (
          /* Loading Skeleton Grid */
          <div className="space-y-6">
            <div className="h-24 bg-white/70 border border-stone-200/50 rounded-2xl animate-pulse"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="col-span-2 space-y-6">
                <div className="h-64 bg-white/70 border border-stone-200/50 rounded-2xl animate-pulse"></div>
                <div className="h-64 bg-white/70 border border-stone-200/50 rounded-2xl animate-pulse"></div>
              </div>
              <div className="space-y-6">
                <div className="h-48 bg-white/70 border border-stone-200/50 rounded-2xl animate-pulse"></div>
              </div>
            </div>
          </div>
        ) : view === 'dashboard' ? (
          /* Dashboard View */
          <div className="space-y-6">
            
            {/* Quick Metrics Bar */}
            <div className="bg-gradient-to-r from-brand-800 to-brand-950 text-white rounded-2xl p-6 shadow-xl shadow-brand-950/15 relative overflow-hidden">
              <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-8 translate-y-8 select-none pointer-events-none">
                <Sprout className="w-72 h-72" />
              </div>
              <div className="relative z-10 grid grid-cols-3 gap-4 text-center sm:text-left divide-x divide-white/10 sm:divide-x-0">
                <div className="sm:pr-6">
                  <p className="text-xs text-emerald-200 font-semibold tracking-wider uppercase">My Garden</p>
                  <p className="text-2xl sm:text-3xl font-black mt-1">{plants.length}</p>
                  <p className="text-2xs text-emerald-100/70 mt-0.5">tracked species</p>
                </div>
                <div className="pl-4 sm:pl-6 sm:border-l sm:border-white/15">
                  <p className="text-xs text-emerald-200 font-semibold tracking-wider uppercase">Care Logs</p>
                  <p className="text-2xl sm:text-3xl font-black mt-1">{globalEntries.length}</p>
                  <p className="text-2xs text-emerald-100/70 mt-0.5">entries submitted</p>
                </div>
                <div className="pl-4 sm:pl-6 sm:border-l sm:border-white/15">
                  <p className="text-xs text-emerald-200 font-semibold tracking-wider uppercase">Active Growth</p>
                  <p className="text-2xl sm:text-3xl font-black mt-1 flex items-center justify-center sm:justify-start space-x-1">
                    <span>99%</span>
                    <TrendingUp className="w-4 h-4 text-emerald-300 hidden sm:inline" />
                  </p>
                  <p className="text-2xs text-emerald-100/70 mt-0.5">healthy status</p>
                </div>
              </div>
            </div>

            {/* Content Tabs (Mobile and Scannable Dashboard) */}
            <div className="flex space-x-2 border-b border-stone-200/60 pb-px">
              <button
                onClick={() => setActiveTab('timeline')}
                className={`pb-3 text-sm font-bold tracking-tight border-b-2 px-2 transition-all cursor-pointer ${
                  activeTab === 'timeline'
                    ? 'border-brand-700 text-brand-850'
                    : 'border-transparent text-stone-500 hover:text-stone-700'
                }`}
              >
                <span className="flex items-center space-x-2">
                  <BookOpen className="w-4.5 h-4.5" />
                  <span>Timeline Feed</span>
                </span>
              </button>
              <button
                onClick={() => setActiveTab('plants')}
                className={`pb-3 text-sm font-bold tracking-tight border-b-2 px-2 transition-all cursor-pointer ${
                  activeTab === 'plants'
                    ? 'border-brand-700 text-brand-850'
                    : 'border-transparent text-stone-500 hover:text-stone-700'
                }`}
              >
                <span className="flex items-center space-x-2">
                  <Sprout className="w-4.5 h-4.5" />
                  <span>My Plants ({plants.length})</span>
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              
              {/* Left Column: Feed or Plants Grid */}
              <div className="md:col-span-2 space-y-6">
                
                {activeTab === 'timeline' ? (
                  /* Timeline Feed */
                  <div className="space-y-6">
                    {globalEntries.length === 0 ? (
                      /* Empty State Feed */
                      <div className="bg-white border border-stone-200/70 rounded-2xl p-8 text-center shadow-sm">
                        <div className="w-16 h-16 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 mx-auto mb-4">
                          <BookOpen className="w-8 h-8" />
                        </div>
                        <h3 className="font-bold text-stone-800 text-lg">No journal entries yet</h3>
                        <p className="text-stone-500 text-sm mt-1 max-w-sm mx-auto">
                          Keep track of updates, watering, repotting, or growth cycles by posting a care log.
                        </p>
                        <button
                          onClick={() => {
                            if (plants.length === 0) {
                              setIsAddPlantOpen(true);
                            } else {
                              setNewEntryPlantId(String(plants[0].id));
                              setIsAddEntryOpen(true);
                            }
                          }}
                          className="mt-5 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm transition-all shadow-md shadow-brand-700/20 cursor-pointer"
                        >
                          {plants.length === 0 ? 'Create Your First Plant' : 'Write First Entry'}
                        </button>
                      </div>
                    ) : (
                      globalEntries.map(entry => (
                        <div key={entry.id} className="bg-white border border-stone-200/75 rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200">
                          
                          {/* Card Header */}
                          <div className="p-4 flex items-center justify-between border-b border-stone-100">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400 overflow-hidden shrink-0">
                                {plants.find(p => p.id === entry.plantId)?.imagePath ? (
                                  <img 
                                    src={`/${plants.find(p => p.id === entry.plantId)?.imagePath}`} 
                                    alt="plant thumbnail" 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <Sprout className="w-5 h-5 text-brand-600" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 
                                  onClick={() => showPlantDetails(entry.plantId)}
                                  className="font-bold text-sm text-stone-850 hover:text-brand-700 cursor-pointer truncate"
                                >
                                  {entry.plantName}
                                </h4>
                                <p className="text-2xs text-stone-500 truncate leading-none mt-0.5">
                                  {entry.plantSpecies || 'Unspecified species'}
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <span className="text-2xs text-stone-500 font-semibold bg-stone-100 px-2 py-1 rounded-md flex items-center space-x-1">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>{formatTime(entry.createdAt)}</span>
                              </span>
                              <button 
                                onClick={() => handleDeleteEntry(entry.id)}
                                className="p-1 text-stone-400 hover:text-red-600 transition-colors rounded-lg hover:bg-stone-50 cursor-pointer"
                                title="Delete entry"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Image Grid */}
                          {entry.images && entry.images.length > 0 && (
                            <div className={`grid gap-px border-b border-stone-100 bg-stone-100 overflow-hidden ${
                              entry.images.length === 1 ? 'grid-cols-1' : entry.images.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                            }`}>
                              {entry.images.map((img, index) => (
                                <div key={index} className="aspect-[4/3] bg-stone-50 relative group overflow-hidden">
                                  <img 
                                    src={`/${img}`} 
                                    alt={`Log photo ${index + 1}`} 
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Entry Notes */}
                          <div className="p-4 bg-stone-50/50">
                            <p className="text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">
                              {entry.note}
                            </p>
                          </div>

                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  /* Plants Feed Tab */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {plants.length === 0 ? (
                      /* Empty State Plants */
                      <div className="col-span-full bg-white border border-stone-200/70 rounded-2xl p-8 text-center shadow-sm">
                        <div className="w-16 h-16 rounded-full bg-brand-50 flex items-center justify-center text-brand-600 mx-auto mb-4">
                          <Sprout className="w-8 h-8" />
                        </div>
                        <h3 className="font-bold text-stone-800 text-lg">No plants registered yet</h3>
                        <p className="text-stone-500 text-sm mt-1 max-w-sm mx-auto">
                          Add plants in your garden to start logging progress and growth charts.
                        </p>
                        <button
                          onClick={() => setIsAddPlantOpen(true)}
                          className="mt-5 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm transition-all shadow-md shadow-brand-700/20 cursor-pointer"
                        >
                          Register Plant
                        </button>
                      </div>
                    ) : (
                      plants.map(plant => (
                        <div 
                          key={plant.id}
                          onClick={() => showPlantDetails(plant.id)}
                          className="bg-white border border-stone-200/70 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-brand-300 transition-all duration-200 flex space-x-4 cursor-pointer group"
                        >
                          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-brand-50 border border-stone-200/50 flex items-center justify-center text-brand-600 overflow-hidden shrink-0 group-hover:scale-102 transition-transform">
                            {plant.imagePath ? (
                              <img 
                                src={`/${plant.imagePath}`} 
                                alt={plant.name} 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Sprout className="w-7 h-7 text-brand-600" />
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <h4 className="font-bold text-stone-900 group-hover:text-brand-800 transition-colors truncate">
                              {plant.name}
                            </h4>
                            <p className="text-xs text-stone-500 italic font-medium truncate mt-0.5">
                              {plant.species || 'Unspecified Species'}
                            </p>
                            <p className="text-2xs text-stone-400 mt-2 truncate">
                              Added {formatTime(plant.createdAt).split(',')[0]}
                            </p>
                          </div>
                          
                          <div className="flex items-center shrink-0 text-stone-300 group-hover:text-brand-600 transition-colors">
                            <ChevronRight className="w-5 h-5" />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              
              {/* Right Column: Dashboard Sidebar */}
              <div className="space-y-6">
                
                {/* Plants Quick List Sidebar */}
                <div className="bg-white border border-stone-200/80 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4">
                    <h3 className="font-bold text-stone-850 text-sm flex items-center space-x-2">
                      <Sprout className="w-4.5 h-4.5 text-brand-700" />
                      <span>My Garden ({plants.length})</span>
                    </h3>
                  </div>
                  
                  {plants.length === 0 ? (
                    <div className="text-center py-6">
                      <p className="text-xs text-stone-400 font-medium">No plants added yet.</p>
                      <button 
                        onClick={() => setIsAddPlantOpen(true)}
                        className="text-xs text-brand-700 hover:text-brand-800 font-bold underline mt-2 cursor-pointer"
                      >
                        Create plant profile
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 no-scrollbar">
                      {plants.map(plant => (
                        <div 
                          key={plant.id}
                          onClick={() => showPlantDetails(plant.id)}
                          className="flex items-center justify-between p-2 rounded-xl hover:bg-stone-50 border border-transparent hover:border-stone-100 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-400 overflow-hidden shrink-0 border border-stone-200/50">
                              {plant.imagePath ? (
                                <img src={`/${plant.imagePath}`} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <Sprout className="w-4 h-4 text-brand-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-xs text-stone-800 group-hover:text-brand-850 truncate">{plant.name}</p>
                              <p className="text-3xs text-stone-400 truncate italic">{plant.species || 'Unspecified species'}</p>
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-stone-300 group-hover:text-stone-500 transition-colors" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Storage Info / Database Details (Premium Local-First Vibe) */}
                <div className="bg-stone-150/40 border border-stone-200/60 rounded-2xl p-5 text-stone-600">
                  <div className="flex items-center space-x-2 text-stone-800 font-bold text-xs border-b border-stone-200/50 pb-2.5 mb-3">
                    <Database className="w-4 h-4 text-stone-500" />
                    <span>Database Status</span>
                  </div>
                  <div className="space-y-2 text-2xs leading-relaxed">
                    <div className="flex justify-between">
                      <span className="font-semibold text-stone-500">Storage engine:</span>
                      <span className="font-mono text-stone-850">SQLite 3 (WAL)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-stone-500">ORM provider:</span>
                      <span className="font-mono text-stone-850">Drizzle ORM</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-stone-500">Image upload pipeline:</span>
                      <span className="font-mono text-stone-850">Multer (Local disk)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-stone-500">Persistence Target:</span>
                      <span className="font-mono text-stone-850">/data/storage</span>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>
        ) : (
          /* Plant Detail View */
          selectedPlant && (
            <div className="space-y-6">
              
              {/* Back CTA Button */}
              <button 
                onClick={backToDashboard}
                className="inline-flex items-center space-x-2 text-stone-600 hover:text-brand-850 font-bold text-xs bg-white border border-stone-200 px-3 py-2 rounded-xl transition-all hover:shadow-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </button>

              {/* Plant Banner Card */}
              <div className="bg-white border border-stone-200/80 rounded-2xl shadow-sm overflow-hidden">
                <div className="relative h-44 sm:h-56 bg-stone-100 flex items-center justify-center overflow-hidden">
                  {selectedPlant.imagePath ? (
                    <img 
                      src={`/${selectedPlant.imagePath}`} 
                      alt={selectedPlant.name} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-stone-400">
                      <Sprout className="w-16 h-16 text-brand-600/70 mx-auto" />
                      <p className="text-xs font-semibold mt-2">No Profile Image</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/70 via-stone-900/10 to-transparent"></div>
                  
                  {/* Absolute Plant Headers */}
                  <div className="absolute left-6 bottom-6 right-6 text-white flex items-end justify-between">
                    <div className="min-w-0">
                      <h2 className="text-xl sm:text-2xl font-black tracking-tight truncate leading-tight">{selectedPlant.name}</h2>
                      <p className="text-xs sm:text-sm text-emerald-250 italic font-medium truncate mt-0.5">{selectedPlant.species || 'Unspecified species'}</p>
                    </div>
                    
                    <button 
                      onClick={() => handleDeletePlant(selectedPlant.id)}
                      className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-lg transition-all shrink-0 hover:scale-105 cursor-pointer"
                      title="Delete Plant"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-stone-50/50">
                  <h4 className="text-stone-500 font-bold text-xs uppercase tracking-wider mb-2">Description & Notes</h4>
                  <p className="text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">
                    {selectedPlant.description || 'No description provided yet. Click edit to describe its light, soil, watering habits, or origin.'}
                  </p>
                  <div className="mt-4 pt-4 border-t border-stone-200/40 flex items-center justify-between text-2xs text-stone-400">
                    <span>Registered: {formatTime(selectedPlant.createdAt)}</span>
                    <span className="font-semibold text-brand-700">ID: #{selectedPlant.id}</span>
                  </div>
                </div>
              </div>

              {/* Plant specific logs stream */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-stone-850 text-sm flex items-center space-x-2">
                    <FileText className="w-4.5 h-4.5 text-brand-700" />
                    <span>Chronological logs ({selectedPlant.entries.length})</span>
                  </h3>
                  
                  <button 
                    onClick={() => {
                      setErrorMsg(null);
                      setNewEntryPlantId(String(selectedPlant.id));
                      setIsAddEntryOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs transition-all flex items-center space-x-1.5 cursor-pointer shadow-md shadow-brand-700/25"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Log</span>
                  </button>
                </div>

                {selectedPlant.entries.length === 0 ? (
                  /* Empty state for single plant */
                  <div className="bg-white border border-stone-200/60 rounded-2xl p-8 text-center text-stone-500">
                    <div className="w-12 h-12 rounded-full bg-stone-50 border border-stone-200/50 flex items-center justify-center text-stone-400 mx-auto mb-3">
                      <Camera className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold">No logs documented for this plant yet.</p>
                    <p className="text-2xs text-stone-400 mt-1 max-w-xs mx-auto">Upload progress photos, annotate soil shifts, and log watering times.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedPlant.entries.map(entry => (
                      <div key={entry.id} className="bg-white border border-stone-200/70 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                        
                        {/* Entry Header */}
                        <div className="px-5 py-3 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between text-xs text-stone-500">
                          <span className="font-semibold text-stone-600 flex items-center space-x-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{formatTime(entry.createdAt)}</span>
                          </span>
                          
                          <button 
                            onClick={() => handleDeleteEntry(entry.id)}
                            className="p-1 text-stone-400 hover:text-red-600 transition-colors rounded hover:bg-stone-100 cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Images */}
                        {entry.images && entry.images.length > 0 && (
                          <div className={`grid gap-px bg-stone-100 border-b border-stone-100 ${
                            entry.images.length === 1 ? 'grid-cols-1' : entry.images.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                          }`}>
                            {entry.images.map((img, index) => (
                              <div key={index} className="aspect-[4/3] overflow-hidden bg-stone-50 group relative">
                                <img 
                                  src={`/${img}`} 
                                  alt="" 
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Note */}
                        <div className="p-5">
                          <p className="text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">{entry.note}</p>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )
        )}
      </main>

      {/* FOOTER */}
      <footer className="max-w-4xl mx-auto px-4 mt-12 text-center text-2xs text-stone-400 border-t border-stone-200/50 pt-6 pb-12">
        <div className="flex items-center justify-center space-x-1.5 mb-2 font-semibold text-stone-400">
          <Sprout className="w-3.5 h-3.5 text-brand-600" />
          <span>SproutJournal App</span>
        </div>
        <p>Local-First Systems Architecture • Powered by Node.js, Express, SQLite, Drizzle ORM</p>
      </footer>

      {/* -------------------------------------------------------------
          MODAL: ADD PLANT
         ------------------------------------------------------------- */}
      {isAddPlantOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-stone-200 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-200">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-bold text-stone-850 text-base flex items-center space-x-2">
                <Sprout className="w-5 h-5 text-brand-700" />
                <span>Register New Plant</span>
              </h3>
              <button 
                onClick={() => setIsAddPlantOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreatePlant} className="flex-1 overflow-y-auto p-5 space-y-4">
              
              {/* Image Input Container */}
              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-2">Profile Image</label>
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 rounded-xl bg-stone-50 border-2 border-dashed border-stone-200/80 flex items-center justify-center text-stone-450 overflow-hidden shrink-0 relative group">
                    {plantImagePreview ? (
                      <img src={plantImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-6 h-6 text-stone-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <button
                      type="button"
                      onClick={() => fileInputRefPlant.current?.click()}
                      className="px-3.5 py-2 border border-stone-300 hover:border-stone-400 bg-white text-stone-700 font-semibold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                    >
                      Choose File
                    </button>
                    <p className="text-3xs text-stone-450 mt-1.5">PNG, JPG, WEBP formats up to 10MB.</p>
                  </div>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRefPlant}
                  onChange={handlePlantImageChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              {/* Text Fields */}
              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">Plant Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Fiddle Leaf Fig, Monstera" 
                  value={newPlantName}
                  onChange={e => setNewPlantName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-brand-500 focus:outline-none text-sm transition-colors bg-stone-50/30"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">Species / Variety</label>
                <input 
                  type="text" 
                  placeholder="e.g. Ficus lyrata" 
                  value={newPlantSpecies}
                  onChange={e => setNewPlantSpecies(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-brand-500 focus:outline-none text-sm transition-colors bg-stone-50/30"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">Description & Care Routine</label>
                <textarea 
                  rows={3}
                  placeholder="Annotate lighting needs, watering cycle..." 
                  value={newPlantDesc}
                  onChange={e => setNewPlantDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-brand-500 focus:outline-none text-sm transition-colors bg-stone-50/30 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end space-x-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddPlantOpen(false)}
                  className="px-4 py-2.5 border border-stone-300 text-stone-700 font-semibold text-xs rounded-xl bg-white hover:bg-stone-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2.5 bg-brand-700 hover:bg-brand-800 disabled:bg-brand-450 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-700/10 transition-all cursor-pointer flex items-center space-x-1"
                >
                  {isSubmitting ? 'Registering...' : 'Register Plant'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL: ADD JOURNAL ENTRY
         ------------------------------------------------------------- */}
      {isAddEntryOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-stone-200 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in duration-200">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-bold text-stone-850 text-base flex items-center space-x-2">
                <Camera className="w-5 h-5 text-brand-700" />
                <span>Write Journal Entry</span>
              </h3>
              <button 
                onClick={() => setIsAddEntryOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateEntry} className="flex-1 overflow-y-auto p-5 space-y-4">
              
              {/* Plant Dropdown */}
              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">Select Plant *</label>
                {selectedPlantId ? (
                  <div className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-800 text-sm font-semibold flex items-center space-x-2">
                    <Sprout className="w-4.5 h-4.5 text-brand-600" />
                    <span>{plants.find(p => p.id === selectedPlantId)?.name}</span>
                  </div>
                ) : (
                  <select 
                    required
                    value={newEntryPlantId}
                    onChange={e => setNewEntryPlantId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-brand-500 focus:outline-none text-sm transition-colors bg-stone-50/30 cursor-pointer font-medium"
                  >
                    <option value="" disabled>Select plant to update</option>
                    {plants.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Note / notes text */}
              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">Log Entry note *</label>
                <textarea 
                  required
                  rows={4}
                  placeholder="Document new leaf sprouts, watering depth, fertilizer logs, soil pH, or movement..." 
                  value={newEntryNote}
                  onChange={e => setNewEntryNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:border-brand-500 focus:outline-none text-sm transition-colors bg-stone-50/30 resize-none"
                />
              </div>

              {/* Multi image file uploads */}
              <div>
                <label className="block text-2xs font-bold text-stone-500 uppercase tracking-wider mb-2">Upload Progress Photos</label>
                
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => fileInputRefEntry.current?.click()}
                      className="px-3.5 py-2 border border-stone-300 hover:border-stone-400 bg-white text-stone-700 font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center space-x-2 cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4 text-stone-450" />
                      <span>Select Photos</span>
                    </button>
                    <span className="text-3xs text-stone-450">{entryImageFiles.length} photos selected</span>
                  </div>
                  
                  <input 
                    type="file" 
                    ref={fileInputRefEntry}
                    onChange={handleEntryImagesChange}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />

                  {/* Thumbnail List */}
                  {entryImagePreviews.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 border border-stone-150 p-2 rounded-xl bg-stone-50">
                      {entryImagePreviews.map((preview, index) => (
                        <div key={index} className="aspect-square bg-stone-200 rounded-lg overflow-hidden relative group">
                          <img src={preview} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeEntryImage(index)}
                            className="absolute inset-0 bg-red-650/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 cursor-pointer"
                            title="Remove photo"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end space-x-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddEntryOpen(false)}
                  className="px-4 py-2.5 border border-stone-300 text-stone-700 font-semibold text-xs rounded-xl bg-white hover:bg-stone-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2.5 bg-brand-700 hover:bg-brand-800 disabled:bg-brand-450 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-700/10 transition-all cursor-pointer flex items-center space-x-1"
                >
                  {isSubmitting ? 'Posting...' : 'Post Entry'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
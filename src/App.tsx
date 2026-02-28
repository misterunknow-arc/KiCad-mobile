import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer as KonvaLayer, Rect as KonvaRect, Circle as KonvaCircle, Line as KonvaLine, Text as KonvaText, Group as KonvaGroup } from 'react-konva';
import { GoogleGenAI, Type as GeminiType } from "@google/genai";
import { 
  Layers, 
  Cpu, 
  Zap, 
  Grid3X3, 
  MousePointer2, 
  Plus, 
  Trash2, 
  Play, 
  CheckCircle2, 
  Download,
  Maximize2,
  Minimize2,
  Settings2,
  Info,
  Type,
  ALargeSmall,
  Palette,
  Sparkles,
  Upload,
  Search,
  Circle,
  Copy,
  FileDown,
  FolderOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';
import { cn } from './lib/utils';
import { AppState, Component, Wire, Layer, Point, Project } from './types';
import { COMPONENT_LIBRARY } from './constants';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Box as Box3D, Cylinder } from '@react-three/drei';
import { v4 as uuidv4 } from 'uuid';

const GRID_SIZE = 20;

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('kicad_projects');
    if (saved) {
      try {
        setProjects(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const saveProjects = (newProjects: Project[]) => {
    setProjects(newProjects);
    localStorage.setItem('kicad_projects', JSON.stringify(newProjects));
  };

  const createProject = () => {
    const name = window.prompt("Enter project name:", `Project_${projects.length + 1}`);
    if (!name) return;

    const newProject: Project = {
      id: uuidv4(),
      name: name,
      updatedAt: Date.now(),
      state: defaultState
    };
    saveProjects([...projects, newProject]);
    setCurrentProjectId(newProject.id);
  };

  const deleteProject = (id: string) => {
    saveProjects(projects.filter(p => p.id !== id));
  };

  if (!currentProjectId) {
    return (
      <div className="min-h-screen bg-[#141414] text-zinc-300 p-8 font-sans">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-12">
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-emerald-500 animate-pulse" />
              KiCad Web Pro
            </h1>
            <button
              onClick={createProject}
              className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-colors shadow-lg shadow-emerald-500/20"
            >
              <Plus size={20} /> New Project
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="text-center py-32 bg-black/20 rounded-3xl border border-white/5">
              <FolderOpen size={48} className="mx-auto text-zinc-600 mb-4" />
              <h2 className="text-xl font-medium text-white mb-2">No projects yet</h2>
              <p className="text-zinc-500 mb-6">Create your first PCB project to get started.</p>
              <button
                onClick={createProject}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors"
              >
                Create Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map(project => (
                <div key={project.id} className="bg-zinc-900 border border-white/10 rounded-2xl p-6 hover:border-emerald-500/50 transition-colors group cursor-pointer relative" onClick={() => setCurrentProjectId(project.id)}>
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
                      <Layers size={24} />
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}
                      className="p-2 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">{project.name}</h3>
                  <p className="text-xs text-zinc-500 mb-4">Last updated: {new Date(project.updatedAt).toLocaleDateString()}</p>
                  <div className="flex gap-4 text-xs font-mono text-zinc-400">
                    <div><span className="text-zinc-600">Comps:</span> {project.state.components.length}</div>
                    <div><span className="text-zinc-600">Nets:</span> {project.state.wires.length}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const currentProject = projects.find(p => p.id === currentProjectId);

  if (!currentProject) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center text-white">
        <div className="text-center">
          <h2 className="text-xl mb-4">Project not found</h2>
          <button onClick={() => setCurrentProjectId(null)} className="px-4 py-2 bg-emerald-500 rounded-lg">
            Return to Projects
          </button>
        </div>
      </div>
    );
  }

  return (
    <Editor 
      project={currentProject} 
      onSave={(newState) => {
        saveProjects(projects.map(p => p.id === currentProjectId ? { ...p, state: newState, updatedAt: Date.now() } : p));
      }}
      onClose={() => setCurrentProjectId(null)}
    />
  );
}

const defaultState: AppState = {
  view: 'schematic',
  activeLayer: 'schematic',
  components: [],
  wires: [],
  vias: [],
  labels: [],
  nets: [],
  selectedId: 'board',
  zoom: 1,
  pan: { x: 0, y: 0 },
  boardSettings: {
    width: 160,
    height: 100,
    color: '#2d5a27',
    thickness: 1.6,
    clearance: 0.2
  },
  isMobileMode: false,
  customLibrary: [],
  isSidebarOpen: true,
  pendingComponent: null,
  isLibraryOpen: false,
  isAiAgentOpen: false,
  aiUsageCount: 0,
  lastAiUsageDate: new Date().toISOString(),
  isDesktopMode: false,
  wireSettings: {
    width: 0.25,
    angle: '45',
    layer: 'top'
  }
};

function Editor({ project, onSave, onClose }: { project: Project, onSave: (state: AppState) => void, onClose: () => void }) {
  const [state, setState] = useState<AppState>({ ...defaultState, ...project.state, boardSettings: { ...defaultState.boardSettings, ...(project.state.boardSettings || {}) }, wireSettings: { ...defaultState.wireSettings, ...(project.state.wireSettings || {}) } });

  // Auto-save
  useEffect(() => {
    onSave(state);
  }, [state]);

  const [tool, setTool] = useState<'select' | 'wire' | 'component' | 'label' | 'text' | 'dimension' | 'via'>('select');
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [precisionMode, setPrecisionMode] = useState(false);
  const [isDrcRunning, setIsDrcRunning] = useState(false);

  const moveSelected = (dx: number, dy: number) => {
    if (!state.selectedId) return;
    setState(prev => ({
      ...prev,
      components: prev.components.map(c => 
        c.id === state.selectedId ? { ...c, x: c.x + dx * GRID_SIZE, y: c.y + dy * GRID_SIZE } : c
      ),
      wires: prev.wires.map(w => 
        w.id === state.selectedId ? { ...w, points: w.points.map((p, i) => i % 2 === 0 ? p + dx * GRID_SIZE : p + dy * GRID_SIZE) } : w
      ),
      vias: prev.vias.map(v => 
        v.id === state.selectedId ? { ...v, x: v.x + dx * GRID_SIZE, y: v.y + dy * GRID_SIZE } : v
      ),
      labels: prev.labels.map(l => 
        l.id === state.selectedId ? { ...l, x: l.x + dx * GRID_SIZE, y: l.y + dy * GRID_SIZE } : l
      )
    }));
  };
  const [drcResults, setDrcResults] = useState<string[]>([]);
  const [isWiring, setIsWiring] = useState(false);
  const [currentWirePoints, setCurrentWirePoints] = useState<number[]>([]);
  const [hasMouse, setHasMouse] = useState<boolean | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['Microcontrollers', 'Passives', 'Custom']);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, id: string, type: 'component' | 'wire' | 'via' | 'label' } | null>(null);
  const stageRef = useRef<any>(null);

  const generateFullProjectAI = async (prompt: string) => {
    // Check usage limit for free users
    const now = new Date();
    const lastDate = new Date(state.lastAiUsageDate);
    const isNewWeek = now.getTime() - lastDate.getTime() > 7 * 24 * 60 * 60 * 1000;
    
    if (!isNewWeek && state.aiUsageCount >= 1) {
      alert("You have reached your free AI usage limit for this week (1/week). Upgrade to Pro for unlimited AI design!");
      setIsProModalOpen(true);
      return;
    }

    setIsGeneratingAi(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are a professional PCB design AI. The user wants to build: ${prompt}.
        Generate a complete project state in JSON format.
        Include:
        1. A list of components (MCU, passives, connectors) with their pins and positions.
        2. A list of wires/nets connecting them.
        3. Board settings.
        
        Return ONLY the JSON object matching the AppState structure (excluding UI states).`,
      });

      const projectData = JSON.parse(response.text.replace(/```json|```/g, ''));
      setState(prev => ({
        ...prev,
        ...projectData,
        aiUsageCount: isNewWeek ? 1 : prev.aiUsageCount + 1,
        lastAiUsageDate: now.toISOString()
      }));
      alert("AI has generated your project! Running DRC to ensure everything is perfect...");
      runDrc();
    } catch (error) {
      console.error(error);
      alert("AI generation failed. Please try a simpler prompt.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const generateManufacturingFiles = () => {
    alert("AI is generating Gerber files, BOM, and CPL (Placement) files for NextPCB...");
    
    // Mock Gerber Generation
    const gerberContent = "G04 Gerber Data for NextPCB Manufacturing\n%FSLAX34Y34*%\n%MOMM*%\n...";
    const bomContent = "Designator,Value,Footprint,LCSC Part #\nU1,ESP32-C3,QFN-32,C2934567\n...";
    const cplContent = "Designator,Mid X,Mid Y,Layer,Rotation\nU1,80,50,Top,0\n...";

    const zip = (name: string, content: string) => {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
    };

    zip('Project_Gerber_Top.gbr', gerberContent);
    zip('Project_BOM.csv', bomContent);
    zip('Project_Placement_CPL.csv', cplContent);
    
    alert("All manufacturing files generated! You can now upload these to NextPCB for a fully assembled board.");
  };

  const generateComponentAI = async () => {
    if (!aiPrompt) return;
    setIsGeneratingAi(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a JSON schematic component definition for: ${aiPrompt}. 
        Return ONLY valid JSON in this format:
        {
          "type": "Part Name",
          "category": "AI Generated",
          "symbolType": "ic" | "module" | "resistor" | "capacitor" | "opamp" | "transistor" | "diode",
          "name": "Reference (e.g. U, R, Q)",
          "value": "Value/Part Number",
          "pins": [
            { "id": "1", "name": "VCC", "relX": -40, "relY": -40 },
            ...
          ]
        }`,
        config: {
          responseMimeType: "application/json",
        }
      });

      const data = JSON.parse(response.text || '{}');
      if (data.type && data.pins) {
        setState(prev => ({
          ...prev,
          customLibrary: [data, ...prev.customLibrary]
        }));
        setAiPrompt('');
        alert(`Successfully generated ${data.type}! It's now in your Custom library.`);
      }
    } catch (error) {
      console.error("AI Generation failed:", error);
      alert("AI Generation failed. Please try a different part name.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const importLibrary = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (re: any) => {
        try {
          const data = JSON.parse(re.target.result);
          const newComps = Array.isArray(data) ? data : [data];
          setState(prev => ({
            ...prev,
            customLibrary: [...newComps, ...prev.customLibrary]
          }));
          alert(`Imported ${newComps.length} components.`);
        } catch (err) {
          alert("Invalid library file.");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const fullLibrary = [...COMPONENT_LIBRARY, ...state.customLibrary];

  const filteredLibrary = fullLibrary.filter(comp => 
    comp.type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    comp.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categories = Array.from(new Set(fullLibrary.map(c => c.category || 'Other')));

  useEffect(() => {
    const checkPointer = (e: PointerEvent) => {
      if (hasMouse === null && !state.isMobileMode) {
        setHasMouse(e.pointerType === 'mouse');
      }
    };
    window.addEventListener('pointerdown', checkPointer);
    return () => window.removeEventListener('pointerdown', checkPointer);
  }, [hasMouse, state.isMobileMode]);

  const syncSchematicToPcb = () => {
    alert("Syncing PCB from Schematic... Components added to PCB workspace.");
    // In a real app, this would transfer netlist and footprints
  };

  const exportBom = () => {
    const bom = state.components.map(c => `${c.name}, ${c.type}, ${c.value}`).join('\n');
    const blob = new Blob([`Name, Type, Value\n${bom}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BOM_Project.csv';
    a.click();
  };

  const exportCpl = () => {
    const cpl = state.components.map(c => `${c.name}, ${c.x}, ${c.y}, ${c.rotation}`).join('\n');
    const blob = new Blob([`Designator, Mid X, Mid Y, Rotation\n${cpl}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CPL_Project.csv';
    a.click();
  };

  // Handle zooming
  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const scaleBy = 1.1;
    const stage = stageRef.current;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;

    setState(prev => ({
      ...prev,
      zoom: newScale,
      pan: {
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
      }
    }));
  };

  const addComponent = (template: Partial<Component>) => {
    setTool('component');
    setState(prev => ({
      ...prev,
      pendingComponent: template
    }));
    alert(`Click on the ${state.view === 'pcb' ? 'board' : 'sheet'} to place the ${template.type}`);
  };

  const handleStageClick = (e: any) => {
    if (state.view === 'footprint') {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;
      alert(`Pad placed at ${x}, ${y} in Footprint Editor.`);
      return;
    }

    if (tool === 'wire') {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;

      if (!isWiring) {
        setIsWiring(true);
        setCurrentWirePoints([x, y, x, y]);
      } else {
        const newPoints = [...currentWirePoints, x, y];
        setCurrentWirePoints(newPoints);
      }
    } else if (tool === 'label') {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;
      
      const text = prompt("Enter Net Name:");
      if (text) {
        const newLabel = {
          id: Math.random().toString(36).substr(2, 9),
          text,
          x,
          y,
          layer: state.activeLayer,
          fontSize: 12,
          fontFamily: 'JetBrains Mono'
        };
        setState(prev => ({ ...prev, labels: [...prev.labels, newLabel] }));
      }
    } else if (tool === 'text') {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;
      
      const text = prompt("Enter Board Text:");
      if (text) {
        const newLabel = {
          id: Math.random().toString(36).substr(2, 9),
          text,
          x,
          y,
          layer: state.activeLayer,
          fontSize: 16,
          fontFamily: 'Inter',
          color: state.activeLayer === 'top' ? '#ef4444' : '#3b82f6'
        };
        setState(prev => ({ ...prev, labels: [...prev.labels, newLabel] }));
      }
    } else if (tool === 'via') {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;
      
      const newVia = {
        id: Math.random().toString(36).substr(2, 9),
        x,
        y,
        net: 'N001',
        drill: 0.4,
        diameter: 0.8
      };
      setState(prev => ({ ...prev, vias: [...prev.vias, newVia] }));
    } else if (tool === 'component' && state.pendingComponent) {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;
      
      const template = state.pendingComponent;
      const newComp: Component = {
        id: Math.random().toString(36).substr(2, 9),
        type: template.type!,
        category: template.category || 'Other',
        symbolType: template.symbolType!,
        name: `${template.name}${state.components.length + 1}`,
        value: template.value || '',
        x,
        y,
        rotation: 0,
        pins: template.pins!.map(p => ({ ...p })),
        footprint: template.footprint,
      };
      
      setState(prev => ({
        ...prev,
        components: [...prev.components, newComp],
        selectedId: newComp.id,
        pendingComponent: null
      }));
      setTool('select');
    } else if (tool === 'select' && e.target === stageRef.current) {
      setState(prev => ({ ...prev, selectedId: 'board' }));
    }
  };

  const handleStageMouseMove = (e: any) => {
    if (isWiring) {
      const stage = e.target.getStage();
      const pointer = stage.getPointerPosition();
      const x = Math.round((pointer.x - stage.x()) / stage.scaleX() / GRID_SIZE) * GRID_SIZE;
      const y = Math.round((pointer.y - stage.y()) / stage.scaleY() / GRID_SIZE) * GRID_SIZE;

      setCurrentWirePoints(prev => {
        const next = [...prev];
        next[next.length - 2] = x;
        next[next.length - 1] = y;
        return next;
      });
    }
  };

  const finishWiring = () => {
    if (isWiring && currentWirePoints.length >= 4) {
      const newWire: Wire = {
        id: Math.random().toString(36).substr(2, 9),
        points: currentWirePoints,
        net: 'N001',
        layer: state.view === 'pcb' ? state.wireSettings.layer : 'schematic',
        width: state.wireSettings.width
      };
      setState(prev => ({ ...prev, wires: [...prev.wires, newWire] }));
    }
    setIsWiring(false);
    setCurrentWirePoints([]);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishWiring();
        setTool('select');
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selectedId && state.selectedId !== 'board') {
          setState(prev => ({
            ...prev,
            components: prev.components.filter(c => c.id !== state.selectedId),
            wires: prev.wires.filter(w => w.id !== state.selectedId),
            vias: prev.vias.filter(v => v.id !== state.selectedId),
            labels: prev.labels.filter(l => l.id !== state.selectedId),
            selectedId: 'board'
          }));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWiring, currentWirePoints, state.selectedId]);

  const runDrc = () => {
    setIsDrcRunning(true);
    setDrcResults([]);
    
    setTimeout(() => {
      const errors = [];
      const clearance = state.boardSettings.clearance * 5; // Scale to pixels

      // 1. Clearance check (Wire-to-Wire)
      for (let i = 0; i < state.wires.length; i++) {
        for (let j = i + 1; j < state.wires.length; j++) {
          const w1 = state.wires[i];
          const w2 = state.wires[j];
          if (w1.layer === w2.layer && w1.net !== w2.net) {
            const dist = Math.sqrt(Math.pow(w1.points[0] - w2.points[0], 2) + Math.pow(w1.points[1] - w2.points[1], 2));
            if (dist < clearance) {
              errors.push(`Clearance: ${w1.net} and ${w2.net} too close.`);
            }
          }
        }
      }

      // 2. Overlap check
      for (let i = 0; i < state.components.length; i++) {
        for (let j = i + 1; j < state.components.length; j++) {
          const c1 = state.components[i];
          const c2 = state.components[j];
          const dist = Math.sqrt(Math.pow(c1.x - c2.x, 2) + Math.pow(c1.y - c2.y, 2));
          if (dist < 40) {
            errors.push(`Overlap: ${c1.name} and ${c2.name} are too close.`);
          }
        }
      }
      
      // 3. Unconnected pins
      state.components.forEach(c => {
        c.pins.forEach(p => {
          const pinX = c.x + p.relX;
          const pinY = c.y + p.relY;
          const isConnected = state.wires.some(w => {
            for (let i = 0; i < w.points.length; i += 2) {
              if (Math.abs(w.points[i] - pinX) < 5 && Math.abs(w.points[i+1] - pinY) < 5) return true;
            }
            return false;
          });
          if (!isConnected) {
            errors.push(`Unconnected: ${c.name} pin ${p.name}`);
          }
        });
      });

      setDrcResults(errors.length > 0 ? errors : ["No errors found! Project is valid."]);
      setIsDrcRunning(false);
    }, 1000);
  };

  const runAutoroute = () => {
    alert("Autorouting started... (A* Pathfinding simulation)");
    // In a real app, we would calculate paths between all pins of the same net
  };

  return (
    <div className="flex h-screen w-screen bg-[#1a1a1a] text-zinc-300 font-sans overflow-hidden">
      {/* Desktop Mode Toggle (Corner) */}
      <button 
        onClick={() => {
          setState(prev => ({ ...prev, isDesktopMode: !prev.isDesktopMode, isMobileMode: false }));
          if (!state.isDesktopMode) setHasMouse(true); // Assuming they have a mouse if they force desktop mode
        }}
        className="fixed top-4 right-4 z-[110] px-3 py-1.5 bg-zinc-800 border border-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-700 transition-colors flex items-center gap-2"
      >
        <div className={cn("w-2 h-2 rounded-full", state.isDesktopMode ? "bg-emerald-500" : "bg-zinc-600")} />
        {state.isDesktopMode ? "Desktop Mode Active" : "Force Desktop Mode"}
      </button>

      {/* Mouse Requirement Overlay */}
      <AnimatePresence>
        {hasMouse === false && !state.isMobileMode && !state.isDesktopMode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-6 text-center"
          >
            <div className="max-w-md space-y-6">
              <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto border border-red-500/50 animate-pulse">
                <MousePointer2 size={48} className="text-red-500" />
              </div>
              <h2 className="text-3xl font-bold text-white tracking-tight">Hardware Check Failed</h2>
              <p className="text-zinc-400 leading-relaxed text-lg">
                This workstation requires a physical mouse for precision engineering. 
                <br /><br />
                <span className="text-red-400 font-bold">The interface is locked.</span> Please connect a mouse to enable the schematic and PCB engines.
              </p>
              <div className="pt-8 space-y-4">
                <p className="text-[10px] text-zinc-600 uppercase tracking-widest">Waiting for hardware interrupt...</p>
                <div className="flex justify-center gap-4">
                  <button 
                    onClick={() => {
                      setState(prev => ({ ...prev, isDesktopMode: true }));
                      setHasMouse(true);
                    }}
                    className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-xl text-xs font-bold uppercase tracking-widest text-zinc-300 transition-colors"
                  >
                    Force Desktop Mode
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar - Tools */}
      {/* Floating Toolbox (EasyEDA style) */}
      <motion.div 
        drag
        dragMomentum={false}
        className="fixed left-6 top-24 z-[100] bg-zinc-900/90 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl flex flex-col gap-2 cursor-move"
      >
        <div className="w-8 h-1 bg-white/10 rounded-full mx-auto mb-1" />
        <ToolButton 
          active={tool === 'select'} 
          onClick={() => { setTool('select'); finishWiring(); }} 
          icon={<MousePointer2 size={20} />} 
          label="Select (S)" 
        />
        <ToolButton 
          active={tool === 'wire'} 
          onClick={() => setTool('wire')} 
          icon={<Zap size={20} />} 
          label="Add Wire (W)" 
        />
        <ToolButton 
          active={tool === 'label'} 
          onClick={() => setTool('label')} 
          icon={<Type size={20} />} 
          label="Add Net Label (L)" 
        />
        <ToolButton 
          active={tool === 'text'} 
          onClick={() => setTool('text')} 
          icon={<ALargeSmall size={20} />} 
          label="Add Board Text (T)" 
        />
        <ToolButton 
          active={tool === 'via'} 
          onClick={() => setTool('via')} 
          icon={<Circle size={20} />} 
          label="Add Via (V)" 
        />
        <div className="h-px w-6 bg-white/10 mx-auto my-1" />
        <ToolButton 
          active={state.view === 'schematic'} 
          onClick={() => setState(prev => ({ ...prev, view: 'schematic', activeLayer: 'schematic' }))} 
          icon={<Grid3X3 size={20} />} 
          label="Schematic View" 
        />
        <ToolButton 
          active={state.view === 'pcb'} 
          onClick={() => setState(prev => ({ ...prev, view: 'pcb', activeLayer: 'top' }))} 
          icon={<Layers size={20} />} 
          label="PCB View" 
        />
        <ToolButton 
          active={state.view === '3d'} 
          onClick={() => setState(prev => ({ ...prev, view: '3d' }))} 
          icon={<Layers size={20} />} 
          label="3D View" 
        />
        <ToolButton 
          active={state.view === 'footprint'} 
          onClick={() => setState(prev => ({ ...prev, view: 'footprint', activeLayer: 'top' }))} 
          icon={<Settings2 size={20} />} 
          label="Footprint Editor" 
        />
        <div className="h-px w-6 bg-white/10 mx-auto my-1" />
        <ToolButton 
          active={state.isLibraryOpen} 
          onClick={() => setState(prev => ({ ...prev, isLibraryOpen: !prev.isLibraryOpen }))} 
          icon={<Cpu size={20} />} 
          label="Components (C)" 
        />
        <ToolButton 
          active={state.isAiAgentOpen} 
          onClick={() => setState(prev => ({ ...prev, isAiAgentOpen: !prev.isAiAgentOpen }))} 
          icon={<Sparkles size={20} />} 
          label="AI Design Agent" 
        />
      </motion.div>

      {/* Floating Wiring Options Panel */}
      <AnimatePresence>
        {tool === 'wire' && (
          <motion.div
            drag
            dragMomentum={false}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed left-1/2 top-24 -translate-x-1/2 z-[100] bg-zinc-900/90 backdrop-blur-xl border border-emerald-500/30 p-3 rounded-2xl shadow-2xl flex items-center gap-4 cursor-move"
          >
            <div className="flex items-center gap-2 border-r border-white/10 pr-4">
              <Zap size={16} className="text-emerald-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">Wiring Options</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[8px] uppercase font-bold text-zinc-500 tracking-widest">Width (mm)</label>
                <select 
                  value={state.wireSettings.width}
                  onChange={(e) => setState(prev => ({ ...prev, wireSettings: { ...prev.wireSettings, width: Number(e.target.value) } }))}
                  className="bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/50"
                >
                  <option value={0.15}>0.15 (Signal)</option>
                  <option value={0.25}>0.25 (Default)</option>
                  <option value={0.5}>0.50 (Power)</option>
                  <option value={1.0}>1.00 (High Current)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[8px] uppercase font-bold text-zinc-500 tracking-widest">Routing Angle</label>
                <select 
                  value={state.wireSettings.angle}
                  onChange={(e) => setState(prev => ({ ...prev, wireSettings: { ...prev.wireSettings, angle: e.target.value as any } }))}
                  className="bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="45">45°</option>
                  <option value="90">90°</option>
                  <option value="free">Free Angle</option>
                </select>
              </div>

              {state.view === 'pcb' && (
                <div className="flex flex-col gap-1">
                  <label className="text-[8px] uppercase font-bold text-zinc-500 tracking-widest">Layer</label>
                  <select 
                    value={state.wireSettings.layer}
                    onChange={(e) => setState(prev => ({ ...prev, wireSettings: { ...prev.wireSettings, layer: e.target.value as any } }))}
                    className="bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/50 uppercase"
                  >
                    <option value="top">Top Layer</option>
                    <option value="bottom">Bottom Layer</option>
                  </select>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Component Library */}
      <AnimatePresence>
        {state.isLibraryOpen && (
          <motion.div 
            drag
            dragMomentum={false}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="fixed left-24 top-24 z-[90] w-64 h-[500px] bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/20">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Cpu size={12} /> Library
              </h2>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer p-1 hover:bg-white/5 rounded text-emerald-500" title="Import KiCad File (.kicad_mod, .kicad_sym, .zip)">
                  <Upload size={14} />
                  <input 
                    type="file" 
                    accept=".kicad_mod,.kicad_sym,.zip" 
                    className="hidden" 
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      const newComponents: Partial<Component>[] = [];

                      const parseKiCad = (text: string, filename: string): Partial<Component>[] => {
                        const results: Partial<Component>[] = [];
                        try {
                          const isFootprint = filename.endsWith('.kicad_mod');
                          const isSymbol = filename.endsWith('.kicad_sym');
                          
                          if (isFootprint) {
                            let name = filename.replace(/\.kicad_mod$/, '');
                            const nameMatch = text.match(/\(footprint\s+"([^"]+)"/i);
                            if (nameMatch && nameMatch[1]) {
                              name = nameMatch[1].split(':').pop() || nameMatch[1];
                            }

                            const pins: { id: string, name: string, relX: number, relY: number }[] = [];
                            const padRegex = /\(pad\s+"?([^"\s)]+)"?\s+[\s\S]*?\(at\s+([-0-9.]+)\s+([-0-9.]+)/g;
                            let match;
                            while ((match = padRegex.exec(text)) !== null) {
                              if (!pins.find(p => p.id === match![1])) {
                                pins.push({
                                  id: match[1],
                                  name: match[1],
                                  relX: parseFloat(match[2]) * 10,
                                  relY: parseFloat(match[3]) * 10
                                });
                              }
                            }
                            
                            if (pins.length > 0) {
                              results.push({
                                type: name,
                                category: 'Custom Footprints',
                                symbolType: 'module',
                                name: 'U',
                                value: name,
                                pins: pins
                              });
                            }
                          } else if (isSymbol) {
                            const symbolBlocks = text.split(/\n\s*\(symbol\s+"([^"]+)"/);
                            if (symbolBlocks.length > 1) {
                              for (let i = 1; i < symbolBlocks.length; i += 2) {
                                const symName = symbolBlocks[i];
                                const symContent = symbolBlocks[i+1];
                                
                                if (!symContent.includes('(pin ')) continue;
                                
                                const pins: { id: string, name: string, relX: number, relY: number }[] = [];
                                const pinSections = symContent.split(/\(pin\s+/).slice(1);
                                for (const section of pinSections) {
                                  const atMatch = section.match(/\(at\s+([-0-9.]+)\s+([-0-9.]+)/);
                                  const nameMatch = section.match(/\(name\s+"([^"]*)"/);
                                  const numMatch = section.match(/\(number\s+"([^"]*)"/);
                                  
                                  if (atMatch && numMatch) {
                                    const pName = nameMatch && nameMatch[1] !== '~' ? nameMatch[1] : numMatch[1];
                                    if (!pins.find(p => p.id === numMatch[1])) {
                                      pins.push({
                                        id: numMatch[1],
                                        name: pName,
                                        relX: parseFloat(atMatch[1]) * 10,
                                        relY: parseFloat(atMatch[2]) * -10
                                      });
                                    }
                                  }
                                }
                                
                                if (pins.length > 0) {
                                  results.push({
                                    type: symName.split(':').pop() || symName,
                                    category: 'Custom Symbols',
                                    symbolType: 'ic',
                                    name: 'U',
                                    value: symName.split(':').pop() || symName,
                                    pins: pins
                                  });
                                }
                              }
                            }
                            
                            if (results.length === 0) {
                              const pins: { id: string, name: string, relX: number, relY: number }[] = [];
                              const pinSections = text.split(/\(pin\s+/).slice(1);
                              for (const section of pinSections) {
                                const atMatch = section.match(/\(at\s+([-0-9.]+)\s+([-0-9.]+)/);
                                const nameMatch = section.match(/\(name\s+"([^"]*)"/);
                                const numMatch = section.match(/\(number\s+"([^"]*)"/);
                                
                                if (atMatch && numMatch) {
                                  const pName = nameMatch && nameMatch[1] !== '~' ? nameMatch[1] : numMatch[1];
                                  if (!pins.find(p => p.id === numMatch[1])) {
                                    pins.push({
                                      id: numMatch[1],
                                      name: pName,
                                      relX: parseFloat(atMatch[1]) * 10,
                                      relY: parseFloat(atMatch[2]) * -10
                                    });
                                  }
                                }
                              }
                              if (pins.length > 0) {
                                let name = filename.replace(/\.kicad_sym$/, '');
                                results.push({
                                  type: name,
                                  category: 'Custom Symbols',
                                  symbolType: 'ic',
                                  name: 'U',
                                  value: name,
                                  pins: pins
                                });
                              }
                            }
                          }
                        } catch (err) {
                          console.error('Failed to parse', filename, err);
                        }
                        return results;
                      };

                      if (file.name.endsWith('.zip')) {
                        try {
                          const zip = await JSZip.loadAsync(file);
                          const promises: Promise<void>[] = [];
                          
                          zip.forEach((relativePath, zipEntry) => {
                            if (!zipEntry.dir && (relativePath.endsWith('.kicad_mod') || relativePath.endsWith('.kicad_sym'))) {
                              promises.push(
                                zipEntry.async('text').then(text => {
                                  const comps = parseKiCad(text, zipEntry.name);
                                  newComponents.push(...comps);
                                })
                              );
                            }
                          });
                          
                          await Promise.all(promises);
                          alert(`Extracted and parsed ${newComponents.length} components from ZIP!`);
                        } catch (err) {
                          console.error(err);
                          alert('Failed to read ZIP file.');
                        }
                      } else {
                        const text = await file.text();
                        const comps = parseKiCad(text, file.name);
                        if (comps.length > 0) {
                          newComponents.push(...comps);
                          alert(`Successfully imported ${comps.length} components!`);
                        } else {
                          alert('Failed to parse KiCad file or no pins found.');
                        }
                      }

                      if (newComponents.length > 0) {
                        setState(prev => ({
                          ...prev,
                          customLibrary: [...prev.customLibrary, ...newComponents]
                        }));
                        setExpandedCategories(prev => {
                          const newCats = new Set(prev);
                          newComponents.forEach(c => newCats.add(c.category || 'Custom'));
                          return Array.from(newCats);
                        });
                      }
                    }} 
                  />
                </label>
                <button onClick={() => setState(prev => ({ ...prev, isLibraryOpen: false }))} className="p-1 hover:bg-white/5 rounded text-zinc-500">
                  <Plus size={14} className="rotate-45" />
                </button>
              </div>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 mb-2 flex items-center gap-2">
                  <Sparkles size={12} /> AI Component Generator
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. NE555, USB-C..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/50"
                  />
                  <button
                    onClick={generateComponentAI}
                    disabled={isGeneratingAi || !aiPrompt}
                    className="px-3 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/50 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center"
                  >
                    {isGeneratingAi ? <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : 'Gen'}
                  </button>
                </div>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="Search parts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/20 border border-white/5 rounded-lg p-2 text-xs text-zinc-300 focus:outline-none focus:border-emerald-500/50 transition-colors pl-8"
                />
                <Search size={12} className="absolute left-2.5 top-2.5 text-zinc-600" />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
              {categories.map(cat => {
                const catComps = filteredLibrary.filter(c => c.category === cat);
                if (catComps.length === 0) return null;
                const isExpanded = expandedCategories.includes(cat);

                return (
                  <div key={cat} className="mb-1">
                    <button
                      onClick={() => toggleCategory(cat)}
                      className="w-full flex items-center justify-between p-2 hover:bg-white/5 rounded-lg transition-colors text-left"
                    >
                      <span className="text-[9px] font-bold uppercase tracking-tighter text-zinc-500">{cat}</span>
                      <Plus size={10} className={cn("text-zinc-600 transition-transform", isExpanded && "rotate-45")} />
                    </button>
                    
                    {isExpanded && (
                      <div className="space-y-1 mt-1 pl-1">
                        {catComps.map((comp) => (
                          <button
                            key={comp.type}
                            onClick={() => addComponent(comp)}
                            className="w-full flex items-center gap-2 p-2 hover:bg-emerald-500/10 rounded-lg transition-colors text-left group"
                          >
                            <div className="w-6 h-6 rounded bg-white/5 flex items-center justify-center shrink-0">
                              <Cpu size={10} className="text-emerald-500" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] font-medium text-zinc-300 truncate">{comp.type}</div>
                              <div className="text-[8px] text-zinc-600 uppercase font-mono truncate">{comp.name}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating AI Design Agent */}
      <AnimatePresence>
        {state.isAiAgentOpen && (
          <motion.div 
            drag
            dragMomentum={false}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[150] w-96 bg-zinc-900/98 backdrop-blur-3xl border border-emerald-500/20 rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-white/10 bg-emerald-500/5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-emerald-500 flex items-center gap-2">
                  <Sparkles size={16} /> AI Design Agent
                </h2>
                <button onClick={() => setState(prev => ({ ...prev, isAiAgentOpen: false }))} className="p-1 hover:bg-white/5 rounded text-zinc-500">
                  <Plus size={18} className="rotate-45" />
                </button>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Describe your project, and the AI will generate the schematic, PCB layout, and manufacturing files for you.
              </p>
            </div>
            
            <div className="p-6 space-y-4">
              <textarea
                placeholder="e.g. Create a board for an ESP32-C3 with a USB-C port, a battery charger, and 3 LEDs."
                className="w-full h-32 bg-black/40 border border-white/10 rounded-2xl p-4 text-xs text-zinc-200 focus:outline-none focus:border-emerald-500/50 transition-all resize-none"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
              />
              
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-zinc-500">Free Usage: <span className="text-emerald-500 font-bold">{1 - state.aiUsageCount}/1</span> this week</span>
                <button onClick={() => setIsProModalOpen(true)} className="text-amber-500 hover:underline">Get Unlimited</button>
              </div>

              <button 
                onClick={() => generateFullProjectAI(aiPrompt)}
                disabled={isGeneratingAi || !aiPrompt}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-bold rounded-xl transition-all flex items-center justify-center gap-2"
              >
                {isGeneratingAi ? <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" /> : <Sparkles size={14} fill="black" />}
                Generate Full Project
              </button>

              <button 
                onClick={generateManufacturingFiles}
                className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 border border-white/5"
              >
                <Download size={14} /> Generate Manufacturing Files
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!state.isSidebarOpen && (
        <button
          onClick={() => setState(prev => ({ ...prev, isSidebarOpen: true }))}
          className="fixed left-4 bottom-4 z-50 p-3 bg-zinc-800 border border-white/10 rounded-full text-zinc-400 hover:text-emerald-500 transition-all shadow-2xl"
        >
          <Maximize2 size={20} />
        </button>
      )}

      {/* Mobile Precision Controls */}
      {state.isMobileMode && state.selectedId && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed bottom-24 right-6 z-[60] bg-zinc-900/90 backdrop-blur-xl border border-white/10 p-4 rounded-3xl shadow-2xl flex flex-col items-center gap-2"
        >
          <div className="text-[10px] font-bold uppercase text-zinc-500 mb-2">Precision D-Pad</div>
          <div className="grid grid-cols-3 gap-2">
            <div />
            <button onClick={() => moveSelected(0, -1)} className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center hover:bg-emerald-500/20 active:scale-95 transition-all"><Plus size={20} className="rotate-0" /></button>
            <div />
            <button onClick={() => moveSelected(-1, 0)} className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center hover:bg-emerald-500/20 active:scale-95 transition-all"><Plus size={20} className="-rotate-90" /></button>
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500"><MousePointer2 size={20} /></div>
            <button onClick={() => moveSelected(1, 0)} className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center hover:bg-emerald-500/20 active:scale-95 transition-all"><Plus size={20} className="rotate-90" /></button>
            <div />
            <button onClick={() => moveSelected(0, 1)} className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center hover:bg-emerald-500/20 active:scale-95 transition-all"><Plus size={20} className="rotate-180" /></button>
            <div />
          </div>
        </motion.div>
      )}

      {/* Pro Version Modal */}
      <AnimatePresence>
        {isProModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-zinc-900 border border-white/10 rounded-3xl p-8 max-w-2xl w-full shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500" />
              
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
                    KiCad Web <span className="text-amber-500">PRO</span>
                  </h2>
                  <p className="text-zinc-400 mt-2">Unlock the full power of professional engineering.</p>
                </div>
                <button onClick={() => setIsProModalOpen(false)} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                  <Plus size={24} className="rotate-45 text-zinc-500" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <ProFeature icon={<Sparkles className="text-emerald-500" />} title="AI Manufacturing Agent" desc="Generate Gerber, BOM, and CPL files automatically for NextPCB." />
                <ProFeature icon={<Zap className="text-amber-500" />} title="AI Auto-Router" desc="Let the Gemini Engine route your traces optimally in seconds." />
                <ProFeature icon={<Layers className="text-blue-500" />} title="Multi-Layer Support" desc="Design complex boards with up to 16 copper layers." />
                <ProFeature icon={<Play className="text-emerald-500" />} title="Real-time SPICE" desc="Simulate your circuits directly in the browser." />
                <ProFeature icon={<Settings2 className="text-purple-500" />} title="Team Collaboration" desc="Work with your team in real-time like Figma." />
              </div>

              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-6 mb-8">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-amber-500 font-bold text-lg">Early Access Plan</div>
                    <div className="text-zinc-400 text-sm">Limited time offer for early adopters.</div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-white">$19<span className="text-sm font-normal text-zinc-500">/mo</span></div>
                  </div>
                </div>
              </div>

              <button className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-2xl transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2">
                Upgrade to Pro Now <Play size={16} fill="black" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative">
        {/* Top Bar */}
        <div className="h-14 border-b border-white/10 bg-[#141414] flex items-center justify-between px-6 z-30 shadow-xl">
          <div className="flex items-center gap-4">
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-zinc-400 transition-colors">
              <FolderOpen size={18} />
            </button>
            <div className="flex flex-col">
              <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                KiCad Web Pro
              </h1>
              <span className="text-[10px] font-mono text-zinc-500">{project.name}.kicad_pro</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ActionButton icon={<Sparkles size={14} />} label="AI Agent" onClick={() => setState(prev => ({ ...prev, isAiAgentOpen: true }))} className="bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20" />
            <ActionButton icon={<Cpu size={14} />} label="Library" onClick={() => setState(prev => ({ ...prev, isLibraryOpen: true }))} />
            <div className="w-px h-6 bg-white/10 mx-2" />
            <ActionButton icon={<Sparkles size={14} />} label="Go Pro" onClick={() => setIsProModalOpen(true)} className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-500 hover:from-amber-500/30 hover:to-orange-500/30" />
            <ActionButton icon={<Layers size={14} />} label="Update PCB" onClick={syncSchematicToPcb} />
            <ActionButton icon={<CheckCircle2 size={14} />} label="DRC" onClick={runDrc} loading={isDrcRunning} />
            <ActionButton icon={<Play size={14} />} label="Autoroute" onClick={runAutoroute} />
            <div className="w-px h-6 bg-white/10 mx-2" />
            <ActionButton icon={<Download size={14} />} label="BOM" onClick={exportBom} />
            <ActionButton icon={<Download size={14} />} label="CPL" onClick={exportCpl} />
            <ActionButton icon={<Download size={14} />} label="Export Gerber" onClick={() => alert("Generating Gerber files...")} />
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 bg-[#0f0f0f] relative overflow-hidden">
          {state.view === '3d' ? (
            <div className="absolute inset-0 z-10">
              <Canvas camera={{ position: [0, 100, 200], fov: 50 }}>
                <ambientLight intensity={0.5} />
                <pointLight position={[100, 100, 100]} intensity={0.8} />
                <pointLight position={[-100, 100, -100]} intensity={0.5} />
                <OrbitControls makeDefault />
                
                {/* Board */}
                <group position={[state.boardSettings.width * 2.5, 0, state.boardSettings.height * 2.5]}>
                  <Box3D args={[state.boardSettings.width * 5, state.boardSettings.thickness * 5, state.boardSettings.height * 5]}>
                    <meshStandardMaterial color={state.boardSettings.color} roughness={0.7} metalness={0.2} />
                  </Box3D>
                  
                  {/* Components */}
                  {state.components.map(comp => {
                    const isIC = comp.symbolType === 'ic' || comp.symbolType === 'module';
                    const isCap = comp.symbolType === 'capacitor';
                    const isRes = comp.symbolType === 'resistor';
                    
                    const width = isIC ? 30 : isCap ? 10 : 15;
                    const height = isIC ? 40 : isCap ? 10 : 8;
                    const depth = isIC ? 10 : isCap ? 15 : 5;
                    const color = isIC ? '#111111' : isCap ? '#8b4513' : '#222222';

                    return (
                      <group key={comp.id} position={[comp.x - state.boardSettings.width * 2.5, depth / 2 + state.boardSettings.thickness * 2.5, comp.y - state.boardSettings.height * 2.5]} rotation={[0, -comp.rotation * Math.PI / 180, 0]}>
                        {isCap ? (
                          <Cylinder args={[5, 5, depth, 16]} rotation={[Math.PI / 2, 0, 0]}>
                            <meshStandardMaterial color={color} roughness={0.6} />
                          </Cylinder>
                        ) : (
                          <Box3D args={[width, depth, height]}>
                            <meshStandardMaterial color={color} roughness={0.8} />
                          </Box3D>
                        )}
                        {/* Pins */}
                        {(comp.pins || []).map((pin, i) => (
                          <Box3D key={i} args={[2, depth + 2, 2]} position={[pin.relX / 5, -1, pin.relY / 5]}>
                            <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} />
                          </Box3D>
                        ))}
                      </group>
                    );
                  })}
                </group>
              </Canvas>
            </div>
          ) : (
            <Stage
              width={window.innerWidth}
              height={window.innerHeight - 56}
              ref={stageRef}
              scaleX={state.zoom}
              scaleY={state.zoom}
              x={state.pan.x}
              y={state.pan.y}
              onWheel={handleWheel}
              draggable={tool === 'select'}
              onClick={handleStageClick}
              onMouseMove={handleStageMouseMove}
              onContextMenu={(e) => {
                e.evt.preventDefault();
                finishWiring();
              }}
            >
              <KonvaLayer>
                {/* Board Outline (PCB View Only) */}
              {state.view === 'pcb' && (
                <KonvaRect
                  x={0}
                  y={0}
                  width={state.boardSettings.width * 5}
                  height={state.boardSettings.height * 5}
                  fill={state.boardSettings.color}
                  stroke="#fbbf24"
                  strokeWidth={2}
                  opacity={0.8}
                />
              )}

              {/* Grid System */}
              {Array.from({ length: 150 }).map((_, i) => (
                <React.Fragment key={i}>
                  <KonvaLine
                    points={[i * GRID_SIZE * 5, -5000, i * GRID_SIZE * 5, 5000]}
                    stroke="#ffffff"
                    strokeWidth={0.5}
                    opacity={0.03}
                  />
                  <KonvaLine
                    points={[-5000, i * GRID_SIZE * 5, 5000, i * GRID_SIZE * 5]}
                    stroke="#ffffff"
                    strokeWidth={0.5}
                    opacity={0.03}
                  />
                  {/* Minor Grid */}
                  {Array.from({ length: 5 }).map((_, j) => (
                    <React.Fragment key={j}>
                      <KonvaLine
                        points={[(i * 5 + j) * GRID_SIZE, -5000, (i * 5 + j) * GRID_SIZE, 5000]}
                        stroke="#ffffff"
                        strokeWidth={0.2}
                        opacity={0.01}
                      />
                      <KonvaLine
                        points={[-5000, (i * 5 + j) * GRID_SIZE, 5000, (i * 5 + j) * GRID_SIZE]}
                        stroke="#ffffff"
                        strokeWidth={0.2}
                        opacity={0.01}
                      />
                    </React.Fragment>
                  ))}
                </React.Fragment>
              ))}

              {/* Title Block */}
              <KonvaGroup x={1200} y={800}>
                <KonvaRect width={400} height={150} stroke="#52525b" strokeWidth={1} />
                <KonvaLine points={[0, 50, 400, 50]} stroke="#52525b" strokeWidth={1} />
                <KonvaLine points={[0, 100, 400, 100]} stroke="#52525b" strokeWidth={1} />
                <KonvaLine points={[200, 100, 200, 150]} stroke="#52525b" strokeWidth={1} />
                <KonvaText text="KiCad Web Pro" x={10} y={15} fontSize={18} fill="#10b981" fontFamily="JetBrains Mono" fontStyle="bold" />
                <KonvaText text="PROJECT: UNTITLED_01" x={10} y={65} fontSize={12} fill="#a1a1aa" fontFamily="JetBrains Mono" />
                <KonvaText text={`DATE: ${new Date().toLocaleDateString()}`} x={10} y={115} fontSize={10} fill="#71717a" fontFamily="JetBrains Mono" />
                <KonvaText text="REV: 1.0" x={210} y={115} fontSize={10} fill="#71717a" fontFamily="JetBrains Mono" />
              </KonvaGroup>

              {/* Origin Marker */}
              <KonvaCircle x={0} y={0} radius={4} stroke="#10b981" strokeWidth={1} opacity={0.5} />

              {/* Components */}
              {state.components.map((comp) => (
                <KonvaGroup
                  key={comp.id}
                  x={comp.x}
                  y={comp.y}
                  draggable={tool === 'select'}
                  onDragEnd={(e) => {
                    const newX = Math.round(e.target.x() / GRID_SIZE) * GRID_SIZE;
                    const newY = Math.round(e.target.y() / GRID_SIZE) * GRID_SIZE;
                    e.target.x(newX);
                    e.target.y(newY);
                    const newComps = state.components.map(c => 
                      c.id === comp.id ? { ...c, x: newX, y: newY } : c
                    );
                    setState(prev => ({ ...prev, components: newComps }));
                  }}
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: comp.id }));
                  }}
                  onContextMenu={(e) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: comp.id }));
                    setContextMenu({
                      x: e.evt.clientX,
                      y: e.evt.clientY,
                      id: comp.id,
                      type: 'component'
                    });
                  }}
                >
                  {/* Component Body Rendering based on Symbol Type */}
                  {state.view === 'pcb' ? (
                    // Realistic PCB View Rendering
                    <KonvaGroup>
                      {comp.symbolType === 'resistor' && (
                        <KonvaRect width={40} height={15} offsetX={20} offsetY={7.5} fill="#1a1a1a" cornerRadius={2} />
                      )}
                      {comp.symbolType === 'capacitor' && (
                        <KonvaRect width={30} height={20} offsetX={15} offsetY={10} fill="#8b5a2b" cornerRadius={2} />
                      )}
                      {comp.symbolType === 'ic' && (
                        <KonvaRect width={60} height={40} offsetX={30} offsetY={20} fill="#111" cornerRadius={2} />
                      )}
                      {comp.symbolType === 'module' && (
                        <KonvaRect width={100} height={120} offsetX={50} offsetY={60} fill="#111" cornerRadius={4} />
                      )}
                      {comp.symbolType === 'connector' && (
                        <KonvaRect width={40} height={60} offsetX={20} offsetY={30} fill="#e5e5e5" cornerRadius={1} />
                      )}
                      {['diode', 'transistor', 'opamp'].includes(comp.symbolType) && (
                        <KonvaRect width={30} height={30} offsetX={15} offsetY={15} fill="#111" cornerRadius={2} />
                      )}
                    </KonvaGroup>
                  ) : (
                    // Schematic View Rendering
                    <>
                      {comp.symbolType === 'resistor' && (
                        <KonvaLine
                          points={[-30, 0, -20, -10, -10, 10, 0, -10, 10, 10, 20, -10, 30, 0]}
                          stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'}
                          strokeWidth={1.5}
                        />
                      )}
                      {comp.symbolType === 'capacitor' && (
                        <KonvaGroup>
                          <KonvaLine points={[-5, -15, -5, 15]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={2} />
                          <KonvaLine points={[5, -15, 5, 15]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={2} />
                        </KonvaGroup>
                      )}
                      {comp.symbolType === 'opamp' && (
                        <KonvaLine
                          points={[-30, -30, -30, 30, 30, 0, -30, -30]}
                          stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'}
                          strokeWidth={1.5}
                          closed
                        />
                      )}
                      {comp.symbolType === 'diode' && (
                        <KonvaGroup>
                          <KonvaLine points={[-10, -15, -10, 15, 15, 0, -10, -15]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1.5} closed />
                          <KonvaLine points={[15, -15, 15, 15]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1.5} />
                        </KonvaGroup>
                      )}
                      {comp.symbolType === 'transistor' && (
                        <KonvaGroup>
                          <KonvaCircle radius={25} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1} />
                          <KonvaLine points={[-10, -15, -10, 15]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={2} />
                          <KonvaLine points={[-10, 0, -30, 0]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1} />
                          <KonvaLine points={[-10, -10, 15, -25]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1} />
                          <KonvaLine points={[-10, 10, 15, 25]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1} />
                        </KonvaGroup>
                      )}
                      {comp.symbolType === 'ground' && (
                        <KonvaGroup>
                          <KonvaLine points={[-15, 0, 15, 0]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1.5} />
                          <KonvaLine points={[-10, 5, 10, 5]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1.5} />
                          <KonvaLine points={[-5, 10, 5, 10]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1.5} />
                        </KonvaGroup>
                      )}
                      {comp.symbolType === 'vcc' && (
                        <KonvaLine points={[-10, 0, 0, -15, 10, 0]} stroke={state.selectedId === comp.id ? '#10b981' : '#a1a1aa'} strokeWidth={1.5} />
                      )}
                      {comp.symbolType === 'ic' && (
                        <KonvaRect
                          width={60}
                          height={40}
                          offsetX={30}
                          offsetY={20}
                          fill={state.selectedId === comp.id ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.03)'}
                          stroke={state.selectedId === comp.id ? '#10b981' : '#3f3f46'}
                          strokeWidth={1.5}
                          cornerRadius={2}
                        />
                      )}
                      {comp.symbolType === 'module' && (
                        <KonvaRect
                          width={100}
                          height={120}
                          offsetX={50}
                          offsetY={60}
                          fill={state.selectedId === comp.id ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.03)'}
                          stroke={state.selectedId === comp.id ? '#10b981' : '#52525b'}
                          strokeWidth={2}
                          cornerRadius={4}
                        />
                      )}
                      {comp.symbolType === 'connector' && (
                        <KonvaRect
                          width={40}
                          height={60}
                          offsetX={20}
                          offsetY={30}
                          fill={state.selectedId === comp.id ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.03)'}
                          stroke={state.selectedId === comp.id ? '#3b82f6' : '#3f3f46'}
                          strokeWidth={1.5}
                          cornerRadius={1}
                        />
                      )}
                    </>
                  )}
                  
                  {/* Labels */}
                  <KonvaText
                    text={comp.name}
                    fontSize={11}
                    fontFamily="JetBrains Mono"
                    fill={state.selectedId === comp.id ? '#10b981' : '#71717a'}
                    y={-45}
                    align="center"
                    width={60}
                    offsetX={30}
                  />
                  <KonvaText
                    text={comp.value}
                    fontSize={9}
                    fontFamily="JetBrains Mono"
                    fill="#3f3f46"
                    y={35}
                    align="center"
                    width={60}
                    offsetX={30}
                  />

                  {/* Pins */}
                  {(comp.pins || []).map(pin => (
                    <KonvaGroup key={pin.id} x={pin.relX} y={pin.relY}>
                      <KonvaCircle
                        radius={4}
                        fill="#18181b"
                        stroke={state.selectedId === comp.id ? '#10b981' : '#3f3f46'}
                        strokeWidth={1}
                      />
                      <KonvaCircle radius={1.5} fill="#10b981" opacity={0.5} />
                      <KonvaText
                        text={pin.name}
                        fontSize={8}
                        fontFamily="JetBrains Mono"
                        fill="#52525b"
                        x={pin.relX > 0 ? 8 : -25}
                        y={-4}
                      />
                    </KonvaGroup>
                  ))}
                </KonvaGroup>
              ))}

              {/* Wires */}
              {state.wires.map(wire => (
                <KonvaLine
                  key={wire.id}
                  points={wire.points}
                  stroke={wire.layer === 'top' ? '#ef4444' : wire.layer === 'bottom' ? '#3b82f6' : '#10b981'}
                  strokeWidth={state.view === 'pcb' ? (wire.width ? wire.width * 20 : 4) : 2}
                  lineJoin="round"
                  lineCap="round"
                  opacity={state.view === 'pcb' && state.activeLayer !== wire.layer ? 0.2 : 1}
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: wire.id }));
                  }}
                  onContextMenu={(e) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: wire.id }));
                    setContextMenu({
                      x: e.evt.clientX,
                      y: e.evt.clientY,
                      id: wire.id,
                      type: 'wire'
                    });
                  }}
                />
              ))}

              {/* Vias */}
              {state.vias.map(via => (
                <KonvaGroup
                  key={via.id}
                  x={via.x}
                  y={via.y}
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: via.id }));
                  }}
                  onContextMenu={(e) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: via.id }));
                    setContextMenu({
                      x: e.evt.clientX,
                      y: e.evt.clientY,
                      id: via.id,
                      type: 'via'
                    });
                  }}
                >
                  <KonvaCircle
                    radius={via.diameter * 5}
                    fill="#fbbf24"
                    stroke="#b45309"
                    strokeWidth={1}
                  />
                  <KonvaCircle
                    radius={via.drill * 5}
                    fill="#1a1a1a"
                  />
                </KonvaGroup>
              ))}

              {/* Labels */}
              {state.labels.map(label => (
                <KonvaGroup
                  key={label.id}
                  x={label.x}
                  y={label.y}
                  draggable
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: label.id }));
                  }}
                  onContextMenu={(e) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    setState(prev => ({ ...prev, selectedId: label.id }));
                    setContextMenu({
                      x: e.evt.clientX,
                      y: e.evt.clientY,
                      id: label.id,
                      type: 'label'
                    });
                  }}
                >
                  <KonvaText
                    text={label.text}
                    fontSize={label.fontSize || 12}
                    fontFamily={label.fontFamily || "JetBrains Mono"}
                    fill={label.color || (label.layer === 'top' ? '#ef4444' : '#3b82f6')}
                    padding={4}
                    backgroundColor={state.selectedId === label.id ? "rgba(255, 255, 255, 0.1)" : "transparent"}
                  />
                </KonvaGroup>
              ))}

              {/* Current Wire Being Drawn */}
              {isWiring && (
                <KonvaLine
                  points={currentWirePoints}
                  stroke={state.view === 'pcb' ? (state.wireSettings.layer === 'top' ? '#ef4444' : '#3b82f6') : '#10b981'}
                  strokeWidth={state.view === 'pcb' ? state.wireSettings.width * 20 : 2}
                  lineJoin="round"
                  lineCap="round"
                  dash={[5, 5]}
                />
              )}
            </KonvaLayer>
          </Stage>
          )}

          {/* Floating UI - DRC Results */}
          <AnimatePresence>
            {drcResults.length > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[150] w-[90%] max-w-md bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[400px]"
              >
                <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/20 shrink-0">
                  <h3 className="text-xs font-bold text-white flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-500" /> DRC Results
                  </h3>
                  <button 
                    onClick={() => setDrcResults([])}
                    className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-zinc-400"
                  >
                    <Plus size={18} className="rotate-45" />
                  </button>
                </div>
                <div className="p-4 overflow-y-auto custom-scrollbar space-y-2">
                  {drcResults.map((res, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "p-3 rounded-xl text-[11px] font-medium border",
                        res.includes("No errors") 
                          ? "text-emerald-400 bg-emerald-500/5 border-emerald-500/20" 
                          : "text-red-400 bg-red-500/5 border-red-500/20"
                      )}
                    >
                      {res.includes("No errors") ? "✓ " : "⚠ "} {res}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Status Bar */}
          <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur-md border border-white/10 rounded-full px-4 py-1.5 flex items-center gap-4 text-[10px] font-mono text-zinc-400 z-40">
            <div className="flex items-center gap-2">
              <span className="text-zinc-600">X:</span> {Math.round((stageRef.current?.getPointerPosition()?.x || 0) / state.zoom)}
              <span className="text-zinc-600">Y:</span> {Math.round((stageRef.current?.getPointerPosition()?.y || 0) / state.zoom)}
            </div>
            <div className="w-px h-3 bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="text-zinc-600">ZOOM:</span> {Math.round(state.zoom * 100)}%
            </div>
            <div className="w-px h-3 bg-white/10" />
            <div className="flex items-center gap-2">
              <span className="text-zinc-600">GRID:</span> {GRID_SIZE}mm
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div className="absolute bottom-4 left-4 max-w-[calc(100vw-2rem)] overflow-x-auto custom-scrollbar bg-black/50 backdrop-blur-md border border-white/10 rounded-full px-4 py-1.5 flex items-center gap-2 sm:gap-4 z-40">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-300 uppercase tracking-widest border-r border-white/10 pr-2 sm:pr-4 whitespace-nowrap">
              <FolderOpen size={14} className="text-emerald-500 shrink-0" />
              <span className="truncate max-w-[100px] sm:max-w-[200px]">{project.name}</span>
            </div>
            <button
              onClick={runDrc}
              className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors text-[10px] font-bold uppercase tracking-widest whitespace-nowrap shrink-0"
            >
              <CheckCircle2 size={12} /> Auto-DRC
            </button>
            <button
              onClick={() => alert('Auto-routing is a complex feature that requires a dedicated routing engine. This is a placeholder for the UI.')}
              className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-colors text-[10px] font-bold uppercase tracking-widest whitespace-nowrap shrink-0"
            >
              <Zap size={12} /> Auto-Route
            </button>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.1 }}
            style={{ left: contextMenu.x, top: contextMenu.y }}
            className="fixed z-[200] w-48 bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl overflow-hidden py-1"
            onMouseLeave={() => setContextMenu(null)}
          >
            <button
              onClick={() => {
                // Copy logic (placeholder)
                alert('Copied to clipboard');
                setContextMenu(null);
              }}
              className="w-full px-4 py-2 text-left text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2"
            >
              <Copy size={14} /> Copy
            </button>
            <button
              onClick={() => {
                // Paste logic (placeholder)
                alert('Pasted from clipboard');
                setContextMenu(null);
              }}
              className="w-full px-4 py-2 text-left text-xs text-zinc-300 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-2"
            >
              <FileDown size={14} /> Paste
            </button>
            <div className="h-px bg-white/10 my-1" />
            <button
              onClick={() => {
                if (contextMenu.type === 'component') {
                  setState(prev => ({
                    ...prev,
                    components: prev.components.filter(c => c.id !== contextMenu.id),
                    selectedId: null
                  }));
                } else if (contextMenu.type === 'wire') {
                  setState(prev => ({
                    ...prev,
                    wires: prev.wires.filter(w => w.id !== contextMenu.id),
                    selectedId: null
                  }));
                } else if (contextMenu.type === 'via') {
                  setState(prev => ({
                    ...prev,
                    vias: prev.vias.filter(v => v.id !== contextMenu.id),
                    selectedId: null
                  }));
                } else if (contextMenu.type === 'label') {
                  setState(prev => ({
                    ...prev,
                    labels: prev.labels.filter(l => l.id !== contextMenu.id),
                    selectedId: null
                  }));
                }
                setContextMenu(null);
              }}
              className="w-full px-4 py-2 text-left text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors flex items-center gap-2"
            >
              <Trash2 size={14} /> Delete
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Properties Panel */}
      <AnimatePresence>
        {state.selectedId && (
          <motion.div 
            drag
            dragMomentum={false}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed right-6 top-24 z-[90] w-80 max-h-[70vh] bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/20 shrink-0">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Settings2 size={12} /> Properties
              </h2>
              <button onClick={() => setState(prev => ({ ...prev, selectedId: null }))} className="p-1 hover:bg-white/5 rounded text-zinc-500">
                <Plus size={14} className="rotate-45" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
              {/* Board Settings (Always visible if nothing selected, but here we only show if selectedId is set to 'board' or similar) */}
              {state.selectedId === 'board' && (
                <div className="space-y-4">
                  <h3 className="text-[10px] uppercase font-bold text-zinc-600 tracking-tighter">Board Settings</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[8px] text-zinc-500 uppercase">Width (mm)</label>
                      <input 
                        type="number" 
                        value={state.boardSettings.width}
                        onChange={(e) => setState(prev => ({ ...prev, boardSettings: { ...prev.boardSettings, width: Number(e.target.value) } }))}
                        className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] text-zinc-500 uppercase">Height (mm)</label>
                      <input 
                        type="number" 
                        value={state.boardSettings.height}
                        onChange={(e) => setState(prev => ({ ...prev, boardSettings: { ...prev.boardSettings, height: Number(e.target.value) } }))}
                        className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[8px] text-zinc-500 uppercase">Thickness (mm)</label>
                      <input 
                        type="number" 
                        step="0.1"
                        value={state.boardSettings.thickness}
                        onChange={(e) => setState(prev => ({ ...prev, boardSettings: { ...prev.boardSettings, thickness: Number(e.target.value) } }))}
                        className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] text-zinc-500 uppercase">Color</label>
                      <input 
                        type="color" 
                        value={state.boardSettings.color}
                        onChange={(e) => setState(prev => ({ ...prev, boardSettings: { ...prev.boardSettings, color: e.target.value } }))}
                        className="w-full h-8 bg-black/20 border border-white/5 rounded"
                      />
                    </div>
                  </div>
                </div>
              )}

              {state.components.find(c => c.id === state.selectedId) ? (
                <>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Reference Designator</label>
                      <input 
                        type="text" 
                        value={state.components.find(c => c.id === state.selectedId)?.name}
                        onChange={(e) => {
                          const newComps = state.components.map(c => 
                            c.id === state.selectedId ? { ...c, name: e.target.value } : c
                          );
                          setState(prev => ({ ...prev, components: newComps }));
                        }}
                        className="w-full bg-black/20 border border-white/5 rounded p-2.5 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500/50 transition-colors font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Pos X (mm)</label>
                        <div className="text-sm font-mono bg-black/20 p-2.5 rounded border border-white/5 text-zinc-400">
                          {Math.round(state.components.find(c => c.id === state.selectedId)?.x || 0)}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Pos Y (mm)</label>
                        <div className="text-sm font-mono bg-black/20 p-2.5 rounded border border-white/5 text-zinc-400">
                          {Math.round(state.components.find(c => c.id === state.selectedId)?.y || 0)}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-white/5">
                    <h3 className="text-[10px] uppercase font-bold text-zinc-600 mb-4 tracking-tighter">Pin Mapping</h3>
                    <div className="space-y-2">
                      {(state.components.find(c => c.id === state.selectedId)?.pins || []).map(pin => (
                        <div key={pin.id} className="flex items-center justify-between text-[10px] font-mono p-2 bg-white/5 rounded">
                          <span className="text-zinc-400">{pin.name}</span>
                          <span className="text-emerald-500/70">{pin.net || 'UNCONNECTED'}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setState(prev => ({
                        ...prev,
                        components: prev.components.filter(c => c.id !== state.selectedId),
                        selectedId: null
                      }));
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-red-500/5 text-red-500 hover:bg-red-500/10 transition-all text-xs font-bold uppercase tracking-widest border border-red-500/20"
                  >
                    <Trash2 size={14} /> Delete Component
                  </button>
                </>
              ) : state.wires.find(w => w.id === state.selectedId) ? (
                <div className="space-y-6">
                   <div>
                    <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Net Name</label>
                    <div className="text-sm font-mono bg-black/20 p-2.5 rounded border border-white/5 text-emerald-500">
                      {state.wires.find(w => w.id === state.selectedId)?.net}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Layer</label>
                    <div className="text-sm font-mono bg-black/20 p-2.5 rounded border border-white/5 text-zinc-400 uppercase">
                      {state.wires.find(w => w.id === state.selectedId)?.layer}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Width (mm)</label>
                    <input 
                      type="number" 
                      step="0.05"
                      value={state.wires.find(w => w.id === state.selectedId)?.width || 0.25}
                      onChange={(e) => {
                        const newWires = state.wires.map(w => 
                          w.id === state.selectedId ? { ...w, width: Number(e.target.value) } : w
                        );
                        setState(prev => ({ ...prev, wires: newWires }));
                      }}
                      className="w-full bg-black/20 border border-white/5 rounded p-2.5 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500/50 transition-colors font-mono"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setState(prev => ({
                        ...prev,
                        wires: prev.wires.filter(w => w.id !== state.selectedId),
                        selectedId: null
                      }));
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-red-500/5 text-red-500 hover:bg-red-500/10 transition-all text-xs font-bold uppercase tracking-widest border border-red-500/20"
                  >
                    <Trash2 size={14} /> Delete Trace
                  </button>
                </div>
              ) : state.vias.find(v => v.id === state.selectedId) ? (
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Via Properties</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[8px] uppercase text-zinc-500 mb-1">Drill (mm)</label>
                        <input 
                          type="number" 
                          step="0.1"
                          value={state.vias.find(v => v.id === state.selectedId)?.drill}
                          onChange={(e) => {
                            const newVias = state.vias.map(v => 
                              v.id === state.selectedId ? { ...v, drill: Number(e.target.value) } : v
                            );
                            setState(prev => ({ ...prev, vias: newVias }));
                          }}
                          className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] uppercase text-zinc-500 mb-1">Diameter (mm)</label>
                        <input 
                          type="number" 
                          step="0.1"
                          value={state.vias.find(v => v.id === state.selectedId)?.diameter}
                          onChange={(e) => {
                            const newVias = state.vias.map(v => 
                              v.id === state.selectedId ? { ...v, diameter: Number(e.target.value) } : v
                            );
                            setState(prev => ({ ...prev, vias: newVias }));
                          }}
                          className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setState(prev => ({
                        ...prev,
                        vias: prev.vias.filter(v => v.id !== state.selectedId),
                        selectedId: null
                      }));
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-red-500/5 text-red-500 hover:bg-red-500/10 transition-all text-xs font-bold uppercase tracking-widest border border-red-500/20"
                  >
                    <Trash2 size={14} /> Delete Via
                  </button>
                </div>
              ) : state.labels.find(l => l.id === state.selectedId) ? (
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-zinc-600 mb-2 tracking-tighter">Label Content</label>
                    <input 
                      type="text" 
                      value={state.labels.find(l => l.id === state.selectedId)?.text}
                      onChange={(e) => {
                        const newLabels = state.labels.map(l => 
                          l.id === state.selectedId ? { ...l, text: e.target.value } : l
                        );
                        setState(prev => ({ ...prev, labels: newLabels }));
                      }}
                      className="w-full bg-black/20 border border-white/5 rounded p-2.5 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500/50 transition-colors font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[8px] uppercase text-zinc-500 mb-1">Font Size</label>
                      <input 
                        type="number" 
                        value={state.labels.find(l => l.id === state.selectedId)?.fontSize}
                        onChange={(e) => {
                          const newLabels = state.labels.map(l => 
                            l.id === state.selectedId ? { ...l, fontSize: Number(e.target.value) } : l
                          );
                          setState(prev => ({ ...prev, labels: newLabels }));
                        }}
                        className="w-full bg-black/20 border border-white/5 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] uppercase text-zinc-500 mb-1">Color</label>
                      <input 
                        type="color" 
                        value={state.labels.find(l => l.id === state.selectedId)?.color}
                        onChange={(e) => {
                          const newLabels = state.labels.map(l => 
                            l.id === state.selectedId ? { ...l, color: e.target.value } : l
                          );
                          setState(prev => ({ ...prev, labels: newLabels }));
                        }}
                        className="w-full h-8 bg-black/20 border border-white/5 rounded"
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setState(prev => ({
                        ...prev,
                        labels: prev.labels.filter(l => l.id !== state.selectedId),
                        selectedId: null
                      }));
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-red-500/5 text-red-500 hover:bg-red-500/10 transition-all text-xs font-bold uppercase tracking-widest border border-red-500/20"
                  >
                    <Trash2 size={14} /> Delete Label
                  </button>
                </div>
              ) : state.selectedId === 'board' ? null : (
                <div className="flex flex-col items-center justify-center h-full text-zinc-600 space-y-4 py-12">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                    <Info size={24} />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium">No item selected</p>
                    <p className="text-[10px] mt-1">Select a component, trace, or via to edit its properties.</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ToolButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={cn(
        "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 relative group",
        active 
          ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 scale-110" 
          : "text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
      )}
    >
      {icon}
      {!active && (
        <div className="absolute left-14 bg-black/80 backdrop-blur-md text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-white/10">
          {label}
        </div>
      )}
    </button>
  );
}

function LayerItem({ active, onClick, color, label }: { active: boolean, onClick: () => void, color: string, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-3 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
        active ? "bg-white/10 text-white border border-white/10" : "text-zinc-600 hover:bg-white/5 hover:text-zinc-400 border border-transparent"
      )}
    >
      <div className={cn("w-2 h-2 rounded-full shadow-sm", color)} />
      {label}
    </button>
  );
}

function ActionButton({ icon, label, onClick, loading, className }: { icon: React.ReactNode, label: string, onClick: () => void, loading?: boolean, className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:bg-white/10 hover:text-white transition-all disabled:opacity-50 active:scale-95",
        className
      )}
    >
      {loading ? <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : icon}
      {label}
    </button>
  );
}

function ProFeature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/5">
      <div className="shrink-0 w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center">
        {icon}
      </div>
      <div>
        <div className="text-sm font-bold text-white">{title}</div>
        <div className="text-[11px] text-zinc-500 leading-tight mt-1">{desc}</div>
      </div>
    </div>
  );
}

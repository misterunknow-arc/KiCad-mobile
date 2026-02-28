export type Layer = 'top' | 'bottom' | 'schematic';

export interface Point {
  x: number;
  y: number;
}

export interface Component {
  id: string;
  type: string;
  category: string;
  symbolType: 'resistor' | 'capacitor' | 'ic' | 'opamp' | 'transistor' | 'diode' | 'connector' | 'ground' | 'vcc' | 'module';
  name: string;
  value: string;
  x: number;
  y: number;
  rotation: number;
  pins: Pin[];
  footprint?: string;
}

export interface Pin {
  id: string;
  name: string;
  relX: number;
  relY: number;
  net?: string;
}

export interface Wire {
  id: string;
  points: number[];
  net: string;
  layer: Layer;
  width?: number;
}

export interface Net {
  id: string;
  name: string;
  color: string;
}

export interface NetLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  layer: Layer;
  fontSize: number;
  fontFamily?: string;
  color?: string;
}

export interface Via {
  id: string;
  x: number;
  y: number;
  net: string;
  drill: number;
  diameter: number;
}

export interface Pad {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: 'rect' | 'circle' | 'oval';
  type: 'smd' | 'tht';
}

export interface Footprint {
  id: string;
  name: string;
  pads: Pad[];
}

export interface BoardSettings {
  width: number;
  height: number;
  color: string;
  thickness: number;
  clearance: number; // New: Minimum clearance for DRC
}

export interface AppState {
  view: 'schematic' | 'pcb' | 'footprint' | '3d';
  activeLayer: Layer;
  components: Component[];
  wires: Wire[];
  vias: Via[];
  labels: NetLabel[];
  nets: Net[];
  selectedId: string | null;
  zoom: number;
  pan: Point;
  boardSettings: BoardSettings;
  isMobileMode: boolean;
  customLibrary: Partial<Component>[];
  isSidebarOpen: boolean;
  pendingComponent: Partial<Component> | null;
  isLibraryOpen: boolean;
  isAiAgentOpen: boolean;
  aiUsageCount: number;
  lastAiUsageDate: string;
  isDesktopMode: boolean;
  wireSettings: {
    width: number;
    angle: '45' | '90' | 'free';
    layer: Layer;
  };
}

export interface Project {
  id: string;
  name: string;
  updatedAt: number;
  state: AppState;
}

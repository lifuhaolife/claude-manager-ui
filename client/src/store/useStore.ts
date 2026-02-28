import { create } from 'zustand';

export interface Skill {
  name: string;
  filePath: string;
  title: string;
  description: string;
  tags: string[];
  content: string;
  source: string;
  plugin?: string;
}

export interface Agent {
  name: string;
  filePath: string;
  title: string;
  description: string;
  tags: string[];
  content: string;
  source: string;
  plugin?: string;
  model?: string;
  triggerWhen?: string;
}

export interface Command {
  name: string;
  filePath: string;
  title: string;
  description: string;
  tags: string[];
  content: string;
  source: string;
  plugin?: string;
}

export interface Plugin {
  name: string;
  dirPath: string;
  description?: string;
  version?: string;
  enabled: boolean;
  skillCount: number;
  commandCount: number;
  agentCount: number;
}

export interface ScanResult {
  claudeHome: string;
  exists: boolean;
  counts: {
    skills: number;
    agents: number;
    commands: number;
    plugins: number;
    rules: number;
  };
  hasSettings: boolean;
  hasClaudeMd: boolean;
}

interface AppStore {
  // Data
  scanResult: ScanResult | null;
  skills: Skill[];
  agents: Agent[];
  commands: Command[];
  plugins: Plugin[];

  // UI State
  searchQuery: string;
  isSearchOpen: boolean;
  selectedItem: Skill | Agent | Command | null;
  isDetailOpen: boolean;
  activeFilter: string;

  // Loading
  isLoading: boolean;
  loadingSection: string | null;

  // Actions
  setScanResult: (result: ScanResult) => void;
  setSkills: (skills: Skill[]) => void;
  setAgents: (agents: Agent[]) => void;
  setCommands: (commands: Command[]) => void;
  setPlugins: (plugins: Plugin[]) => void;
  setSearchQuery: (query: string) => void;
  setSearchOpen: (open: boolean) => void;
  setSelectedItem: (item: Skill | Agent | Command | null) => void;
  setDetailOpen: (open: boolean) => void;
  setActiveFilter: (filter: string) => void;
  setLoading: (loading: boolean, section?: string) => void;
}

export const useStore = create<AppStore>((set) => ({
  scanResult: null,
  skills: [],
  agents: [],
  commands: [],
  plugins: [],
  searchQuery: '',
  isSearchOpen: false,
  selectedItem: null,
  isDetailOpen: false,
  activeFilter: 'all',
  isLoading: false,
  loadingSection: null,

  setScanResult: (result) => set({ scanResult: result }),
  setSkills: (skills) => set({ skills }),
  setAgents: (agents) => set({ agents }),
  setCommands: (commands) => set({ commands }),
  setPlugins: (plugins) => set({ plugins }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSearchOpen: (isSearchOpen) => set({ isSearchOpen }),
  setSelectedItem: (selectedItem) => set({ selectedItem }),
  setDetailOpen: (isDetailOpen) => set({ isDetailOpen }),
  setActiveFilter: (activeFilter) => set({ activeFilter }),
  setLoading: (isLoading, section) => set({ isLoading, loadingSection: section || null }),
}));

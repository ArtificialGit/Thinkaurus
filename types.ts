
export interface User {
  email: string;
  username: string; 
  password?: string; 
  isAdmin: boolean; 
  name: string;
  lastSeen?: number;
  recoveryToken?: string;
  recoveryExpires?: number;
}

export interface Group {
  id: string;
  name: string;
  adminEmails: string[]; // Changed from single adminEmail to array
  members: string[];
  pendingJoiners: string[];
  idea: IdeaState;
  config: AdminConfig;
  isPublic: boolean;
}

export interface IdeaState {
  currentText: string;
  iteration: number;
  startTime: number;
  lastUpdated: number;
  history: EvolutionStep[];
  happyUsers: string[];
  essenceEmoji: string;
  ratings?: {
    practicality: number;
    silliness: number;
    dino: number;
  };
}

export interface EvolutionStep {
  id: string;
  timestamp: number;
  author: string;
  authorEmail: string;
  changeDescription: string;
  previousText: string;
  newText: string;
}

export interface AdminConfig {
  maxIterations: number;
  timeLimitMinutes: number;
}

export enum AppState {
  AUTH = 'AUTH',
  FORGOT_PASSWORD = 'FORGOT_PASSWORD',
  RESET_PASSWORD = 'RESET_PASSWORD',
  SELECTION = 'SELECTION',
  CREATE_GROUP = 'CREATE_GROUP',
  GROUP_SEARCH = 'GROUP_SEARCH',
  PENDING = 'PENDING',
  DASHBOARD = 'DASHBOARD',
  ADMIN = 'ADMIN',
  ARCHIVE = 'ARCHIVE',
  PROFILE = 'PROFILE',
  GROUP_MANAGEMENT = 'GROUP_MANAGEMENT'
}

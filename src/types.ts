export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
}

export interface Lesson {
  id: string;
  title: string;
  tasks: Task[];
  materialsProgress: number; // The "Green" box
  manualMaterials: boolean; // Whether materialsProgress is manually set
}

export interface Subject {
  id: string;
  title: string;
  lessons: Lesson[];
  color: string;
}

export interface AppState {
  subjects: Subject[];
  lastUpdated: string;
  theme: 'light' | 'dark';
}

import { AppState, Subject, Lesson, Task } from '../types';

const STORAGE_KEY = 'progressio_data';

export const saveState = (state: AppState) => {
  const newState = { ...state, lastUpdated: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
  return newState;
};

export const loadState = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse saved state', e);
    }
  }
  return {
    subjects: [],
    lastUpdated: new Date().toISOString(),
    theme: 'light',
  };
};

export const calculateLessonProgress = (lesson: Lesson): number => {
  if (lesson.tasks.length === 0) return 0;
  const completed = lesson.tasks.filter(t => t.completed).length;
  return Math.round((completed / lesson.tasks.length) * 100);
};

export const calculateSubjectProgress = (subject: Subject): number => {
  if (subject.lessons.length === 0) return 0;
  const totalMaterials = subject.lessons.reduce((acc, lesson) => acc + lesson.materialsProgress, 0);
  return Math.round((totalMaterials / subject.lessons.length) * 10) / 10;
};

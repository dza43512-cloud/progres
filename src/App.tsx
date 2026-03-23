import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  ChevronLeft, 
  RotateCcw, 
  Moon, 
  Sun, 
  Download, 
  CheckCircle2, 
  Circle,
  AlertCircle,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Subject, Lesson, Task, AppState } from './types';
import { loadState, saveState, calculateLessonProgress, calculateSubjectProgress } from './utils/helpers';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [state, setState] = useState<AppState>(loadState());
  const [currentSubjectId, setCurrentSubjectId] = useState<string | null>(null);
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);

  // Sync state to local storage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Derived data
  const currentSubject = useMemo(() => 
    state.subjects.find(s => s.id === currentSubjectId), 
    [state.subjects, currentSubjectId]
  );

  const currentLesson = useMemo(() => 
    currentSubject?.lessons.find(l => l.id === currentLessonId),
    [currentSubject, currentLessonId]
  );

  // Handlers
  const addSubject = (title: string) => {
    if (state.subjects.length >= 8) {
      alert("Limite de 8 matières atteinte !");
      return;
    }
    const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-orange-500', 'bg-pink-500', 'bg-cyan-500', 'bg-amber-500', 'bg-indigo-500'];
    const newSubject: Subject = {
      id: crypto.randomUUID(),
      title,
      lessons: [],
      color: colors[state.subjects.length % colors.length]
    };
    setState(prev => ({ ...prev, subjects: [...prev.subjects, newSubject] }));
  };

  const deleteSubject = (id: string) => {
    if(!confirm("Supprimer cette matière ?")) return;
    setState(prev => ({ ...prev, subjects: prev.subjects.filter(s => s.id !== id) }));
    if (currentSubjectId === id) setCurrentSubjectId(null);
  };

  const addLesson = (subjectId: string, title: string) => {
    const newLesson: Lesson = {
      id: crypto.randomUUID(),
      title,
      tasks: Array.from({ length: 5 }, (_, i) => ({
        id: crypto.randomUUID(),
        title: `Tâche ${i + 1}`,
        completed: false
      })),
      materialsProgress: 0,
      manualMaterials: false
    };
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => s.id === subjectId ? { ...s, lessons: [...s.lessons, newLesson] } : s)
    }));
  };

  const deleteLesson = (subjectId: string, lessonId: string) => {
    if(!confirm("Supprimer cette leçon ?")) return;
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => s.id === subjectId ? { ...s, lessons: s.lessons.filter(l => l.id !== lessonId) } : s)
    }));
    if (currentLessonId === lessonId) setCurrentLessonId(null);
  };

  const updateTask = (subjectId: string, lessonId: string, taskId: string, completed: boolean) => {
    setState(prev => {
      const newSubjects = prev.subjects.map(s => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          lessons: s.lessons.map(l => {
            if (l.id !== lessonId) return l;
            const newTasks = l.tasks.map(t => t.id === taskId ? { ...t, completed } : t);
            const lessonProgress = calculateLessonProgress({ ...l, tasks: newTasks });
            return {
              ...l,
              tasks: newTasks,
              materialsProgress: l.manualMaterials ? l.materialsProgress : lessonProgress
            };
          })
        };
      });
      return { ...prev, subjects: newSubjects };
    });
  };

  const addTask = (subjectId: string, lessonId: string, title: string) => {
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          lessons: s.lessons.map(l => {
            if (l.id !== lessonId) return l;
            const newTasks = [...l.tasks, { id: crypto.randomUUID(), title, completed: false }];
            const lessonProgress = calculateLessonProgress({ ...l, tasks: newTasks });
            return {
              ...l,
              tasks: newTasks,
              materialsProgress: l.manualMaterials ? l.materialsProgress : lessonProgress
            };
          })
        };
      })
    }));
  };

  const deleteTask = (subjectId: string, lessonId: string, taskId: string) => {
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          lessons: s.lessons.map(l => {
            if (l.id !== lessonId) return l;
            const newTasks = l.tasks.filter(t => t.id !== taskId);
            const lessonProgress = calculateLessonProgress({ ...l, tasks: newTasks });
            return {
              ...l,
              tasks: newTasks,
              materialsProgress: l.manualMaterials ? l.materialsProgress : lessonProgress
            };
          })
        };
      })
    }));
  };

  const setManualProgress = (subjectId: string, lessonId: string, value: number) => {
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          lessons: s.lessons.map(l => l.id === lessonId ? { ...l, materialsProgress: value, manualMaterials: true } : l)
        };
      })
    }));
  };

  const resetLesson = (subjectId: string, lessonId: string) => {
    setState(prev => ({
      ...prev,
      subjects: prev.subjects.map(s => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          lessons: s.lessons.map(l => l.id === lessonId ? { 
            ...l, 
            tasks: l.tasks.map(t => ({ ...t, completed: false })),
            materialsProgress: 0,
            manualMaterials: false
          } : l)
        };
      })
    }));
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "progressio_export.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const toggleTheme = () => {
    setState(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const timeAgo = (dateStr: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return "à l'instant";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `il y a ${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `il y a ${hours}h`;
  };

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-300 font-sans",
      state.theme === 'dark' ? "bg-zinc-950 text-zinc-100" : "bg-zinc-50 text-zinc-900"
    )}>
      {/* Header */}
      <header className={cn(
        "sticky top-0 z-50 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between",
        state.theme === 'dark' ? "bg-zinc-950/80 border-zinc-800" : "bg-white/80 border-zinc-200"
      )}>
        <div className="flex items-center gap-3">
          {(currentSubjectId || currentLessonId) && (
            <button 
              onClick={() => currentLessonId ? setCurrentLessonId(null) : setCurrentSubjectId(null)}
              className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 className="text-xl font-bold tracking-tight">Progressio</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <button onClick={exportData} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full transition-colors">
            <Download size={18} />
          </button>
          <button onClick={toggleTheme} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full transition-colors">
            {state.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 pb-24">
        <AnimatePresence mode="wait">
          {!currentSubjectId ? (
            <Dashboard 
              key="dashboard"
              subjects={state.subjects} 
              onSelect={setCurrentSubjectId} 
              onAdd={addSubject}
              onDelete={deleteSubject}
              lastUpdated={state.lastUpdated}
              timeAgo={timeAgo}
              theme={state.theme}
            />
          ) : !currentLessonId ? (
            <SubjectView 
              key="subject"
              subject={currentSubject!} 
              onSelectLesson={setCurrentLessonId}
              onAddLesson={(title: string) => addLesson(currentSubjectId, title)}
              onDeleteLesson={(id: string) => deleteLesson(currentSubjectId, id)}
              onReset={() => {
                if(confirm("Réinitialiser toute la matière ?")) {
                  state.subjects.find(s => s.id === currentSubjectId)?.lessons.forEach(l => resetLesson(currentSubjectId, l.id));
                }
              }}
              theme={state.theme}
            />
          ) : (
            <LessonView 
              key="lesson"
              lesson={currentLesson!}
              onToggleTask={(taskId: string, completed: boolean) => updateTask(currentSubjectId!, currentLessonId!, taskId, completed)}
              onAddTask={(title: string) => addTask(currentSubjectId!, currentLessonId!, title)}
              onDeleteTask={(taskId: string) => deleteTask(currentSubjectId!, currentLessonId!, taskId)}
              onUpdateMaterials={(val: number) => setManualProgress(currentSubjectId!, currentLessonId!, val)}
              onReset={() => resetLesson(currentSubjectId!, currentLessonId!)}
              theme={state.theme}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Footer Status */}
      <footer className={cn(
        "fixed bottom-0 left-0 right-0 p-3 text-center text-xs opacity-60 flex items-center justify-center gap-2",
        state.theme === 'dark' ? "bg-zinc-950" : "bg-zinc-50"
      )}>
        <Clock size={12} />
        Dernière mise à jour : {timeAgo(state.lastUpdated)}
      </footer>
    </div>
  );
}

// --- Components ---

function Dashboard({ subjects, onSelect, onAdd, onDelete, lastUpdated, timeAgo, theme }: any) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tableau de bord</h2>
          <p className="text-sm opacity-60">{subjects.length}/8 matières suivies</p>
        </div>
        {subjects.length < 8 && (
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 px-4 py-2 rounded-full font-medium hover:scale-105 transition-transform"
          >
            <Plus size={18} />
            Ajouter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {subjects.map((s: Subject) => {
          const progress = calculateSubjectProgress(s);
          return (
            <motion.div
              layoutId={s.id}
              key={s.id}
              onClick={() => onSelect(s.id)}
              className={cn(
                "group relative p-5 rounded-3xl border cursor-pointer transition-all hover:shadow-xl",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
              )}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center text-white", s.color)}>
                  {s.title[0].toUpperCase()}
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDelete(s.id); }}
                  className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-500 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="text-lg font-bold mb-1">{s.title}</h3>
              <div className="flex items-end justify-between mb-2">
                <span className="text-3xl font-black tracking-tighter">{progress}%</span>
                <span className="text-xs opacity-50 uppercase font-bold tracking-widest">Global</span>
              </div>
              <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className={cn("h-full transition-all duration-1000", s.color)}
                />
              </div>
            </motion.div>
          );
        })}

        {isAdding && (
          <div className={cn(
            "p-5 rounded-3xl border border-dashed flex flex-col gap-3",
            theme === 'dark' ? "border-zinc-700" : "border-zinc-300"
          )}>
            <input 
              autoFocus
              placeholder="Nom de la matière..."
              className="bg-transparent border-b border-zinc-300 dark:border-zinc-700 py-2 outline-none font-bold"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => {
                if(e.key === 'Enter') {
                  onAdd(newTitle);
                  setNewTitle("");
                  setIsAdding(false);
                }
              }}
            />
            <div className="flex gap-2">
              <button 
                onClick={() => { onAdd(newTitle); setNewTitle(""); setIsAdding(false); }}
                className="flex-1 bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 py-2 rounded-xl text-sm font-bold"
              >
                Confirmer
              </button>
              <button 
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 rounded-xl text-sm font-bold border border-zinc-300 dark:border-zinc-700"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>

      {subjects.length === 0 && !isAdding && (
        <div className="text-center py-20 opacity-40">
          <AlertCircle className="mx-auto mb-4" size={48} />
          <p>Aucune matière pour le moment.<br/>Commencez par en ajouter une !</p>
        </div>
      )}
    </motion.div>
  );
}

function SubjectView({ subject, onSelectLesson, onAddLesson, onDeleteLesson, onReset, theme }: any) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const progress = calculateSubjectProgress(subject);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xl font-bold", subject.color)}>
            {subject.title[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{subject.title}</h2>
            <p className="text-sm font-bold text-emerald-500">{progress}% Moyenne</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onReset} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full transition-colors">
            <RotateCcw size={18} />
          </button>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 px-4 py-2 rounded-full font-medium"
          >
            <Plus size={18} />
            Leçon
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {subject.lessons.map((l: Lesson) => {
          const lessonProgress = calculateLessonProgress(l);
          return (
            <motion.div
              key={l.id}
              onClick={() => onSelectLesson(l.id)}
              className={cn(
                "group p-4 rounded-2xl border cursor-pointer transition-all hover:border-zinc-400 dark:hover:border-zinc-600",
                theme === 'dark' ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
              )}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">{l.title}</h3>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDeleteLesson(l.id); }}
                  className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-500 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl border border-blue-100 dark:border-blue-800">
                  <p className="text-[10px] uppercase font-black text-blue-500 mb-1 tracking-widest">Leçons</p>
                  <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{lessonProgress}%</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-800">
                  <p className="text-[10px] uppercase font-black text-emerald-500 mb-1 tracking-widest">Matériaux</p>
                  <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{l.materialsProgress}%</p>
                </div>
              </div>
            </motion.div>
          );
        })}

        {isAdding && (
          <div className={cn(
            "p-4 rounded-2xl border border-dashed",
            theme === 'dark' ? "border-zinc-700" : "border-zinc-300"
          )}>
            <input 
              autoFocus
              placeholder="Titre de la leçon..."
              className="bg-transparent border-b border-zinc-300 dark:border-zinc-700 py-2 outline-none font-bold w-full mb-3"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
            />
            <div className="flex gap-2">
              <button 
                onClick={() => { onAddLesson(newTitle); setNewTitle(""); setIsAdding(false); }}
                className="flex-1 bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 py-2 rounded-xl text-sm font-bold"
              >
                Ajouter
              </button>
              <button 
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 rounded-xl text-sm font-bold border border-zinc-300 dark:border-zinc-700"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function LessonView({ lesson, onToggleTask, onAddTask, onDeleteTask, onUpdateMaterials, onReset, theme }: any) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const lessonProgress = calculateLessonProgress(lesson);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{lesson.title}</h2>
        <div className="flex gap-2">
          <button onClick={() => { if(confirm("Réinitialiser la leçon ?")) onReset(); }} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full transition-colors">
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-800">
          <p className="text-xs uppercase font-black text-blue-500 mb-1 tracking-widest">Leçons</p>
          <p className="text-4xl font-black text-blue-600 dark:text-blue-400">{lessonProgress}%</p>
          <p className="text-[10px] opacity-50 mt-1 font-bold">Calculé via tâches</p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-800">
          <div className="flex justify-between items-start">
            <p className="text-xs uppercase font-black text-emerald-500 mb-1 tracking-widest">Matériaux</p>
            {lesson.manualMaterials && <span className="text-[8px] bg-emerald-500 text-white px-1 rounded uppercase">Manuel</span>}
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="number" 
              min="0" 
              max="100"
              value={lesson.materialsProgress}
              onChange={(e) => onUpdateMaterials(Number(e.target.value))}
              className="bg-transparent text-4xl font-black text-emerald-600 dark:text-emerald-400 w-24 outline-none"
            />
            <span className="text-4xl font-black text-emerald-600 dark:text-emerald-400">%</span>
          </div>
          <p className="text-[10px] opacity-50 mt-1 font-bold">Ajustable manuellement</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold opacity-60 uppercase text-xs tracking-widest">Tâches ({lesson.tasks.filter((t: any) => t.completed).length}/{lesson.tasks.length})</h3>
          <button onClick={() => setIsAdding(true)} className="text-xs font-bold flex items-center gap-1 hover:underline">
            <Plus size={14} /> Ajouter une tâche
          </button>
        </div>

        {isAdding && (
          <div className="flex gap-2 mb-4">
            <input 
              autoFocus
              placeholder="Nouvelle tâche..."
              className={cn(
                "flex-1 bg-transparent border rounded-xl px-4 py-2 outline-none",
                theme === 'dark' ? "border-zinc-800" : "border-zinc-200"
              )}
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => {
                if(e.key === 'Enter') {
                  onAddTask(newTitle);
                  setNewTitle("");
                  setIsAdding(false);
                }
              }}
            />
            <button 
              onClick={() => { onAddTask(newTitle); setNewTitle(""); setIsAdding(false); }}
              className="bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 px-4 rounded-xl font-bold"
            >
              OK
            </button>
          </div>
        )}

        <div className="space-y-2">
          {lesson.tasks.map((t: Task) => (
            <div 
              key={t.id}
              className={cn(
                "group flex items-center gap-3 p-3 rounded-xl border transition-all",
                t.completed ? "opacity-50" : "opacity-100",
                theme === 'dark' ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-zinc-100"
              )}
            >
              <button 
                onClick={() => onToggleTask(t.id, !t.completed)}
                className={cn(
                  "transition-colors",
                  t.completed ? "text-emerald-500" : "text-zinc-300 dark:text-zinc-700"
                )}
              >
                {t.completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
              </button>
              <span className={cn("flex-1 font-medium", t.completed && "line-through")}>{t.title}</span>
              <button 
                onClick={() => onDeleteTask(t.id)}
                className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-500 transition-opacity"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

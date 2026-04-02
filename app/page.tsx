'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Plus, Play, Pause, RotateCcw, Battery, BatteryMedium, BatteryFull, Leaf, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

type EnergyLevel = 'low' | 'medium' | 'high';

interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

interface Task {
  id: string;
  title: string;
  completed: boolean;
  energy: EnergyLevel;
  subtasks: Subtask[];
  createdAt: number;
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: '1',
      title: 'Drink a glass of water',
      completed: false,
      energy: 'low',
      subtasks: [],
      createdAt: 1700000000000,
    },
    {
      id: '2',
      title: 'Reply to emails',
      completed: false,
      energy: 'medium',
      subtasks: [
        { id: '2-1', title: 'Read unread', completed: false },
        { id: '2-2', title: 'Draft replies', completed: false }
      ],
      createdAt: 1700000005000,
    },
    {
      id: '3',
      title: 'Work on project proposal',
      completed: false,
      energy: 'high',
      subtasks: [],
      createdAt: 1700000010000,
    }
  ]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskEnergy, setNewTaskEnergy] = useState<EnergyLevel>('medium');
  const [lowEnergyMode, setLowEnergyMode] = useState(false);
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  
  // Timer state
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Expanded tasks
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#a78bfa', '#818cf8', '#34d399']
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  const toggleTimer = (taskId: string) => {
    if (activeTimerTaskId === taskId) {
      setIsTimerRunning(!isTimerRunning);
    } else {
      setActiveTimerTaskId(taskId);
      setTimeLeft(25 * 60);
      setIsTimerRunning(true);
    }
  };

  const resetTimer = () => {
    setTimeLeft(25 * 60);
    setIsTimerRunning(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: Task = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      completed: false,
      energy: newTaskEnergy,
      subtasks: [],
      createdAt: Date.now(),
    };

    setTasks([newTask, ...tasks]);
    setNewTaskTitle('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const isCompleting = !t.completed;
        if (isCompleting) {
          gainXp(t.energy === 'high' ? 30 : t.energy === 'medium' ? 20 : 10);
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.8 },
            colors: ['#34d399', '#10b981']
          });
          if (activeTimerTaskId === id) {
            setIsTimerRunning(false);
            setActiveTimerTaskId(null);
          }
        }
        return { ...t, completed: isCompleting };
      }
      return t;
    }));
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId) {
        const updatedSubtasks = t.subtasks.map(st => 
          st.id === subtaskId ? { ...st, completed: !st.completed } : st
        );
        
        // If completing a subtask, give a tiny bit of XP
        const subtask = t.subtasks.find(st => st.id === subtaskId);
        if (subtask && !subtask.completed) {
          gainXp(5);
        }

        return { ...t, subtasks: updatedSubtasks };
      }
      return t;
    }));
  };

  const toggleExpand = (id: string) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedTasks(newExpanded);
  };

  const gainXp = (amount: number) => {
    setXp(prev => {
      const newXp = prev + amount;
      if (newXp >= level * 100) {
        setLevel(l => l + 1);
        return newXp - (level * 100);
      }
      return newXp;
    });
  };

  const energyColors = {
    low: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    high: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
  };

  const energyIcons = {
    low: <Battery className="w-4 h-4" />,
    medium: <BatteryMedium className="w-4 h-4" />,
    high: <BatteryFull className="w-4 h-4" />
  };

  // Filter and sort tasks
  const visibleTasks = tasks
    .filter(t => !t.completed)
    .filter(t => lowEnergyMode ? t.energy === 'low' : true)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5); // Focus view: only show top 5 tasks

  const completedTasksCount = tasks.filter(t => t.completed).length;

  return (
    <div className="min-h-screen bg-zinc-950 p-4 md:p-8 font-sans selection:bg-indigo-500/30">
      <div className="max-w-2xl mx-auto space-y-8">
        
        {/* Header & Gamification */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-indigo-400" />
              FocusFlow
            </h1>
            <p className="text-zinc-400 text-sm mt-1">One step at a time.</p>
          </div>
          
          <div className="flex items-center gap-4 bg-zinc-900/50 p-3 rounded-2xl border border-zinc-800/50">
            <div className="flex flex-col items-end">
              <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Level {level}</span>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-24 h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${(xp / (level * 100)) * 100}%` }}
                    transition={{ type: 'spring', bounce: 0, duration: 0.8 }}
                  />
                </div>
                <Leaf className={`w-5 h-5 ${level > 3 ? 'text-emerald-400' : 'text-emerald-600'}`} />
              </div>
            </div>
          </div>
        </header>

        {/* Low Energy Toggle */}
        <div className="flex items-center justify-between bg-zinc-900/40 p-4 rounded-2xl border border-zinc-800/50">
          <div>
            <h3 className="text-sm font-medium text-zinc-200">Low Energy Mode</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Only show easy tasks for when you&apos;re overwhelmed.</p>
          </div>
          <button
            onClick={() => setLowEnergyMode(!lowEnergyMode)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-950 ${
              lowEnergyMode ? 'bg-emerald-500' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                lowEnergyMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Quick Add */}
        <form onSubmit={addTask} className="relative group">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Plus className="w-5 h-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" />
          </div>
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="What's the next tiny step?"
            className="w-full bg-zinc-900/80 border border-zinc-800 text-zinc-100 rounded-2xl py-4 pl-12 pr-32 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder:text-zinc-600 text-lg shadow-sm"
          />
          <div className="absolute inset-y-0 right-2 flex items-center gap-2">
            <select
              value={newTaskEnergy}
              onChange={(e) => setNewTaskEnergy(e.target.value as EnergyLevel)}
              className="bg-zinc-800 border-none text-xs text-zinc-300 rounded-xl py-1.5 px-2 focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
            >
              <option value="low">Low Energy</option>
              <option value="medium">Med Energy</option>
              <option value="high">High Energy</option>
            </select>
          </div>
        </form>

        {/* Task List (Focus View) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
              Focus View {visibleTasks.length > 0 && `(${visibleTasks.length})`}
            </h2>
            {completedTasksCount > 0 && (
              <span className="text-xs text-zinc-500">{completedTasksCount} completed today</span>
            )}
          </div>

          <AnimatePresence mode="popLayout">
            {visibleTasks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center py-12 px-4 bg-zinc-900/30 rounded-3xl border border-zinc-800/50 border-dashed"
              >
                <div className="w-16 h-16 bg-zinc-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Leaf className="w-8 h-8 text-emerald-500/50" />
                </div>
                <h3 className="text-zinc-300 font-medium mb-1">All caught up!</h3>
                <p className="text-zinc-500 text-sm">Take a deep breath and enjoy the moment.</p>
              </motion.div>
            ) : (
              visibleTasks.map((task) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -50, scale: 0.95 }}
                  key={task.id}
                  className={`group bg-zinc-900 border border-zinc-800/80 rounded-2xl p-4 transition-all hover:border-zinc-700 shadow-sm ${
                    activeTimerTaskId === task.id ? 'ring-1 ring-indigo-500/50 border-indigo-500/30 bg-indigo-500/5' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <button
                      onClick={() => toggleTask(task.id)}
                      className="mt-1 flex-shrink-0 w-6 h-6 rounded-full border-2 border-zinc-600 flex items-center justify-center hover:border-emerald-500 hover:bg-emerald-500/10 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-zinc-900"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-500 opacity-0 group-hover:opacity-50 transition-opacity" />
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="text-zinc-100 font-medium text-lg leading-tight">{task.title}</h3>
                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium whitespace-nowrap ${energyColors[task.energy]}`}>
                          {energyIcons[task.energy]}
                          <span className="hidden sm:inline capitalize">{task.energy}</span>
                        </div>
                      </div>

                      {/* Timer Controls */}
                      <div className="mt-4 flex items-center gap-3">
                        {activeTimerTaskId === task.id ? (
                          <div className="flex items-center gap-3 bg-zinc-950/50 rounded-xl p-1.5 pr-4 border border-zinc-800">
                            <button
                              onClick={() => toggleTimer(task.id)}
                              className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center hover:bg-indigo-600 transition-colors"
                            >
                              {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                            </button>
                            <button
                              onClick={resetTimer}
                              className="w-8 h-8 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 flex items-center justify-center transition-colors"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <span className="font-mono text-lg font-medium text-indigo-300 tracking-tight">
                              {formatTime(timeLeft)}
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => toggleTimer(task.id)}
                            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-indigo-400 transition-colors px-2 py-1 -ml-2 rounded-lg hover:bg-zinc-800/50"
                          >
                            <Play className="w-4 h-4" />
                            <span>Focus 25m</span>
                          </button>
                        )}

                        {task.subtasks.length > 0 && (
                          <button
                            onClick={() => toggleExpand(task.id)}
                            className="ml-auto flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors px-2 py-1 rounded-lg hover:bg-zinc-800/50"
                          >
                            {task.subtasks.filter(st => st.completed).length}/{task.subtasks.length} steps
                            {expandedTasks.has(task.id) ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        )}
                      </div>

                      {/* Subtasks */}
                      <AnimatePresence>
                        {expandedTasks.has(task.id) && task.subtasks.length > 0 && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="pt-4 mt-4 border-t border-zinc-800/50 space-y-2">
                              {task.subtasks.map(subtask => (
                                <div key={subtask.id} className="flex items-center gap-3 group/st">
                                  <button
                                    onClick={() => toggleSubtask(task.id, subtask.id)}
                                    className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                      subtask.completed 
                                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                                        : 'border-zinc-700 hover:border-zinc-500 text-transparent'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <span className={`text-sm transition-colors ${
                                    subtask.completed ? 'text-zinc-500 line-through' : 'text-zinc-300'
                                  }`}>
                                    {subtask.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}

import type { Task, Contact } from './excelParser';
import {
  parseTasksFile,
  parseContactsFile,
  EMPLOYEE_MAP,
  getTodayDateOnly,
  isOverdue,
  isDueToday,
  getContactName,
  formatDueDate,
  getDateOnly,
} from './excelParser';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const TASKS_FILE = path.join(DATA_DIR, 'o.xlsx');
const CONTACTS_FILE = path.join(DATA_DIR, 'contacts.xlsx');

// In-memory cache
let tasksCache: Task[] | null = null;
let contactsCache: Contact[] | null = null;
let cacheInitialized = false;

export async function loadTasks(): Promise<Task[]> {
  if (tasksCache !== null) {
    return tasksCache;
  }

  try {
    const tasks = await parseTasksFile(TASKS_FILE);
    tasksCache = tasks;
    return tasks;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.warn('Tasks file not found:', TASKS_FILE);
      return [];
    }
    throw error;
  }
}

export async function loadContacts(): Promise<Contact[]> {
  if (contactsCache !== null) {
    return contactsCache;
  }

  try {
    const contacts = await parseContactsFile(CONTACTS_FILE);
    contactsCache = contacts;
    return contacts;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      console.warn('Contacts file not found:', CONTACTS_FILE);
      return [];
    }
    throw error;
  }
}

export async function syncTasks(): Promise<{ count: number; error?: string }> {
  try {
    const tasks = await parseTasksFile(TASKS_FILE);
    tasksCache = tasks;
    return { count: tasks.length };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return { count: 0, error: 'File not found: data/o.xlsx' };
    }
    return { count: 0, error: error.message || 'Failed to sync tasks' };
  }
}

export async function syncContacts(): Promise<{ count: number; error?: string }> {
  try {
    const contacts = await parseContactsFile(CONTACTS_FILE);
    contactsCache = contacts;
    return { count: contacts.length };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return { count: 0, error: 'File not found: data/contacts.xlsx' };
    }
    return { count: 0, error: error.message || 'Failed to sync contacts' };
  }
}

export async function initializeCache(): Promise<void> {
  if (cacheInitialized) return;
  
  try {
    await Promise.all([loadTasks(), loadContacts()]);
    cacheInitialized = true;
  } catch (error) {
    console.warn('Cache initialization failed:', error);
  }
}

export type TaskMetrics = {
  openTasks: number;
  overdue: number;
  dueToday: number;
  oldestOverdue: number; // days
  completedYesterday: number; // always 0
};

export function calculateMetrics(tasks: Task[], employeeId: string | null = null): TaskMetrics {
  const today = getTodayDateOnly();
  
  // Filter tasks for specific employee if provided
  let filteredTasks = tasks;
  if (employeeId) {
    filteredTasks = tasks.filter((t) => t.assignedTo === employeeId);
  }

  const openTasks = filteredTasks.filter((t) => !t.completed);
  const overdue = openTasks.filter((t) => isOverdue(t.dueDate, today));
  const dueToday = openTasks.filter((t) => isDueToday(t.dueDate, today));

  // Calculate oldest overdue (days)
  let oldestOverdue = 0;
  if (overdue.length > 0) {
    const todayDate = new Date(today + 'T00:00:00');
    const overdueDates = overdue
      .map((t) => t.dueDate)
      .filter((d): d is Date => d !== null)
      .map((d) => {
        const dueDateOnly = new Date(getDateOnly(d) + 'T00:00:00');
        const diffTime = todayDate.getTime() - dueDateOnly.getTime();
        const days = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return days >= 1 ? days : 1; // Minimum 1 day
      });
    
    if (overdueDates.length > 0) {
      oldestOverdue = Math.max(...overdueDates);
    }
  }

  return {
    openTasks: openTasks.length,
    overdue: overdue.length,
    dueToday: dueToday.length,
    oldestOverdue,
    completedYesterday: 0, // Always 0 as per requirements
  };
}

export type ManagerTaskRow = {
  userName: string;
  openTasks: number;
  overdue: number;
  dueToday: number;
  oldestOverdue: number;
  completedYesterday: number;
};

export async function getManagerTasksData(): Promise<ManagerTaskRow[]> {
  const tasks = await loadTasks();
  const today = getTodayDateOnly();

  // Get all unique employee IDs from tasks
  const employeeIds = new Set<string>();
  tasks.forEach((t) => {
    if (t.assignedTo && EMPLOYEE_MAP[t.assignedTo]) {
      employeeIds.add(t.assignedTo);
    }
  });

  // Create rows for all employees in the map (even if they have 0 tasks)
  const rows: ManagerTaskRow[] = [];
  
  // First, add employees that have tasks
  for (const employeeId of employeeIds) {
    const metrics = calculateMetrics(tasks, employeeId);
    rows.push({
      userName: EMPLOYEE_MAP[employeeId],
      ...metrics,
    });
  }

  // Then add employees from map that don't have tasks yet
  for (const [employeeId, employeeName] of Object.entries(EMPLOYEE_MAP)) {
    if (!employeeIds.has(employeeId)) {
      rows.push({
        userName: employeeName,
        openTasks: 0,
        overdue: 0,
        dueToday: 0,
        oldestOverdue: 0,
        completedYesterday: 0,
      });
    }
  }

  // Sort by name
  rows.sort((a, b) => a.userName.localeCompare(b.userName));

  return rows;
}

export type SpecialistTaskRow = {
  clientName: string;
  taskTitle: string;
  dueDate: string;
};

export async function getSpecialistTasksData(
  employeeName: string,
  filter: 'all' | 'overdue' | 'dueToday'
): Promise<SpecialistTaskRow[]> {
  const tasks = await loadTasks();
  const contacts = await loadContacts();
  const today = getTodayDateOnly();

  // Find employee ID by name
  const employeeId = Object.entries(EMPLOYEE_MAP).find(
    ([_, name]) => name === employeeName
  )?.[0];

  if (!employeeId) {
    return [];
  }

  // Filter tasks for this employee
  let filteredTasks = tasks.filter(
    (t) => t.assignedTo === employeeId && !t.completed
  );

  // Apply additional filter
  if (filter === 'overdue') {
    filteredTasks = filteredTasks.filter((t) => isOverdue(t.dueDate, today));
  } else if (filter === 'dueToday') {
    filteredTasks = filteredTasks.filter((t) => isDueToday(t.dueDate, today));
  }

  // Sort by dueDate ASC (tasks without dueDate go to the end)
  filteredTasks.sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return 0;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.getTime() - b.dueDate.getTime();
  });

  // Map to rows
  const rows: SpecialistTaskRow[] = filteredTasks.map((task) => {
    const clientName = getContactName(task.contactId, contacts);
    const dueDate = formatDueDate(task.dueDate);
    
    return {
      clientName,
      taskTitle: task.title,
      dueDate,
    };
  });

  return rows;
}

export async function getSpecialistTotals(employeeName: string): Promise<TaskMetrics> {
  const tasks = await loadTasks();
  
  // Find employee ID by name
  const employeeId = Object.entries(EMPLOYEE_MAP).find(
    ([_, name]) => name === employeeName
  )?.[0];

  if (!employeeId) {
    return {
      openTasks: 0,
      overdue: 0,
      dueToday: 0,
      oldestOverdue: 0,
      completedYesterday: 0,
    };
  }

  return calculateMetrics(tasks, employeeId);
}


import { promises as fs } from 'fs';
import path from 'path';

export type UserRole = 'admin' | 'user';

export type WidgetToggles = {
  managerTasks: boolean;
  specialistTasks: boolean;
  salesReport: boolean;
};

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  username: string;
  password: string;
  role: UserRole;
  widgets: WidgetToggles;
};

export type ApiUser = {
  id: string;
  name?: string;
  email?: string;
  [key: string]: any;
};

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const CREDENTIALS_FILE = path.join(DATA_DIR, 'generated_credentials.txt');

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readUsersFile(): Promise<{ users: UserRecord[] }> {
  await ensureDataDir();
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.users)) {
      throw new Error('Invalid users.json format');
    }
    return parsed;
  } catch (err) {
    // Initialize with default admin user
    const defaultData = {
      users: [
        {
          id: 'admin',
          name: 'Admin User',
          email: 'admin@test.com',
          username: 'admin@test.com',
          password: 'admin123',
          role: 'admin' as UserRole,
          widgets: {
            managerTasks: true,
            specialistTasks: true,
            salesReport: true,
          },
        },
      ],
    };
    await writeUsersFile(defaultData.users);
    return defaultData;
  }
}

async function writeUsersFile(users: UserRecord[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(USERS_FILE, JSON.stringify({ users }, null, 2), 'utf8');
}

export async function getAllUsers(): Promise<UserRecord[]> {
  const { users } = await readUsersFile();
  return users;
}

export async function saveAllUsers(users: UserRecord[]): Promise<void> {
  await writeUsersFile(users);
}

export function generatePassword(length = 12): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let pwd = '';
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

export async function appendGeneratedCredentials(lines: string[]): Promise<void> {
  if (!lines.length) return;
  await ensureDataDir();
  const content = lines.join('\n') + '\n';
  await fs.appendFile(CREDENTIALS_FILE, content, 'utf8');
}

export async function syncUsersFromApi(apiUsers: ApiUser[]): Promise<{ newUsers: UserRecord[] }> {
  const existing = await getAllUsers();
  const existingById = new Map(existing.map((u) => [u.id, u]));
  const existingByEmail = new Map(existing.map((u) => [u.email.toLowerCase(), u]));

  const newUsers: UserRecord[] = [];
  const credentialLines: string[] = [];

  for (const apiUser of apiUsers) {
    if (!apiUser || !apiUser.id) continue;

    if (existingById.has(apiUser.id)) continue;

    const name = typeof apiUser.name === 'string' && apiUser.name.trim().length > 0
      ? apiUser.name.trim()
      : `User ${apiUser.id}`;

    const email = typeof apiUser.email === 'string' && apiUser.email.trim().length > 0
      ? apiUser.email.trim().toLowerCase()
      : `${name.toLowerCase().replace(/\s+/g, '.')}+${apiUser.id}@example.local`;

    if (existingByEmail.has(email)) continue;

    const username = email;
    const password = generatePassword(12);

    const record: UserRecord = {
      id: apiUser.id,
      name,
      email,
      username,
      password,
      role: 'user',
      widgets: {
        managerTasks: true,
        specialistTasks: true,
        salesReport: true,
      },
    };

    newUsers.push(record);
    credentialLines.push(`${record.email}\t${record.password}`);
  }

  if (newUsers.length > 0) {
    const merged = [...existing, ...newUsers];
    await saveAllUsers(merged);
    await appendGeneratedCredentials(credentialLines);
  }

  return { newUsers };
}

export type PublicUser = Omit<UserRecord, 'password'>;

export function toPublicUser(user: UserRecord): PublicUser {
  const { password, ...rest } = user;
  return rest;
}

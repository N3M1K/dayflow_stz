import { createClient } from "@libsql/client";

export const db = createClient({
  url: "file:local.db",
});

export interface Task {
  id?: number;
  title: string;
  description?: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  completed?: boolean;
  color?: string;
}

export async function initDB() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      completed BOOLEAN DEFAULT 0,
      color TEXT DEFAULT '#3b82f6'
    )
  `);
}

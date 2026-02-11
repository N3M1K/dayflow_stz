import { Elysia, t } from "elysia";
import { staticPlugin } from "@elysiajs/static";
import { html } from "@elysiajs/html";
import { db, initDB, type Task } from "./db";

// Initialize Database
await initDB();

const app = new Elysia()
  .use(staticPlugin({ assets: "public", prefix: "" }))
  .use(html())
  .get("/", () => Bun.file("public/index.html"))
  .get("/api/tasks", async () => {
    const result = await db.execute("SELECT * FROM tasks ORDER BY startTime");
    return result.rows;
  })
  .post("/api/tasks", async ({ body }: { body: Task }) => {
    const { title, description, startTime, endTime, color } = body;
    await db.execute({
      sql: "INSERT INTO tasks (title, description, startTime, endTime, color) VALUES (?, ?, ?, ?, ?)",
      args: [title, description || "", startTime, endTime, color || "#3b82f6"],
    });
    return { success: true };
  }, {
    body: t.Object({
      title: t.String(),
      description: t.Optional(t.String()),
      startTime: t.String(),
      endTime: t.String(),
      color: t.Optional(t.String()),
      completed: t.Optional(t.Boolean())
    })
  })
  .put("/api/tasks/:id", async ({ params, body }: { params: { id: string }, body: Partial<Task> }) => {
    const id = params.id;
    const { title, description, startTime, endTime, completed, color } = body;

    // Construct dynamic update query
    const updates: string[] = [];
    const args: any[] = [];

    if (title !== undefined) { updates.push("title = ?"); args.push(title); }
    if (description !== undefined) { updates.push("description = ?"); args.push(description); }
    if (startTime !== undefined) { updates.push("startTime = ?"); args.push(startTime); }
    if (endTime !== undefined) { updates.push("endTime = ?"); args.push(endTime); }
    if (completed !== undefined) { updates.push("completed = ?"); args.push(completed ? 1 : 0); }
    if (color !== undefined) { updates.push("color = ?"); args.push(color); }

    args.push(id);

    await db.execute({
      sql: `UPDATE tasks SET ${updates.join(", ")} WHERE id = ?`,
      args: args
    });

    return { success: true };
  }, {
      body: t.Object({
        title: t.Optional(t.String()),
        description: t.Optional(t.String()),
        startTime: t.Optional(t.String()),
        endTime: t.Optional(t.String()),
        completed: t.Optional(t.Boolean()),
        color: t.Optional(t.String())
      })
  })
  .delete("/api/tasks/:id", async ({ params }: { params: { id: string } }) => {
    await db.execute({
        sql: "DELETE FROM tasks WHERE id = ?",
        args: [params.id]
    });
    return { success: true };
  })
  .get("/api/export", async ({ set }) => {
    const result = await db.execute("SELECT * FROM tasks ORDER BY startTime");
    const tasks = result.rows as unknown as Task[];

    const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    let md = `# Daily Plan - ${date}\n\n`;

    if (tasks.length === 0) {
        md += "_No tasks planned for today._";
    } else {
        tasks.forEach(task => {
            const status = task.completed ? "[x]" : "[ ]";
            md += `- ${status} **${task.startTime} - ${task.endTime}**: ${task.title}\n`;
            if (task.description) {
                md += `  > ${task.description}\n`;
            }
            md += "\n";
        });
    }

    set.headers["Content-Type"] = "text/plain";
    set.headers["Content-Disposition"] = `attachment; filename="daily-plan-${new Date().toISOString().split('T')[0]}.md"`;

    return md;
  })
  .listen(3001);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);

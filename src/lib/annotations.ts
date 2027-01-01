import { createServerFn } from "@tanstack/react-start";

export type Annotation = {
  id: string;
  note: string;
  selector: string;
  component: string;
  text: string;
  url: string;
  rect: { x: number; y: number; w: number; h: number };
  styles: Record<string, string>;
  overrides?: Record<string, string>;
  createdAt: number;
};

export const loadAnnotations = createServerFn({ method: "GET" }).handler(
  async (): Promise<Annotation[]> => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    try {
      const raw = await fs.readFile(path.join(process.cwd(), "annotations.json"), "utf-8");
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
);

export const saveAnnotations = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => d as Annotation[])
  .handler(async ({ data }) => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const file = path.join(process.cwd(), "annotations.json");
    await fs.writeFile(file, JSON.stringify(data, null, 2));
    return { ok: true, count: data.length };
  });

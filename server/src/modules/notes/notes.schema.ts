import { z } from "zod";

export const listNotesSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
});

export const createNoteSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
  }),
  body: z.object({
    content: z.string().trim().min(1).max(4000),
  }),
});

export const noteIdSchema = z.object({
  params: z.object({
    id: z.string().cuid(),
    noteId: z.string().cuid(),
  }),
});

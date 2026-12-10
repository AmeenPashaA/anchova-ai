import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import * as searchService from "./search.service.js";

export async function search(req: Request, res: Response) {
  const mode = req.body.mode === "keyword" ? "keyword" : "semantic";
  const topK = req.body.topK ?? env.RAG_TOP_K;
  const hits =
    mode === "keyword"
      ? await searchService.keywordLibrarySearch(
          req.user!.id,
          req.body.query,
          topK,
          req.body.collectionId,
        )
      : await searchService.semanticLibrarySearch(
          req.user!.id,
          req.body.query,
          topK,
          req.body.collectionId,
        );

  res.json({
    success: true,
    data: { hits, query: req.body.query, mode, collectionId: req.body.collectionId || null },
  });
}

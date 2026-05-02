"""FAISS vector store for resume chunks using LangChain 0.3.x + OpenAI embeddings."""
from __future__ import annotations

import os
from pathlib import Path
from typing import List

from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document

INDEX_DIR = Path(__file__).parent.parent / "data" / "faiss_index"


class ResumeVectorStore:
    def __init__(self, openai_api_key: str) -> None:
        self.embeddings = OpenAIEmbeddings(
            model="text-embedding-3-small",
            api_key=openai_api_key,
        )
        self._store: FAISS | None = None

    def build(self, chunks: List[dict]) -> None:
        """Create FAISS index from resume chunks and persist to disk."""
        docs = [
            Document(
                page_content=c["chunk"],
                metadata={"section": c["section"], "page": c["page"]},
            )
            for c in chunks
            if c.get("chunk")
        ]
        if not docs:
            raise ValueError("No chunks provided to build vector store.")

        self._store = FAISS.from_documents(docs, self.embeddings)
        INDEX_DIR.mkdir(parents=True, exist_ok=True)
        self._store.save_local(str(INDEX_DIR))

    def load(self) -> bool:
        """Load existing FAISS index from disk. Returns True on success."""
        if INDEX_DIR.exists():
            try:
                self._store = FAISS.load_local(
                    str(INDEX_DIR),
                    self.embeddings,
                    allow_dangerous_deserialization=True,
                )
                return True
            except Exception:
                pass
        return False

    def search(self, query: str, k: int = 5) -> List[str]:
        """Similarity search returning top-k chunk texts."""
        if self._store is None:
            loaded = self.load()
            if not loaded:
                return []
        docs = self._store.similarity_search(query, k=k)
        return [d.page_content for d in docs]

"use client";

import { useState } from "react";

export interface PhotoFallbackSubmit {
  filename: string;
  caption: string;
  previewUrl: string;
}

export function PhotoFallback({
  onSubmit,
}: {
  onSubmit: (input: PhotoFallbackSubmit) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [inputKey, setInputKey] = useState(0);

  function handleFile(next: File | null) {
    setFile(next);
    setError(null);
  }

  function handleSubmit() {
    if (!file) {
      return;
    }
    const trimmed = caption.trim();
    if (!trimmed) {
      setError("What is it?");
      return;
    }
    const filename = file.name.split(/[/\\]/).pop() ?? file.name;
    onSubmit({
      filename,
      caption: trimmed,
      previewUrl: URL.createObjectURL(file),
    });
    setFile(null);
    setCaption("");
    setError(null);
    setInputKey((current) => current + 1);
  }

  return (
    <div className="mt-4 rounded-2xl border border-dashed border-line px-4 py-3">
      <p className="text-xs uppercase tracking-[0.16em] text-muted">Photo fallback</p>
      <p className="mt-1 text-sm text-muted">
        Voice is better. Attach a still only when you cannot speak or type.
      </p>
      <label className="mt-3 block text-sm text-muted">
        Image
        <input
          key={inputKey}
          type="file"
          accept="image/*"
          className="mt-2 block w-full text-sm text-ink file:mr-3 file:rounded-full file:border-0 file:bg-pine-soft file:px-3 file:py-1.5 file:text-pine"
          onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
        />
      </label>
      {file ? (
        <label className="mt-3 block text-sm text-muted">
          What is it?
          <input
            type="text"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            placeholder="turkey sandwich on rye"
            className="mt-2 w-full rounded-2xl border border-line bg-white/70 p-3 text-ink"
          />
        </label>
      ) : null}
      {file ? (
        <button
          type="button"
          onClick={handleSubmit}
          className="mt-3 rounded-full border border-line px-4 py-1.5 text-sm text-muted hover:text-ink"
        >
          Log photo
        </button>
      ) : null}
      {error ? <p className="mt-2 text-sm text-clay">{error}</p> : null}
    </div>
  );
}

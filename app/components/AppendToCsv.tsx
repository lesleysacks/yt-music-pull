"use client";

import { useEffect, useState } from "react";
import {
  AppendError,
  appendLines,
  appendSupported,
  createNewFile,
  forgetFile,
  pickExistingFile,
  savedFileName,
} from "@/lib/masterCsv";

type Status = { kind: "ok" | "error"; text: string } | null;

// "Append to my CSV" control. getLines builds the CSV rows (no header) at click time.
export default function AppendToCsv({ getLines }: { getLines: () => string[] }) {
  const [supported, setSupported] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  // Browser-only check, so it runs after hydration to keep server and client HTML the same.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(appendSupported());
    savedFileName().then(setFileName);
  }, []);

  if (!supported) {
    return (
      <span className="small muted" title="Appending to a file on your computer needs Chrome or Edge on a desktop.">
        Append needs Chrome or Edge on a computer
      </span>
    );
  }

  function explain(err: unknown): string {
    if (err instanceof DOMException && err.name === "AbortError") return "";
    if (err instanceof DOMException && err.name === "NoModificationAllowedError") {
      return "The file is open in another program (like Excel). Close it and try again.";
    }
    if (err instanceof DOMException && err.name === "NotFoundError") {
      return "That file was moved or deleted. Choose it again.";
    }
    if (err instanceof Error) return err.message;
    return "Couldn't write to the file.";
  }

  async function run(pick?: "existing" | "new") {
    setBusy(true);
    setStatus(null);
    try {
      const handle =
        pick === "existing" ? await pickExistingFile() : pick === "new" ? await createNewFile() : undefined;
      if (handle) setFileName(handle.name);
      const lines = getLines();
      const name = await appendLines(lines, handle);
      setChoosing(false);
      setStatus({ kind: "ok", text: `Added ${lines.length} rows to ${name}` });
    } catch (err) {
      if (err instanceof AppendError && err.message === "NO_FILE") {
        setChoosing(true);
      } else {
        const text = explain(err);
        if (err instanceof DOMException && err.name === "NotFoundError") {
          await forgetFile();
          setFileName(null);
          setChoosing(true);
        }
        if (text) setStatus({ kind: "error", text });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="append">
      {!choosing ? (
        <>
          <button
            type="button"
            className="secondary"
            onClick={() => (fileName ? run() : setChoosing(true))}
            disabled={busy}
            title={fileName ? `Append to ${fileName}` : "Choose a CSV to keep adding to"}
          >
            {busy ? "Adding..." : fileName ? `Append to ${fileName}` : "Append to my CSV"}
          </button>
          {fileName && (
            <button type="button" className="link small" onClick={() => setChoosing(true)} disabled={busy}>
              change file
            </button>
          )}
        </>
      ) : (
        <>
          <button type="button" className="secondary" onClick={() => run("existing")} disabled={busy}>
            Choose existing CSV
          </button>
          <button type="button" className="secondary" onClick={() => run("new")} disabled={busy}>
            Create new CSV
          </button>
          <button type="button" className="link small" onClick={() => setChoosing(false)} disabled={busy}>
            cancel
          </button>
        </>
      )}
      {status && <span className={`small ${status.kind === "ok" ? "ok-text" : "error-text"}`}>{status.text}</span>}
    </span>
  );
}

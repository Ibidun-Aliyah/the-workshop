import { useRef, useState } from 'react';
import { BackupError, makeBackup, parseBackup } from '@/state/backup';
import { useStore } from '@/state/store';

/** Export / import a backup file, and start over. */
export function BackupPanel() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const replaceAll = useStore((s) => s.replaceAll);
  const resetAll = useStore((s) => s.resetAll);
  const updateSettings = useStore((s) => s.updateSettings);

  const exportFile = () => {
    const s = useStore.getState();
    const text = makeBackup({ version: s.version, activeLearnerId: s.activeLearnerId, learners: s.learners });
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `workshop-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    updateSettings({ lastBackupAt: new Date().toISOString() });
    setMessage('Backup downloaded. Keep it somewhere safe (Google Drive, a flash drive, or email it to yourself).');
  };

  const importFile = async (file: File) => {
    try {
      const data = parseBackup(await file.text());
      if (!confirm('Replace everything on this device with the backup? Your current progress will be overwritten.')) return;
      replaceAll(data);
      setMessage('Backup restored ✓');
    } catch (e) {
      setMessage(e instanceof BackupError ? e.message : 'Could not read that file.');
    }
  };

  return (
    <div className="stack">
      <div className="row">
        <button className="primary" onClick={exportFile}>
          Export backup
        </button>
        <button onClick={() => fileInput.current?.click()}>Import backup…</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void importFile(f);
            e.target.value = '';
          }}
        />
        <span className="spacer" />
        <button
          className="danger"
          onClick={() => {
            if (confirm('Reset ALL progress and settings? Export a backup first if you might want it back.')) resetAll();
          }}
        >
          Reset progress
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      <p className="muted small">Backups never include API keys.</p>
    </div>
  );
}

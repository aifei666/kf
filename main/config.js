import { app } from 'electron';
import fs from 'fs';
import path from 'path';

const DEFAULT_CONFIG = {
  narrowMode: true,
  theme: 'light', // 'light' | 'dark'
  width: 900, // used when narrowMode is false
  height: 640,
  closeToTray: true
};

export class ConfigStore {
  constructor() {
    this.path = path.join(app.getPath('userData'), 'config.json');
    this.data = { ...DEFAULT_CONFIG };
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.path)) {
        const raw = fs.readFileSync(this.path, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = { ...DEFAULT_CONFIG, ...parsed };
      } else {
        this._save();
      }
    } catch (err) {
      // If parsing fails, back up the bad file and reset to defaults
      try {
        const backupPath = this.path + '.bak';
        fs.copyFileSync(this.path, backupPath);
      } catch (e) {
        // ignore
      }
      this.data = { ...DEFAULT_CONFIG };
      this._save();
    }
  }

  _save() {
    try {
      fs.mkdirSync(path.dirname(this.path), { recursive: true });
      fs.writeFileSync(this.path, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to save config:', err);
    }
  }

  getAll() {
    return { ...this.data };
  }

  set(patch) {
    this.data = { ...this.data, ...patch };
    this._save();
    return this.getAll();
  }
}

export function getDefaultConfig() {
  return { ...DEFAULT_CONFIG };
}

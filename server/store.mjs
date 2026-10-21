import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
export function openStore(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const path = join(directory, 'edgebook.sqlite');
  const db = new DatabaseSync(path); chmodSync(path, 0o600);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS pair_codes (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, login TEXT NOT NULL, server TEXT NOT NULL, currency TEXT NOT NULL, mode INTEGER NOT NULL, last_sync INTEGER, UNIQUE(login,server));
    CREATE TABLE IF NOT EXISTS devices (hash TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL, account_id TEXT NOT NULL REFERENCES accounts(id), created INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS deals (account_id TEXT NOT NULL REFERENCES accounts(id), ticket TEXT NOT NULL, facts TEXT NOT NULL, PRIMARY KEY(account_id,ticket));
    CREATE TABLE IF NOT EXISTS syncs (id INTEGER PRIMARY KEY, account_id TEXT NOT NULL, at INTEGER NOT NULL, added INTEGER NOT NULL, duplicates INTEGER NOT NULL, conflicts INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS positions (account_id TEXT PRIMARY KEY REFERENCES accounts(id), facts TEXT NOT NULL, at INTEGER NOT NULL);
  `);
  return db;
}

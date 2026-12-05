'use client';

import React, { useState, useEffect } from 'react';
import { OfflineSyncQueueItem } from '@/lib/types';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  Database,
  Download,
  AlertTriangle,
} from 'lucide-react';

const OFFLINE_QUEUE_KEY = 'medicync_offline_sync_queue';

export function getOfflineQueue(): OfflineSyncQueueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function addToOfflineQueue(
  item: Omit<OfflineSyncQueueItem, 'id' | 'timestamp' | 'attempts' | 'status'>
): OfflineSyncQueueItem {
  const queue = getOfflineQueue();
  const newItem: OfflineSyncQueueItem = {
    ...item,
    id: `sync-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    attempts: 0,
    status: 'PENDING',
  };
  queue.push(newItem);
  if (typeof window !== 'undefined') {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  }
  return newItem;
}

export function clearOfflineQueue() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
  }
}

interface OfflineSyncManagerProps {
  onSyncComplete?: (syncedCount: number) => void;
  className?: string;
}

export function OfflineSyncManager({
  onSyncComplete,
  className = '',
}: OfflineSyncManagerProps) {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [queue, setQueue] = useState<OfflineSyncQueueItem[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string>('');

  const triggerAutoSync = React.useCallback(async () => {
    const currentQueue = getOfflineQueue();
    if (currentQueue.length === 0) return;

    setIsSyncing(true);
    setSyncStatusMsg(`Syncing ${currentQueue.length} offline packet(s) to MediSync Vault...`);

    const remaining: OfflineSyncQueueItem[] = [];
    let successCount = 0;

    for (const item of currentQueue) {
      try {
        const res = await fetch(item.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload),
        });
        if (res.ok) {
          successCount++;
        } else {
          remaining.push({ ...item, attempts: item.attempts + 1, status: 'FAILED' });
        }
      } catch {
        remaining.push({ ...item, attempts: item.attempts + 1, status: 'PENDING' });
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    }

    setQueue(remaining);
    setIsSyncing(false);

    if (successCount > 0) {
      setSyncStatusMsg(`Synced ${successCount} packet(s) securely.`);
      if (onSyncComplete) onSyncComplete(successCount);
    } else if (remaining.length > 0) {
      setSyncStatusMsg(`Sync paused: ${remaining.length} packet(s) remain buffered offline.`);
    }

    setTimeout(() => setSyncStatusMsg(''), 5000);
  }, [onSyncComplete]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const initTimer = window.setTimeout(() => {
      setIsOnline(navigator.onLine);
      setQueue(getOfflineQueue());
    }, 0);

    const handleOnline = () => {
      setIsOnline(true);
      void triggerAutoSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [triggerAutoSync]);

  const handleExportBackup = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(queue, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `medisync_offline_backup_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div
      className={`rounded-[18px] p-4 bg-[#fafbf8] border border-[#dbe3dd] shadow-[var(--shadow-sm)] text-[#17383a] ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Connectivity State */}
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
              isOnline
                ? 'bg-[#e5f1ec] border-[#b5d9ca] text-[#164e3e]'
                : 'bg-[#fef3c7] border-[#f2cf79] text-[#854d0e]'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          </div>
          <div>
            <p className="text-[13px] font-bold text-[#17383a] flex items-center gap-2">
              <span>{isOnline ? 'Online · Cloud Vault Connected' : 'Offline Mode · Local Cache'}</span>
              {queue.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#fef3c7] text-[#854d0e] border border-[#f2cf79] tnum">
                  {queue.length} queued
                </span>
              )}
            </p>
            <p className="text-[12px] text-[#536b60]">
              {isOnline
                ? 'Encrypted records commit immediately to the national vault.'
                : 'Outreach camp enrollments buffer locally with zero data loss.'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {queue.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[36px] px-3 py-1.5 rounded-full bg-white text-[#17383a] border border-[#bacbc1] hover:border-[#366f68] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                title="Download local JSON backup of queued outreach camp registrations"
              >
                <Download className="w-3.5 h-3.5 text-[#366f68]" />
                <span>Backup JSON</span>
              </button>

              <button
                type="button"
                onClick={triggerAutoSync}
                disabled={isSyncing || !isOnline}
                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#17383a] text-[#f2eee4] hover:bg-[#102e31] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Sync Queue Now'}</span>
              </button>
            </>
          )}

          {queue.length === 0 && (
            <span className="text-[12px] text-[#164e3e] font-semibold inline-flex items-center gap-1.5 bg-[#e5f1ec] px-3 py-1 rounded-full border border-[#b5d9ca]">
              <Database className="w-3.5 h-3.5" />
              All Records Synced
            </span>
          )}
        </div>
      </div>

      {syncStatusMsg && (
        <div className="mt-3 p-2.5 rounded-xl bg-[#edf2ed] border border-[#dbe3dd] text-[12px] text-[#17383a] flex items-center gap-2 font-medium">
          {syncStatusMsg.includes('paused') ? (
            <AlertTriangle className="w-3.5 h-3.5 text-[#dfa345] shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#366f68] shrink-0" />
          )}
          <span>{syncStatusMsg}</span>
        </div>
      )}
    </div>
  );
}

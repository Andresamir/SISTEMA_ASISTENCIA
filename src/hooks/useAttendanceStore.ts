import { useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { AttendanceRecord } from '../types';

const STORAGE_KEY = 'school_attendance';
const AUTO_ABSENT_FLAG_KEY = 'school_auto_absent_executed';

function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function useAttendanceStore() {
  const [records, setRecords] = useLocalStorage<AttendanceRecord[]>(STORAGE_KEY, []);
  const [autoAbsentFlags, setAutoAbsentFlags] = useLocalStorage<Record<string, boolean>>(AUTO_ABSENT_FLAG_KEY, {});

  useEffect(() => {
    const todayStr = getLocalDateString();
    const hasFutureRecords = records.some((r) => r.date > todayStr);
    if (hasFutureRecords) {
      setRecords((prev) => prev.filter((r) => r.date <= todayStr));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const todayStr = getLocalDateString();
    const hasFutureFlags = Object.keys(autoAbsentFlags).some((d) => d > todayStr);
    if (hasFutureFlags) {
      const cleaned: Record<string, boolean> = {};
      Object.entries(autoAbsentFlags).forEach(([d, v]) => {
        if (d <= todayStr) cleaned[d] = v;
      });
      setAutoAbsentFlags(cleaned);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addRecord = (record: AttendanceRecord) => {
    setRecords((prev) => [record, ...prev]);
  };

  const addMultipleRecords = (newRecords: AttendanceRecord[]) => {
    setRecords((prev) => [...newRecords, ...prev]);
  };

  const updateRecord = (id: string, updates: Partial<AttendanceRecord>) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const hasAttendanceToday = (studentId: string): boolean => {
    const today = getLocalDateString();
    return records.some((r) => r.studentId === studentId && r.date === today);
  };

  const hasAttendanceOnDate = (studentId: string, date: string): boolean => {
    return records.some((r) => r.studentId === studentId && r.date === date);
  };

  const getTodayRecords = (): AttendanceRecord[] => {
    const today = getLocalDateString();
    return records.filter((r) => r.date === today);
  };

  const getRecordsByDate = (date: string): AttendanceRecord[] => {
    return records.filter((r) => r.date === date);
  };

  const isAutoAbsentExecutedToday = (): boolean => {
    const today = getLocalDateString();
    return autoAbsentFlags[today] === true;
  };

  const isAutoCloseExecutedToday = isAutoAbsentExecutedToday;

  const markAutoAbsentExecuted = () => {
    const today = getLocalDateString();
    setAutoAbsentFlags((prev) => ({ ...prev, [today]: true }));
  };

  const markAutoCloseExecuted = markAutoAbsentExecuted;

  const clearAllRecords = () => {
    setRecords([]);
    setAutoAbsentFlags({});
  };

  return {
    records,
    setRecords,
    addRecord,
    addMultipleRecords,
    updateRecord,
    hasAttendanceToday,
    hasAttendanceOnDate,
    getTodayRecords,
    getRecordsByDate,
    isAutoCloseExecutedToday,
    isAutoAbsentExecutedToday,
    markAutoCloseExecuted,
    markAutoAbsentExecuted,
    clearAllRecords,
  };
}
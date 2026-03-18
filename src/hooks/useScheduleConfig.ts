import { useState, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { ScheduleConfig } from '../types';

const CORRECT_SCHEDULE: ScheduleConfig = {
  morning: {
    punctualityLimit: '07:40',
    lateLimit: '07:55',
    closeTime: '08:00',
  },
  afternoon: {
    punctualityLimit: '13:10',
    lateLimit: '13:25',
    closeTime: '13:30',
  },
};

const STORAGE_KEY = 'school_schedule_config';
const VERSION_KEY = 'school_schedule_version';
const CURRENT_VERSION = '2025-03-06-v5-no-starttime';

export function useScheduleConfig() {
  const [config, setConfig] = useLocalStorage<ScheduleConfig>(STORAGE_KEY, CORRECT_SCHEDULE);

  useEffect(() => {
    const savedVersion = localStorage.getItem(VERSION_KEY);
    if (savedVersion !== CURRENT_VERSION) {
      setConfig(CORRECT_SCHEDULE);
      localStorage.setItem(VERSION_KEY, CURRENT_VERSION);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { config, setConfig };
}
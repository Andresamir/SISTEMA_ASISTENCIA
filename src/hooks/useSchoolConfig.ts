import { useLocalStorage } from './useLocalStorage';

interface SchoolConfig {
  telegramBotToken: string;
}

const defaultConfig: SchoolConfig = {
  telegramBotToken: '8487670782:AAH5o6KGP4nUqsEhaQNgdlQs44KZrJ_QAuc',
};

export function useSchoolConfig() {
  const [config, setConfig] = useLocalStorage<SchoolConfig>('school_telegram_config', defaultConfig);

  return {
    config,
    setConfig,
    isConfigured: config.telegramBotToken.length > 0,
  };
}

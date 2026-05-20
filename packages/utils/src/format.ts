import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

export const formatDate = (date: Date | string): string => {
  return format(new Date(date), 'yyyy.MM.dd HH:mm', { locale: ko });
};

export const formatNumber = (num: number): string => {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
};

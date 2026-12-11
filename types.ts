export enum Currency {
  INR = 'INR',
  USD = 'USD',
  AED = 'AED',
  EUR = 'EUR',
}

export enum Category {
  TOP = 'Top',
  CONSULTATIONS = 'Consultations',
  LOVE = 'Love',
  MARRIAGE = 'Marriage',
  CAREER = 'Career',
  FINANCE = 'Finance',
  HEALTH = 'Health',
}

export enum SubCategory {
  LOVE = 'Love',
  MARRIAGE = 'Marriage',
  SECOND_MARRIAGE = 'Second Marriage',
  BREAKUP = 'Breakup',
  JOB = 'Job',
  WEALTH = 'Wealth',
  HEALTH = 'Health',
}

export interface Product {
  id: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  priceINR: number;
  category: Category;
  subCategory?: SubCategory;
  icon?: string;
  isPopular?: boolean;
  bullets: string[];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

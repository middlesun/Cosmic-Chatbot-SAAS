export enum Category {
  TOP = 'TOP',
  CONSULTATIONS = 'CONSULTATIONS',
  LOVE = 'LOVE',
  MARRIAGE = 'MARRIAGE',
  CAREER = 'CAREER',
  FINANCE = 'FINANCE',
  HEALTH = 'HEALTH',
}

export enum SubCategory {
  LOVE = 'LOVE',
  BREAKUP = 'BREAKUP',
  MARRIAGE = 'MARRIAGE',
  SECOND_MARRIAGE = 'SECOND_MARRIAGE',
  JOB = 'JOB',
  WEALTH = 'WEALTH',
  HEALTH = 'HEALTH',
}

export enum Currency {
  INR = 'INR',
  USD = 'USD',
  AED = 'AED',
  EUR = 'EUR',
}

export interface Product {
  id: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  priceINR: number;
  priceUSD?: number;
  category: Category;
  subCategory?: SubCategory;
  icon: string;
  isPopular?: boolean;
  bullets: string[];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

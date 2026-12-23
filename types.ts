export enum Currency {
  INR = 'INR',
  USD = 'USD',
}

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
  MARRIAGE = 'MARRIAGE',
  SECOND_MARRIAGE = 'SECOND_MARRIAGE',
  BREAKUP = 'BREAKUP',
  JOB = 'JOB',
  WEALTH = 'WEALTH',
  HEALTH = 'HEALTH',
}

export interface Product {
  id: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  priceINR: number;
  category: Category;
  subCategory?: SubCategory;
  icon: string;
  bullets: string[];
  isPopular?: boolean;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

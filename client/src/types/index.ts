export type ProfileType = 'student' | 'common';

export interface User {
  id: string;
  email: string;
  name: string;
  profile_type: ProfileType;
  monthly_income: number;
  spending_limit: number;
  savings_target: number;
  current_savings: number;
  currency: string;
  dark_mode: boolean;
  notifications_enabled: boolean;
  onboarding_completed: boolean;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  category: string;
  target_amount: number;
  saved_amount: number;
  remaining_amount: number;
  completion_percentage: number;
  deadline: string;
  icon: string;
}

export interface Expense {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  date: string;
  category: string;
  payment_method: string;
  description: string;
  source: 'manual' | 'bank_sync' | 'receipt_ocr';
}

export interface BudgetLimit {
  id: string;
  category: string;
  expense_type: 'fixed' | 'variable';
  monthly_limit: number;
  spent: number;
  remaining: number;
  utilization_pct: number;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  category: string;
  purchased: boolean;
  plan_period: 'daily' | 'weekly' | 'monthly';
  is_demo_price: boolean;
}

export type ExpiryStatus = 'EXPIRED' | 'EXPIRING SOON' | 'SAFE' | 'UNKNOWN';

export interface ExpiryProduct {
  id: string;
  name: string;
  category: string;
  manufacturing_date: string | null;
  expiry_date: string | null;
  batch_number: string;
  ocr_confirmed: boolean;
  image_data?: string | null;
  notes: string;
  status: ExpiryStatus;
  days_remaining: number | null;
  warning_message: string;
}

export interface InvoiceItem {
  name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  delivery_charge: number;
  discount: number;
  grand_total: number;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  is_read: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  billing_cycle: string;
  next_renewal_date: string;
  category: string;
  is_active: boolean;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  due_date: string;
  category: string;
  is_paid: boolean;
}

export interface LearningProgress {
  completed_articles: string[];
  watched_videos: string[];
  completed_awareness: string[];
  quiz_scores: Record<string, number>;
  badges: string[];
  challenges_completed: string[];
}

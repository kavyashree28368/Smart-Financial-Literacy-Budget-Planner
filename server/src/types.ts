export type ProfileType = 'student' | 'common';
export type ExpenseSource = 'manual' | 'bank_sync' | 'receipt_ocr';
export type ExpenseType = 'fixed' | 'variable';
export type PlanPeriod = 'daily' | 'weekly' | 'monthly';
export type Severity = 'info' | 'warning' | 'danger' | 'success';

export interface User {
  id: string;
  email: string;
  password_hash: string;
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
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  category: string;
  target_amount: number;
  saved_amount: number;
  deadline: string;
  icon: string;
  created_at: string;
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
  source: ExpenseSource;
  created_at: string;
}

export interface BudgetLimit {
  id: string;
  user_id: string;
  category: string;
  expense_type: ExpenseType;
  monthly_limit: number;
}

export interface GroceryItem {
  id: string;
  user_id: string;
  name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  category: string;
  purchased: boolean;
  expense_id?: string | null;
  plan_period: PlanPeriod;
  is_demo_price: boolean;
  created_at: string;
}

export interface ExpiryProduct {
  id: string;
  user_id: string;
  name: string;
  category: string;
  manufacturing_date: string | null;
  expiry_date: string | null;
  batch_number: string;
  ocr_confirmed: boolean;
  image_data?: string | null;
  notes: string;
  created_at: string;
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
  user_id: string;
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
  user_id: string;
  type: string;
  title: string;
  message: string;
  severity: Severity;
  is_read: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  billing_cycle: string;
  next_renewal_date: string;
  category: string;
  is_active: boolean;
}

export interface Bill {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  due_date: string;
  category: string;
  is_paid: boolean;
}

export interface LearningProgress {
  id: string;
  user_id: string;
  completed_articles: string[];
  watched_videos: string[];
  completed_awareness: string[];
  quiz_scores: Record<string, number>;
  badges: string[];
  challenges_completed: string[];
  updated_at: string;
}

export interface DatabaseSchema {
  users: User[];
  goals: Goal[];
  expenses: Expense[];
  budget_limits: BudgetLimit[];
  grocery_items: GroceryItem[];
  expiry_products: ExpiryProduct[];
  invoices: Invoice[];
  notifications: NotificationItem[];
  subscriptions: Subscription[];
  bills: Bill[];
  learning_progress: LearningProgress[];
}

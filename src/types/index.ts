export type PaymentStatus = 'paid' | 'unpaid';

export type TrainingContentDay = {
  day: number;
  items: string[];
};

export type Training = {
  id: string;
  name: string;
  days: number;
  dailyRate: number;
  isCustom: boolean;
  content: TrainingContentDay[];
};

export type TrainingSession = {
  id: string;
  trainingId: string;
  startDate: string;
  endDate: string;
  status: PaymentStatus;
  responsable: string;
  lieu: string;
};

export type SessionView = TrainingSession & {
  training: Training;
  hours: number;
  amount: number;
  month: string;
};

export type Profile = {
  id: string;
  fullName: string;
  birthDate: string | null;
  email: string | null;
  role: 'user' | 'admin';
};

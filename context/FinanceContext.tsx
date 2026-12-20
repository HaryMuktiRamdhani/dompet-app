import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { resources, type AppTranslations } from '@/constants/i18nConfig';
import { darkTheme, lightTheme, type ThemeColors } from '@/constants/theme';
import {
  DEFAULT_WALLET_PRESETS,
  type WalletGroup,
  type WalletLogoKey,
} from '@/constants/walletLogos';
import { USER_NAME, defaultCategories } from '@/data/mockData';
import type {
  Category,
  IconKey,
  Transaction,
  TransactionInput,
  TransactionType,
  Wallet,
} from '@/types/finance';
import { formatCurrency, type AppLanguage } from '@/utils/formatCurrency';

export interface UserProfile {
  name: string;
  bio: string;
  photoUri: string | null;
  budgetLimit: number;
}

export interface ManagedWallet extends Wallet {
  group: WalletGroup;
  logoKey: WalletLogoKey;
  subtitle: string;
  custom?: boolean;
}

export interface WalletInput {
  name: string;
  group: WalletGroup;
  logoKey?: WalletLogoKey;
  openingBalance: number;
}

interface SheetState {
  visible: boolean;
  editing: Transaction | null;
  initialType: TransactionType;
}

interface NewCategoryInput {
  name: string;
  icon: IconKey;
  type: 'expense' | 'income';
}

interface BaseWalletMeta {
  id: string;
  name: string;
  subtitle: string;
  openingBalance: number;
  group: WalletGroup;
  logoKey: WalletLogoKey;
  kind: Wallet['kind'];
  accent: Wallet['accent'];
  detail: Wallet['detail'];
  custom?: boolean;
  tone?: 'lime' | 'lavender' | 'dark';
  cardNumber?: string;
}

interface FinanceContextValue {
  hydrated: boolean;
  isAuthenticated: boolean;
  userEmail: string;
  login: (email: string, name?: string) => void;
  logout: () => void;
  userName: string;
  profile: UserProfile;
  updateProfile: (next: Partial<UserProfile>) => void;
  wallets: ManagedWallet[];
  addWallet: (input: WalletInput) => void;
  updateWallet: (id: string, input: Partial<WalletInput>) => void;
  deleteWallet: (id: string) => void;
  transactions: Transaction[];
  categories: Category[];
  totalBalance: number;
  getWallet: (id: string) => ManagedWallet | undefined;
  getCategory: (id: string) => Category | undefined;
  addTransaction: (input: TransactionInput) => void;
  updateTransaction: (id: string, input: TransactionInput) => void;
  deleteTransaction: (id: string) => void;
  clearAllTransactions: () => void;
  addCategory: (input: NewCategoryInput) => void;
  updateCategory: (id: string, input: NewCategoryInput) => void;
  removeCategory: (id: string) => void;
  readNotifIds: string[];
  markNotifRead: (id: string) => void;
  markAllNotifsRead: (ids: string[]) => void;
  resetReadNotifs: () => void;
  isDark: boolean;
  theme: ThemeColors;
  toggleTheme: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: AppTranslations;
  formatMoney: (value: number) => string;
  cloudSync: boolean;
  setCloudSync: (value: boolean) => void;
  dailyReminder: boolean;
  setDailyReminder: (value: boolean) => void;
  budgetAlert: boolean;
  setBudgetAlert: (value: boolean) => void;
  appLock: boolean;
  setAppLock: (value: boolean) => void;
  hideBalances: boolean;
  setHideBalances: (value: boolean) => void;
  sheet: SheetState;
  openAddSheet: (type?: TransactionType) => void;
  openEditSheet: (tx: Transaction) => void;
  closeSheet: () => void;
}

const KEYS = {
  auth: '@dompet_auth',
  profile: '@dompet_profile',
  categories: '@dompet_categories',
  wallets: '@dompet_wallets_v3', // ganti dari v2 supaya saldo lama ter-reset
  transactions: '@dompet_transactions_v1', // baru: simpan transaksi ke storage
  readNotifs: '@dompet_read_notifs',
  theme: '@dompet_is_dark',
  prefs: '@dompet_prefs',
} as const;

const DEFAULT_PROFILE: UserProfile = {
  name: USER_NAME,
  bio: 'Pengelola Keuangan Pribadi',
  photoUri: null,
  budgetLimit: 3_000_000,
};

function mapGroupToKind(group: WalletGroup): Wallet['kind'] {
  if (group === 'cash') return 'cash';
  if (group === 'ewallet') return 'ewallet';
  return 'bank';
}

function mapGroupToAccent(group: WalletGroup): Wallet['accent'] {
  if (group === 'cash') return 'lime';
  if (group === 'ewallet') return 'lavender';
  return 'dark';
}

function buildInitialWallets(): BaseWalletMeta[] {
  return DEFAULT_WALLET_PRESETS.map((preset, idx) => ({
    id: preset.id,
    name: preset.name,
    subtitle: preset.subtitle,
    openingBalance: 0, // mulai dari 0
    group: preset.group,
    logoKey: preset.logoKey,
    kind: mapGroupToKind(preset.group),
    accent: mapGroupToAccent(preset.group),
    detail: preset.subtitle,
    tone: idx === 0 ? 'lime' : idx % 2 === 1 ? 'lavender' : 'dark',
    cardNumber: '•••• ••••',
    custom: false,
  }));
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const byDateDesc = (a: Transaction, b: Transaction) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [walletDefs, setWalletDefs] = useState<BaseWalletMeta[]>(() => buildInitialWallets());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [isDark, setIsDark] = useState(true);
  const [language, setLanguageState] = useState<AppLanguage>('id');
  const [cloudSync, setCloudSync] = useState(false);
  const [dailyReminder, setDailyReminder] = useState(true);
  const [budgetAlert, setBudgetAlert] = useState(true);
  const [appLock, setAppLock] = useState(false);
  const [hideBalances, setHideBalances] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [sheet, setSheet] = useState<SheetState>({
    visible: false,
    editing: null,
    initialType: 'expense',
  });

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    i18n.changeLanguage(lang).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [
          rawAuth,
          rawProfile,
          rawWallets,
          rawTxs,
          rawCats,
          rawNotifs,
          rawTheme,
          rawPrefs,
        ] = await Promise.all([
          AsyncStorage.getItem(KEYS.auth),
          AsyncStorage.getItem(KEYS.profile),
          AsyncStorage.getItem(KEYS.wallets),
          AsyncStorage.getItem(KEYS.transactions),
          AsyncStorage.getItem(KEYS.categories),
          AsyncStorage.getItem(KEYS.readNotifs),
          AsyncStorage.getItem(KEYS.theme),
          AsyncStorage.getItem(KEYS.prefs),
        ]);
        if (!active) return;

        if (rawAuth) {
          const parsedAuth = JSON.parse(rawAuth) as { isAuthenticated?: boolean; email?: string };
          if (parsedAuth.isAuthenticated) {
            setIsAuthenticated(true);
            setUserEmail(parsedAuth.email ?? '');
          }
        }
        if (rawProfile) {
          const parsed = JSON.parse(rawProfile) as Partial<UserProfile>;
          setProfile({
            name: parsed.name?.trim() || USER_NAME,
            bio: parsed.bio?.trim() || DEFAULT_PROFILE.bio,
            photoUri: parsed.photoUri ?? null,
            budgetLimit:
              typeof parsed.budgetLimit === 'number' && parsed.budgetLimit > 0
                ? parsed.budgetLimit
                : DEFAULT_PROFILE.budgetLimit,
          });
        }
        if (rawWallets) {
          const parsedWallets = JSON.parse(rawWallets) as BaseWalletMeta[];
          if (Array.isArray(parsedWallets) && parsedWallets.length > 0) {
            setWalletDefs(
              parsedWallets.map((w) => ({
                ...w,
                kind: w.kind ?? mapGroupToKind(w.group),
                accent: w.accent ?? mapGroupToAccent(w.group),
                detail: w.detail ?? w.subtitle,
              })),
            );
          }
        }
        if (rawTxs) {
          const parsedTxs = JSON.parse(rawTxs) as Transaction[];
          if (Array.isArray(parsedTxs)) {
            setTransactions(parsedTxs.sort(byDateDesc));
          }
        }
        if (rawCats) {
          const parsedCats = JSON.parse(rawCats) as Category[];
          if (Array.isArray(parsedCats) && parsedCats.length > 0) setCategories(parsedCats);
        }
        if (rawNotifs) {
          const parsedNotifs = JSON.parse(rawNotifs) as string[];
          if (Array.isArray(parsedNotifs)) setReadNotifIds(parsedNotifs);
        }
        if (rawTheme !== null) setIsDark(rawTheme === 'true');
        if (rawPrefs) {
          const p = JSON.parse(rawPrefs) as Partial<{
            language: AppLanguage;
            cloudSync: boolean;
            dailyReminder: boolean;
            budgetAlert: boolean;
            appLock: boolean;
            hideBalances: boolean;
          }>;
          if (p.language === 'id' || p.language === 'en') {
            setLanguageState(p.language);
            i18n.changeLanguage(p.language).catch(() => {});
          }
          if (typeof p.cloudSync === 'boolean') setCloudSync(p.cloudSync);
          if (typeof p.dailyReminder === 'boolean') setDailyReminder(p.dailyReminder);
          if (typeof p.budgetAlert === 'boolean') setBudgetAlert(p.budgetAlert);
          if (typeof p.appLock === 'boolean') setAppLock(p.appLock);
          if (typeof p.hideBalances === 'boolean') setHideBalances(p.hideBalances);
        }
      } catch {
        // Lanjut dengan default
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      KEYS.auth,
      JSON.stringify({ isAuthenticated, email: userEmail }),
    ).catch(() => {});
  }, [isAuthenticated, userEmail, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile)).catch(() => {});
  }, [profile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEYS.wallets, JSON.stringify(walletDefs)).catch(() => {});
  }, [walletDefs, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEYS.transactions, JSON.stringify(transactions)).catch(() => {});
  }, [transactions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEYS.categories, JSON.stringify(categories)).catch(() => {});
  }, [categories, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEYS.readNotifs, JSON.stringify(readNotifIds)).catch(() => {});
  }, [readNotifIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      AsyncStorage.setItem(KEYS.theme, String(isDark)).catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [isDark, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      KEYS.prefs,
      JSON.stringify({
        language,
        cloudSync,
        dailyReminder,
        budgetAlert,
        appLock,
        hideBalances,
      }),
    ).catch(() => {});
  }, [language, cloudSync, dailyReminder, budgetAlert, appLock, hideBalances, hydrated]);

  const login = useCallback((email: string, name?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    setUserEmail(cleanEmail);
    setIsAuthenticated(true);
    if (name?.trim()) {
      setProfile((prev) => ({ ...prev, name: name.trim() }));
    }
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUserEmail('');
  }, []);

  const updateProfile = useCallback((next: Partial<UserProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...next,
      name: next.name !== undefined ? next.name.trim() || prev.name : prev.name,
      bio: next.bio !== undefined ? next.bio.trim() || DEFAULT_PROFILE.bio : prev.bio,
    }));
  }, []);

  const addWallet = useCallback((input: WalletInput) => {
    const label =
      input.group === 'cash' ? 'Uang Tunai' : input.group === 'ewallet' ? 'E-Wallet' : 'Bank Digital';
    setWalletDefs((prev) => [
      ...prev,
      {
        id: `w-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: input.name.trim(),
        subtitle: label,
        openingBalance: Math.max(0, input.openingBalance || 0),
        group: input.group,
        logoKey: input.logoKey ?? (input.group === 'cash' ? 'cash' : 'custom'),
        kind: mapGroupToKind(input.group),
        accent: mapGroupToAccent(input.group),
        detail: label,
        tone: input.group === 'cash' ? 'lime' : input.group === 'ewallet' ? 'lavender' : 'dark',
        cardNumber: '•••• ••••',
        custom: true,
      },
    ]);
  }, []);

  const updateWallet = useCallback((id: string, input: Partial<WalletInput>) => {
    setWalletDefs((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const group = input.group ?? w.group;
        const subtitle =
          group === 'cash' ? 'Uang Tunai' : group === 'ewallet' ? 'E-Wallet' : 'Bank Digital';
        return {
          ...w,
          name: input.name !== undefined ? input.name.trim() || w.name : w.name,
          group,
          subtitle,
          kind: mapGroupToKind(group),
          accent: mapGroupToAccent(group),
          detail: subtitle,
          logoKey: input.logoKey ?? w.logoKey,
          openingBalance:
            input.openingBalance !== undefined
              ? Math.max(0, input.openingBalance)
              : w.openingBalance,
        };
      }),
    );
  }, []);

  const deleteWallet = useCallback((id: string) => {
    setWalletDefs((prev) => prev.filter((w) => w.id !== id || !w.custom));
  }, []);

  const wallets = useMemo<ManagedWallet[]>(
    () =>
      walletDefs.map((w) => {
        let balance = w.openingBalance;
        for (const tx of transactions) {
          if (tx.type === 'expense' && tx.walletId === w.id) balance -= tx.amount;
          if (tx.type === 'income' && tx.walletId === w.id) balance += tx.amount;
          if (tx.type === 'transfer') {
            if (tx.walletId === w.id) balance -= tx.amount;
            if (tx.toWalletId === w.id) balance += tx.amount;
          }
        }
        return {
          ...w,
          kind: w.kind ?? mapGroupToKind(w.group),
          accent: w.accent ?? mapGroupToAccent(w.group),
          detail: w.detail ?? w.subtitle,
          balance,
        };
      }),
    [walletDefs, transactions],
  );

  const totalBalance = useMemo(
    () => wallets.reduce((sum, w) => sum + w.balance, 0),
    [wallets],
  );

  const getWallet = useCallback(
    (id: string) => wallets.find((w) => w.id === id),
    [wallets],
  );
  const getCategory = useCallback(
    (id: string) => categories.find((c) => c.id === id),
    [categories],
  );

  const addTransaction = useCallback((input: TransactionInput) => {
    const tx: Transaction = {
      ...input,
      id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    setTransactions((prev) => [tx, ...prev].sort(byDateDesc));
  }, []);

  const updateTransaction = useCallback((id: string, input: TransactionInput) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...input, id } : tx)).sort(byDateDesc),
    );
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  }, []);

  const clearAllTransactions = useCallback(() => {
    setTransactions([]);
  }, []);

  const addCategory = useCallback((input: NewCategoryInput) => {
    setCategories((prev) => [
      ...prev,
      { ...input, id: `cat-${Date.now()}-${Math.floor(Math.random() * 1000)}`, custom: true },
    ]);
  }, []);

  const updateCategory = useCallback((id: string, input: NewCategoryInput) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id && c.custom ? { ...c, ...input } : c)),
    );
  }, []);

  const removeCategory = useCallback((id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id || !c.custom));
  }, []);

  const markNotifRead = useCallback((id: string) => {
    setReadNotifIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const markAllNotifsRead = useCallback((ids: string[]) => {
    setReadNotifIds((prev) => Array.from(new Set([...prev, ...ids])));
  }, []);

  const resetReadNotifs = useCallback(() => {
    setReadNotifIds([]);
  }, []);

  const toggleTheme = useCallback(() => setIsDark((v) => !v), []);

  const formatMoney = useCallback(
    (value: number) => (hideBalances ? '••••••' : formatCurrency(value, language)),
    [hideBalances, language],
  );

  const t = useMemo<AppTranslations>(() => {
    const bundle = resources[language].translation;
    const dict = {} as AppTranslations;
    for (const key of Object.keys(bundle) as (keyof AppTranslations)[]) {
      dict[key] = i18n.t(key, { lng: language, defaultValue: bundle[key] });
    }
    return dict;
  }, [language]);

  const openAddSheet = useCallback((type: TransactionType = 'expense') => {
    setSheet({ visible: true, editing: null, initialType: type });
  }, []);
  const openEditSheet = useCallback((tx: Transaction) => {
    setSheet({ visible: true, editing: tx, initialType: tx.type });
  }, []);
  const closeSheet = useCallback(() => {
    setSheet((s) => ({ ...s, visible: false }));
  }, []);

  const value = useMemo<FinanceContextValue>(
    () => ({
      hydrated,
      isAuthenticated,
      userEmail,
      login,
      logout,
      userName: profile.name,
      profile,
      updateProfile,
      wallets,
      addWallet,
      updateWallet,
      deleteWallet,
      transactions,
      categories,
      totalBalance,
      getWallet,
      getCategory,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      clearAllTransactions,
      addCategory,
      updateCategory,
      removeCategory,
      readNotifIds,
      markNotifRead,
      markAllNotifsRead,
      resetReadNotifs,
      isDark,
      theme: isDark ? darkTheme : lightTheme,
      toggleTheme,
      language,
      setLanguage,
      t,
      formatMoney,
      cloudSync,
      setCloudSync,
      dailyReminder,
      setDailyReminder,
      budgetAlert,
      setBudgetAlert,
      appLock,
      setAppLock,
      hideBalances,
      setHideBalances,
      sheet,
      openAddSheet,
      openEditSheet,
      closeSheet,
    }),
    [
      hydrated,
      isAuthenticated,
      userEmail,
      login,
      logout,
      profile,
      updateProfile,
      wallets,
      addWallet,
      updateWallet,
      deleteWallet,
      transactions,
      categories,
      totalBalance,
      getWallet,
      getCategory,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      clearAllTransactions,
      addCategory,
      updateCategory,
      removeCategory,
      readNotifIds,
      markNotifRead,
      markAllNotifsRead,
      resetReadNotifs,
      isDark,
      toggleTheme,
      language,
      setLanguage,
      t,
      formatMoney,
      cloudSync,
      dailyReminder,
      budgetAlert,
      appLock,
      hideBalances,
      sheet,
      openAddSheet,
      openEditSheet,
      closeSheet,
    ],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance harus dipakai di dalam FinanceProvider');
  return ctx;
}
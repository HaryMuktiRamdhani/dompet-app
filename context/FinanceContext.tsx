import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { Session } from '@supabase/supabase-js';
import i18n, { resources, type AppTranslations } from '@/constants/i18nConfig';
import { darkTheme, lightTheme, type ThemeColors } from '@/constants/theme';
import type { WalletGroup, WalletLogoKey } from '@/constants/walletLogos';
import { USER_NAME, defaultCategories } from '@/data/mockData';
import { supabase } from '@/lib/supabase';
import type {
  Category,
  IconKey,
  Transaction,
  TransactionInput,
  TransactionType,
  Wallet,
} from '@/types/finance';
import { formatCurrency, type AppLanguage } from '@/utils/formatCurrency';

WebBrowser.maybeCompleteAuthSession();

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

interface AuthResult {
  error?: string;
  needsEmailConfirm?: boolean;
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
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  userName: string;
  profile: UserProfile;
  updateProfile: (next: Partial<UserProfile>) => void;
  wallets: ManagedWallet[];
  addWallet: (input: WalletInput) => Promise<{ wallet?: ManagedWallet; error?: string }>;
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
  addCategory: (input: NewCategoryInput) => Category;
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
  categories: '@dompet_categories',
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

function mapGroupToSubtitle(group: WalletGroup): string {
  if (group === 'cash') return 'Uang Tunai';
  if (group === 'ewallet') return 'E-Wallet';
  return 'Bank Digital';
}

function mapDbWallet(row: {
  id: string;
  name: string;
  subtitle: string | null;
  group: WalletGroup;
  logo_key: string | null;
  opening_balance: number | null;
  is_custom: boolean | null;
}): BaseWalletMeta {
  const group = row.group ?? 'cash';
  const subtitle = row.subtitle || mapGroupToSubtitle(group);
  return {
    id: row.id,
    name: row.name,
    subtitle,
    openingBalance: Number(row.opening_balance ?? 0),
    group,
    logoKey: (row.logo_key ?? (group === 'cash' ? 'cash' : 'custom')) as WalletLogoKey,
    kind: mapGroupToKind(group),
    accent: mapGroupToAccent(group),
    detail: subtitle,
    tone: group === 'cash' ? 'lime' : group === 'ewallet' ? 'lavender' : 'dark',
    cardNumber: '•••• ••••',
    custom: row.is_custom ?? true,
  };
}

function mapDbTx(row: {
  id: string;
  type: TransactionType;
  amount: number;
  note: string | null;
  date: string;
  wallet_id: string;
  to_wallet_id: string | null;
  category_id: string | null;
}): Transaction {
  return {
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    note: row.note ?? '',
    date: row.date,
    walletId: row.wallet_id,
    toWalletId: row.to_wallet_id ?? undefined,
    categoryId: row.category_id ?? '',
  };
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Email atau password salah.';
  if (lower.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk email kamu.';
  if (lower.includes('already registered')) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (lower.includes('password should be at least')) return 'Password minimal 6 karakter.';
  if (lower.includes('rate limit')) return 'Terlalu banyak percobaan. Tunggu beberapa saat.';
  return message;
}

function extractTokensFromUrl(url: string): { accessToken?: string; refreshToken?: string } {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const rawParams =
    hashIndex !== -1
      ? url.slice(hashIndex + 1)
      : queryIndex !== -1
        ? url.slice(queryIndex + 1)
        : '';
  const params = new URLSearchParams(rawParams);
  return {
    accessToken: params.get('access_token') ?? undefined,
    refreshToken: params.get('refresh_token') ?? undefined,
  };
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const byDateDesc = (a: Transaction, b: Transaction) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [walletDefs, setWalletDefs] = useState<BaseWalletMeta[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [isDark, setIsDark] = useState(true);
  const [language, setLanguageState] = useState<AppLanguage>('id');
  const [cloudSync, setCloudSync] = useState(true);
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

  // Menyimpan pemetaan temp-wallet-* -> UUID asli Supabase
 const walletIdMapRef = useRef(new Map<string, string>());
const pendingWalletPromisesRef = useRef(new Map<string, Promise<string | null>>());

  const userId = session?.user?.id ?? null;
  const userEmail = session?.user?.email ?? '';
  const isAuthenticated = Boolean(session?.user);

  const resolveWalletId = useCallback(async (id: string): Promise<string | null> => {
    if (!id) return null;
    if (!id.startsWith('temp-wallet-')) return id;
    const mapped = walletIdMapRef.current.get(id);
    if (mapped) return mapped;
    const pending = pendingWalletPromisesRef.current.get(id);
    if (pending) return await pending;
    return null;
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    i18n.changeLanguage(lang).catch(() => {});
  }, []);

  const loadUserData = useCallback(async (uid: string, fallbackName: string) => {
    try {
      const [profileRes, walletsRes, txsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase
          .from('wallets')
          .select('*')
          .eq('user_id', uid)
          .order('created_at', { ascending: true }),
        supabase
          .from('transactions')
          .select('*')
          .eq('user_id', uid)
          .order('date', { ascending: false }),
      ]);

      if (profileRes.data) {
        setProfile({
          name: profileRes.data.name?.trim() || fallbackName,
          bio: profileRes.data.bio?.trim() || DEFAULT_PROFILE.bio,
          photoUri: profileRes.data.photo_url ?? null,
          budgetLimit:
            typeof profileRes.data.budget_limit === 'number' && profileRes.data.budget_limit > 0
              ? profileRes.data.budget_limit
              : DEFAULT_PROFILE.budgetLimit,
        });
      } else {
        setProfile({ ...DEFAULT_PROFILE, name: fallbackName });
      }

      if (Array.isArray(walletsRes.data)) {
        setWalletDefs(walletsRes.data.map(mapDbWallet));
      }

      if (Array.isArray(txsRes.data)) {
        setTransactions(txsRes.data.map(mapDbTx).sort(byDateDesc));
      }
    } catch (err) {
      console.error('loadUserData error:', err);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!session?.user) return;
    const meta = session.user.user_metadata;
    const fallbackName =
      meta?.full_name || meta?.name || session.user.email?.split('@')[0] || USER_NAME;
    await loadUserData(session.user.id, fallbackName);
  }, [loadUserData, session]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [rawCats, rawNotifs, rawTheme, rawPrefs, sessionRes] = await Promise.all([
          AsyncStorage.getItem(KEYS.categories),
          AsyncStorage.getItem(KEYS.readNotifs),
          AsyncStorage.getItem(KEYS.theme),
          AsyncStorage.getItem(KEYS.prefs),
          supabase.auth.getSession(),
        ]);
        if (!active) return;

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

        const initialSession = sessionRes.data.session;
        setSession(initialSession);
        if (initialSession?.user) {
          const meta = initialSession.user.user_metadata;
          const fallbackName =
            meta?.full_name || meta?.name || initialSession.user.email?.split('@')[0] || USER_NAME;
          await loadUserData(initialSession.user.id, fallbackName);
        }
      } catch {
        // Lanjut dengan default
      } finally {
        if (active) setHydrated(true);
      }
    })();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (nextSession?.user) {
        const meta = nextSession.user.user_metadata;
        const fallbackName =
          meta?.full_name || meta?.name || nextSession.user.email?.split('@')[0] || USER_NAME;
        loadUserData(nextSession.user.id, fallbackName).catch(() => {});
      } else {
        setProfile(DEFAULT_PROFILE);
        setWalletDefs([]);
        setTransactions([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserData]);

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

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) return { error: translateAuthError(error.message) };
      return {};
    },
    [],
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<AuthResult> => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: name.trim() },
        },
      });
      if (error) return { error: translateAuthError(error.message) };
      if (!data.session) return { needsEmailConfirm: true };
      return {};
    },
    [],
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    try {
      const redirectTo = Linking.createURL('auth/callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error) return { error: translateAuthError(error.message) };
      if (!data?.url) return { error: 'Gagal membuka halaman login Google.' };

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'success' && result.url) {
        const { accessToken, refreshToken } = extractTokensFromUrl(result.url);
        if (accessToken && refreshToken) {
          const { error: sessionErr } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (sessionErr) return { error: translateAuthError(sessionErr.message) };
          return {};
        }
        return { error: 'Token sesi Google tidak ditemukan.' };
      }
      if (result.type === 'cancel' || result.type === 'dismiss') {
        return { error: 'Login Google dibatalkan.' };
      }
      return { error: 'Login Google gagal. Coba lagi.' };
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Terjadi kesalahan saat login Google.' };
    }
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const updateProfile = useCallback(
    (next: Partial<UserProfile>) => {
      setProfile((prev) => {
        const updated: UserProfile = {
          ...prev,
          ...next,
          name: next.name !== undefined ? next.name.trim() || prev.name : prev.name,
          bio: next.bio !== undefined ? next.bio.trim() || DEFAULT_PROFILE.bio : prev.bio,
        };
        if (userId) {
          supabase
            .from('profiles')
            .upsert({
              id: userId,
              name: updated.name,
              bio: updated.bio,
              photo_url: updated.photoUri,
              budget_limit: updated.budgetLimit,
              updated_at: new Date().toISOString(),
            })
            .then(({ error }) => {
              if (error) console.error('updateProfile error:', error);
            });
        }
        return updated;
      });
    },
    [userId],
  );

  // Optimistic create wallet: UI langsung update instan, sync ke Supabase di background
  const addWallet = useCallback(
    async (input: WalletInput): Promise<{ wallet?: ManagedWallet; error?: string }> => {
      if (!userId) return { error: 'Sesi login belum siap. Coba lagi.' };

      const cleanName = input.name.trim();
      if (!cleanName) return { error: 'Nama dompet tidak boleh kosong.' };

      const isDuplicate = walletDefs.some(
        (w) => w.name.trim().toLowerCase() === cleanName.toLowerCase(),
      );
      if (isDuplicate) {
        return { error: `Dompet "${cleanName}" sudah ada.` };
      }

      const label = mapGroupToSubtitle(input.group);
      const openingBalance = Math.max(0, input.openingBalance || 0);
      const logoKey = input.logoKey ?? (input.group === 'cash' ? 'cash' : 'custom');
      const tempId = `temp-wallet-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const optimisticMeta: BaseWalletMeta = {
        id: tempId,
        name: cleanName,
        subtitle: label,
        openingBalance,
        group: input.group,
        logoKey,
        kind: mapGroupToKind(input.group),
        accent: mapGroupToAccent(input.group),
        detail: label,
        tone: input.group === 'cash' ? 'lime' : input.group === 'ewallet' ? 'lavender' : 'dark',
        cardNumber: '•••• ••••',
        custom: true,
      };

      setWalletDefs((prev) => [...prev, optimisticMeta]);

      const syncPromise = (async (): Promise<string | null> => {
        const { data, error } = await supabase
          .from('wallets')
          .insert({
            user_id: userId,
            name: cleanName,
            subtitle: label,
            group: input.group,
            logo_key: logoKey,
            opening_balance: openingBalance,
            is_custom: true,
          })
          .select()
          .single();

        if (error || !data) {
          console.error('addWallet supabase error:', error);
          setWalletDefs((prev) => prev.filter((w) => w.id !== tempId));
          return null;
        }

        const mapped = mapDbWallet(data);
        walletIdMapRef.current.set(tempId, mapped.id);
        setWalletDefs((prev) => prev.map((w) => (w.id === tempId ? mapped : w)));
        setTransactions((prev) =>
          prev.map((tx) => ({
            ...tx,
            walletId: tx.walletId === tempId ? mapped.id : tx.walletId,
            toWalletId: tx.toWalletId === tempId ? mapped.id : tx.toWalletId,
          })),
        );
        return mapped.id;
      })();

      pendingWalletPromisesRef.current.set(tempId, syncPromise);
      syncPromise.finally(() => {
        pendingWalletPromisesRef.current.delete(tempId);
      });

      return {
        wallet: {
          ...optimisticMeta,
          balance: optimisticMeta.openingBalance,
        },
      };
    },
    [userId, walletDefs],
  );

  const updateWallet = useCallback(
    (id: string, input: Partial<WalletInput>) => {
      setWalletDefs((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          const group = input.group ?? w.group;
          const subtitle = mapGroupToSubtitle(group);
          const nextName = input.name !== undefined ? input.name.trim() || w.name : w.name;
          const nextLogo = input.logoKey ?? w.logoKey;
          const nextOpening =
            input.openingBalance !== undefined
              ? Math.max(0, input.openingBalance)
              : w.openingBalance;

          if (userId) {
            resolveWalletId(id).then((realId) => {
              if (!realId) return;
              supabase
                .from('wallets')
                .update({
                  name: nextName,
                  subtitle,
                  group,
                  logo_key: nextLogo,
                  opening_balance: nextOpening,
                })
                .eq('id', realId)
                .eq('user_id', userId)
                .then(({ error }) => {
                  if (error) console.error('updateWallet error:', error);
                });
            });
          }

          return {
            ...w,
            name: nextName,
            group,
            subtitle,
            kind: mapGroupToKind(group),
            accent: mapGroupToAccent(group),
            detail: subtitle,
            logoKey: nextLogo,
            openingBalance: nextOpening,
          };
        }),
      );
    },
    [userId, resolveWalletId],
  );

  const deleteWallet = useCallback(
    (id: string) => {
      setWalletDefs((prev) => prev.filter((w) => w.id !== id));
      setTransactions((prev) => prev.filter((tx) => tx.walletId !== id && tx.toWalletId !== id));
      if (userId) {
        resolveWalletId(id).then((realId) => {
          if (!realId) return;
          supabase
            .from('wallets')
            .delete()
            .eq('id', realId)
            .eq('user_id', userId)
            .then(({ error }) => {
              if (error) console.error('deleteWallet error:', error);
            });
        });
      }
    },
    [userId, resolveWalletId],
  );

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

  const totalBalance = useMemo(() => wallets.reduce((sum, w) => sum + w.balance, 0), [wallets]);

  const getWallet = useCallback((id: string) => wallets.find((w) => w.id === id), [wallets]);
  const getCategory = useCallback(
    (id: string) => categories.find((c) => c.id === id),
    [categories],
  );

  // Optimistic create transaction: saldo langsung bertambah / berkurang / transfer seketika
  const addTransaction = useCallback(
    (input: TransactionInput) => {
      const amount = Number(input.amount);
      if (!amount || amount <= 0) return;

      const tempId = `temp-tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const optimisticTx: Transaction = {
        ...input,
        amount,
        id: tempId,
        note: input.note ?? '',
        toWalletId: input.type === 'transfer' ? input.toWalletId : undefined,
        categoryId: input.type === 'transfer' ? '' : (input.categoryId ?? ''),
      };

      setTransactions((prev) => [optimisticTx, ...prev].sort(byDateDesc));

      if (!userId) return;

      (async () => {
        const realWalletId = await resolveWalletId(input.walletId);
        const realToWalletId =
          input.type === 'transfer' && input.toWalletId
            ? await resolveWalletId(input.toWalletId)
            : null;

        if (!realWalletId) {
          console.error('addTransaction gagal: wallet_id tidak valid / belum tersimpan.');
          return;
        }
        if (input.type === 'transfer' && !realToWalletId) {
          console.error('addTransaction gagal: to_wallet_id tidak valid / belum tersimpan.');
          return;
        }

        const { data, error } = await supabase
          .from('transactions')
          .insert({
            user_id: userId,
            type: input.type,
            amount,
            note: input.note ?? '',
            date: input.date,
            wallet_id: realWalletId,
            to_wallet_id: input.type === 'transfer' ? realToWalletId : null,
            category_id: input.type === 'transfer' ? null : (input.categoryId || null),
          })
          .select()
          .single();

        if (error || !data) {
          console.error('addTransaction supabase error:', error);
          return;
        }

        const savedTx = mapDbTx(data);
        setTransactions((prev) =>
          prev.map((tx) => (tx.id === tempId ? savedTx : tx)).sort(byDateDesc),
        );
      })();
    },
    [userId, resolveWalletId],
  );

  const updateTransaction = useCallback(
    (id: string, input: TransactionInput) => {
      const amount = Number(input.amount);
      setTransactions((prev) =>
        prev
          .map((tx) =>
            tx.id === id
              ? {
                  ...input,
                  amount,
                  id,
                  toWalletId: input.type === 'transfer' ? input.toWalletId : undefined,
                  categoryId: input.type === 'transfer' ? '' : (input.categoryId ?? ''),
                }
              : tx,
          )
          .sort(byDateDesc),
      );
      if (userId && !id.startsWith('temp-tx-')) {
        (async () => {
          const realWalletId = await resolveWalletId(input.walletId);
          const realToWalletId =
            input.type === 'transfer' && input.toWalletId
              ? await resolveWalletId(input.toWalletId)
              : null;
          if (!realWalletId) return;

          const { error } = await supabase
            .from('transactions')
            .update({
              type: input.type,
              amount,
              note: input.note ?? '',
              date: input.date,
              wallet_id: realWalletId,
              to_wallet_id: input.type === 'transfer' ? realToWalletId : null,
              category_id: input.type === 'transfer' ? null : (input.categoryId || null),
            })
            .eq('id', id)
            .eq('user_id', userId);

          if (error) console.error('updateTransaction supabase error:', error);
        })();
      }
    },
    [userId, resolveWalletId],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      if (userId && !id.startsWith('temp-tx-')) {
        supabase
          .from('transactions')
          .delete()
          .eq('id', id)
          .eq('user_id', userId)
          .then(({ error }) => {
            if (error) console.error('deleteTransaction supabase error:', error);
          });
      }
    },
    [userId],
  );

  const clearAllTransactions = useCallback(() => {
    setTransactions([]);
    if (userId) {
      supabase
        .from('transactions')
        .delete()
        .eq('user_id', userId)
        .then(({ error }) => {
          if (error) console.error('clearAllTransactions supabase error:', error);
        });
    }
  }, [userId]);

  const addCategory = useCallback((input: NewCategoryInput): Category => {
    const newCat: Category = {
      ...input,
      id: `cat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      custom: true,
    };
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  }, []);

  const updateCategory = useCallback((id: string, input: NewCategoryInput) => {
    setCategories((prev) => prev.map((c) => (c.id === id && c.custom ? { ...c, ...input } : c)));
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
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      logout,
      refreshData,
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
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      logout,
      refreshData,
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
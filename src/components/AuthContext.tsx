import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Role } from "../types";
import { logAudit } from "../lib/audit";

export interface CurrentUser {
  name: string;
  role: Role;
  email: string;
}

interface AuthContextValue {
  currentUser: CurrentUser | null;
  /** Pesan alasan sesi berakhir (kedaluwarsa / tidak aktif), tampil di halaman Login */
  notice: string | null;
  login: (user: CurrentUser) => void;
  logout: (opts?: { silent?: boolean }) => void;
}

interface Session {
  user: CurrentUser;
  loginAt: number;
  lastActive: number;
}

const AuthContext = createContext<AuthContextValue>({
  currentUser: null,
  notice: null,
  login: () => {},
  logout: () => {},
});

const STORAGE_KEY = "ahms_session";
/** Sesi habis total 8 jam setelah login */
export const SESSION_MAX_MS = 8 * 60 * 60 * 1000;
/** Logout otomatis jika tidak ada aktivitas selama 30 menit */
export const IDLE_MAX_MS = 30 * 60 * 1000;
const CHECK_EVERY_MS = 30 * 1000;

function expiredReason(s: Session, now: number): string | null {
  if (now - s.loginAt > SESSION_MAX_MS) return "Sesi Anda berakhir (maksimal 8 jam). Silakan login kembali.";
  if (now - s.lastActive > IDLE_MAX_MS) return "Anda keluar otomatis karena tidak ada aktivitas selama 30 menit.";
  return null;
}

function readSession(): { session: Session | null; notice: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { session: null, notice: null };
    const s = JSON.parse(raw) as Session;
    if (!s?.user?.name || !s.user.role) return { session: null, notice: null };
    const reason = expiredReason(s, Date.now());
    if (reason) {
      logAudit({ user: s.user.name, role: s.user.role, category: "auth", result: "failure", action: `Sesi berakhir otomatis: ${reason}` });
      localStorage.removeItem(STORAGE_KEY);
      return { session: null, notice: reason };
    }
    return { session: s, notice: null };
  } catch {
    return { session: null, notice: null };
  }
}

function writeSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage tidak tersedia (mis. private browsing) — sesi bertahan di memori saja
  }
}

/**
 * AUTENTIKASI (demo, tanpa backend):
 *  - Sesi disimpan di localStorage bersama waktu login & aktivitas terakhir.
 *  - Sesi kedaluwarsa otomatis: maksimal 8 jam, atau 30 menit tanpa aktivitas.
 *  - Role di sini hanya "label sesi"; App.tsx selalu mencocokkan ulang ke daftar
 *    user aktif, jadi mengubah localStorage tidak bisa menaikkan hak akses.
 * Untuk produksi, ganti dengan login ke server (token/cookie httpOnly).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readSession);
  const [session, setSession] = useState<Session | null>(initial.session);
  const [notice, setNotice] = useState<string | null>(initial.notice);
  const lastActiveRef = useRef<number>(initial.session?.lastActive ?? Date.now());

  useEffect(() => {
    if (!session) return;

    const touch = () => {
      lastActiveRef.current = Date.now();
    };
    const events = ["click", "keydown", "touchstart", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));

    const id = window.setInterval(() => {
      const now = Date.now();
      const next: Session = { ...session, lastActive: lastActiveRef.current };
      const reason = expiredReason(next, now);
      if (reason) {
        logAudit({ user: session.user.name, role: session.user.role, category: "auth", result: "failure", action: `Sesi berakhir otomatis: ${reason}` });
        writeSession(null);
        setNotice(reason);
        setSession(null);
      } else {
        writeSession(next);
      }
    }, CHECK_EVERY_MS);

    return () => {
      events.forEach((e) => window.removeEventListener(e, touch));
      window.clearInterval(id);
    };
  }, [session]);

  const login = (user: CurrentUser) => {
    const now = Date.now();
    const s: Session = { user, loginAt: now, lastActive: now };
    lastActiveRef.current = now;
    logAudit({ user: user.name, role: user.role, category: "auth", result: "success", action: "Login berhasil" });
    writeSession(s);
    setNotice(null);
    setSession(s);
  };

  const logout = (opts?: { silent?: boolean }) => {
    if (!opts?.silent && session) {
      logAudit({ user: session.user.name, role: session.user.role, category: "auth", result: "success", action: "Logout" });
    }
    writeSession(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser: session?.user ?? null, notice, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

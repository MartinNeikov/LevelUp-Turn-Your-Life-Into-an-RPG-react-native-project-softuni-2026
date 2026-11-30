import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

const ATTRIBUTES = [
  "Strength",
  "Intelligence",
  "Discipline",
  "Endurance",
  "Charisma",
  "Creativity",
];

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const latestSession = useRef(null);
  const pauseSessionUpdates = useRef(false);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    let authVersion = 0;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted.current) return;

      authVersion += 1;
      latestSession.current = nextSession;

      if (!pauseSessionUpdates.current) {
        setSession(nextSession);
      }

      setIsLoading(false);
    });

    const restoreVersion = authVersion;

    async function restoreSession() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (
          !isMounted.current ||
          authVersion !== restoreVersion
        ) {
          return;
        }

        latestSession.current = data.session;

        if (!pauseSessionUpdates.current) {
          setSession(data.session);
        }
      } catch (error) {
        console.warn("Could not restore session:", error.message);
      } finally {
        if (isMounted.current) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted.current = false;
      subscription.unsubscribe();
    };
  }, []);

  // При регистрация изчакваме signup + logout да приключат,
  // преди навигаторът да реагира на временната автоматична сесия.
  const runWithoutAuthRedirect = useCallback(async (operation) => {
    if (pauseSessionUpdates.current) {
      throw new Error("Another authentication operation is in progress.");
    }

    pauseSessionUpdates.current = true;

    try {
      return await operation();
    } finally {
      pauseSessionUpdates.current = false;

      if (isMounted.current) {
        setSession(latestSession.current);
      }
    }
  }, []);

  const user = session?.user ?? null;
  const storedAttributes = user?.user_metadata?.focus_attributes;

  const selectedAttributes = Array.isArray(storedAttributes)
    ? storedAttributes
    : [];

  const hasChosenPath =
    selectedAttributes.length >= 2 &&
    selectedAttributes.length <= 3 &&
    new Set(selectedAttributes).size === selectedAttributes.length &&
    selectedAttributes.every((attribute) =>
      ATTRIBUTES.includes(attribute),
    );

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isLoading,
        selectedAttributes,
        hasChosenPath,
        runWithoutAuthRedirect,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
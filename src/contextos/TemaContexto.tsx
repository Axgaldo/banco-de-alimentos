import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Tema = 'claro' | 'oscuro';

const CLAVE_TEMA = 'tema';

interface ValorTema {
  tema: Tema;
  alternarTema: () => void;
}

const ContextoTema = createContext<ValorTema | null>(null);

function temaDelDocumento(): Tema {
  if (typeof document !== 'undefined') {
    const actual = document.documentElement.dataset.tema;
    if (actual === 'claro' || actual === 'oscuro') return actual;
  }
  return 'claro';
}

export function ProveedorTema({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(temaDelDocumento);

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  const alternarTema = useCallback(() => {
    setTema((anterior) => {
      const nuevo: Tema = anterior === 'claro' ? 'oscuro' : 'claro';
      try {
        localStorage.setItem(CLAVE_TEMA, nuevo);
      } catch {
        // Sin almacenamiento local: el cambio solo dura esta visita.
      }
      return nuevo;
    });
  }, []);

  const valor = useMemo(() => ({ tema, alternarTema }), [tema, alternarTema]);

  return <ContextoTema.Provider value={valor}>{children}</ContextoTema.Provider>;
}

export function useTema(): ValorTema {
  const contexto = useContext(ContextoTema);
  if (!contexto) throw new Error('useTema debe usarse dentro de ProveedorTema');
  return contexto;
}

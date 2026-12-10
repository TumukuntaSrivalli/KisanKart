import React, { createContext, useContext, useEffect, useState } from 'react';

interface RouterContextValue {
  pathname: string;
  search: string;
  params: Record<string, string>;
  navigate: (to: string, opts?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue | undefined>(undefined);
const ParamsContext = createContext<Record<string, string>>({});

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loc, setLoc] = useState(() => ({
    pathname: window.location.pathname,
    search: window.location.search,
  }));

  useEffect(() => {
    const onPop = () => {
      setLoc({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (to: string, opts?: { replace?: boolean }) => {
    if (opts?.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    const url = new URL(to, window.location.origin);
    setLoc({ pathname: url.pathname, search: url.search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <RouterContext.Provider value={{ pathname: loc.pathname, search: loc.search, params: {}, navigate }}>
      {children}
    </RouterContext.Provider>
  );
};

export function useLocation() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useLocation must be used inside RouterProvider');
  return { pathname: ctx.pathname, search: ctx.search };
}

export function useNavigate() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useNavigate must be used inside RouterProvider');
  return ctx.navigate;
}

export function useSearchParams(): [URLSearchParams] {
  const { search } = useLocation();
  return [new URLSearchParams(search)];
}

export function useParams(): Record<string, string> {
  return useContext(ParamsContext);
}

export const Link: React.FC<
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }
> = ({ to, onClick, children, ...rest }) => {
  const navigate = useNavigate();
  return (
    <a
      href={to}
      onClick={(e) => {
        if (onClick) onClick(e);
        if (!e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          navigate(to);
        }
      }}
      {...rest}
    >
      {children}
    </a>
  );
};

export const Navigate: React.FC<{ to: string; replace?: boolean }> = ({ to, replace }) => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace });
  }, [to, replace]);
  return null;
};

export function matchPath(pattern: string, pathname: string): Record<string, string> | null {
  if (pattern === '*') return {};
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -2);
    if (pathname === prefix || pathname.startsWith(prefix + '/')) {
      return { '*': pathname.slice(prefix.length) };
    }
    return null;
  }

  const pParts = pattern.replace(/\/+$/, '').split('/').filter(Boolean);
  const uParts = pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  if (pParts.length !== uParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < pParts.length; i++) {
    if (pParts[i].startsWith(':')) {
      params[pParts[i].slice(1)] = decodeURIComponent(uParts[i]);
    } else if (pParts[i] !== uParts[i]) {
      return null;
    }
  }
  return params;
}

export interface RouteProps {
  path?: string;
  index?: boolean;
  element: React.ReactNode;
}

export const Route: React.FC<RouteProps> = ({ element }) => <>{element}</>;

export const Routes: React.FC<{ basePath?: string; children: React.ReactNode }> = ({ basePath = '', children }) => {
  const { pathname } = useLocation();
  const childArray = React.Children.toArray(children) as React.ReactElement<RouteProps>[];

  for (const child of childArray) {
    if (!React.isValidElement(child)) continue;
    const { path, index, element } = child.props;
    const fullPattern = index ? (basePath || '/') : path === '*' ? '*' : `${basePath}${path?.startsWith('/') ? path : `/${path || ''}`}`;
    const matched = matchPath(fullPattern, pathname);
    if (matched) {
      return <ParamsContext.Provider value={matched}>{element}</ParamsContext.Provider>;
    }
  }

  return null;
};

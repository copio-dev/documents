/**
 * Lightweight, zero-dependency client-side Hash Router for Copio SPA.
 */

export const ROUTES = [
  { path: '/', name: 'home' },
  { path: '/add', name: 'add' },
  { path: '/scan', name: 'scan' },
  { path: '/doc/:id', name: 'doc-view' },
  { path: '/doc/:id/edit', name: 'doc-edit' },
  { path: '/sync', name: 'sync-host' },
  { path: '/sync/:peer', name: 'sync-join' },
];

export class SimpleRouter {
  #routes = [];
  #listeners = new Set();
  #currentRoute = null;
  // Browsers fire both `hashchange` and `popstate` for a single hash navigation, and
  // navigate() also routes synchronously. Event-driven routing is therefore de-duplicated
  // against the last handled path so listeners only run once per navigation.
  #handleHashChange = () => this.handleRoute({ force: false });
  #handlePopState = () => this.handleRoute({ force: false });

  constructor(routes = ROUTES) {
    this.#routes = routes;

    window.addEventListener('hashchange', this.#handleHashChange);
    window.addEventListener('popstate', this.#handlePopState);
  }

  destroy() {
    window.removeEventListener('hashchange', this.#handleHashChange);
    window.removeEventListener('popstate', this.#handlePopState);
    this.#listeners.clear();
  }

  get currentRoute() {
    return this.#currentRoute;
  }

  onRouteChange(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  getHashPath() {
    const hash = window.location.hash;
    if (!hash || hash === '#' || hash === '#/') return '/';
    return hash.startsWith('#') ? hash.slice(1) : hash;
  }

  navigate(path) {
    const targetHash = path === '/' ? '' : `#${path}`;
    const hashChanged = window.location.hash !== targetHash;
    if (hashChanged) {
      if (path === '/') {
        window.history.pushState({}, '', window.location.pathname + window.location.search);
      } else {
        // Note: Chromium fires `popstate` synchronously here, which may already route.
        window.location.hash = targetHash;
      }
    }
    // Re-navigating to the current path is an explicit request to re-run it (e.g. tapping
    // "+" while on #/add), so force. Otherwise de-dupe against the popstate that may
    // already have handled this navigation.
    this.handleRoute({ force: !hashChanged });
  }

  /**
   * Resolve the current hash and notify listeners.
   * @param {{ force?: boolean }} [options] When `force` is false, does nothing if the
   *   path is unchanged since the last handled route (used for browser events).
   */
  handleRoute({ force = true } = {}) {
    const currentPath = this.getHashPath();
    if (!force && this.#currentRoute && this.#currentRoute.path === currentPath) {
      return this.#currentRoute;
    }
    for (const route of this.#routes) {
      const params = this.#matchRoute(route.path, currentPath);
      if (params !== null) {
        const routeData = {
          name: route.name,
          path: currentPath,
          params,
        };
        this.#currentRoute = routeData;
        for (const listener of this.#listeners) {
          listener(routeData);
        }
        return routeData;
      }
    }

    const fallback = { name: 'home', path: '/', params: {} };
    this.#currentRoute = fallback;
    for (const listener of this.#listeners) {
      listener(fallback);
    }
    return fallback;
  }

  #matchRoute(pattern, path) {
    const patternParts = pattern.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);

    if (patternParts.length !== pathParts.length) return null;

    const params = {};
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        const paramName = patternParts[i].slice(1);
        params[paramName] = pathParts[i];
      } else if (patternParts[i] !== pathParts[i]) {
        return null;
      }
    }
    return params;
  }
}

export const router = new SimpleRouter(ROUTES);

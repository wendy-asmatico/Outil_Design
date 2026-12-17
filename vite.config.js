import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// En développement, Vite sert aussi l'API (mêmes fichiers que les fonctions Cloudflare de production).
// Les clés sont lues dans .env et restent côté serveur.
//   POST /api/generate               -> une maquette
//   GET  /api/quotas                 -> suivi des quotas gratuits
//   POST /api/quotas/reinitialiser   -> oublie les IA mémorisées comme indisponibles
function apiLocale(env) {
  return {
    name: 'api-locale',
    configureServer(server) {
      const charger = async () => {
        const providers = await server.ssrLoadModule('/server/providers/index.js');
        const persistance = await server.ssrLoadModule('/server/persistance-locale.js');
        if (!providers.__etatCharge) { persistance.chargerEtat(providers); }
        return { providers, persistance };
      };
      const repondre = (res, { status, corps }) => {
        res.statusCode = status;
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(corps));
      };
      const lireCorps = async (req) => { let c = ''; for await (const m of req) c += m; return c; };

      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '').split('?')[0];
        if (!url.startsWith('/api/')) return next();
        try {
          const { providers, persistance } = await charger();
          if (url === '/api/generate' && req.method === 'POST') {
            const { traiterGeneration } = await server.ssrLoadModule('/server/generer.js');
            const r = await traiterGeneration(JSON.parse((await lireCorps(req)) || 'null'), env);
            persistance.sauverEtat(providers);
            return repondre(res, r);
          }
          if (url === '/api/quotas' && req.method === 'GET') {
            const { traiterQuotas } = await server.ssrLoadModule('/server/quotas.js');
            return repondre(res, traiterQuotas(env));
          }
          if (url === '/api/quotas/reinitialiser' && req.method === 'POST') {
            providers.reinitialiserIndisponibilites();
            persistance.sauverEtat(providers);
            const { traiterQuotas } = await server.ssrLoadModule('/server/quotas.js');
            return repondre(res, traiterQuotas(env));
          }
          return repondre(res, { status: 404, corps: { erreur: 'Adresse inconnue.' } });
        } catch (e) {
          return repondre(res, { status: 500, corps: { erreur: `Erreur serveur : ${e.message}` } });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return {
    plugins: [react(), apiLocale(env)],
    server: { port: 5173, open: true },
  };
});

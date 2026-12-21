import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

function netlifyFunctionsPlugin(): Plugin {
  const handleApiRequest = async (req: any, res: any, next: any) => {
    const rawUrl = req.url || '';
    if (!rawUrl.startsWith('/api/') && !rawUrl.startsWith('/.netlify/functions/')) {
      return next();
    }

    try {
      const parsedUrl = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
      let functionName = '';
      if (rawUrl.startsWith('/api/')) {
        functionName = parsedUrl.pathname.replace('/api/', '').split('/')[0];
      } else {
        functionName = parsedUrl.pathname.replace('/.netlify/functions/', '').split('/')[0];
      }

      // Read request body as Buffer
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
      }
      const bodyBuffer = Buffer.concat(chunks);

      // Load matching function handler
      let handlerModule: any = null;
      if (functionName === 'version-history') {
        handlerModule = await import('./netlify/functions/version-history');
      } else if (functionName === 'save-version') {
        handlerModule = await import('./netlify/functions/save-version');
      } else if (functionName === 'save-version-file') {
        handlerModule = await import('./netlify/functions/save-version-file');
      } else if (functionName === 'restore-version') {
        handlerModule = await import('./netlify/functions/restore-version');
      } else if (functionName === 'download-archive') {
        handlerModule = await import('./netlify/functions/download-archive');
      }

      if (!handlerModule || (!handlerModule.default && !handlerModule.handler)) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ error: `Function '${functionName}' not found.` }));
      }

      // Support Netlify Functions v2 (default export taking Web Request)
      if (typeof handlerModule.default === 'function') {
        const method = req.method || 'GET';
        const webReq = new Request(parsedUrl.toString(), {
          method,
          headers: req.headers as any,
          body: ['GET', 'HEAD'].includes(method) ? undefined : bodyBuffer,
        });
        const webRes: Response = await handlerModule.default(webReq, {} as any);
        res.statusCode = webRes.status;
        webRes.headers.forEach((v, k) => {
          res.setHeader(k, v);
        });
        const arrBuf = await webRes.arrayBuffer();
        return res.end(Buffer.from(arrBuf));
      }

      const bodyStr = bodyBuffer.toString('utf8');
      const queryParams: Record<string, string> = {};
      parsedUrl.searchParams.forEach((v, k) => {
        queryParams[k] = v;
      });

      const event = {
        rawUrl,
        rawQuery: parsedUrl.search.replace(/^\?/, ''),
        path: parsedUrl.pathname,
        httpMethod: req.method || 'GET',
        headers: req.headers,
        multiValueHeaders: {},
        queryStringParameters: queryParams,
        multiValueQueryStringParameters: {},
        body: bodyStr,
        isBase64Encoded: false,
      };

      const result = await handlerModule.handler(event, {} as any);

      res.statusCode = result.statusCode || 200;
      if (result.headers) {
        for (const [k, v] of Object.entries(result.headers)) {
          res.setHeader(k, v as any);
        }
      }

      if (result.isBase64Encoded && result.body) {
        res.end(Buffer.from(result.body, 'base64'));
      } else {
        res.end(result.body || '');
      }
    } catch (err: any) {
      console.error('Error handling local Netlify Function API:', err);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err.message }));
    }
  };

  return {
    name: 'netlify-functions-middleware',
    configureServer(server) {
      server.middlewares.use(handleApiRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleApiRequest);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), netlifyFunctionsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'charts-vendor': ['recharts'],
          'icons-vendor': ['lucide-react'],
        },
      },
    },
  },
  server: {
    port: 3000,
    open: false,
    host: true
  }
})

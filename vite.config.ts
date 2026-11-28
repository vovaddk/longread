import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { renderChartCss, renderOrders, renderRange, renderRhythm } from './src/charts/render.ts';
import { renderScrollyFigure } from './src/charts/lens.ts';

/**
 * Renders the figures into index.html at build (and dev) time, so the page is
 * complete without JavaScript. Data-dependent CSS (the :has() selectors and the
 * lamp keyframes) is exposed as a virtual stylesheet.
 */
function figures(): Plugin {
  const blocks: Record<string, () => string> = {
    orders: renderOrders,
    range: renderRange,
    rhythm: renderRhythm,
    lens: renderScrollyFigure,
  };
  const VIRTUAL = 'virtual:chart.css';
  const RESOLVED = `\0${VIRTUAL}`;

  return {
    name: 'longread-figures',
    resolveId(id) {
      return id === VIRTUAL ? RESOLVED : undefined;
    },
    load(id) {
      return id === RESOLVED ? renderChartCss() : undefined;
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<!--\s*figure:(\w+)\s*-->/g, (match, name: string) => {
          const render = blocks[name];
          if (!render) throw new Error(`Unknown figure placeholder: ${match}`);
          return render();
        });
      },
    },
  };
}

/**
 * Preloads the two faces visible above the fold (hashed file names are only
 * known after bundling), so the text paints in its final font sooner.
 */
function preloadFonts(names: string[]): Plugin {
  return {
    name: 'longread-preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const files = Object.keys(ctx.bundle ?? {});
        return names.flatMap((name): HtmlTagDescriptor[] => {
          const file = files.find((f) => f.includes(name) && f.endsWith('.woff2'));
          if (!file) throw new Error(`Font to preload not found in bundle: ${name}`);
          return [
            {
              tag: 'link',
              attrs: { rel: 'preload', href: `./${file}`, as: 'font', type: 'font/woff2', crossorigin: '' },
              injectTo: 'head',
            },
          ];
        });
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [figures(), preloadFonts(['newsreader-latin-opsz-normal', 'bodoni-moda-latin-opsz-normal'])],
  build: {
    target: 'es2022',
    // light-dark() is Baseline 2024: keep it native rather than letting the
    // minifier lower it into variables that ignore the theme toggle.
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    assetsInlineLimit: 0,
  },
  server: { port: 5791, strictPort: true },
  preview: { port: 4791, strictPort: true },
});

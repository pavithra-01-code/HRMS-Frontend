import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element in index.html');
const root = createRoot(container);

const render = (node: ReactNode) => root.render(<StrictMode>{node}</StrictMode>);

// Bootstrap is imported dynamically so environment/config errors surface on screen
// instead of as a blank page.
import('./app/bootstrap')
  .then(async ({ bootstrap }) => {
    const [{ router, queryClient }, { App }] = await Promise.all([
      bootstrap(),
      import('./app/App'),
    ]);
    render(<App router={router} queryClient={queryClient} />);
  })
  .catch(async (error: unknown) => {
    console.error(error);
    const { BootstrapError } = await import('./app/BootstrapError');
    render(<BootstrapError error={error} />);
  });

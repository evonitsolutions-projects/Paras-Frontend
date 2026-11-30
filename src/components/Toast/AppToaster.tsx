import { Toaster } from 'react-hot-toast';

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={8}
      containerStyle={{ top: 68, right: 20 }}
      toastOptions={{
        style: {
          borderRadius: 'var(--radius-control)',
          padding: '10px 14px',
          maxWidth: 420,
          fontFamily: 'var(--font-sans)',
          fontWeight: 500,
          lineHeight: 1.45,
          background: 'var(--color-surface)',
          color: 'var(--color-text)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-md)',
          fontSize: 'var(--text-sm)',
        },
        success: { iconTheme: { primary: 'var(--color-success)', secondary: 'var(--color-surface)' } },
        error: { iconTheme: { primary: 'var(--color-danger)', secondary: 'var(--color-surface)' } },
      }}
    />
  );
}

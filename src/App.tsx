import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { PublicSite, type PublicPage } from './components/PublicSite.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { WorkspaceShell } from './components/workspace/WorkspaceShell.tsx';

function OculyticsApp() {
  const { user } = useAuth();
  const [surface, setSurface] = useState<'public' | 'workspace'>('public');
  const [publicPage, setPublicPage] = useState<PublicPage>('home');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleEnterWorkspace = () => {
    if (user) {
      setSurface('workspace');
      window.scrollTo({ top: 0 });
    } else {
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      {surface === 'workspace' && user ? (
        <WorkspaceShell
          onExitToPublic={() => {
            setSurface('public');
            window.scrollTo({ top: 0 });
          }}
        />
      ) : (
        <PublicSite
          activePage={publicPage}
          onNavigate={(page) => {
            setPublicPage(page);
            window.scrollTo({ top: 0 });
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
          isAuthenticated={Boolean(user)}
          onEnterWorkspace={handleEnterWorkspace}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          setSurface('workspace');
          window.scrollTo({ top: 0 });
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <OculyticsApp />
      </AuthProvider>
    </MotionConfig>
  );
}

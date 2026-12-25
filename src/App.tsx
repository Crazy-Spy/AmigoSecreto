import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginScreen } from './components/LoginScreen';
import { NotInvitedScreen } from './components/NotInvitedScreen';
import { Layout, type TabId } from './components/Layout';
import { DashboardTab } from './components/DashboardTab';
import { WishlistsTab } from './components/WishlistsTab';
import { WallTab } from './components/WallTab';
import { SecretMessagesTab } from './components/SecretMessagesTab';
import { AdminTab } from './components/AdminTab';

const AppShell: React.FC = () => {
  const { loading, user, isAllowedParticipant, isAdmin } = useApp();
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [wishlistFilterEmail, setWishlistFilterEmail] = useState<string | undefined>(undefined);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#123524] text-[#FBF4DF] flex flex-col items-center justify-center gap-3">
        <div className="text-4xl animate-bounce">🎁</div>
        <p className="font-display text-lg">Carregando Amigo Secreto...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (!isAllowedParticipant) {
    return <NotInvitedScreen />;
  }

  const handleNavigate = (tab: TabId, filterEmail?: string) => {
    setWishlistFilterEmail(filterEmail);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout activeTab={activeTab} onSelectTab={(tab) => handleNavigate(tab)}>
      {activeTab === 'home' && <DashboardTab onNavigate={handleNavigate} />}
      {activeTab === 'wishlists' && <WishlistsTab initialFilterEmail={wishlistFilterEmail} />}
      {activeTab === 'wall' && <WallTab />}
      {activeTab === 'secret' && <SecretMessagesTab />}
      {activeTab === 'admin' && isAdmin && <AdminTab />}
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;

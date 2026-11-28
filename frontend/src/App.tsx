import React from 'react';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { MainLayout } from './layouts/MainLayout';

export const App: React.FC = () => {
  return (
    <WorkspaceProvider>
      <MainLayout />
    </WorkspaceProvider>
  );
};

export default App;

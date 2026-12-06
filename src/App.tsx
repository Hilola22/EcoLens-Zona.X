/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { ForestGuardProvider, useForestGuard } from './context/ForestGuardContext';
import { Layout } from './components/Layout';
import { BeforeAfterModal } from './components/BeforeAfterModal';
import { MethodologyModal } from './components/MethodologyModal';
import { AssignInspectorModal } from './components/AssignInspectorModal';
import { OverviewPage } from './pages/OverviewPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { InspectorsPage } from './pages/InspectorsPage';
import { InspectionsPage } from './pages/InspectionsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { InspectorWorkspace } from './pages/InspectorWorkspace';
import { AiAdvisorPage } from './pages/AiAdvisorPage';

const PageRouter: React.FC = () => {
  const { page, userRoleMode } = useForestGuard();

  if (userRoleMode === 'inspector') {
    return <InspectorWorkspace />;
  }

  switch (page) {
    case 'overview':
      return <OverviewPage />;
    case 'monitoring':
    case 'incidents':
      return <MonitoringPage />;
    case 'inspectors':
      return <InspectorsPage />;
    case 'inspections':
    case 'priorities':
      return <InspectionsPage />;
    case 'ai_advisor':
      return <AiAdvisorPage />;
    case 'reports':
    case 'analytics':
    case 'validation':
      return <ReportsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <OverviewPage />;
  }
};

export default function App() {
  return (
    <ForestGuardProvider>
      <Layout>
        <PageRouter />
      </Layout>
      <BeforeAfterModal />
      <MethodologyModal />
      <AssignInspectorModal />
    </ForestGuardProvider>
  );
}

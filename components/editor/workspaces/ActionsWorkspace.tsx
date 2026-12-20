import React, { useMemo, useState } from 'react';
import { Dices, Layers, SlidersHorizontal } from 'lucide-react';
import { EventEditor } from '../EventEditor';
import { ActionEditor } from '../ActionEditor';
import { modService } from '../../../services/modService';
import { WorkspaceTabBar } from './WorkspaceTabBar';

export type ActionsWorkspaceTab = 'swipes' | 'logic';

interface ActionsWorkspaceProps {
  initialTab?: ActionsWorkspaceTab;
  initialSelectedId?: string | null;
  onBack: () => void;
}

export const ActionsWorkspace: React.FC<ActionsWorkspaceProps> = ({
  initialTab = 'logic',
  initialSelectedId = null,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<ActionsWorkspaceTab>(initialTab);
  const [selectedActionId, setSelectedActionId] = useState<string | null>(
    initialTab === 'logic' ? initialSelectedId : null
  );
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialTab === 'swipes' ? initialSelectedId : null
  );

  const counts = useMemo(() => {
    const mods = modService.loadMods();
    return {
      logic: Object.keys(modService.getMergedActions(mods)).length,
      swipes: modService.getMergedEvents(mods).length,
    };
  }, [activeTab]);

  return (
    <div data-testid="actions-workspace" className="h-full flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <WorkspaceTabBar
        title="Actions"
        icon={<Dices size={16} />}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onBack={onBack}
        tabs={[
          {
            id: 'logic',
            label: 'Define Actions',
            icon: <SlidersHorizontal size={13} />,
            count: counts.logic,
            title: 'Define action labels, D20 checks, costs, and outcomes',
          },
          {
            id: 'swipes',
            label: 'Swipe Sets',
            icon: <Layers size={13} />,
            count: counts.swipes,
            title: 'Assign 1–4 defined actions to directional card slots',
          },
        ]}
      />
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'logic' ? (
          <ActionEditor initialSelectedId={selectedActionId} onBack={onBack} />
        ) : (
          <EventEditor
            initialSelectedId={selectedEventId}
            onBack={onBack}
            onEditAction={(actionId) => {
              setSelectedActionId(actionId);
              setActiveTab('logic');
            }}
            onCreateAction={() => {
              setSelectedActionId('__NEW__');
              setActiveTab('logic');
            }}
          />
        )}
      </div>
    </div>
  );
};

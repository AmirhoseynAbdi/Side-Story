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
  initialTab = 'swipes',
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
      swipes: modService.getMergedEvents(mods).length,
      logic: Object.keys(modService.getMergedActions(mods)).length,
    };
  }, [activeTab]);

  return (
    <div data-testid="actions-workspace" className="h-full flex flex-col overflow-hidden bg-[#eceff4]">
      <WorkspaceTabBar
        title="Actions"
        icon={<Dices size={16} />}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onBack={onBack}
        tabs={[
          {
            id: 'swipes',
            label: 'Swipe Sets',
            icon: <Layers size={13} />,
            count: counts.swipes,
            title: 'Assign 1–4 directional card slots to actions',
          },
          {
            id: 'logic',
            label: 'Action Logic',
            icon: <SlidersHorizontal size={13} />,
            count: counts.logic,
            title: 'Edit action labels, D20 checks, costs, and outcomes',
          },
        ]}
      />
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'swipes' ? (
          <EventEditor
            initialSelectedId={selectedEventId}
            onBack={onBack}
            onEditAction={(actionId) => {
              setSelectedActionId(actionId);
              setActiveTab('logic');
            }}
          />
        ) : (
          <ActionEditor initialSelectedId={selectedActionId} onBack={onBack} />
        )}
      </div>
    </div>
  );
};

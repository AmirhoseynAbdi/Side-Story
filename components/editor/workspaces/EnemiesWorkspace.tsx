import React, { useMemo, useState } from 'react';
import { MapPin, Skull } from 'lucide-react';
import { BestiaryEditor } from '../BestiaryEditor';
import { SpawnEditor } from '../SpawnEditor';
import { modService } from '../../../services/modService';
import { WorkspaceTabBar } from './WorkspaceTabBar';

export type EnemiesWorkspaceTab = 'bestiary' | 'spawns';

interface EnemiesWorkspaceProps {
  initialTab?: EnemiesWorkspaceTab;
  initialSelectedId?: string | null;
  onBack: () => void;
}

export const EnemiesWorkspace: React.FC<EnemiesWorkspaceProps> = ({
  initialTab = 'bestiary',
  initialSelectedId = null,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<EnemiesWorkspaceTab>(initialTab);

  const counts = useMemo(() => {
    const mods = modService.loadMods();
    return {
      bestiary: Object.keys(modService.getMergedMobs(mods)).length,
      spawns: Object.keys(modService.getMergedSpawnTable(mods)).length,
    };
  }, [activeTab]);

  return (
    <div data-testid="enemies-workspace" className="h-full flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <WorkspaceTabBar
        title="Enemies"
        icon={<Skull size={16} />}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onBack={onBack}
        tabs={[
          {
            id: 'bestiary',
            label: 'Bestiary',
            icon: <Skull size={13} />,
            count: counts.bestiary,
            title: 'Monster stats, loot tables, and combat AI',
          },
          {
            id: 'spawns',
            label: 'Spawn Pools',
            icon: <MapPin size={13} />,
            count: counts.spawns,
            title: 'Assign monsters to regional encounter zones',
          },
        ]}
      />
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'bestiary' ? (
          <BestiaryEditor initialSelectedId={initialSelectedId} onBack={onBack} />
        ) : (
          <SpawnEditor onBack={onBack} />
        )}
      </div>
    </div>
  );
};

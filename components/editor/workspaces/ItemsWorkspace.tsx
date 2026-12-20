import React, { useMemo, useState } from 'react';
import { FlaskConical, Package } from 'lucide-react';
import { ItemEditor } from '../ItemEditor';
import { RecipeEditor } from '../RecipeEditor';
import { modService } from '../../../services/modService';
import { WorkspaceTabBar } from './WorkspaceTabBar';

export type ItemsWorkspaceTab = 'gear' | 'alchemy';

interface ItemsWorkspaceProps {
  initialTab?: ItemsWorkspaceTab;
  initialSelectedId?: string | null;
  onBack: () => void;
}

export const ItemsWorkspace: React.FC<ItemsWorkspaceProps> = ({
  initialTab = 'gear',
  initialSelectedId = null,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<ItemsWorkspaceTab>(initialTab);

  const counts = useMemo(() => {
    const mods = modService.loadMods();
    return {
      gear: Object.keys(modService.getMergedItems(mods)).length,
      alchemy: modService.getMergedRecipes(mods).length,
    };
  }, [activeTab]);

  return (
    <div data-testid="items-workspace" className="h-full flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <WorkspaceTabBar
        title="Items"
        icon={<Package size={16} />}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onBack={onBack}
        tabs={[
          {
            id: 'gear',
            label: 'Gear',
            icon: <Package size={13} />,
            count: counts.gear,
            title: 'Weapons, armor, consumables, and relics',
          },
          {
            id: 'alchemy',
            label: 'Alchemy',
            icon: <FlaskConical size={13} />,
            count: counts.alchemy,
            title: 'Potion crafting recipes and ingredient formulas',
          },
        ]}
      />
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'gear' ? (
          <ItemEditor initialSelectedId={initialSelectedId} onBack={onBack} />
        ) : (
          <RecipeEditor initialSelectedId={initialSelectedId} onBack={onBack} />
        )}
      </div>
    </div>
  );
};

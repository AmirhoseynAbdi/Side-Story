import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  FlaskConical,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ItemDefinition, Recipe } from '../../types';
import { getRecipeStableId, modService } from '../../services/modService';
import { assetService } from '../../services/assetService';
import { useGame } from '../../context/GameContext';

interface RecipeEditorProps {
  onBack: () => void;
  initialSelectedId?: string | null;
}

export const RecipeEditor: React.FC<RecipeEditorProps> = ({ onBack, initialSelectedId }) => {
  const { actions } = useGame();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [itemsMap, setItemsMap] = useState<Record<string, ItemDefinition>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [ingredientPickerId, setIngredientPickerId] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => {
      setStatusMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const loadData = (preferredId?: string | null) => {
    const mods = modService.loadMods();
    const mergedRecipes = modService.getMergedRecipes(mods);
    const mergedItems = modService.getMergedItems(mods);
    setRecipes(mergedRecipes);
    setItemsMap(mergedItems);

    const firstResource = Object.values(mergedItems).find(
      (i) => i.type === 'RESOURCE' || i.type === 'CONSUMABLE'
    );
    if (firstResource) {
      setIngredientPickerId((prev) => prev || firstResource.id);
    }

    if (preferredId === '__NEW__') {
      const created = createRecipeDraft(mergedItems);
      setRecipes([created, ...mergedRecipes]);
      setSelectedId(created.id || null);
      return;
    }

    if (preferredId && mergedRecipes.some((r, i) => getRecipeStableId(r, i) === preferredId)) {
      setSelectedId(preferredId);
    } else if (mergedRecipes.length > 0) {
      setSelectedId(getRecipeStableId(mergedRecipes[0], 0));
    } else {
      setSelectedId(null);
    }
  };

  useEffect(() => {
    loadData(initialSelectedId);
  }, [initialSelectedId]);

  const createRecipeDraft = (catalog: Record<string, ItemDefinition>): Recipe => {
    const allItems = Object.values(catalog);
    const defaultResult =
      allItems.find((i) => i.type === 'CONSUMABLE')?.id || allItems[0]?.id || 'potion_heal_minor';
    const defaultIngA =
      allItems.find((i) => i.type === 'RESOURCE')?.id || allItems[0]?.id || 'red_herb';
    const defaultIngB =
      allItems.find((i) => i.type === 'RESOURCE' && i.id !== defaultIngA)?.id || 'spring_water';
    return {
      id: `recipe_custom_${Date.now().toString(36)}`,
      name: 'New Alchemy Formula',
      ingredients: [defaultIngA, defaultIngB],
      result: defaultResult,
      baseChance: 35,
      notes: '',
    };
  };

  const allItems = useMemo(
    () =>
      (Object.values(itemsMap) as ItemDefinition[]).sort((a, b) => a.name.localeCompare(b.name)),
    [itemsMap]
  );

  const ingredientCandidates = useMemo(() => {
    const prioritized = allItems.filter(
      (i) => i.type === 'RESOURCE' || i.type === 'CONSUMABLE'
    );
    const others = allItems.filter(
      (i) => i.type !== 'RESOURCE' && i.type !== 'CONSUMABLE'
    );
    return { prioritized, others };
  }, [allItems]);

  const filteredRecipes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter((r) => {
      const resultName = itemsMap[r.result]?.name || r.result;
      const ingNames = r.ingredients.map((id) => itemsMap[id]?.name || id).join(' ');
      return (
        (r.name || '').toLowerCase().includes(q) ||
        resultName.toLowerCase().includes(q) ||
        r.result.toLowerCase().includes(q) ||
        ingNames.toLowerCase().includes(q)
      );
    });
  }, [recipes, itemsMap, searchTerm]);

  const selectedRecipe = useMemo(
    () => recipes.find((r, i) => getRecipeStableId(r, i) === selectedId) || null,
    [recipes, selectedId]
  );

  const updateSelected = (patch: Partial<Recipe>) => {
    if (!selectedId) return;
    setRecipes((prev) =>
      prev.map((r, i) => (getRecipeStableId(r, i) === selectedId ? { ...r, ...patch } : r))
    );
  };

  const handleCreateNew = () => {
    const draft = createRecipeDraft(itemsMap);
    setRecipes((prev) => [draft, ...prev]);
    setSelectedId(draft.id || null);
    showToast('Drafted new alchemy recipe.');
  };

  const handleDuplicate = (recipe: Recipe) => {
    const copy: Recipe = {
      ...JSON.parse(JSON.stringify(recipe)),
      id: `recipe_custom_${Date.now().toString(36)}`,
      name: `${recipe.name || itemsMap[recipe.result]?.name || recipe.result} (Copy)`,
    };
    setRecipes((prev) => [copy, ...prev]);
    setSelectedId(copy.id || null);
    showToast('Duplicated alchemy recipe.');
  };

  const handleSave = () => {
    if (!selectedRecipe) return;
    if (!selectedRecipe.result || selectedRecipe.ingredients.length === 0) {
      showToast('Add at least one ingredient and a result item before saving.');
      return;
    }
    const saved = modService.upsertRecipe(selectedRecipe);
    actions.reloadMods();
    setRecipes(modService.getMergedRecipes());
    setSelectedId(saved.id || null);
    showToast(`Saved recipe for "${itemsMap[saved.result]?.name || saved.result}"!`);
  };

  const handleDelete = (recipe: Recipe, idx: number) => {
    const id = getRecipeStableId(recipe, idx);
    modService.deleteRecipe(id);
    actions.reloadMods();
    const nextList = modService.getMergedRecipes();
    setRecipes(nextList);
    if (selectedId === id) {
      setSelectedId(nextList[0] ? getRecipeStableId(nextList[0], 0) : null);
    }
    showToast('Removed alchemy recipe.');
  };

  const handleResetDefaults = () => {
    modService.resetRecipes();
    actions.reloadMods();
    loadData(null);
    showToast('Restored default alchemy recipes.');
  };

  const addIngredientToSelected = (itemId: string) => {
    if (!selectedRecipe || !itemId) return;
    if (selectedRecipe.ingredients.length >= 9) {
      showToast('Alchemy grid supports up to 9 ingredients.');
      return;
    }
    updateSelected({ ingredients: [...selectedRecipe.ingredients, itemId] });
  };

  const removeIngredientAt = (idx: number) => {
    if (!selectedRecipe) return;
    const next = [...selectedRecipe.ingredients];
    next.splice(idx, 1);
    updateSelected({ ingredients: next });
  };

  const resultItem = selectedRecipe ? itemsMap[selectedRecipe.result] : undefined;

  return (
    <div
      data-testid="recipe-editor"
      className="flex flex-col h-full bg-stone-950 text-stone-200 overflow-hidden"
    >
      {/* Header */}
      <div className="p-3 md:p-4 border-b border-stone-800 bg-stone-900 flex flex-wrap justify-between items-center gap-2 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-stone-400 hover:text-white bg-stone-800 px-3 py-1.5 rounded-lg border border-stone-700 text-xs font-bold uppercase transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h2 className="text-base md:text-lg font-serif font-bold text-[#dfb563] tracking-wider uppercase flex items-center gap-2">
            <FlaskConical size={18} className="text-emerald-400" /> Alchemy Recipes
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {statusMsg && (
            <div
              data-testid="recipe-editor-toast"
              className="flex items-center gap-1.5 bg-emerald-950/90 border border-emerald-700 text-emerald-300 px-3 py-1.5 rounded-lg text-xs font-medium"
            >
              <CheckCircle2 size={14} />
              <span>{statusMsg}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleResetDefaults}
            className="bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            <RotateCcw size={14} /> Defaults
          </button>
          <button
            type="button"
            data-testid="recipe-new-btn"
            onClick={handleCreateNew}
            className="bg-stone-800 hover:bg-stone-700 text-amber-300 border border-amber-700/50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            <Plus size={15} /> New Recipe
          </button>
          {selectedRecipe && (
            <button
              type="button"
              data-testid="recipe-save-btn"
              onClick={handleSave}
              className="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider shadow cursor-pointer"
            >
              <Save size={15} /> Save Recipe
            </button>
          )}
        </div>
      </div>

      {/* Main Split */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Left Recipe List */}
        <div className="w-full md:w-72 border-b md:border-b-0 md:border-r border-stone-800 bg-stone-900/80 flex flex-col shrink-0 max-h-56 md:max-h-none">
          <div className="p-3 border-b border-stone-800">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-2 text-stone-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search recipes..."
                className="w-full bg-stone-950 border border-stone-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white outline-none focus:border-[#dfb563]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filteredRecipes.map((recipe, idx) => {
              const id = getRecipeStableId(recipe, idx);
              const def = itemsMap[recipe.result];
              const isSelected = id === selectedId;
              return (
                <div
                  key={id}
                  onClick={() => setSelectedId(id)}
                  data-testid={`recipe-item-${id}`}
                  className={`p-2.5 rounded-lg border cursor-pointer transition-colors flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#261f18] border-[#dfb563]/60 text-[#f3ead8]'
                      : 'bg-stone-950/60 border-stone-800/80 text-stone-300 hover:bg-stone-900'
                  }`}
                >
                  <div className="w-9 h-9 rounded-md bg-stone-950 border border-stone-800 flex items-center justify-center shrink-0">
                    {def ? (
                      <img
                        src={assetService.getItemUrl(def.icon)}
                        alt={def.name}
                        className="w-7 h-7 object-contain"
                      />
                    ) : (
                      <FlaskConical size={16} className="text-emerald-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">
                      {recipe.name || def?.name || recipe.result}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">
                      {recipe.ingredients.length} ingredients · {recipe.baseChance ?? 30}% base
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredRecipes.length === 0 && (
              <div className="text-xs text-stone-500 text-center py-6">
                No recipes match your filter.
              </div>
            )}
          </div>
        </div>

        {/* Right Detail Editor */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {!selectedRecipe ? (
            <div className="h-full flex items-center justify-center text-stone-500 text-sm">
              Select a recipe or create a new formula to begin.
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Summary Preview Card */}
              <div className="p-4 rounded-xl bg-[#181410] border border-[#dfb563]/30 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-lg bg-[#100d0b] border border-[#dfb563]/40 flex items-center justify-center shrink-0">
                    {resultItem ? (
                      <img
                        src={assetService.getItemUrl(resultItem.icon)}
                        alt={resultItem.name}
                        className="w-10 h-10 object-contain"
                      />
                    ) : (
                      <FlaskConical size={24} className="text-emerald-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider">
                      Produces
                    </div>
                    <div className="text-lg font-serif font-bold text-[#f4ead5] truncate">
                      {resultItem?.name || selectedRecipe.result}
                    </div>
                    <div className="text-xs text-stone-400 truncate">
                      {resultItem?.description || 'Custom brewed alchemy concoction.'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(selectedRecipe)}
                    className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-semibold text-stone-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy size={13} /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDelete(
                        selectedRecipe,
                        recipes.findIndex((r, i) => getRecipeStableId(r, i) === selectedId)
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900 border border-red-800/70 text-xs font-semibold text-red-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>

              {/* Identity & Output */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-400 mb-1">
                    Formula Title (Optional)
                  </label>
                  <input
                    data-testid="recipe-name-input"
                    type="text"
                    value={selectedRecipe.name || ''}
                    onChange={(e) => updateSelected({ name: e.target.value })}
                    placeholder={resultItem?.name || 'e.g. Sunfire Elixir'}
                    className="w-full bg-stone-900 border border-stone-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#dfb563]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-400 mb-1">
                    Result Item
                  </label>
                  <select
                    data-testid="recipe-result-select"
                    value={selectedRecipe.result}
                    onChange={(e) => updateSelected({ result: e.target.value })}
                    className="w-full bg-stone-900 border border-stone-700 rounded-lg px-3 py-2 text-sm text-emerald-200 outline-none focus:border-[#dfb563]"
                  >
                    {allItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.type}) — {item.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Discovery Chance & Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-stone-900/70 border border-stone-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-300 uppercase">
                      Base Experiment Chance
                    </span>
                    <span className="font-mono text-amber-300 font-bold">
                      {selectedRecipe.baseChance ?? 30}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    step={5}
                    value={selectedRecipe.baseChance ?? 30}
                    onChange={(e) => updateSelected({ baseChance: Number(e.target.value) })}
                    className="w-full accent-[#dfb563]"
                  />
                  <p className="text-[11px] text-stone-400">
                    Modified by +5% per WIS above 10. Holding item{' '}
                    <code className="text-amber-300">recipe_{selectedRecipe.result}</code> grants
                    100% brew success.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-400 mb-1">
                    Alchemist Formula Notes
                  </label>
                  <textarea
                    rows={3}
                    value={selectedRecipe.notes || ''}
                    onChange={(e) => updateSelected({ notes: e.target.value })}
                    placeholder="Optional lore hint or brewing tip displayed in the Alchemy Formula Book..."
                    className="w-full bg-stone-900 border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-200 outline-none focus:border-[#dfb563]"
                  />
                </div>
              </div>

              {/* Ingredients Grid Builder */}
              <div className="p-4 rounded-xl bg-stone-900/80 border border-stone-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#dfb563] flex items-center gap-1.5">
                      <Sparkles size={14} /> Required Ingredients ({selectedRecipe.ingredients.length}
                      /9)
                    </h3>
                    <p className="text-[11px] text-stone-400">
                      Order-independent. Players place these items into the 3×3 Alchemy Table.
                    </p>
                  </div>
                </div>

                {/* Add Ingredient Row */}
                <div className="flex flex-wrap gap-2">
                  <select
                    data-testid="recipe-ingredient-select"
                    value={ingredientPickerId}
                    onChange={(e) => setIngredientPickerId(e.target.value)}
                    className="flex-1 min-w-[200px] bg-stone-950 border border-stone-700 rounded-lg px-3 py-2 text-xs text-stone-100"
                  >
                    <optgroup label="Resources & Consumables">
                      {ingredientCandidates.prioritized.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.id})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Other Items">
                      {ingredientCandidates.others.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.type} · {item.id})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <button
                    type="button"
                    data-testid="recipe-add-ingredient-btn"
                    onClick={() => addIngredientToSelected(ingredientPickerId)}
                    className="px-3.5 py-2 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#100d0b] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={14} /> Add Ingredient
                  </button>
                </div>

                {/* Active Ingredients List */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {selectedRecipe.ingredients.map((ingId, idx) => {
                    const def = itemsMap[ingId];
                    return (
                      <div
                        key={`${ingId}_${idx}`}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-stone-950 border border-stone-800"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded bg-stone-900 border border-stone-800 flex items-center justify-center shrink-0">
                            {def ? (
                              <img
                                src={assetService.getItemUrl(def.icon)}
                                alt={def.name}
                                className="w-6 h-6 object-contain"
                              />
                            ) : (
                              <FlaskConical size={14} className="text-stone-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-100 truncate">
                              {def?.name || ingId}
                            </div>
                            <div className="text-[10px] font-mono text-stone-500 truncate">
                              {ingId}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeIngredientAt(idx)}
                          aria-label={`Remove ${def?.name || ingId}`}
                          className="p-1 text-stone-400 hover:text-red-400 rounded cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                  {selectedRecipe.ingredients.length === 0 && (
                    <div className="sm:col-span-3 text-xs text-stone-500 italic py-4 text-center border border-dashed border-stone-800 rounded-lg">
                      No ingredients yet. Add at least one item above.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

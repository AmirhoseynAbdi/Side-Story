
import { Agent, InventoryItem, ItemDefinition, Recipe } from '../types';
import { ITEM_DEFINITIONS } from '../static/itemData';
import { RECIPES } from '../static/recipeData';

interface AlchemyResult {
    success: boolean;
    resultItemId: string;
    damage?: number;
    message: string;
    consumedItems: InventoryItem[]; 
}

class AlchemyService {

    /**
     * Returns all active Alchemy recipes (automatically synchronized with modService edits & Story Packs).
     */
    public getRecipes(): Recipe[] {
        return RECIPES;
    }

    /**
     * Looks ahead to see what the current combination creates.
     * Used for UI Ghost Preview.
     */
    public getPrediction(ingredients: string[], recipesOverride?: Recipe[]): string | null {
        // Filter out empty slots
        const validIngredients = ingredients.filter(i => i !== null && i !== undefined && i !== "");
        if (validIngredients.length === 0) return null;

        const sortedIds = [...validIngredients].sort();
        const activeRecipes = recipesOverride || this.getRecipes();

        const matched = activeRecipes.find(r => {
            const rIds = [...r.ingredients].sort();
            if (rIds.length !== sortedIds.length) return false;
            return rIds.every((val, index) => val === sortedIds[index]);
        });

        return matched ? matched.result : null;
    }

    /**
     * Filters agent inventory for valid alchemy ingredients/consumables.
     */
    public getValidIngredients(agent: Agent): InventoryItem[] {
        return agent.inventory.filter(i => {
            const def = ITEM_DEFINITIONS[i.itemId];
            return def && (def.type === 'RESOURCE' || def.type === 'CONSUMABLE');
        });
    }

    /**
     * Calculates the slot configuration for auto-filling a recipe.
     * Returns an array of item IDs (or nulls) for the 9-slot grid.
     */
    public generateAutoFill(recipe: Recipe, agent: Agent): (string | null)[] | null {
        const newSlots: (string | null)[] = Array(9).fill(null);
        const tempInventory = [...agent.inventory.map(i => ({...i}))]; // Clone to track usage
        let canFill = true;

        recipe.ingredients.forEach((ingId, idx) => {
            if (idx >= 9) return;
            const invItem = tempInventory.find(i => i.itemId === ingId && i.quantity > 0);
            if (invItem) {
                newSlots[idx] = ingId;
                invItem.quantity--;
            } else {
                canFill = false;
            }
        });

        return canFill ? newSlots : null;
    }

    public processAlchemy(
        ingredients: string[],
        player: Agent,
        recipesOverride?: Recipe[],
        rng: () => number = Math.random
    ): AlchemyResult {
        // 1. Sort ingredients to match recipes (order independent)
        const sortedIds = [...ingredients].sort();
        const activeRecipes = recipesOverride || this.getRecipes();

        // 2. Find matching recipe
        const matchedRecipe = activeRecipes.find(r => {
            const rIds = [...r.ingredients].sort();
            if (rIds.length !== sortedIds.length) return false;
            return rIds.every((val, index) => val === sortedIds[index]);
        });

        // 3. Prepare consumption list (Used for UI removal updates)
        const consumedItems: InventoryItem[] = ingredients.map(id => ({ itemId: id, quantity: 1 }));

        // 4. Recipe Match Logic
        if (matchedRecipe) {
            const resultDef = ITEM_DEFINITIONS[matchedRecipe.result];
            const resultName = resultDef?.name || matchedRecipe.name || matchedRecipe.result;
            
            // Check for Physical Recipe Item in Inventory
            // Assumed naming convention: 'recipe_' + resultItemId
            const recipeItemId = `recipe_${matchedRecipe.result}`;
            const hasRecipe = player.inventory.some(i => i.itemId === recipeItemId);

            let isSuccess = false;
            let msg = "";

            if (hasRecipe) {
                isSuccess = true;
                msg = `Perfectly brewed ${resultName} using the recipe.`;
            } else {
                // Formulaic Alchemy Chance
                const wisMod = player.stats.wis - 10;
                const baseChance = typeof matchedRecipe.baseChance === 'number' ? matchedRecipe.baseChance : 30;
                const chance = Math.min(95, Math.max(5, baseChance + (wisMod * 5)));
                
                const roll = rng() * 100;
                
                isSuccess = roll <= chance;
                if (isSuccess) msg = `Success! You discovered how to make ${resultName}. (Chance: ${chance}%)`;
                else msg = `The mixture turns into useless sludge. (Rolled ${Math.floor(roll)} vs ${chance})`;
            }

            if (isSuccess) {
                return {
                    success: true,
                    resultItemId: matchedRecipe.result,
                    message: msg,
                    consumedItems
                };
            } else {
                return {
                    success: false,
                    resultItemId: 'sludge',
                    message: msg,
                    consumedItems
                };
            }
        }

        // 5. No Match -> Explosion
        const damage = Math.floor(Math.random() * 4) + 1; // 1d4
        return {
            success: false,
            resultItemId: 'sludge',
            damage: damage,
            message: "Unstable mixture! It explodes in your face.",
            consumedItems
        };
    }
}

export const alchemyService = new AlchemyService();

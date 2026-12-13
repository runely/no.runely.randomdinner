import type { IngredientType } from "../types/ingredients.js";
import type { RandomDinnerContext, RandomDinnerOptions } from "../types/random-dinner.js";
import { getTranslation } from "./get-translation.js";

type OwnIngredientLabels = {
  plural: string;
  singular: string;
};

const getRandomIndex = (list: string[]): number => Math.floor(Math.random() * list.length);

const pickRandom = (list: string[]): string => {
  const item: string | undefined = list[getRandomIndex(list)];
  if (item === undefined) {
    throw new Error(`Picking a random item failed because the list is empty (length ${list.length}). Make sure the list has items before picking from it.`);
  }

  return item;
};

const capitalize = (value: string): string => `${value.charAt(0).toUpperCase()}${value.slice(1).toLowerCase()}`;

const pickRandomFood = (context: RandomDinnerContext, requestedCount: number, ingredients: string[], allowIngredientMultipleTimes: boolean): string[] => {
  let ingredientCount: number = requestedCount;
  if (ingredientCount > ingredients.length) {
    context.log(`Because requested ingredientCount is higher than available ingredients, ingredientCount will be set from ${ingredientCount} to ${ingredients.length}`);
    ingredientCount = ingredients.length;
  }

  const usedFood: Set<string> = new Set<string>();
  const foods: string[] = [];

  for (let i = 0; i < ingredientCount; i++) {
    if (allowIngredientMultipleTimes) {
      foods.push(pickRandom(ingredients));
      continue;
    }

    let pickedFood: string = pickRandom(ingredients);
    while (usedFood.has(pickedFood)) {
      pickedFood = pickRandom(ingredients);
    }

    usedFood.add(pickedFood);
    foods.push(pickedFood);
  }

  return foods;
};

const addPredefinedIngredients = (context: RandomDinnerContext, ingredients: string[], type: IngredientType, language: string, label: string): void => {
  const predefined: string[] = getTranslation(type, language).values;
  context.log(`Including ${predefined.length} predefined ${label}`);

  predefined.forEach((item: string) => {
    if (!ingredients.includes(item)) {
      ingredients.push(item);
    }
  });
};

const addOwnIngredients = (context: RandomDinnerContext, ingredients: string[], ownIngredients: string[], labels: OwnIngredientLabels): void => {
  context.log(`Including ${ownIngredients.length} custom ${labels.plural} (if not already included)`);

  ownIngredients.forEach((own: string) => {
    if (ingredients.includes(own)) {
      context.log(`Did not include own ${labels.singular} '${own}' because it's already added`);
      return;
    }

    ingredients.push(own);
  });
};

const collectIngredients = (context: RandomDinnerContext, options: RandomDinnerOptions): string[] => {
  const ingredients: string[] = [];

  if (options.includePredefinedFood) {
    addPredefinedIngredients(context, ingredients, "food", options.language, "foods");
  }

  if (options.includePredefinedNonsense) {
    addPredefinedIngredients(context, ingredients, "nonsense", options.language, "nonsense");
  }

  if (options.includePredefinedToiletWords) {
    addPredefinedIngredients(context, ingredients, "toiletwords", options.language, "toilet words");
  }

  addOwnIngredients(context, ingredients, options.ownFood, {
    plural: "foods",
    singular: "food"
  });
  addOwnIngredients(context, ingredients, options.ownNonsense, {
    plural: "nonsense",
    singular: "nonsense"
  });
  addOwnIngredients(context, ingredients, options.ownToiletWords, {
    plural: "toilet words",
    singular: "toilet word"
  });

  context.log(`Included ${ingredients.length} ingredients`);

  return ingredients;
};

const composeDinner = (context: RandomDinnerContext, foods: string[], cookingMethod: string, cookedFood: string): string => {
  const dinnerSplit: string = context.translate("dinner.dinner_split");
  const cookingSplit: string = context.translate("dinner.dinner_cooking_split");
  const foodText: string = foods.map((food: string, index: number) => (index === 0 ? capitalize(food) : food.toLowerCase())).join(` ${dinnerSplit} `);

  return `${foodText} ${cookingSplit} ${cookingMethod} ${cookedFood.toLowerCase()}`;
};

export const createRandomDinner = (context: RandomDinnerContext, options: RandomDinnerOptions): string => {
  const cookingMethods: string[] = getTranslation("cookingmethod", options.language).values;
  const ingredients: string[] = collectIngredients(context, options);
  context.log(`Using ${cookingMethods.length} cooking methods`);

  if (ingredients.length === 0) {
    return "";
  }

  const randomFood: string[] = pickRandomFood(context, options.ingredientCount, ingredients, options.allowIngredientMultipleTimes);
  const randomCookingMethod: string = pickRandom(cookingMethods);
  const randomCookedFood: string = pickRandom(ingredients);

  return composeDinner(context, randomFood, randomCookingMethod, randomCookedFood);
};

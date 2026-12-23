import type { IngredientType, LanguageValues, Translation } from "../types/ingredients.js";
import { cookingMethodList } from "./data/cooking-methods.js";
import { foodList } from "./data/food.js";
import { nonsenseList } from "./data/nonsense.js";
import { toiletWordList } from "./data/toilet-words.js";

const FALLBACK_LANGUAGE = "en";

const languageValuesByType: Record<IngredientType, LanguageValues[]> = {
  food: foodList,
  nonsense: nonsenseList,
  toilet_words: toiletWordList,
  cooking_method: cookingMethodList
};

export const getTranslation = (type: IngredientType, language: string): Translation => {
  const languageValuesList: LanguageValues[] = languageValuesByType[type];

  const languageValues: LanguageValues | undefined = languageValuesList.find((item: LanguageValues) => item.lang === language);
  if (languageValues) {
    return {
      language,
      values: languageValues.values
    };
  }

  const fallbackValues: LanguageValues | undefined = languageValuesList.find((item: LanguageValues) => item.lang === FALLBACK_LANGUAGE);
  if (!fallbackValues) {
    throw new Error(`No '${FALLBACK_LANGUAGE}' fallback values exist for ingredient type '${type}'. Add a '${FALLBACK_LANGUAGE}' entry to the ${type} data in lib/data.`);
  }

  return {
    language: FALLBACK_LANGUAGE,
    values: fallbackValues.values
  };
};

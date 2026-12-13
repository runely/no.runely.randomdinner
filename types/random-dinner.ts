export type RandomDinnerContext = {
  log: (...args: unknown[]) => void;
  translate: (key: string) => string;
};

export type RandomDinnerOptions = {
  ingredientCount: number;
  includePredefinedFood: boolean;
  includePredefinedNonsense: boolean;
  includePredefinedToiletWords: boolean;
  ownFood: string[];
  ownNonsense: string[];
  ownToiletWords: string[];
  allowIngredientMultipleTimes: boolean;
  language: string;
};

export type CreateRandomDinnerArgs = {
  ingredient_count: number;
  include_predefined_food: boolean;
  include_predefined_nonsense: boolean;
  include_predefined_toilet_words: boolean;
  include_own_food: boolean;
  include_own_nonsense: boolean;
  include_own_toilet_words: boolean;
  allow_toilet_words: boolean;
  allow_ingredient_multiple_times: boolean;
};

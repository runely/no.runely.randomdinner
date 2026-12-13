import inspector from "node:inspector";
import Homey from "homey";

import { createRandomDinner } from "./lib/create-random-dinner.js";
import { getTranslation } from "./lib/get-translation.js";
import type { CreateRandomDinnerArgs, RandomDinnerContext } from "./types/random-dinner.js";

type SettingKey = "predefinedFood" | "predefinedNonsense" | "predefinedToiletWords" | "predefinedCookingMethods" | "ownFood" | "ownNonsense" | "ownToiletWords";

const DEBUGGER_PORT = 9222;
const DEBUGGER_HOST = "0.0.0.0";
const RANDOM_DINNER_TOKEN_ID = "random_dinner";
const CREATE_RANDOM_DINNER_CARD_ID = "create_random_dinner";
const OWN_SETTING_KEYS: SettingKey[] = ["ownFood", "ownNonsense", "ownToiletWords"];
const BOOLEAN_ARG_KEYS: (keyof Omit<CreateRandomDinnerArgs, "ingredient_count">)[] = [
  "include_predefined_food",
  "include_predefined_nonsense",
  "include_predefined_toilet_words",
  "include_own_food",
  "include_own_nonsense",
  "include_own_toilet_words",
  "allow_toilet_words",
  "allow_ingredient_multiple_times"
];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const parseCreateRandomDinnerArgs = (args: unknown): CreateRandomDinnerArgs => {
  if (!isRecord(args)) {
    throw new Error(`Flow card '${CREATE_RANDOM_DINNER_CARD_ID}' received args of type '${typeof args}', expected an object. Re-save the flow card.`);
  }

  if (typeof args["ingredient_count"] !== "number") {
    throw new Error(`Flow card '${CREATE_RANDOM_DINNER_CARD_ID}' arg 'ingredient_count' must be a number, got '${typeof args["ingredient_count"]}'. Re-save the flow card.`);
  }

  const invalidBooleanKeys: string[] = BOOLEAN_ARG_KEYS.filter((key: string) => typeof args[key] !== "boolean");
  if (invalidBooleanKeys.length > 0) {
    throw new Error(`Flow card '${CREATE_RANDOM_DINNER_CARD_ID}' args [${invalidBooleanKeys.join(", ")}] must be booleans. Re-save the flow card.`);
  }

  return args as CreateRandomDinnerArgs;
};

const parseOwnWords = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item: unknown): item is string => typeof item === "string" && item !== "").map((item: string) => item.toLowerCase());
};

const getAppName = (): string => {
  const name: unknown = Homey.manifest.name;
  if (typeof name === "string") {
    return name;
  }

  return isRecord(name) && typeof name["en"] === "string" ? name["en"] : "Random dinner";
};

const attachDebugger = (log: (...args: unknown[]) => void): void => {
  try {
    inspector.waitForDebugger();
    log("Attached inspector");
  } catch {
    inspector.open(DEBUGGER_PORT, DEBUGGER_HOST, true);
    log(`Attached inspector:${DEBUGGER_PORT}`);
  }
};

export default class RandomDinnerApp extends Homey.App {
  private randomDinnerTokenHandle: Homey.FlowToken | null = null;

  override async onInit(): Promise<void> {
    this.log(`${getAppName()} v${Homey.manifest.version} is running...`);

    if (process.env["DEBUG"] === "1") {
      attachDebugger(this.log.bind(this));
    }

    const language: string = this.homey.i18n.getLanguage();
    this.storePredefinedSettings(language);
    this.initializeOwnSettings();

    this.randomDinnerTokenHandle = await this.homey.flow.createToken(RANDOM_DINNER_TOKEN_ID, {
      type: "string",
      title: this.homey.__(`flowTokens.${RANDOM_DINNER_TOKEN_ID}`),
      value: null
    });

    this.homey.flow.getActionCard(CREATE_RANDOM_DINNER_CARD_ID).registerRunListener(async (args: unknown): Promise<boolean> => await this.onCreateRandomDinner(args, language));
  }

  private storePredefinedSettings(language: string): void {
    this.homey.settings.set("predefinedFood" satisfies SettingKey, getTranslation("food", language).values);
    this.homey.settings.set("predefinedNonsense" satisfies SettingKey, getTranslation("nonsense", language).values);
    this.homey.settings.set("predefinedToiletWords" satisfies SettingKey, getTranslation("toiletwords", language).values);
    this.homey.settings.set("predefinedCookingMethods" satisfies SettingKey, getTranslation("cookingmethod", language).values);
  }

  private initializeOwnSettings(): void {
    OWN_SETTING_KEYS.forEach((key: SettingKey) => {
      if (!this.homey.settings.get(key)) {
        this.homey.settings.set(key, "");
      }
    });
  }

  private readOwnWords(key: SettingKey, isIncluded: boolean): string[] {
    return isIncluded ? parseOwnWords(this.homey.settings.get(key)) : [];
  }

  private async onCreateRandomDinner(rawArgs: unknown, language: string): Promise<boolean> {
    const args: CreateRandomDinnerArgs = parseCreateRandomDinnerArgs(rawArgs);
    const allowToiletWords: boolean = args.allow_toilet_words;

    if (!this.randomDinnerTokenHandle) {
      this.error(`[ERROR] - Creating random dinner failed: flow token '${RANDOM_DINNER_TOKEN_ID}' was not created during app init. Restart the app to recreate it.`);
      return false;
    }

    const context: RandomDinnerContext = {
      log: this.log.bind(this),
      translate: (key: string): string => this.homey.__(key)
    };

    const dinner: string = createRandomDinner(context, {
      ingredientCount: args.ingredient_count,
      includePredefinedFood: args.include_predefined_food,
      includePredefinedNonsense: args.include_predefined_nonsense,
      includePredefinedToiletWords: args.include_predefined_toilet_words && allowToiletWords,
      ownFood: this.readOwnWords("ownFood", args.include_own_food),
      ownNonsense: this.readOwnWords("ownNonsense", args.include_own_nonsense),
      ownToiletWords: this.readOwnWords("ownToiletWords", args.include_own_toilet_words && allowToiletWords),
      allowIngredientMultipleTimes: args.allow_ingredient_multiple_times,
      language
    });

    await this.randomDinnerTokenHandle.setValue(dinner);

    const usedLanguage: string = getTranslation("food", language).language;
    this.log(`Created random dinner in '${language}' (used '${usedLanguage}') of ${args.ingredient_count} ingredients:`, dinner);

    return true;
  }
}

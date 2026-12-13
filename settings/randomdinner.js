const predefinedSettingKeys = ["predefinedFood", "predefinedNonsense", "predefinedToiletWords", "predefinedCookingMethods"];
const ownSettingKeys = ["ownFood", "ownNonsense", "ownToiletWords"];

const showSetting = (value, id) => {
  if (!value) {
    return;
  }

  document.getElementById(id).value = value.join("\n");
};

const readSetting = (id) => document.getElementById(id).value.split("\n");

// biome-ignore lint/correctness/noUnusedVariables: Homey calls the global onHomeyReady when the settings page is loaded
function onHomeyReady(Homey) {
  Homey.ready();

  const saveElement = document.getElementById("save");

  [...predefinedSettingKeys, ...ownSettingKeys].forEach((key) => {
    Homey.get(key, (err, value) => {
      if (err) {
        return Homey.alert(err);
      }

      showSetting(value, key);
    });
  });

  saveElement.addEventListener("click", () => {
    ownSettingKeys.forEach((key) => {
      Homey.set(key, readSetting(key), (err) => {
        if (err) {
          return Homey.alert(err);
        }
      });
    });

    Homey.alert(Homey.__("settings.saved_alert"), "info");
  });
}

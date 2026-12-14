/**
 * expo-widgets writes updatePeriodMillis="0" (never redraw by itself). Luma's widget hides past items
 * when drawn, so let Android redraw it every 30 minutes, the shortest period the system allows.
 * Listed BEFORE expo-widgets in app.json: the mod of an earlier plugin runs later.
 */
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      let changed = 0;
      for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
        const file = path.join(dir, name);
        const xml = fs.readFileSync(file, 'utf8');
        if (!xml.includes('android:updatePeriodMillis="0"')) continue;
        fs.writeFileSync(file, xml.replace('android:updatePeriodMillis="0"', 'android:updatePeriodMillis="1800000"'));
        changed++;
      }
      if (!changed) throw new Error('with-widget-refresh: no widget file to change; check the plugin order in app.json.');
      return cfg;
    },
  ]);

// Recopie la version de package.json dans l'app web (app/js/version.js) et dans le projet Android.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const { version } = require(path.join(root, 'package.json'));

fs.writeFileSync(path.join(root, 'app', 'js', 'version.js'), `window.FORTDEX_VERSION = '${version}';\n`);

const [maj, min, pat] = version.split('.').map(n => parseInt(n, 10) || 0);
const code = maj * 10000 + min * 100 + pat;
const gp = path.join(root, 'android', 'gradle.properties');
if (fs.existsSync(gp)) {
  let txt = fs.readFileSync(gp, 'utf8').replace(/^fortdexVersion(Name|Code)=.*\n?/gm, '');
  txt = txt.trimEnd() + `\nfortdexVersionName=${version}\nfortdexVersionCode=${code}\n`;
  fs.writeFileSync(gp, txt);
}
console.log(`FortDex ${version} (code ${code})`);

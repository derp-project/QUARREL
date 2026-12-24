import { readPostalPolicy } from './lib/policy.mjs';
import { loadWarriors } from './lib/warriors.mjs';

const { warriors, errors } = loadWarriors(process.cwd(), readPostalPolicy());
if (errors.length > 0) {
  console.error('[postal:validate-warriors] Validation failed:');
  errors.forEach((entry) => console.error(`- ${entry}`));
  process.exitCode = 1;
} else {
  console.log(`[postal:validate-warriors] OK (${warriors.length} warriors validated).`);
}

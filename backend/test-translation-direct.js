require('dotenv').config();
const { translateText } = require('./services/translationService');

async function main() {
  console.log('Testing direct translation call...');
  const text = 'How are you?';
  const target = 'kn-IN';

  const res = await translateText(text, target);
  console.log('Result:', res);
}

main().catch(err => {
  console.error('Direct test failed:', err);
});
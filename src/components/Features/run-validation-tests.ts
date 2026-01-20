// Script to run validation tests
import { testVoiceCloningPanelImport, testVoiceCloningPanelInstantiation } from './VoiceCloningPanelValidation.test';

// Run the tests
console.log('Running VoiceCloningPanel validation tests...');
const importTestPassed = testVoiceCloningPanelImport();
const instantiationTestPassed = testVoiceCloningPanelInstantiation();

console.log('Validation Test Results:');
console.log('- Import test:', importTestPassed ? 'PASSED' : 'FAILED');
console.log('- Instantiation test:', instantiationTestPassed ? 'PASSED' : 'FAILED');

if (importTestPassed && instantiationTestPassed) {
  console.log('All validation tests passed!');
} else {
  console.log('Some validation tests failed!');
}
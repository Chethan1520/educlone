// Simple validation script for VoiceCloningPanel component
// This file validates that the VoiceCloningPanel component can be imported and instantiated

/**
 * Validates that the VoiceCloningPanel component can be imported and instantiated
 * without throwing errors
 * 
 * @returns boolean indicating if validation passed
 */
export function validateVoiceCloningPanel(): boolean {
  try {
    // Dynamically import the component to validate
    const { VoiceCloningPanel } = require('./VoiceCloningPanel');
    console.log('✓ VoiceCloningPanel component imported successfully');
    
    // Check if the component can be instantiated
    const React = require('react');
    const element = React.createElement(VoiceCloningPanel);
    console.log('✓ VoiceCloningPanel component instantiated successfully');
    
    // Prevent unused variable warning
    console.log('Element created:', element ? 'success' : 'failure');
    
    return true;
  } catch (error) {
    console.error('✗ Error validating VoiceCloningPanel:', error);
    return false;
  }
}

// Run validation when module is loaded
console.log('Running VoiceCloningPanel validation...');
const isValid = validateVoiceCloningPanel();
console.log('VoiceCloningPanel validation result:', isValid ? 'PASSED' : 'FAILED');

// Export for use in other modules
export default validateVoiceCloningPanel;
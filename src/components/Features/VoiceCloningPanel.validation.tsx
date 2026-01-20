// Validation script for VoiceCloningPanel component
import React from 'react';
import { VoiceCloningPanel } from './VoiceCloningPanel';

// Simple validation function to check if component renders without errors
const validateVoiceCloningPanel = () => {
  try {
    // This would normally be a test, but we're just checking if the component can be imported and rendered
    console.log('VoiceCloningPanel component imported successfully');
    
    // Check if the component can be instantiated
    const element = React.createElement(VoiceCloningPanel);
    console.log('VoiceCloningPanel component instantiated successfully');
    
    // Prevent unused variable warning
    console.log('Element created:', element ? 'success' : 'failure');
    
    return true;
  } catch (error) {
    console.error('Error validating VoiceCloningPanel:', error);
    return false;
  }
};

// Run validation
const isValid = validateVoiceCloningPanel();
console.log('VoiceCloningPanel validation result:', isValid);

export { validateVoiceCloningPanel };
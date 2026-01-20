import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { VoiceCloningPanel } from './VoiceCloningPanel';

// Mock URL.createObjectURL and URL.revokeObjectURL
const mockCreateObjectURL = jest.fn().mockReturnValue('mock-url');
const mockRevokeObjectURL = jest.fn();

// Ensure URL is defined in the global scope
if (typeof global.URL === 'undefined') {
  global.URL = {
    createObjectURL: mockCreateObjectURL,
    revokeObjectURL: mockRevokeObjectURL,
  } as any;
} else {
  global.URL.createObjectURL = mockCreateObjectURL;
  global.URL.revokeObjectURL = mockRevokeObjectURL;
}

// Mock the voiceCloningAPI
jest.mock('../../services/api', () => ({
  voiceCloningAPI: {
    cloneVoice: jest.fn()
  }
}));

// Define the props type for AudioRecorder
interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  onCancel: () => void;
  onError?: (error: string) => void; // Add the missing onError prop
}

// Mock the AudioRecorder component with proper TypeScript types
jest.mock('./AudioRecorder', () => ({
  AudioRecorder: ({ onRecordingComplete, onCancel }: AudioRecorderProps) => (
    <div data-testid="audio-recorder">
      <button onClick={() => onRecordingComplete(new Blob())}>Complete Recording</button>
      <button onClick={onCancel}>Cancel Recording</button>
    </div>
  )
}));

describe('VoiceCloningPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders voice cloning panel with upload options', () => {
    render(<VoiceCloningPanel />);
    
    expect(screen.getByText('Voice Cloning')).toBeInTheDocument();
    expect(screen.getByText('Upload Voice Sample')).toBeInTheDocument();
    expect(screen.getByText('Record Voice')).toBeInTheDocument();
  });

  test('allows entering custom voice name', () => {
    render(<VoiceCloningPanel />);
    
    const nameInput = screen.getByPlaceholderText('Enter a name for your cloned voice');
    fireEvent.change(nameInput, { target: { value: 'Test Voice' } });
    
    expect(nameInput).toHaveValue('Test Voice');
  });

  test('shows audio preview after file upload', async () => {
    render(<VoiceCloningPanel />);
    
    // Mock file
    const file = new File(['test'], 'test.wav', { type: 'audio/wav' });
    
    // Simulate file upload
    const fileInput = screen.getByLabelText('Voice sample file upload');
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    // Wait for preview to appear
    await waitFor(() => {
      expect(screen.getByText('Audio Preview')).toBeInTheDocument();
    });
    
    expect(screen.getByText('test.wav')).toBeInTheDocument();
  });

  test('allows clearing audio preview', async () => {
    render(<VoiceCloningPanel />);
    
    // Mock file
    const file = new File(['test'], 'test.wav', { type: 'audio/wav' });
    
    // Simulate file upload
    const fileInput = screen.getByLabelText('Voice sample file upload');
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    // Wait for preview to appear
    await waitFor(() => {
      expect(screen.getByText('Audio Preview')).toBeInTheDocument();
    });
    
    // Click clear button
    const clearButton = screen.getByLabelText('Clear audio');
    fireEvent.click(clearButton);
    
    // Verify preview is removed
    expect(screen.queryByText('Audio Preview')).not.toBeInTheDocument();
  });

  test('shows clone button when audio is selected', async () => {
    render(<VoiceCloningPanel />);
    
    // Mock file
    const file = new File(['test'], 'test.wav', { type: 'audio/wav' });
    
    // Simulate file upload
    const fileInput = screen.getByLabelText('Voice sample file upload');
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    // Wait for clone button to appear
    await waitFor(() => {
      expect(screen.getByText('Clone Voice')).toBeInTheDocument();
    });
  });

  test('shows success message after cloning', async () => {
    // Mock the API response correctly
    const mockApi = require('../../services/api');
    mockApi.voiceCloningAPI.cloneVoice.mockResolvedValue({ voice_id: 'test-voice-id' });
    
    render(<VoiceCloningPanel />);
    
    // Mock file
    const file = new File(['test'], 'test.wav', { type: 'audio/wav' });
    
    // Simulate file upload
    const fileInput = screen.getByLabelText('Voice sample file upload');
    fireEvent.change(fileInput, { target: { files: [file] } });
    
    // Wait for clone button to appear
    await waitFor(() => {
      expect(screen.getByText('Clone Voice')).toBeInTheDocument();
    });
    
    // Click clone button
    const cloneButton = screen.getByText('Clone Voice');
    fireEvent.click(cloneButton);
    
    // Wait for success message
    await waitFor(() => {
      expect(screen.getByText(/Voice successfully cloned!/)).toBeInTheDocument();
    });
  });
});
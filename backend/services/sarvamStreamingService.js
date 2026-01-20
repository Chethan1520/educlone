const WebSocket = require('ws');
const { PassThrough } = require('stream');

/**
 * Sarvam Streaming TTS Service
 * 
 * This service provides a WebSocket-based interface for streaming text-to-speech
 * using Sarvam's Bulbul v2 model. It handles the connection lifecycle, message
 * formatting, and audio streaming.
 */

class SarvamStreamingService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.ws = null;
    this.isConnected = false;
    this.isConnecting = false;
    this.pendingMessages = [];
    this.audioChunks = [];
    this.onAudioChunk = null;
    this.onComplete = null;
    this.onError = null;
    this.onConnectionOpen = null;
    this.onConnectionClose = null;
  }

  /**
   * Connect to Sarvam's streaming TTS WebSocket endpoint
   * @param {Object} options - Connection options
   * @param {string} options.model - Model to use (default: 'bulbul:v2')
   * @param {boolean} options.sendCompletionEvent - Whether to send completion events (default: true)
   * @returns {Promise<void>}
   */
  async connect(options = {}) {
    const {
      model = 'bulbul:v2',
      sendCompletionEvent = true
    } = options;

    if (this.isConnected || this.isConnecting) {
      throw new Error('Already connected or connecting to Sarvam streaming service');
    }

    this.isConnecting = true;

    try {
      // Create WebSocket connection to Sarvam's streaming endpoint
      const wsUrl = `wss://api.sarvam.ai/text-to-speech/stream?model=${model}&send_completion_event=${sendCompletionEvent}`;
      this.ws = new WebSocket(wsUrl, {
        headers: {
          'api-subscription-key': this.apiKey
        }
      });

      // Set up event handlers
      this.ws.on('open', () => {
        console.log('Sarvam streaming connection opened');
        this.isConnected = true;
        this.isConnecting = false;
        
        // Send any pending messages
        this._sendPendingMessages();
        
        if (this.onConnectionOpen) {
          this.onConnectionOpen();
        }
      });

      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this._handleMessage(message);
        } catch (error) {
          console.error('Error parsing Sarvam streaming message:', error);
          if (this.onError) {
            this.onError(new Error(`Failed to parse message: ${error.message}`));
          }
        }
      });

      this.ws.on('error', (error) => {
        console.error('Sarvam streaming connection error:', error);
        this.isConnected = false;
        this.isConnecting = false;
        
        if (this.onError) {
          this.onError(error);
        }
      });

      this.ws.on('close', (code, reason) => {
        console.log(`Sarvam streaming connection closed: ${code} - ${reason}`);
        this.isConnected = false;
        this.isConnecting = false;
        
        if (this.onConnectionClose) {
          this.onConnectionClose(code, reason);
        }
      });

      // Wait for connection to be established
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Sarvam streaming connection timeout'));
        }, 10000); // 10 second timeout

        this.ws.on('open', () => {
          clearTimeout(timeout);
          resolve();
        });

        this.ws.on('error', (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
    } catch (error) {
      this.isConnecting = false;
      throw error;
    }
  }

  /**
   * Configure the TTS parameters
   * @param {Object} config - Configuration parameters
   * @param {string} config.speaker - Speaker voice to use
   * @param {string} config.target_language_code - Target language code
   * @param {number} config.pitch - Pitch adjustment (-0.5 to 0.5)
   * @param {number} config.pace - Speech pace (0.8 to 1.5)
   * @param {number} config.min_buffer_size - Minimum buffer size (default: 50)
   * @param {number} config.max_chunk_length - Maximum chunk length (default: 200)
   * @param {string} config.output_audio_codec - Audio codec (default: 'mp3')
   * @param {string} config.output_audio_bitrate - Audio bitrate (default: '128k')
   */
  configure(config) {
    // Validate target_language_code is provided and is one of the supported languages
    const supportedLanguages = [
      'en-IN', 'hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 
      'kn-IN', 'ml-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN'
    ];
    
    if (!config.target_language_code) {
      throw new Error('target_language_code is required for Sarvam TTS');
    }
    
    if (!supportedLanguages.includes(config.target_language_code)) {
      throw new Error(`Unsupported language code: ${config.target_language_code}. Supported languages are: ${supportedLanguages.join(', ')}`);
    }

    const message = {
      type: 'config',
      data: {
        speaker: config.speaker || 'anushka',
        target_language_code: config.target_language_code,
        pitch: Math.max(-0.75, Math.min(0.75, config.pitch || 0)), // Sarvam recommends -0.75 to 0.75
        pace: Math.max(0.3, Math.min(3.0, config.pace || 1.0)), // Sarvam recommends 0.3 to 3.0
        loudness: Math.max(0.1, Math.min(3.0, config.loudness || 1.0)), // Sarvam recommends 0.1 to 3.0
        min_buffer_size: config.min_buffer_size || 50,
        max_chunk_length: config.max_chunk_length || 200,
        output_audio_codec: config.output_audio_codec || 'mp3',
        output_audio_bitrate: config.output_audio_bitrate || '128k',
        enable_preprocessing: config.enable_preprocessing || false // Default is false per Sarvam documentation
      }
    };

    this._sendMessage(message);
  }

  /**
   * Send text to be converted to speech
   * @param {string} text - Text to convert (0-2500 characters, recommended <500)
   */
  convert(text) {
    // Validate text length
    if (text.length > 2500) {
      console.warn(`Text exceeds Sarvam's 2500 character limit. Truncating to 2500 characters.`);
      text = text.substring(0, 2500);
    }

    const message = {
      type: 'text',
      data: {
        text: text
      }
    };

    this._sendMessage(message);
  }

  /**
   * Force buffer flush
   */
  flush() {
    const message = {
      type: 'flush'
    };

    this._sendMessage(message);
  }

  /**
   * Send ping to keep connection alive
   */
  ping() {
    const message = {
      type: 'ping'
    };

    this._sendMessage(message);
  }

  /**
   * Close the WebSocket connection
   */
  close() {
    if (this.ws && (this.isConnected || this.isConnecting)) {
      this.ws.close();
    }
    this.isConnected = false;
    this.isConnecting = false;
  }

  /**
   * Get a readable stream of the audio chunks
   * @returns {ReadableStream}
   */
  getAudioStream() {
    const stream = new PassThrough();
    
    // Set up audio chunk handler
    this.onAudioChunk = (audioData) => {
      try {
        const audioBuffer = Buffer.from(audioData, 'base64');
        stream.write(audioBuffer);
      } catch (error) {
        console.error('Error processing audio chunk:', error);
        stream.destroy(error);
      }
    };
    
    // Set up completion handler
    this.onComplete = () => {
      stream.end();
    };
    
    // Set up error handler
    this.onError = (error) => {
      stream.destroy(error);
    };
    
    return stream;
  }

  /**
   * Send a message to the WebSocket
   * @private
   * @param {Object} message - Message to send
   */
  _sendMessage(message) {
    if (this.isConnected) {
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error('Error sending message to Sarvam streaming service:', error);
        if (this.onError) {
          this.onError(new Error(`Failed to send message: ${error.message}`));
        }
      }
    } else {
      // Queue message for when connection is established
      this.pendingMessages.push(message);
    }
  }

  /**
   * Send pending messages
   * @private
   */
  _sendPendingMessages() {
    while (this.pendingMessages.length > 0) {
      const message = this.pendingMessages.shift();
      this._sendMessage(message);
    }
  }

  /**
   * Handle incoming messages from Sarvam
   * @private
   * @param {Object} message - Incoming message
   */
  _handleMessage(message) {
    switch (message.type) {
      case 'audio':
        // Handle audio chunk
        if (this.onAudioChunk && message.data && message.data.audio) {
          this.onAudioChunk(message.data.audio);
        }
        break;
        
      case 'event':
        // Handle events (like completion)
        if (message.data && message.data.event_type === 'final') {
          if (this.onComplete) {
            this.onComplete();
          }
        }
        break;
        
      case 'error':
        // Handle errors
        console.error('Sarvam streaming error:', message);
        if (this.onError) {
          const errorMessage = message.data && message.data.message 
            ? message.data.message 
            : 'Unknown error from Sarvam streaming service';
          this.onError(new Error(errorMessage));
        }
        break;
        
      default:
        console.warn('Unknown message type from Sarvam streaming service:', message.type);
    }
  }
}

/**
 * Create a new Sarvam streaming service instance
 * @param {string} apiKey - Sarvam API subscription key
 * @returns {SarvamStreamingService}
 */
const createSarvamStreamingService = (apiKey) => {
  return new SarvamStreamingService(apiKey);
};

module.exports = { createSarvamStreamingService, SarvamStreamingService };